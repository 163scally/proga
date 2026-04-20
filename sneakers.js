const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const { getDb } = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const logger = require('../middleware/logger');

// GET /api/sneakers - list all sneakers (public)
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { model, minPrice, maxPrice, size } = req.query;
    let query = 'SELECT * FROM sneakers WHERE 1=1';
    const params = [];

    if (model) { query += ' AND model LIKE ?'; params.push(`%${model}%`); }
    if (minPrice) { query += ' AND price >= ?'; params.push(Number(minPrice)); }
    if (maxPrice) { query += ' AND price <= ?'; params.push(Number(maxPrice)); }
    if (size) { query += ' AND size = ?'; params.push(Number(size)); }

    query += ' ORDER BY created_at DESC';
    const sneakers = db.prepare(query).all(...params);
    res.json(sneakers);
  } catch (err) {
    logger.error(`Get sneakers error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch sneakers' });
  }
});

// GET /api/sneakers/:id - get single sneaker (public)
router.get('/:id', [param('id').isInt()], (req, res) => {
  try {
    const db = getDb();
    const sneaker = db.prepare('SELECT * FROM sneakers WHERE id = ?').get(req.params.id);
    if (!sneaker) return res.status(404).json({ error: 'Sneaker not found' });
    res.json(sneaker);
  } catch (err) {
    logger.error(`Get sneaker error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch sneaker' });
  }
});

// POST /api/sneakers - create (admin only)
router.post('/', requireAdmin, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('model').trim().notEmpty().withMessage('Model is required'),
  body('price').isFloat({ min: 0.01 }).withMessage('Price must be a positive number'),
  body('size').isFloat({ min: 30, max: 55 }).withMessage('Size must be between 30 and 55'),
  body('color').trim().notEmpty().withMessage('Color is required'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, brand = 'Nike', model, price, size, color, stock, image_url, description } = req.body;
  try {
    const db = getDb();
    const result = db.prepare(`
      INSERT INTO sneakers (name, brand, model, price, size, color, stock, image_url, description, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, brand, model, price, size, color, stock, image_url || null, description || null, req.session.userId);

    logger.info(`Sneaker created: ${name} by user ${req.session.username}`, req.session.userId);
    const sneaker = db.prepare('SELECT * FROM sneakers WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(sneaker);
  } catch (err) {
    logger.error(`Create sneaker error: ${err.message}`);
    res.status(500).json({ error: 'Failed to create sneaker' });
  }
});

// PUT /api/sneakers/:id - update (admin only)
router.put('/:id', requireAdmin, [
  param('id').isInt(),
  body('name').optional().trim().notEmpty(),
  body('price').optional().isFloat({ min: 0.01 }),
  body('size').optional().isFloat({ min: 30, max: 55 }),
  body('stock').optional().isInt({ min: 0 }),
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const db = getDb();
  const existing = db.prepare('SELECT * FROM sneakers WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Sneaker not found' });

  const { name, brand, model, price, size, color, stock, image_url, description } = req.body;
  try {
    db.prepare(`
      UPDATE sneakers SET
        name = COALESCE(?, name),
        brand = COALESCE(?, brand),
        model = COALESCE(?, model),
        price = COALESCE(?, price),
        size = COALESCE(?, size),
        color = COALESCE(?, color),
        stock = COALESCE(?, stock),
        image_url = COALESCE(?, image_url),
        description = COALESCE(?, description),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(name, brand, model, price, size, color, stock, image_url, description, req.params.id);

    logger.info(`Sneaker updated: id=${req.params.id} by ${req.session.username}`, req.session.userId);
    const updated = db.prepare('SELECT * FROM sneakers WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    logger.error(`Update sneaker error: ${err.message}`);
    res.status(500).json({ error: 'Failed to update sneaker' });
  }
});

// DELETE /api/sneakers/:id - delete (admin only)
router.delete('/:id', requireAdmin, [param('id').isInt()], (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM sneakers WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Sneaker not found' });

  try {
    db.prepare('DELETE FROM sneakers WHERE id = ?').run(req.params.id);
    logger.info(`Sneaker deleted: id=${req.params.id} by ${req.session.username}`, req.session.userId);
    res.json({ message: 'Sneaker deleted' });
  } catch (err) {
    logger.error(`Delete sneaker error: ${err.message}`);
    res.status(500).json({ error: 'Failed to delete sneaker' });
  }
});

module.exports = router;
