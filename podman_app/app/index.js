const express = require('express');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
    host: process.env.POSTGRES_HOST,
    database: process.env.POSTGRES_DB,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    port: 5432,
});

async function connectWithRetry() {
    let retries = 5;
    while (retries) {
        try {
            await pool.query('SELECT 1');
            console.log('Підключення до БД успішне!');
            return;
        } catch (err) {
            console.log(`БД ще не готова, чекаємо 5 секунд... (Залишилось спроб: ${retries})`);
            retries -= 1;
            await new Promise(res => setTimeout(res, 5000));
        }
    }
    console.error('Не вдалося підключитися до бази даних. Вихід.');
    process.exit(1);
}

app.get('/users', async (req, res) => {
    try {
        const client = await pool.connect();
        const result = await client.query('SELECT id, username FROM users;');
        client.release();
        
        res.json(result.rows);
    
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Помилка при запиті до бази даних' });
    }
});

const startServer = async () => {
    await connectWithRetry();
    
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Сервер запущено на http://0.0.0.0:${PORT}`);
    });
};

startServer();