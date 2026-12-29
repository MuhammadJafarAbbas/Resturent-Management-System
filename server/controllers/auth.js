const env = require('../config/env');
const auth = require('../services/auth');
const send = require('../utils/respond');
const cookie = { httpOnly: true, sameSite: 'strict', secure: env.isProd, path: '/api/v1/auth' };

async function startSession(res, user, status = 200) {
  const { accessToken, refreshToken } = await auth.issue(user);
  res.cookie('refreshToken', refreshToken, { ...cookie, maxAge: 7 * 864e5 });
  send(res, { accessToken, user: auth.publicUser(user) }, 'Logged in', status);
}
exports.register = async (req, res) => startSession(res, await auth.register(req.valid), 201);
exports.login = async (req, res) => startSession(res, await auth.login(req.valid));
exports.refresh = async (req, res) => startSession(res, await auth.refresh(req.cookies.refreshToken));
exports.logout = async (req, res) => { await auth.logout(req.cookies.refreshToken); res.clearCookie('refreshToken', cookie); send(res, null, 'Logged out'); };
exports.forgot = async (req, res) => {
  auth.forgot(req.valid.email).catch((e) => console.error('Reset email failed:', e.message)); // same reply and timing for any email
  send(res, null, 'If that email exists, a reset link has been sent');
};
exports.reset = async (req, res) => { await auth.reset(req.valid); send(res, null, 'Password updated. Please log in'); };
exports.me = (req, res) => send(res, auth.publicUser(req.user));
exports.updateMe = async (req, res) => { req.user.set(req.valid); await req.user.save(); send(res, auth.publicUser(req.user), 'Profile updated'); };
exports.changePassword = async (req, res) => { await auth.changePassword(req.user.id, req.valid); send(res, null, 'Password changed. Please log in'); };
