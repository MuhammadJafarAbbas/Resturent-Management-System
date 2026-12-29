// Uses a separate database (TEST_MONGO_URI), which is erased on every run
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
require('dotenv').config({ quiet: true });
process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/visakh_test?replicaSet=rs0';
process.env.JWT_ACCESS_SECRET = crypto.randomBytes(32).toString('hex');
const mongoose = require('mongoose');
const app = require('../app');
const { User, Role } = require('../models');
const { hashPassword } = require('../services/auth');

test('auth, roles, staff and settings', async (t) => {
  await require('../config/db')(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await require('../seeds/roles')();
  const server = app.listen(0);
  t.after(async () => { server.close(); await mongoose.disconnect(); });
  const call = async (method, path, body, token, cookie) => {
    const r = await fetch(`http://localhost:${server.address().port}/api/v1${path}`, {
      method, body: body && JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...(cookie && { Cookie: cookie }) },
    });
    return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json()) };
  };
  const pw = 'Passw0rd123';
  await User.create({ name: 'Owner', email: 'owner@test.pk', passwordHash: await hashPassword(pw), role: (await Role.findOne({ name: 'Super Admin' })).id });
  const admin = (await call('POST', '/auth/login', { email: 'owner@test.pk', password: pw })).data.accessToken;

  const customer = await call('POST', '/auth/register', { name: 'Ali', email: 'ali@test.pk', password: pw, role: 'Super Admin' });
  assert.equal(customer.data.user.role, 'Customer');
  assert.equal((await call('GET', '/staff', null, customer.data.accessToken)).status, 403);
  assert.equal((await call('GET', '/staff')).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'ali@test.pk', password: { $ne: null } })).status, 400);

  assert.equal((await call('POST', '/auth/refresh', null, null, customer.cookie)).status, 200);
  assert.equal((await call('POST', '/auth/refresh', null, null, customer.cookie)).status, 401);

  const manager = { name: 'Sara', email: 'sara@test.pk', password: pw, role: 'Restaurant Admin' };
  const made = await call('POST', '/staff', manager, admin);
  assert.equal(made.status, 201, made.message);
  assert.equal(made.data.employeeCode, 'VSK-0001');
  assert.equal((await call('POST', '/staff', manager, admin)).status, 409);
  const sara = (await call('POST', '/auth/login', { email: manager.email, password: pw })).data.accessToken;
  assert.equal((await call('POST', '/staff', { ...manager, email: 'x@test.pk' }, sara)).status, 403);
  assert.equal((await call('PUT', '/settings', { taxRate: 5 }, sara)).status, 403);
  assert.equal((await call('PUT', '/settings', { taxRate: 5 }, admin)).data.taxRate, 5);
  assert.equal((await call('GET', '/staff?search=sara', null, admin)).meta.total, 1);
  assert.equal((await call('PATCH', `/staff/${made.data._id}`, { role: 'Manager' }, admin)).status, 200);
  assert.equal((await call('PATCH', `/staff/${made.data._id}/status`, { isActive: false }, admin)).status, 200);
  assert.equal((await call('GET', '/users/me', null, sara)).status, 401);
  assert.equal((await call('DELETE', `/staff/${made.data._id}`, null, admin)).status, 200);

  // password reset: the dev link is printed, works once, and replaces the password
  let link;
  const log = console.log;
  console.log = (...args) => { link = args[1]; };
  delete require('../config/env').smtpUrl;
  await call('POST', '/auth/forgot-password', { email: 'ali@test.pk' });
  for (let i = 0; i < 50 && !link; i++) await new Promise((r) => setTimeout(r, 100));
  console.log = log;
  const reset = { token: new URL(link).searchParams.get('token'), password: 'NewPassw0rd1' };
  assert.equal((await call('POST', '/auth/reset-password', reset)).status, 200);
  assert.equal((await call('POST', '/auth/reset-password', reset)).status, 400);
  assert.equal((await call('POST', '/auth/login', { email: 'ali@test.pk', password: reset.password })).status, 200);
});
