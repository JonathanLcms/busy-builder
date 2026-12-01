// POST /api/email — same idea as api/ask.js but for sending the schedule.
const { sendScheduleEmail } = require('../email');
const { endpoint } = require('./_shared');

module.exports = endpoint(sendScheduleEmail);
