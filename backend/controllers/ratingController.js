const pool = require('../config/database');

exports.createOrUpdateRating = async (req, res) => {
    try {
        const userId = req.userId;
        const { content_id, rating } = req.body;

        if (!content_id || !rating) {
            return res.status(400).json({ error: 'İçerik ID ve puan gerekli' });
        }

        if (rating < 1 || rating > 10) {
            return res.status(400).json({ error: 'Puan 1-10 arası olmalı' });
        }

        const contentCheck = await pool.query(
            'SELECT id FROM contents WHERE id = $1',
            [content_id]
        );

        if (contentCheck.rows.length === 0) {
            return res.status(404).json({ error: 'İçerik bulunamadı' });
        }

        const existingRating = await pool.query(
            'SELECT * FROM ratings WHERE user_id = $1 AND content_id = $2',
            [userId, content_id]
        );

        if (existingRating.rows.length > 0) {
            const result = await pool.query(
                `UPDATE ratings 
                 SET rating = $1, updated_at = CURRENT_TIMESTAMP
                 WHERE user_id = $2 AND content_id = $3
                 RETURNING *`,
                [rating, userId, content_id]
            );

            return res.json({
                success: true,
                message: 'Puan güncellendi',
                rating: result.rows[0]
            });
        } else {
            const result = await pool.query(
                `INSERT INTO ratings (user_id, content_id, rating)
                 VALUES ($1, $2, $3)
                 RETURNING *`,
                [userId, content_id, rating]
            );

            return res.status(201).json({
                success: true,
                message: 'Puan eklendi',
                rating: result.rows[0]
            });
        }
    } catch (error) {
        console.error('Puan oluşturma/güncelleme hatası:', error);
        res.status(500).json({ error: 'Puan işlemi sırasında bir hata oluştu', details: error.message });
    }
};

exports.getContentRatings = async (req, res) => {
    try {
        const { contentId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        const contentCheck = await pool.query(
            'SELECT id, title FROM contents WHERE id = $1',
            [contentId]
        );

        if (contentCheck.rows.length === 0) {
            return res.status(404).json({ error: 'İçerik bulunamadı' });
        }

        const ratingsResult = await pool.query(
            `SELECT r.*, u.id as user_id, u.username, u.avatar_url
             FROM ratings r
             JOIN users u ON r.user_id = u.id
             WHERE r.content_id = $1
             ORDER BY r.created_at DESC
             LIMIT $2 OFFSET $3`,
            [contentId, limit, offset]
        );

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM ratings WHERE content_id = $1',
            [contentId]
        );

        const avgResult = await pool.query(
            'SELECT AVG(rating) as average FROM ratings WHERE content_id = $1',
            [contentId]
        );

        const averageRating = avgResult.rows[0].average 
            ? parseFloat(avgResult.rows[0].average).toFixed(1) 
            : null;

        res.json({
            success: true,
            content: {
                id: contentCheck.rows[0].id,
                title: contentCheck.rows[0].title
            },
            ratings: ratingsResult.rows,
            pagination: {
                page: page,
                limit: limit,
                total: parseInt(countResult.rows[0].total),
                total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
            },
            average_rating: averageRating
        });
    } catch (error) {
        console.error('Puan getirme hatası:', error);
        res.status(500).json({ error: 'Puanlar alınırken bir hata oluştu', details: error.message });
    }
};

exports.getUserRating = async (req, res) => {
    try {
        const userId = req.userId;
        const { contentId } = req.params;

        const result = await pool.query(
            'SELECT * FROM ratings WHERE user_id = $1 AND content_id = $2',
            [userId, contentId]
        );

        if (result.rows.length === 0) {
            return res.json({
                success: true,
                rating: null,
                message: 'Bu içeriğe henüz puan vermediniz'
            });
        }

        res.json({
            success: true,
            rating: result.rows[0]
        });
    } catch (error) {
        console.error('Kullanıcı puanı getirme hatası:', error);
        res.status(500).json({ error: 'Puan alınırken bir hata oluştu', details: error.message });
    }
};

exports.deleteRating = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;

        const ratingCheck = await pool.query(
            'SELECT * FROM ratings WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (ratingCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Puan bulunamadı veya yetkiniz yok' });
        }

        await pool.query(
            'DELETE FROM ratings WHERE id = $1',
            [id]
        );

        res.json({
            success: true,
            message: 'Puan silindi'
        });
    } catch (error) {
        console.error('Puan silme hatası:', error);
        res.status(500).json({ error: 'Puan silinirken bir hata oluştu', details: error.message });
    }
};

exports.getUserRatings = async (req, res) => {
    try {
        const userId = req.userId;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT r.*, c.id as content_id, c.title, c.type, c.poster_url, c.year
             FROM ratings r
             JOIN contents c ON r.content_id = c.id
             WHERE r.user_id = $1
             ORDER BY r.updated_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM ratings WHERE user_id = $1',
            [userId]
        );

        res.json({
            success: true,
            ratings: result.rows,
            pagination: {
                page: page,
                limit: limit,
                total: parseInt(countResult.rows[0].total),
                total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
            }
        });
    } catch (error) {
        console.error('Kullanıcı puanları getirme hatası:', error);
        res.status(500).json({ error: 'Puanlar alınırken bir hata oluştu', details: error.message });
    }
};

