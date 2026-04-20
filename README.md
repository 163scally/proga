# Sandali – Nike Sneaker Store MVP

A full-stack web application for browsing and purchasing Nike sneakers, built with Node.js, Express, SQLite, and Bootstrap.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5, Vanilla JS |
| Backend | Node.js, Express.js |
| Database | SQLite (via `better-sqlite3`) |
| Auth | Express-session + bcryptjs |
| Validation | express-validator |
| Logging | Morgan (HTTP) + custom SQLite logger |

---

## Project Structure

```
nike-store/
├── server.js              # Entry point
├── package.json
├── db/
│   └── database.js        # DB init, schema, seed data
├── routes/
│   ├── auth.js            # Register, login, logout, /me
│   ├── sneakers.js        # CRUD for sneakers
│   └── orders.js          # Orders + logs
├── middleware/
│   ├── auth.js            # requireAuth, requireAdmin guards
│   └── logger.js          # INFO/ERROR/WARN logger
└── public/
    ├── index.html          # Store homepage
    ├── login.html          # Login page
    ├── register.html       # Register page
    ├── dashboard.html      # User's orders
    └── admin.html          # Admin CRUD panel
```

---

## Setup & Run

### Prerequisites
- Node.js v18+
- npm

### Install & Start

```bash
cd nike-store
npm install
node server.js
```

App runs at: **http://localhost:3000**

---

## Default Credentials

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |

Regular users can register via `/register`.

---

## Features

### User Flow (End-to-End)
1. Browse sneakers on the homepage (no login needed)
2. Filter by model, price range, and EU size
3. Register / Log in
4. Click a sneaker → view details → place order
5. View order history at `/dashboard`

### Admin Panel (`/admin`)
- **Create** new sneakers with full details
- **Read** all sneakers and orders in tables
- **Update** sneaker details via edit form
- **Delete** sneakers (with confirmation)
- View system **logs** (INFO, WARN, ERROR)

### Auth & Security
- Passwords hashed with bcrypt (salt rounds: 10)
- Session-based authentication
- Role-based access (`user` / `admin`)
- Admin-only API routes protected by middleware
- Input validation on all POST/PUT endpoints

### Data Validation
- Server-side: `express-validator` on all endpoints
- Client-side: JS form validation before submission
- Error messages returned in structured JSON

---

## API Endpoints

### Auth
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login |
| POST | `/api/auth/logout` | Public | Logout |
| GET | `/api/auth/me` | Public | Current session |

### Sneakers
| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/api/sneakers` | Public | List all (with filters) |
| GET | `/api/sneakers/:id` | Public | Get one |
| POST | `/api/sneakers` | Admin | Create |
| PUT | `/api/sneakers/:id` | Admin | Update |
| DELETE | `/api/sneakers/:id` | Admin | Delete |

### Orders
| Method | Path | Access | Description |
|---|---|---|---|
| POST | `/api/orders` | Auth | Place order |
| GET | `/api/orders/my` | Auth | My orders |
| GET | `/api/orders` | Admin | All orders |
| GET | `/api/orders/logs` | Admin | System logs |

---

## Database Tables

- **users** – id, username, email, password_hash, role, created_at
- **sneakers** – id, name, brand, model, price, size, color, stock, image_url, description, created_by, timestamps
- **orders** – id, user_id, sneaker_id, quantity, total_price, status, created_at
- **logs** – id, level, message, user_id, created_at

---

## Testing Scenarios

### Scenario 1: User Registration & Purchase
1. Go to `/register`, create account `testuser / pass123`
2. You're redirected to the homepage
3. Click any sneaker → "View & Buy"
4. In the modal, set quantity → click "Add to Cart"
5. Toast notification confirms order
6. Go to `/dashboard` → your order appears

### Scenario 2: Admin CRUD
1. Log in as `admin / admin123`
2. Go to `/admin`
3. Click "Add New" tab → fill form → "Save Sneaker" → appears in table
4. Click "Edit" on a sneaker → form fills → change price → "Save"
5. Click "Delete" → confirm → row removed
6. Click "Logs" tab → see system activity
