# GameStore — интернет-магазин игр

Fullstack-приложение: React (один `index.html`), Node.js + Express, PostgreSQL, JWT.

## Запуск

```bash
npm install
cp .env.example .env          # заполните свои значения
psql -U postgres -c "CREATE DATABASE gamestore;"
psql -U postgres -d gamestore -f schema.sql
npm start                     # http://localhost:3000
```

## API

Базовый URL: `/api`. Защищённые маршруты требуют заголовок `Authorization: Bearer <token>`.
Ответы — JSON. Ошибки: `{ "error": "текст" }` со статусами 400/401/404/409/500.

### Аутентификация

| Метод | Путь | Тело запроса | Ответ |
|---|---|---|---|
| POST | `/api/register` | `{ name, email, password }` | `201 { token, user }` |
| POST | `/api/login` | `{ email, password }` | `200 { token, user }` |

### Каталог (публичный)

| Метод | Путь | Параметры | Ответ |
|---|---|---|---|
| GET | `/api/games` | `?search=текст&genre=Жанр` | `200 [ { id, title, genre, price, description, image } ]` |

### Личный кабинет (JWT)

| Метод | Путь | Тело запроса | Ответ |
|---|---|---|---|
| GET | `/api/profile` | — | `200 { id, name, email, created_at }` |
| PUT | `/api/profile` | `{ name?, password? }` | `200 { id, name, email, created_at }` |

### Корзина (JWT)

| Метод | Путь | Тело запроса | Ответ |
|---|---|---|---|
| GET | `/api/cart` | — | `200 [ { id, title, genre, price, image } ]` |
| POST | `/api/cart` | `{ gameId }` | `201 { ok: true }` |
| DELETE | `/api/cart/:gameId` | — | `200 { ok: true }` |

### Заказы (JWT)

| Метод | Путь | Описание | Ответ |
|---|---|---|---|
| POST | `/api/orders` | Создаёт заказ из корзины (транзакция), корзина очищается | `201 { id, total, created_at }` |
| GET | `/api/orders` | История заказов с позициями | `200 [ { id, total, created_at, items: [ { title, price } ] } ]` |

## Безопасность

- Пароли: scrypt-хеш с солью (`crypto`, модуль Node.js), сравнение через `timingSafeEqual`.
- JWT: подпись `HS256`, срок жизни 7 дней, секрет в `.env`.
- SQL-инъекции: только параметризованные запросы (`$1, $2, ...`).
- Защитные заголовки: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`.
- Отдаётся только `index.html` — служебные файлы (`.env`, код сервера) недоступны по HTTP.
