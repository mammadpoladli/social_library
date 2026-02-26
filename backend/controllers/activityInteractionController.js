const pool = require('../config/database');

const { createNotification } = require('./notificationController');

exports.toggleLike = async (req, res) => {
    try {
        const userId = req.userId;
        const { activity_type, activity_id } = req.body;

        if (!activity_type || !activity_id) {
            return res.status(400).json({ error: 'Aktivite tipi ve ID gerekli' });
        }

        if (!['rating', 'review'].includes(activity_type)) {
            return res.status(400).json({ error: 'Geçersiz aktivite tipi. "rating" veya "review" olmalı' });
        }

        let activityExists = false;
        if (activity_type === 'rating') {
            const ratingCheck = await pool.query('SELECT id FROM ratings WHERE id = $1', [activity_id]);
            activityExists = ratingCheck.rows.length > 0;
        } else if (activity_type === 'review') {
            const reviewCheck = await pool.query('SELECT id FROM reviews WHERE id = $1', [activity_id]);
            activityExists = reviewCheck.rows.length > 0;
        }

        if (!activityExists) {
            return res.status(404).json({ error: 'Aktivite bulunamadı' });
        }

        const existingLike = await pool.query(
            'SELECT * FROM activity_likes WHERE user_id = $1 AND activity_type = $2 AND activity_id = $3',
            [userId, activity_type, activity_id]
        );

        if (existingLike.rows.length > 0) {
            await pool.query(
                'DELETE FROM activity_likes WHERE user_id = $1 AND activity_type = $2 AND activity_id = $3',
                [userId, activity_type, activity_id]
            );

            const countResult = await pool.query(
                'SELECT COUNT(*) as total FROM activity_likes WHERE activity_type = $1 AND activity_id = $2',
                [activity_type, activity_id]
            );

            return res.json({
                success: true,
                message: 'Beğeni kaldırıldı',
                is_liked: false,
                like_count: parseInt(countResult.rows[0].total)
            });
        } else {
            await pool.query(
                `INSERT INTO activity_likes (user_id, activity_type, activity_id)
                 VALUES ($1, $2, $3)`,
                [userId, activity_type, activity_id]
            );

            const countResult = await pool.query(
                'SELECT COUNT(*) as total FROM activity_likes WHERE activity_type = $1 AND activity_id = $2',
                [activity_type, activity_id]
            );


            let ownerQuery = activity_type === 'rating'
                ? 'SELECT user_id FROM ratings WHERE id = $1'
                : 'SELECT user_id FROM reviews WHERE id = $1';

            const ownerRes = await pool.query(ownerQuery, [activity_id]);

            if (ownerRes.rows.length > 0) {
                const ownerId = ownerRes.rows[0].user_id;

                if (ownerId !== userId) {
                    await createNotification(
                        ownerId,
                        userId,
                        'like',
                        activity_id,
                        activity_type
                    );
                }
            }

            return res.json({
                success: true,
                message: 'Beğeni eklendi',
                is_liked: true,
                like_count: parseInt(countResult.rows[0].total)
            });
        }
    } catch (error) {
        console.error('Beğeni işlemi hatası:', error);
        res.status(500).json({ error: 'Beğeni işlemi sırasında bir hata oluştu', details: error.message });
    }
};

exports.addComment = async (req, res) => {
    try {
        const userId = req.userId;
        const { activity_type, activity_id, comment_text, parent_id } = req.body;

        if (!activity_type || !activity_id || !comment_text) {
            return res.status(400).json({ error: 'Aktivite tipi, ID ve yorum metni gerekli' });
        }

        if (!['rating', 'review'].includes(activity_type)) {
            return res.status(400).json({ error: 'Geçersiz aktivite tipi. "rating" veya "review" olmalı' });
        }

        if (comment_text.trim().length < 1) {
            return res.status(400).json({ error: 'Yorum metni boş olamaz' });
        }

        let activityExists = false;
        if (activity_type === 'rating') {
            const ratingCheck = await pool.query('SELECT id FROM ratings WHERE id = $1', [activity_id]);
            activityExists = ratingCheck.rows.length > 0;
        } else if (activity_type === 'review') {
            const reviewCheck = await pool.query('SELECT id FROM reviews WHERE id = $1', [activity_id]);
            activityExists = reviewCheck.rows.length > 0;
        }

        if (!activityExists) {
            return res.status(404).json({ error: 'Aktivite bulunamadı' });
        }


        let finalParentId = null;
        if (parent_id) {
            const parentCheck = await pool.query('SELECT id FROM activity_comments WHERE id = $1', [parent_id]);
            if (parentCheck.rows.length > 0) {
                finalParentId = parent_id;
            }
        }

        const result = await pool.query(
            `INSERT INTO activity_comments (user_id, activity_type, activity_id, comment_text, parent_id)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [userId, activity_type, activity_id, comment_text.trim(), finalParentId]
        );

        const userResult = await pool.query(
            'SELECT id, username, avatar_url FROM users WHERE id = $1',
            [userId]
        );



        if (finalParentId) {
            const parentCommentRes = await pool.query('SELECT user_id FROM activity_comments WHERE id = $1', [finalParentId]);
            if (parentCommentRes.rows.length > 0) {
                const parentUserId = parentCommentRes.rows[0].user_id;
                if (parentUserId !== userId) {
                    await createNotification(
                        parentUserId,
                        userId,
                        'reply',
                        result.rows[0].id,
                        'comment'
                    );
                }
            }
        }

        else {
            let ownerQuery = activity_type === 'rating'
                ? 'SELECT user_id FROM ratings WHERE id = $1'
                : 'SELECT user_id FROM reviews WHERE id = $1';

            const ownerRes = await pool.query(ownerQuery, [activity_id]);
            if (ownerRes.rows.length > 0) {
                const ownerId = ownerRes.rows[0].user_id;
                if (ownerId !== userId) {
                    await createNotification(
                        ownerId,
                        userId,
                        'comment',
                        result.rows[0].id,
                        'comment'
                    );
                }
            }
        }


        const comment = {
            ...result.rows[0],
            user: userResult.rows[0]
        };

        res.status(201).json({
            success: true,
            message: 'Yorum eklendi',
            comment: comment
        });
    } catch (error) {
        console.error('Yorum ekleme hatası:', error);
        res.status(500).json({ error: 'Yorum eklenirken bir hata oluştu', details: error.message });
    }
};

exports.getActivityComments = async (req, res) => {
    try {
        const { activityType, activityId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        if (!['rating', 'review'].includes(activityType)) {
            return res.status(400).json({ error: 'Geçersiz aktivite tipi' });
        }

        const result = await pool.query(
            `SELECT 
                ac.*,
                u.id as user_id,
                u.username,
                u.avatar_url
             FROM activity_comments ac
             JOIN users u ON ac.user_id = u.id
             WHERE ac.activity_type = $1 AND ac.activity_id = $2
             ORDER BY ac.created_at ASC
             LIMIT $3 OFFSET $4`,
            [activityType, activityId, limit, offset]
        );

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM activity_comments WHERE activity_type = $1 AND activity_id = $2',
            [activityType, activityId]
        );

        res.json({
            success: true,
            comments: result.rows,
            pagination: {
                page: page,
                limit: limit,
                total: parseInt(countResult.rows[0].total),
                total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
            }
        });
    } catch (error) {
        console.error('Yorumlar getirme hatası:', error);
        res.status(500).json({ error: 'Yorumlar alınırken bir hata oluştu', details: error.message });
    }
};

exports.updateComment = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;
        const { comment_text } = req.body;

        if (!comment_text || comment_text.trim().length === 0) {
            return res.status(400).json({ error: 'Yorum metni gerekli' });
        }

        const commentCheck = await pool.query(
            'SELECT * FROM activity_comments WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (commentCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Yorum bulunamadı veya yetkiniz yok' });
        }

        const result = await pool.query(
            `UPDATE activity_comments 
             SET comment_text = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [comment_text.trim(), id]
        );

        res.json({
            success: true,
            message: 'Yorum güncellendi',
            comment: result.rows[0]
        });
    } catch (error) {
        console.error('Yorum güncelleme hatası:', error);
        res.status(500).json({ error: 'Yorum güncellenirken bir hata oluştu', details: error.message });
    }
};

exports.deleteComment = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;

        const commentCheck = await pool.query(
            'SELECT * FROM activity_comments WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (commentCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Yorum bulunamadı veya yetkiniz yok' });
        }

        await pool.query(
            'DELETE FROM activity_comments WHERE id = $1',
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

exports.getActivityLikes = async (req, res) => {
    try {
        const userId = req.userId || null;
        const { activityType, activityId } = req.params;

        if (!['rating', 'review'].includes(activityType)) {
            return res.status(400).json({ error: 'Geçersiz aktivite tipi' });
        }

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM activity_likes WHERE activity_type = $1 AND activity_id = $2',
            [activityType, activityId]
        );

        let isLiked = false;
        if (userId) {
            const likeCheck = await pool.query(
                'SELECT * FROM activity_likes WHERE user_id = $1 AND activity_type = $2 AND activity_id = $3',
                [userId, activityType, activityId]
            );
            isLiked = likeCheck.rows.length > 0;
        }

        res.json({
            success: true,
            like_count: parseInt(countResult.rows[0].total),
            is_liked: isLiked
        });
    } catch (error) {
        console.error('Beğeni bilgisi getirme hatası:', error);
        res.status(500).json({ error: 'Beğeni bilgisi alınırken bir hata oluştu', details: error.message });
    }
};