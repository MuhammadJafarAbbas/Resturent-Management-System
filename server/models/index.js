const { Schema, model } = require('mongoose');
const opts = { timestamps: true };
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

const Role = model('Role', new Schema({ name: { type: String, required: true, unique: true }, permissions: [String] }, opts));

const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: String,
  passwordHash: { type: String, required: true, select: false },
  role: ref('Role'),
  isActive: { type: Boolean, default: true },
  addresses: [{ label: String, line: String, city: String }],
  loyaltyBalance: { type: Number, default: 0, min: 0 },
}, opts));

const Staff = model('Staff', new Schema({
  user: { ...ref('User'), unique: true },
  employeeCode: { type: String, required: true, unique: true },
  designation: String,
  salary: { type: Number, default: 0, min: 0 }, // paisa
  joinDate: { type: Date, default: Date.now },
}, opts));

const sessionSchema = new Schema({
  user: { ...ref('User'), index: true },
  tokenHash: { type: String, required: true, unique: true },
  type: { type: String, enum: ['refresh', 'reset'], required: true },
  expiresAt: { type: Date, required: true },
}, opts);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const Session = model('Session', sessionSchema);

const Settings = model('Settings', new Schema({
  key: { type: String, default: 'main', unique: true },
  restaurantName: { type: String, default: 'Visakh' },
  address: String, phone: String, email: String, logoUrl: String,
  currency: { type: String, default: 'PKR' },
  taxRate: { type: Number, default: 0, min: 0, max: 100 }, // percent
  deliveryCharge: { type: Number, default: 0, min: 0 }, // paisa
}, opts));

const Counter = model('Counter', new Schema({ _id: String, seq: { type: Number, default: 0 } }));

module.exports = { Role, User, Staff, Session, Settings, Counter };
