exports.notFound = (req, res) => res.status(404).json({ success: false, message: 'Route not found' });
// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  if (err.code === 11000) { status = 409; message = 'That value is already in use'; }
  if (status >= 500) { console.error(err); message = 'Something went wrong'; }
  res.status(status).json({ success: false, message });
};
