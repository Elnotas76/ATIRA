const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = process.env.SESSION_SECRET || 'atira-secret-cambia-esto';

// Database
const db = new Database('./atira.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    display_name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS notas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT,
    author TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS compra (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    done INTEGER DEFAULT 0,
    author TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS eventos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    author TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS mensajes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    author TEXT NOT NULL,
    display_name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS recuerdos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT,
    emoji TEXT,
    author TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  store: new SQLiteStore({ db: 'sessions.db' }),
  secret: SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 }
}));

// Auth middleware
const requireAuth = (req, res, next) => {
  if (!req.session.user) return res.status(401).json({ error: 'No autenticado' });
  next();
};

// AUTH ROUTES
app.post('/api/register', (req, res) => {
  const { username, password, display_name } = req.body;
  if (!username || !password || !display_name)
    return res.status(400).json({ error: 'Faltan datos' });
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count >= 2)
    return res.status(403).json({ error: 'Ya hay 2 usuarios registrados' });
  try {
    const hash = bcrypt.hashSync(password, 10);
    db.prepare('INSERT INTO users (username, password, display_name) VALUES (?, ?, ?)').run(username, hash, display_name);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: 'Ese usuario ya existe' });
  }
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !bcrypt.compareSync(password, user.password))
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
  req.session.user = { id: user.id, username: user.username, display_name: user.display_name };
  res.json({ ok: true, display_name: user.display_name });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json(req.session.user);
});

app.get('/api/users-count', (req, res) => {
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  res.json({ count });
});

// NOTAS
app.get('/api/notas', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM notas ORDER BY created_at DESC').all());
});
app.post('/api/notas', requireAuth, (req, res) => {
  const { title, body } = req.body;
  if (!title) return res.status(400).json({ error: 'Falta el título' });
  const r = db.prepare('INSERT INTO notas (title, body, author) VALUES (?, ?, ?)').run(title, body || '', req.session.user.display_name);
  res.json(db.prepare('SELECT * FROM notas WHERE id = ?').get(r.lastInsertRowid));
});
app.delete('/api/notas/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM notas WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// COMPRA
app.get('/api/compra', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM compra ORDER BY done ASC, created_at DESC').all());
});
app.post('/api/compra', requireAuth, (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Falta el texto' });
  const r = db.prepare('INSERT INTO compra (text, author) VALUES (?, ?)').run(text, req.session.user.display_name);
  res.json(db.prepare('SELECT * FROM compra WHERE id = ?').get(r.lastInsertRowid));
});
app.patch('/api/compra/:id', requireAuth, (req, res) => {
  db.prepare('UPDATE compra SET done = ? WHERE id = ?').run(req.body.done ? 1 : 0, req.params.id);
  res.json({ ok: true });
});
app.delete('/api/compra/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM compra WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// EVENTOS
app.get('/api/eventos', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM eventos ORDER BY date ASC').all());
});
app.post('/api/eventos', requireAuth, (req, res) => {
  const { title, date } = req.body;
  if (!title || !date) return res.status(400).json({ error: 'Faltan datos' });
  const r = db.prepare('INSERT INTO eventos (title, date, author) VALUES (?, ?, ?)').run(title, date, req.session.user.display_name);
  res.json(db.prepare('SELECT * FROM eventos WHERE id = ?').get(r.lastInsertRowid));
});
app.delete('/api/eventos/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM eventos WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// MENSAJES
app.get('/api/mensajes', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM mensajes ORDER BY created_at ASC').all());
});
app.post('/api/mensajes', requireAuth, (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Falta el texto' });
  const r = db.prepare('INSERT INTO mensajes (text, author, display_name) VALUES (?, ?, ?)').run(text, req.session.user.username, req.session.user.display_name);
  res.json(db.prepare('SELECT * FROM mensajes WHERE id = ?').get(r.lastInsertRowid));
});

// RECUERDOS
app.get('/api/recuerdos', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM recuerdos ORDER BY created_at DESC').all());
});
app.post('/api/recuerdos', requireAuth, (req, res) => {
  const { title, date, emoji } = req.body;
  if (!title) return res.status(400).json({ error: 'Falta el título' });
  const r = db.prepare('INSERT INTO recuerdos (title, date, emoji, author) VALUES (?, ?, ?, ?)').run(title, date || '', emoji || '⭐', req.session.user.display_name);
  res.json(db.prepare('SELECT * FROM recuerdos WHERE id = ?').get(r.lastInsertRowid));
});
app.delete('/api/recuerdos/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM recuerdos WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Serve app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`ATIRA corriendo en puerto ${PORT}`));
