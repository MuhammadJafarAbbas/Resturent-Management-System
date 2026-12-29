require('dotenv').config({ quiet: true });
for (const k of ['MONGO_URI', 'JWT_ACCESS_SECRET']) if (!process.env[k]) throw new Error(`Missing ${k} in server/.env`);
if (process.env.JWT_ACCESS_SECRET.length < 32) throw new Error('JWT_ACCESS_SECRET must be at least 32 characters');
module.exports = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_ACCESS_SECRET,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  isProd: process.env.NODE_ENV === 'production',
  smtpUrl: process.env.SMTP_URL,
  mailFrom: process.env.MAIL_FROM || 'Visakh <no-reply@localhost>',
};
