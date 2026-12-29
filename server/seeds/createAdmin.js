const readline = require('readline');
const mongoose = require('mongoose');
const env = require('../config/env');
const connect = require('../config/db');
const v = require('../validators');
const { User, Role } = require('../models');
const { hashPassword } = require('../services/auth');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
let hidden = false;
rl._writeToOutput = (s) => { if (!hidden) process.stdout.write(s); };
const ask = (q, secret) => new Promise((done) => {
  rl.question(q, (answer) => { if (secret) process.stdout.write('\n'); hidden = false; done(answer); });
  hidden = Boolean(secret);
});

(async () => {
  await connect(env.mongoUri);
  await require('./roles')();
  const role = await Role.findOne({ name: 'Super Admin' });
  if (await User.exists({ role: role.id })) throw new Error('A Super Admin already exists');
  const input = { name: await ask('Name: '), email: await ask('Email: '), password: await ask('Password (hidden): ', true) };
  const { error, value } = v.register.validate(input);
  if (error) throw new Error(error.message);
  await User.create({ name: value.name, email: value.email, role: role.id, passwordHash: await hashPassword(value.password) });
  console.log('Super Admin created');
})().catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(async () => { rl.close(); await mongoose.disconnect(); });
