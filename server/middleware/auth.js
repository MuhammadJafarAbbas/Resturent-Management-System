const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { User } = require('../models');

exports.authenticate = async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  let payload;
  try { payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }); }
  catch { throw new ApiError(401, 'Please log in'); }
  const user = await User.findById(payload.sub).populate('role');
  if (!user?.isActive) throw new ApiError(401, 'Account is not available');
  req.user = user;
  next();
};
exports.permit = (permission) => (req, res, next) => {
  if (!req.user.role.permissions.includes(permission)) throw new ApiError(403, 'You do not have access');
  next();
};
