const env = require('./config/env');
const connect = require('./config/db');
const app = require('./app');
connect(env.mongoUri)
  .then(() => app.listen(env.port, () => console.log(`Visakh API on http://localhost:${env.port}/api/v1`)))
  .catch((e) => { console.error('Database connection failed:', e.message); process.exit(1); });
