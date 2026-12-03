const express = require('express');
const pool = require('./db');
const { register, login, authMiddleware, hashPassword } = require('./auth');

const router = express.Router();

// Обёртка: передаёт ошибки async-обработчиков в общий обработчик ошибок
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// ---------- Аутентификация ----------
router.post('/register', wrap(register));
router.post('/login', wrap(login));

// ---------- Каталог игр (публичный) ----------
router.get('/games', wrap(async (req, res) => {
  const { search, genre } = req.query;
  const conditions = [];
  const params = [];
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length})`);
  }
  if (genre) {
    params.push(genre);
    conditions.push(`genre = $${params.length}`);
  }
  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const result = await pool.query(
    `SELECT id, title, genre, price, description, image FROM games ${where} ORDER BY id`,
    params
  );
  res.json(result.rows);
}));

// ---------- Личный кабинет: профиль ----------
router.get('/profile', authMiddleware, wrap(async (req, res) => {
  const result = await pool.query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: 'Пользователь не найден' });
  res.json(result.rows[0]);
}));

router.put('/profile', authMiddleware, wrap(async (req, res) => {
  const { name, password } = req.body || {};
  const fields = [];
  const params = [];
  if (name) {
    params.push(String(name).trim());
    fields.push(`name = $${params.length}`);
  }
  if (password) {
    if (password.length < 6) {
      return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });
    }
    params.push(hashPassword(password));
    fields.push(`password_hash = $${params.length}`);
  }
  if (!fields.length) return res.status(400).json({ error: 'Нечего обновлять' });
  params.push(req.user.id);
  const result = await pool.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${params.length} RETURNING id, name, email, created_at`,
    params
  );
  res.json(result.rows[0]);
}));

// ---------- Корзина ----------
router.get('/cart', authMiddleware, wrap(async (req, res) => {
  const result = await pool.query(
    `SELECT g.id, g.title, g.genre, g.price, g.image
     FROM cart_items c JOIN games g ON g.id = c.game_id
     WHERE c.user_id = $1 ORDER BY c.id`,
    [req.user.id]
  );
  res.json(result.rows);
}));

router.post('/cart', authMiddleware, wrap(async (req, res) => {
  const { gameId } = req.body || {};
  if (!gameId) return res.status(400).json({ error: 'Укажите gameId' });
  const game = await pool.query('SELECT id FROM games WHERE id = $1', [gameId]);
  if (!game.rows.length) return res.status(404).json({ error: 'Игра не найдена' });
  await pool.query(
    'INSERT INTO cart_items (user_id, game_id) VALUES ($1, $2) ON CONFLICT (user_id, game_id) DO NOTHING',
    [req.user.id, gameId]
  );
  res.status(201).json({ ok: true });
}));

router.delete('/cart/:gameId', authMiddleware, wrap(async (req, res) => {
  await pool.query('DELETE FROM cart_items WHERE user_id = $1 AND game_id = $2', [req.user.id, req.params.gameId]);
  res.json({ ok: true });
}));

// ---------- Заказы ----------
router.post('/orders', authMiddleware, wrap(async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const cart = await client.query(
      `SELECT g.id, g.title, g.price
       FROM cart_items c JOIN games g ON g.id = c.game_id
       WHERE c.user_id = $1 FOR UPDATE`,
      [req.user.id]
    );
    if (!cart.rows.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Корзина пуста' });
    }
    const total = cart.rows.reduce((sum, item) => sum + Number(item.price), 0);
    const order = await client.query(
      'INSERT INTO orders (user_id, total) VALUES ($1, $2) RETURNING id, total, created_at',
      [req.user.id, total]
    );
    for (const item of cart.rows) {
      await client.query(
        'INSERT INTO order_items (order_id, game_id, title, price) VALUES ($1, $2, $3, $4)',
        [order.rows[0].id, item.id, item.title, item.price]
      );
    }
    await client.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
    await client.query('COMMIT');
    res.status(201).json(order.rows[0]);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

router.get('/orders', authMiddleware, wrap(async (req, res) => {
  const result = await pool.query(
    `SELECT o.id, o.total, o.created_at,
            COALESCE(json_agg(json_build_object('title', i.title, 'price', i.price))
                     FILTER (WHERE i.id IS NOT NULL), '[]') AS items
     FROM orders o LEFT JOIN order_items i ON i.order_id = o.id
     WHERE o.user_id = $1
     GROUP BY o.id ORDER BY o.id DESC`,
    [req.user.id]
  );
  res.json(result.rows);
}));

module.exports = router;
