const P = ['staff.manage', 'settings.write', 'roles.manage', 'menu.write', 'orders.manage', 'orders.create', 'orders.status.kitchen', 'orders.status.serve', 'billing.manage', 'inventory.manage', 'expenses.write', 'expenses.delete', 'reports.view'];
const DEFAULT_ROLES = {
  'Super Admin': P,
  'Restaurant Admin': P.filter((p) => !['roles.manage', 'settings.write'].includes(p)),
  Manager: ['menu.write', 'orders.manage', 'orders.create', 'inventory.manage', 'expenses.write', 'reports.view'],
  Cashier: ['orders.create', 'billing.manage'],
  'Kitchen Staff': ['orders.status.kitchen'],
  Waiter: ['orders.create', 'orders.status.serve'],
  Customer: [],
};
module.exports = { PERMISSIONS: P, DEFAULT_ROLES, ADMIN_ROLES: ['Super Admin', 'Restaurant Admin'] };
