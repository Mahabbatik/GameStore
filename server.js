require('dotenv').config();
const express = require('express');
const path = require('path');
const routes = require('./routes');
const pool = require('./db');

const app = express();
app.use(express.json());

// Базовые защитные HTTP-заголовки
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// API
app.use('/api', routes);

// Единая точка фронтенда (статика каталога не раздаётся, чтобы не отдать служебные файлы)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Обработчик ошибок API
app.use('/api', (err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`GameStore: http://localhost:${PORT}`);
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL: подключение успешно');
  } catch {
    console.warn('ВНИМАНИЕ: нет подключения к PostgreSQL — регистрация и вход работать не будут.');
    console.warn('Установите PostgreSQL, создайте базу gamestore (schema.sql) и файл .env.');
  }
});
