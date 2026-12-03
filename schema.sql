-- Схема базы данных интернет-магазина игр
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS games (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  genre       VARCHAR(50) NOT NULL,
  price       NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  description TEXT NOT NULL DEFAULT '',
  image       VARCHAR(10) NOT NULL DEFAULT '🎮'
);

CREATE TABLE IF NOT EXISTS cart_items (
  id      SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  UNIQUE (user_id, game_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total      NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id       SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  game_id  INTEGER NOT NULL REFERENCES games(id),
  title    VARCHAR(200) NOT NULL,
  price    NUMERIC(10, 2) NOT NULL
);

-- Начальный каталог игр (вставляется только если таблица пуста)
INSERT INTO games (title, genre, price, description, image)
SELECT * FROM (VALUES
  ('Cyber Odyssey 2077',  'RPG',         1999.00, 'Открытый мир неонового мегаполиса будущего.', '🌆'),
  ('Stellar Siege',       'Стратегия',   1499.00, 'Командуй флотом в галактической войне.',      '🚀'),
  ('Shadow of the Hollow','Хоррор',       999.00, 'Выживи в заброшенном городе, где слышны шаги.','👻'),
  ('Turbo Drift Kings',   'Гонки',       1299.00, 'Нелегальные гонки ночного Токио.',            '🏎️'),
  ('Pixel Farm Life',     'Инди',         499.00, 'Уютная ферма: выращивай, строй, дружи.',      '🌾'),
  ('Blade of Eternity',   'RPG',         2499.00, 'Тёмное фэнтези о проклятом клинке.',          '⚔️'),
  ('Zone Zero',           'Шутер',       1799.00, 'Тактический шутер в аномальной зоне.',        '🔫'),
  ('Mystic Isles',        'Приключения',  899.00, 'Плавай между островами и разгадывай тайны.',  '🏝️'),
  ('Mecha League',        'Спорт',       1099.00, 'Футбол на гигантских роботах.',               '🤖'),
  ('Dungeon Delvers',     'Инди',         699.00, 'Рогалик о храбрых искателях подземелий.',     '🗝️'),
  ('Neon Nights Racing',  'Гонки',        899.00, 'Ретровейв-гонки под синтвейв.',               '🌃'),
  ('Castle Architect',    'Стратегия',   1199.00, 'Построй неприступный замок и удержи его.',    '🏰')
) AS v (title, genre, price, description, image)
WHERE NOT EXISTS (SELECT 1 FROM games);
