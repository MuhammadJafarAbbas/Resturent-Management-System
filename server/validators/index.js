const Joi = require('joi');
const { PERMISSIONS } = require('../config/permissions');
const name = Joi.string().trim().min(2).max(80);
const email = Joi.string().trim().lowercase().email();
const phone = Joi.string().trim().pattern(/^\+?[0-9 -]{7,20}$/);
// bcrypt only reads the first 72 bytes
const password = Joi.string().min(8).max(72, 'utf8').pattern(/[A-Za-z]/).pattern(/[0-9]/)
  .messages({ 'string.pattern.base': 'Password needs at least one letter and one number' });
const staffFields = { name, phone, designation: Joi.string().max(60).allow(''), salary: Joi.number().integer().min(0), joinDate: Joi.date(), role: Joi.string() };

module.exports = {
  register: Joi.object({ name: name.required(), email: email.required(), phone, password: password.required() }),
  login: Joi.object({ email: email.required(), password: Joi.string().max(200).required() }),
  forgot: Joi.object({ email: email.required() }),
  reset: Joi.object({ token: Joi.string().hex().length(64).required(), password: password.required() }),
  changePassword: Joi.object({ currentPassword: Joi.string().max(200).required(), password: password.required() }),
  profile: Joi.object({ name, phone, addresses: Joi.array().max(5).items(Joi.object({ label: Joi.string().max(30), line: Joi.string().max(200).required(), city: Joi.string().max(60) })) }).min(1),
  staffCreate: Joi.object({ ...staffFields, name: name.required(), email: email.required(), password: password.required(), role: Joi.string().required() }),
  staffUpdate: Joi.object(staffFields).min(1),
  status: Joi.object({ isActive: Joi.boolean().required() }),
  list: Joi.object({ page: Joi.number().integer().min(1).default(1), limit: Joi.number().integer().min(1).max(100).default(10), search: Joi.string().max(60).allow('') }),
  role: Joi.object({ permissions: Joi.array().items(Joi.string().valid(...PERMISSIONS)).unique().required() }),
  settings: Joi.object({ restaurantName: name, address: Joi.string().max(200).allow(''), phone: phone.allow(''), email: email.allow(''), currency: Joi.string().length(3).uppercase(), taxRate: Joi.number().min(0).max(100), deliveryCharge: Joi.number().integer().min(0) }).min(1),
};
