const Notification = require('../models/Notification');
const User = require('../models/User');

// In-app notifications. A failure here must never break the main action, so errors are only logged.
async function notify(userIds, title, message = '', link = '') {
  try {
    const ids = [].concat(userIds).filter(Boolean);
    if (!ids.length) return;
    await Notification.insertMany(ids.map((user) => ({ user, title, message, link })));
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
}

async function notifyAdmins(title, message, link) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
  await notify(admins.map((a) => a._id), title, message, link);
}

module.exports = { notify, notifyAdmins };
