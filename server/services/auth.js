const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { User, Role, Session } = require('../models');

const mongoose = require('mongoose');
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const hashPassword = (p) => bcrypt.hash(p, 12);

async function createToken(userId, type, ms) {
  const token = crypto.randomBytes(32).toString('hex');
  await Session.create({ user: userId, type, tokenHash: sha(token), expiresAt: new Date(Date.now() + ms) });
  return token;
}
// Single use: the token is removed as it is read
const consume = (token, type) => Session.findOneAndDelete({ tokenHash: sha(token), type, expiresAt: mongoose.trusted({ $gt: new Date() }) });

const issue = async (user) => ({
  accessToken: jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '15m' }),
  refreshToken: await createToken(user.id, 'refresh', 7 * 864e5),
});
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, addresses: u.addresses, role: u.role.name, permissions: u.role.permissions });

async function register({ password, ...data }) {
  const role = await Role.findOne({ name: 'Customer' });
  if (!role) throw new ApiError(500, 'Run "npm run seed" first');
  const user = await User.create({ ...data, role: role.id, passwordHash: await hashPassword(password) });
  return user.populate('role');
}
async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash').populate('role');
  if (!user || !(await bcrypt.compare(password, user.passwordHash)) || !user.isActive) throw new ApiError(401, 'Wrong email or password');
  return user;
}
async function refresh(token) {
  const session = token && (await consume(token, 'refresh'));
  const user = session && (await User.findById(session.user).populate('role'));
  if (!user?.isActive) throw new ApiError(401, 'Please log in again');
  return user;
}
async function forgot(email) {
  const user = await User.findOne({ email, isActive: true });
  if (!user) return;
  await Session.deleteMany({ user: user.id, type: 'reset' });
  const link = `${env.clientUrl}/reset-password?token=${await createToken(user.id, 'reset', 30 * 60e3)}`;
  if (env.smtpUrl) {
    await nodemailer.createTransport(env.smtpUrl).sendMail({ from: env.mailFrom, to: user.email, subject: 'Reset your Visakh password', text: `Open this link within 30 minutes:\n${link}` });
  } else if (!env.isProd) console.log('DEV password reset link:', link);
}
async function setPassword(userId, password) {
  await User.updateOne({ _id: userId }, { passwordHash: await hashPassword(password) });
  await Session.deleteMany({ user: userId });
}
async function reset({ token, password }) {
  const session = await consume(token, 'reset');
  if (!session) throw new ApiError(400, 'Reset link is invalid or expired');
  await setPassword(session.user, password);
}
async function changePassword(userId, { currentPassword, password }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) throw new ApiError(400, 'Current password is wrong');
  await setPassword(userId, password);
}
const logout = (token) => token && Session.deleteOne({ tokenHash: sha(token) });
module.exports = { hashPassword, issue, publicUser, register, login, refresh, forgot, reset, changePassword, logout };
