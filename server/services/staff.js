const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { ADMIN_ROLES } = require('../config/permissions');
const { User, Role, Staff, Session, Counter } = require('../models');
const { hashPassword } = require('./auth');

// Only a Super Admin may give, change or remove admin accounts
function guard(actor, roleName) {
  if (ADMIN_ROLES.includes(roleName) && actor.role.name !== 'Super Admin') throw new ApiError(403, 'Only a Super Admin can manage admin accounts');
}
async function staffRole(actor, roleName) {
  const role = await Role.findOne({ name: roleName });
  if (!role || role.name === 'Customer') throw new ApiError(400, 'Invalid staff role');
  guard(actor, role.name);
  return role;
}
async function find(actor, id) {
  const staff = await Staff.findById(id).populate({ path: 'user', populate: 'role' });
  if (!staff) throw new ApiError(404, 'Staff member not found');
  guard(actor, staff.user.role.name);
  return staff;
}
const notSelf = (actor, staff) => { if (staff.user.id === actor.id) throw new ApiError(400, 'You cannot do this to your own account'); };

async function list({ page, limit, search }) {
  const filter = {};
  if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const users = await User.find({ $or: [{ name: rx }, { email: rx }] }).distinct('_id');
    filter.user = mongoose.trusted({ $in: users });
  }
  const [items, total] = await Promise.all([
    Staff.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate({ path: 'user', populate: { path: 'role', select: 'name' } }),
    Staff.countDocuments(filter),
  ]);
  return { items, meta: { page, limit, total } };
}
async function create(actor, { name, email, phone, password, role, ...job }) {
  const r = await staffRole(actor, role);
  const passwordHash = await hashPassword(password);
  const { seq } = await Counter.findByIdAndUpdate('employee', { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  return mongoose.connection.transaction(async (session) => {
    const [user] = await User.create([{ name, email, phone, passwordHash, role: r.id }], { session });
    const [staff] = await Staff.create([{ ...job, user: user.id, employeeCode: `VSK-${String(seq).padStart(4, '0')}` }], { session });
    return staff;
  });
}
async function update(actor, id, { name, phone, role, ...job }) {
  const staff = await find(actor, id);
  if (name) staff.user.name = name;
  if (phone) staff.user.phone = phone;
  if (role && role !== staff.user.role.name) {
    notSelf(actor, staff);
    staff.user.role = await staffRole(actor, role);
  }
  staff.set(job);
  await mongoose.connection.transaction(async (session) => {
    await staff.user.save({ session });
    await staff.save({ session });
  });
  return staff;
}
async function setStatus(actor, id, isActive) {
  const staff = await find(actor, id);
  notSelf(actor, staff);
  await User.updateOne({ _id: staff.user.id }, { isActive });
  if (!isActive) await Session.deleteMany({ user: staff.user.id });
}
async function remove(actor, id) {
  const staff = await find(actor, id);
  notSelf(actor, staff);
  await mongoose.connection.transaction(async (session) => {
    await Session.deleteMany({ user: staff.user.id }, { session });
    await User.deleteOne({ _id: staff.user.id }, { session });
    await staff.deleteOne({ session });
  });
}
module.exports = { list, find, create, update, setStatus, remove };
