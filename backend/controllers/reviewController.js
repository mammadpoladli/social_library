const pool = require('../config/database');
const { createNotification } = require('./notificationController');

exports.createReview = async (req, res) => {
    try {
        const userId = req.userId;
        const { content_id, review_text, parent_id } = req.body;

        if (!content_id || !review_text) {
            return res.status(400).json({ error: 'İçerik ID ve yorum metni gerekli' });
        }

        if (review_text.trim().length < 1) {
            return res.status(400).json({ error: 'Yorum boş olamaz' });
        }

        const contentCheck = await pool.query(
            'SELECT id FROM contents WHERE id = $1',
            [content_id]
        );

        if (contentCheck.rows.length === 0) {
            return res.status(404).json({ error: 'İçerik bulunamadı' });
        }


        let finalParentId = null;
        if (parent_id) {
            const parentCheck = await pool.query('SELECT id FROM reviews WHERE id = $1', [parent_id]);
            if (parentCheck.rows.length > 0) {
                finalParentId = parent_id;
            }
        }

        const result = await pool.query(
            `INSERT INTO reviews (user_id, content_id, review_text, parent_id)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [userId, content_id, review_text.trim(), finalParentId]
        );

        const userResult = await pool.query(
            'SELECT id, username, avatar_url FROM users WHERE id = $1',
            [userId]
        );


        if (finalParentId) {
            const parentReview = await pool.query('SELECT user_id FROM reviews WHERE id = $1', [finalParentId]);
            if (parentReview.rows.length > 0) {
                const parentOwnerId = parentReview.rows[0].user_id;
                if (parentOwnerId !== userId) {
                    await createNotification(
                        parentOwnerId,
                        userId,
                        'reply',
                        result.rows[0].id,
                        'review'
                    );
                }
            }
        }

        const review = {
            ...result.rows[0],
            user: userResult.rows[0]
        };

        res.status(201).json({
            success: true,
            message: 'Yorum eklendi',
            review: review
        });
    } catch (error) {
        console.error('Yorum oluşturma hatası:', error);
        res.status(500).json({ error: 'Yorum eklenirken bir hata oluştu', details: error.message });
    }
};

exports.getContentReviews = async (req, res) => {
    try {
        const { contentId } = req.params;
        const currentUserId = req.userId || 0;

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

        const reviewsResult = await pool.query(
            `SELECT 
                r.*, 
                u.id as user_id, 
                u.username, 
                u.avatar_url,
                (SELECT COUNT(*) FROM activity_likes WHERE activity_type = 'review' AND activity_id = r.id) as like_count,
                EXISTS(SELECT 1 FROM activity_likes WHERE activity_type = 'review' AND activity_id = r.id AND user_id = $1) as is_liked
             FROM reviews r
             JOIN users u ON r.user_id = u.id
             WHERE r.content_id = $2
             ORDER BY r.created_at DESC
             LIMIT $3 OFFSET $4`,
            [currentUserId, contentId, limit, offset]
        );

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM reviews WHERE content_id = $1',
            [contentId]
        );

        res.json({
            success: true,
            content: {
                id: contentCheck.rows[0].id,
                title: contentCheck.rows[0].title
            },
            reviews: reviewsResult.rows,
            pagination: {
                page: page,
                limit: limit,
                total: parseInt(countResult.rows[0].total),
                total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
            }
        });
    } catch (error) {
        console.error('Yorum getirme hatası:', error);
        res.status(500).json({ error: 'Yorumlar alınırken bir hata oluştu', details: error.message });
    }
};

exports.updateReview = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;
        const { review_text } = req.body;

        if (!review_text) {
            return res.status(400).json({ error: 'Yorum metni gerekli' });
        }

        if (review_text.trim().length < 1) {
            return res.status(400).json({ error: 'Yorum boş olamaz' });
        }

        const reviewCheck = await pool.query(
            'SELECT * FROM reviews WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (reviewCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Yorum bulunamadı veya yetkiniz yok' });
        }

        const result = await pool.query(
            `UPDATE reviews 
             SET review_text = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [review_text.trim(), id]
        );

        const userResult = await pool.query(
            'SELECT id, username, avatar_url FROM users WHERE id = $1',
            [userId]
        );

        const review = {
            ...result.rows[0],
            user: userResult.rows[0]
        };

        res.json({
            success: true,
            message: 'Yorum güncellendi',
            review: review
        });
    } catch (error) {
        console.error('Yorum güncelleme hatası:', error);
        res.status(500).json({ error: 'Yorum güncellenirken bir hata oluştu', details: error.message });
    }
};

exports.deleteReview = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;

        const reviewCheck = await pool.query(
            'SELECT * FROM reviews WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (reviewCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Yorum bulunamadı veya yetkiniz yok' });
        }

        await pool.query(
            'DELETE FROM reviews WHERE id = $1',
            [id]
        );

        res.json({
            success: true,
            message: 'Yorum silindi'
        });
    } catch (error) {
        console.error('Yorum silme hatası:', error);
        res.status(500).json({ error: 'Yorum silinirken bir hata oluştu', details: error.message });
    }
};

exports.getUserReviews = async (req, res) => {
    try {
        const userId = req.userId;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT r.*, c.id as content_id, c.title, c.type, c.poster_url, c.year
             FROM reviews r
             JOIN contents c ON r.content_id = c.id
             WHERE r.user_id = $1
             ORDER BY r.updated_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM reviews WHERE user_id = $1',
            [userId]
        );

        res.json({
            success: true,
            reviews: result.rows,
            pagination: {
                page: page,
                limit: limit,
                total: parseInt(countResult.rows[0].total),
                total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
            }
        });
    } catch (error) {
        console.error('Kullanıcı yorumları getirme hatası:', error);
        res.status(500).json({ error: 'Yorumlar alınırken bir hata oluştu', details: error.message });
    }
};