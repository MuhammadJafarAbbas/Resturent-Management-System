const staff = require('../services/staff');
const send = require('../utils/respond');
const ApiError = require('../utils/ApiError');
const { Role, Settings } = require('../models');

exports.listStaff = async (req, res) => { const { items, meta } = await staff.list(req.valid); send(res, items, 'OK', 200, meta); };
exports.getStaff = async (req, res) => send(res, await staff.find(req.user, req.params.id));
exports.createStaff = async (req, res) => send(res, await staff.create(req.user, req.valid), 'Staff created', 201);
exports.updateStaff = async (req, res) => send(res, await staff.update(req.user, req.params.id, req.valid), 'Staff updated');
exports.setStatus = async (req, res) => { await staff.setStatus(req.user, req.params.id, req.valid.isActive); send(res, null, 'Status updated'); };
exports.deleteStaff = async (req, res) => { await staff.remove(req.user, req.params.id); send(res, null, 'Staff deleted'); };

exports.listRoles = async (req, res) => send(res, await Role.find().sort('name'));
exports.updateRole = async (req, res) => {
  const role = await Role.findById(req.params.id);
  if (!role) throw new ApiError(404, 'Role not found');
  if (['Super Admin', 'Customer'].includes(role.name)) throw new ApiError(400, 'This role is locked');
  role.permissions = req.valid.permissions;
  await role.save();
  send(res, role, 'Permissions updated');
};
const upsert = { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true };
exports.getSettings = async (req, res) => send(res, (await Settings.findOne({ key: 'main' })) ?? new Settings());
exports.updateSettings = async (req, res) => send(res, await Settings.findOneAndUpdate({ key: 'main' }, req.valid, upsert), 'Settings saved');
