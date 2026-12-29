const { Role, Settings } = require('../models');
const { DEFAULT_ROLES } = require('../config/permissions');
// Inserts only what is missing, so your edits are never overwritten
module.exports = async () => {
  for (const [name, permissions] of Object.entries(DEFAULT_ROLES))
    await Role.updateOne({ name }, { $setOnInsert: { permissions } }, { upsert: true });
  await Settings.updateOne({ key: 'main' }, { $setOnInsert: { restaurantName: 'Visakh' } }, { upsert: true });
};
