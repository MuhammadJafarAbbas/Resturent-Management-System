const mongoose = require('mongoose');
const env = require('../config/env');
require('../config/db')(env.mongoUri).then(require('./roles')).then(() => console.log('Roles and settings are ready'))
  .catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
