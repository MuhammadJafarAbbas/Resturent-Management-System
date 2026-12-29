const { isValidObjectId } = require('mongoose');
const ApiError = require('../utils/ApiError');
exports.validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source] ?? {}, { stripUnknown: true, abortEarly: false });
  if (error) throw new ApiError(400, error.details.map((d) => d.message).join(', '));
  req.valid = value;
  next();
};
exports.checkId = (req, res, next, id) => next(isValidObjectId(id) ? undefined : new ApiError(400, 'Invalid id'));
