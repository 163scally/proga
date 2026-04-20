const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'store.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDb() {
  const database = getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sneakers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      brand TEXT NOT NULL DEFAULT 'Nike',
      model TEXT NOT NULL,
      price REAL NOT NULL,
      size REAL NOT NULL,
      color TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      image_url TEXT,
      description TEXT,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      sneaker_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      total_price REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (sneaker_id) REFERENCES sneakers(id)
    );

    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level TEXT NOT NULL,
      message TEXT NOT NULL,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed default admin
  const adminExists = database.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  if (!adminExists) {
    const bcrypt = require('bcryptjs');
    const hash = bcrypt.hashSync('admin123', 10);
    database.prepare(`
      INSERT INTO users (username, email, password_hash, role)
      VALUES (?, ?, ?, ?)
    `).run('admin', 'admin@nike-store.com', hash, 'admin');
  }

  // Seed sample sneakers
  const sneakerCount = database.prepare('SELECT COUNT(*) as c FROM sneakers').get();
  if (sneakerCount.c === 0) {
    const insert = database.prepare(`
      INSERT INTO sneakers (name, brand, model, price, size, color, stock, image_url, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const seedData = [
      ['Air Force 1 Low White', 'Nike', 'Air Force 1', 109.99, 42, 'White', 15,
        'https://media.gq.com/photos/5e4c2c5440e46c00081a1de5/16:9/w_1920,c_limit/3x2.jpg',
        'The classic Nike Air Force 1 in clean white leather. A timeless silhouette since 1982.'],
      ['Dunk Low Mint', 'Nike', 'Dunk Low', 119.99, 41, 'Mint/White', 8,
        'https://preview.redd.it/cop-or-drop-nike-dunk-low-next-nature-mint-worth-132-v0-dabzzmgk04ta1.png?auto=webp&s=8bcec1a4f8997a6a127840d2214eef7dd9668f69',
        'Nike Dunk Low Next Nature in fresh mint. Sustainable materials meet iconic hoops style.'],
      ['Air Jordan 1 University Blue', 'Nike', 'Air Jordan 1', 179.99, 43, 'University Blue', 5,
        'https://image-cdn.hypb.st/https%3A%2F%2Fhypebeast.com%2Fimage%2F2021%2F02%2Fair-jordan-1-university-blue-555088-134-release-date-1.jpg?q=90&w=1400&cbr=1&fit=max',
        'The Air Jordan 1 High in University Blue. A grail-level colorway inspired by the original 1985 design.'],
      ['Air Max 90 Black', 'Nike', 'Air Max 90', 129.99, 44, 'Black/White', 20,
        'https://static.nike.com/a/images/t_PDP_1280_v1/f_auto,q_auto:eco/i1-665455a5-45de-40fb-945f-c1852b82400d/air-max-90-shoes-kRsBnD.png',
        'The Nike Air Max 90 stays true to its OG running roots with the iconic Waffle outsole.'],
      ['React Infinity Run 3', 'Nike', 'React Infinity', 159.99, 40, 'Blue/Silver', 12,
        'https://static.nike.com/a/images/t_PDP_1280_v1/f_auto,q_auto:eco/i1-7e4c3a70-a5c1-4975-b9a1-d1ab6bb68685/react-infinity-run-flyknit-3-road-running-shoes-pVkKWg.png',
        'Designed to help reduce injury and keep you running. Soft, cushioned feel with React foam.'],
    ];
    for (const row of seedData) insert.run(...row);
  }

  console.log('[INFO] Database initialized');
  return database;
}

module.exports = { getDb, initDb };
