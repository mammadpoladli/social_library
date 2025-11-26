// backend/routes/users.js
const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { protect } = require('../middleware/auth'); // authenticateToken yerine protect

// Kullanıcı arama endpoint'i
router.get('/search', protect, async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length < 2) {
            return res.json({ users: [] });
        }

        const searchQuery = `%${q.trim()}%`;

        const result = await pool.query(
            `SELECT id, username, avatar_url, bio, created_at
             FROM users
             WHERE username ILIKE $1
             AND id != $2
             ORDER BY username
             LIMIT 20`,
            [searchQuery, req.userId] // req.user.userId yerine req.userId
        );

        res.json({ users: result.rows });
    } catch (error) {
        console.error('Kullanıcı arama hatası:', error);
        res.status(500).json({ error: 'Kullanıcı arama sırasında bir hata oluştu' });
    }
});

// Tüm kullanıcıları listeleme
router.get('/', protect, async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT id, username, avatar_url, bio, created_at
             FROM users
             WHERE id != $1
             ORDER BY username
             LIMIT $2 OFFSET $3`,
            [req.userId, limit, offset] // req.user.userId yerine req.userId
        );

        res.json({
            users: result.rows,
            page: parseInt(page),
            limit: parseInt(limit)
        });
    } catch (error) {
        console.error('Kullanıcı listesi hatası:', error);
        res.status(500).json({ error: 'Kullanıcılar listelenirken bir hata oluştu' });
    }
});

// Belirli bir kullanıcının detaylarını getirme
router.get('/:userId', protect, async (req, res) => {
    try {
        const { userId } = req.params;

        const result = await pool.query(
            `SELECT id, username, avatar_url, bio, created_at
             FROM users
             WHERE id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
        }

        res.json({ user: result.rows[0] });
    } catch (error) {
        console.error('Kullanıcı detay hatası:', error);
        res.status(500).json({ error: 'Kullanıcı bilgileri alınırken bir hata oluştu' });
    }
});

module.exports = router;