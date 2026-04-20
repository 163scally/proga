const { getDb } = require('../db/database');

function log(level, message, userId = null) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`);
  try {
    const db = getDb();
    db.prepare('INSERT INTO logs (level, message, user_id) VALUES (?, ?, ?)').run(level, message, userId);
  } catch (e) {
    console.error('[LOGGER ERROR]', e.message);
  }
}

module.exports = {
  info: (msg, userId) => log('INFO', msg, userId),
  error: (msg, userId) => log('ERROR', msg, userId),
  warn: (msg, userId) => log('WARN', msg, userId),
};
