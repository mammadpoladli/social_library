const { Pool } = require('pg');
require('dotenv').config();


console.log("---- BAĞLANTI KONTROL ----");
console.log("Host:", process.env.DB_HOST);
console.log("User:", process.env.DB_USER);
console.log("Port:", process.env.DB_PORT);
console.log("DB Name:", process.env.DB_NAME);
console.log("Şifre Uzunluğu:", process.env.DB_PASSWORD ? process.env.DB_PASSWORD.length : "Yok");
console.log("Şifre '@' içeriyor mu?:", process.env.DB_PASSWORD.includes("@"));
console.log("Şifre '%40' içeriyor mu?:", process.env.DB_PASSWORD.includes("%40"));
console.log("--------------------------");

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    // 👇 AŞAĞIDAKİ KISMI EKLEMEN GEREKİYOR 👇
    ssl: {
        rejectUnauthorized: false
    }
});

pool.on('connect', () => {
    console.log('✅ PostgreSQL bağlantısı başarılı');
});

pool.on('error', (err) => {
    console.error('❌ PostgreSQL bağlantı hatası:', err);
    process.exit(-1);
});

module.exports = pool;