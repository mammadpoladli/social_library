const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const getProfile = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.userId || null;

        const userResult = await pool.query(
            'SELECT id, username, email, avatar_url, bio, created_at FROM users WHERE id = $1',
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
        }

        const user = userResult.rows[0];

        const followersCount = await pool.query(
            'SELECT COUNT(*) as total FROM follows WHERE following_id = $1',
            [userId]
        );

        const followingCount = await pool.query(
            'SELECT COUNT(*) as total FROM follows WHERE follower_id = $1',
            [userId]
        );

        let isFollowing = false;
        if (currentUserId && currentUserId !== parseInt(userId)) {
            const followCheck = await pool.query(
                'SELECT * FROM follows WHERE follower_id = $1 AND following_id = $2',
                [currentUserId, userId]
            );
            isFollowing = followCheck.rows.length > 0;
        }

        const libraryStats = await pool.query(
            `SELECT 
                status,
                COUNT(*) as count
             FROM user_library
             WHERE user_id = $1
             GROUP BY status`,
            [userId]
        );

        const stats = {
            watched: 0,
            to_watch: 0,
            read: 0,
            to_read: 0
        };

        libraryStats.rows.forEach(row => {
            stats[row.status] = parseInt(row.count);
        });

        res.json({
            success: true,
            profile: {
                ...user,
                followers_count: parseInt(followersCount.rows[0].total),
                following_count: parseInt(followingCount.rows[0].total),
                is_following: isFollowing,
                is_own_profile: currentUserId === parseInt(userId),
                library_stats: stats
            }
        });
    } catch (error) {
        console.error('Profil getirme hatası:', error);
        res.status(500).json({ error: 'Profil alınırken bir hata oluştu', details: error.message });
    }
};

const updateProfile = async (req, res) => {
    const userId = req.userId;
    const { bio, delete_avatar } = req.body;

    console.log("Profil güncelleme isteği:", userId);

    let avatarUrl;


    if (req.file) {
        avatarUrl = `/uploads/${req.file.filename}`.replace(/\\/g, '/');
    }

    else if (delete_avatar === 'true') {
        avatarUrl = null;
    }

    try {
        let query = 'UPDATE users SET bio = $1';
        let params = [bio];
        let paramIndex = 2;

        if (avatarUrl !== undefined) {
            query += `, avatar_url = $${paramIndex}`;
            params.push(avatarUrl);
            paramIndex++;
        }

        query += ` WHERE id = $${paramIndex} RETURNING id, username, email, bio, avatar_url, created_at`;
        params.push(userId);

        const result = await pool.query(query, params);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Kullanıcı bulunamadı' });
        }

        res.json({
            success: true,
            message: 'Profil güncellendi',
            user: result.rows[0]
        });

    } catch (error) {
        console.error('Profil güncelleme hatası:', error);
        res.status(500).json({ success: false, error: 'Sunucu hatası: ' + error.message });
    }
};

module.exports = {
    getProfile,
    updateProfile
};