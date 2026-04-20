const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { getDb } = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const logger = require('../middleware/logger');

// POST /api/orders - place order (authenticated users)
router.post('/', requireAuth, [
  body('sneaker_id').isInt({ min: 1 }).withMessage('Valid sneaker ID required'),
  body('quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be 1-10'),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { sneaker_id, quantity } = req.body;
  const db = getDb();

  try {
    const sneaker = db.prepare('SELECT * FROM sneakers WHERE id = ?').get(sneaker_id);
    if (!sneaker) return res.status(404).json({ error: 'Sneaker not found' });
    if (sneaker.stock < quantity) return res.status(400).json({ error: `Only ${sneaker.stock} in stock` });

    const total = sneaker.price * quantity;
    const result = db.prepare(`
      INSERT INTO orders (user_id, sneaker_id, quantity, total_price)
      VALUES (?, ?, ?, ?)
    `).run(req.session.userId, sneaker_id, quantity, total);

    db.prepare('UPDATE sneakers SET stock = stock - ? WHERE id = ?').run(quantity, sneaker_id);

    logger.info(`Order placed: sneaker ${sneaker.name} x${quantity} by ${req.session.username}`, req.session.userId);
    res.status(201).json({ message: 'Order placed', orderId: result.lastInsertRowid, total });
  } catch (err) {
    logger.error(`Place order error: ${err.message}`);
    res.status(500).json({ error: 'Failed to place order' });
  }
});

// GET /api/orders/my - get my orders (authenticated)
router.get('/my', requireAuth, (req, res) => {
  try {
    const db = getDb();
    const orders = db.prepare(`
      SELECT o.*, s.name as sneaker_name, s.model, s.image_url, s.color
      FROM orders o
      JOIN sneakers s ON o.sneaker_id = s.id
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC
    `).all(req.session.userId);
    res.json(orders);
  } catch (err) {
    logger.error(`Get my orders error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/orders - get all orders (admin only)
router.get('/', requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const orders = db.prepare(`
      SELECT o.*, s.name as sneaker_name, u.username
      FROM orders o
      JOIN sneakers s ON o.sneaker_id = s.id
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `).all();
    res.json(orders);
  } catch (err) {
    logger.error(`Get all orders error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/orders/logs - view system logs (admin only)
router.get('/logs', requireAdmin, (req, res) => {
  try {
    const db = getDb();
    const logs = db.prepare('SELECT * FROM logs ORDER BY created_at DESC LIMIT 100').all();
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

module.exports = router;
