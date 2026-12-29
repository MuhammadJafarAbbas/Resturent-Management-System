const mongoose = require('mongoose');
mongoose.set('sanitizeFilter', true); // blocks query-operator injection
module.exports = (uri) => mongoose.connect(uri);
