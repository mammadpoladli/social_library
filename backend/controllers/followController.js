const pool = require('../config/database');
const { createNotification } = require('./notificationController');

exports.followUser = async (req, res) => {
    try {
        const followerId = req.userId;
        const { userId } = req.params;

        if (followerId === parseInt(userId)) {
            return res.status(400).json({ error: 'Kendinizi takip edemezsiniz' });
        }

        const userCheck = await pool.query(
            'SELECT id, username FROM users WHERE id = $1',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
        }

        const existingFollow = await pool.query(
            'SELECT * FROM follows WHERE follower_id = $1 AND following_id = $2',
            [followerId, userId]
        );

        if (existingFollow.rows.length > 0) {
            return res.status(400).json({ error: 'Bu kullanıcıyı zaten takip ediyorsunuz' });
        }

        const result = await pool.query(
            `INSERT INTO follows (follower_id, following_id)
             VALUES ($1, $2)
             RETURNING *`,
            [followerId, userId]
        );


        await createNotification(
            userId,
            followerId,
            'follow',
            followerId,
            'user'
        );


        res.status(201).json({
            success: true,
            message: `${userCheck.rows[0].username} kullanıcısı takip ediliyor`,
            follow: result.rows[0]
        });
    } catch (error) {
        console.error('Takip etme hatası:', error);
        res.status(500).json({ error: 'Takip işlemi sırasında bir hata oluştu', details: error.message });
    }
};

exports.unfollowUser = async (req, res) => {
    try {
        const followerId = req.userId;
        const { userId } = req.params;

        const followCheck = await pool.query(
            'SELECT * FROM follows WHERE follower_id = $1 AND following_id = $2',
            [followerId, userId]
        );

        if (followCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Bu kullanıcıyı takip etmiyorsunuz' });
        }

        await pool.query(
            'DELETE FROM follows WHERE follower_id = $1 AND following_id = $2',
            [followerId, userId]
        );

        res.json({
            success: true,
            message: 'Kullanıcı takipten çıkarıldı'
        });
    } catch (error) {
        console.error('Takipten çıkma hatası:', error);
        res.status(500).json({ error: 'Takipten çıkma işlemi sırasında bir hata oluştu', details: error.message });
    }
};

exports.getFollowers = async (req, res) => {
    try {
        const { userId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        const userCheck = await pool.query(
            'SELECT id, username FROM users WHERE id = $1',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
        }

        const result = await pool.query(
            `SELECT 
                f.id as follow_id,
                f.created_at as followed_at,
                u.id,
                u.username,
                u.avatar_url,
                u.bio
             FROM follows f
             JOIN users u ON f.follower_id = u.id
             WHERE f.following_id = $1
             ORDER BY f.created_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM follows WHERE following_id = $1',
            [userId]
        );

        res.json({
            success: true,
            followers: result.rows,
            pagination: {
                page: page,
                limit: limit,
                total: parseInt(countResult.rows[0].total),
                total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
            }
        });
    } catch (error) {
        console.error('Takipçiler getirme hatası:', error);
        res.status(500).json({ error: 'Takipçiler alınırken bir hata oluştu', details: error.message });
    }
};

exports.getFollowing = async (req, res) => {
    try {
        const { userId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        const userCheck = await pool.query(
            'SELECT id, username FROM users WHERE id = $1',
            [userId]
        );

        if (userCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
        }

        const result = await pool.query(
            `SELECT 
                f.id as follow_id,
                f.created_at as followed_at,
                u.id,
                u.username,
                u.avatar_url,
                u.bio
             FROM follows f
             JOIN users u ON f.following_id = u.id
             WHERE f.follower_id = $1
             ORDER BY f.created_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM follows WHERE follower_id = $1',
            [userId]
        );

        res.json({
            success: true,
            following: result.rows,
            pagination: {
                page: page,
                limit: limit,
                total: parseInt(countResult.rows[0].total),
                total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
            }
        });
    } catch (error) {
        console.error('Takip edilenler getirme hatası:', error);
        res.status(500).json({ error: 'Takip edilenler alınırken bir hata oluştu', details: error.message });
    }
};

exports.getFollowStatus = async (req, res) => {
    try {
        const followerId = req.userId;
        const { userId } = req.params;

        const result = await pool.query(
            'SELECT * FROM follows WHERE follower_id = $1 AND following_id = $2',
            [followerId, userId]
        );

        res.json({
            success: true,
            is_following: result.rows.length > 0
        });
    } catch (error) {
        console.error('Takip durumu kontrol hatası:', error);
        res.status(500).json({ error: 'Takip durumu kontrol edilirken bir hata oluştu', details: error.message });
    }
};