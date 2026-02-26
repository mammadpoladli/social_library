const pool = require('../config/database');

exports.getFeed = async (req, res) => {
    try {
        const userId = req.userId;
        const page = parseInt(req.query.page) || 1;
        const limit = 15;
        const offset = (page - 1) * limit;


        const followingResult = await pool.query(
            'SELECT following_id FROM follows WHERE follower_id = $1',
            [userId]
        );

        const followingIds = followingResult.rows.map(row => row.following_id);


        if (followingIds.length === 0) {
            return res.json({
                success: true,
                activities: [],
                pagination: { page, limit, total: 0, total_pages: 0 }
            });
        }

        const ratingsQuery = `
            SELECT 
                r.id,
                r.rating,
                r.created_at,
                r.updated_at,
                u.id as user_id,
                u.username,
                u.avatar_url,
                c.id as content_id,
                c.title,
                c.type,
                c.poster_url,
                c.year,
                'rating' as activity_type,
                (SELECT COUNT(*) FROM activity_likes WHERE activity_type = 'rating' AND activity_id = r.id) as like_count,
                EXISTS(SELECT 1 FROM activity_likes WHERE activity_type = 'rating' AND activity_id = r.id AND user_id = $1) as is_liked
            FROM ratings r
            JOIN users u ON r.user_id = u.id
            JOIN contents c ON r.content_id = c.id
            WHERE r.user_id = ANY($2::int[])
            ORDER BY r.created_at DESC
            LIMIT $3 OFFSET $4
        `;

        const reviewsQuery = `
            SELECT 
                r.id,
                r.review_text,
                r.created_at,
                r.updated_at,
                u.id as user_id,
                u.username,
                u.avatar_url,
                c.id as content_id,
                c.title,
                c.type,
                c.poster_url,
                c.year,
                'review' as activity_type,
                (SELECT COUNT(*) FROM activity_likes WHERE activity_type = 'review' AND activity_id = r.id) as like_count,
                EXISTS(SELECT 1 FROM activity_likes WHERE activity_type = 'review' AND activity_id = r.id AND user_id = $1) as is_liked
            FROM reviews r
            JOIN users u ON r.user_id = u.id
            JOIN contents c ON r.content_id = c.id
            WHERE r.user_id = ANY($2::int[])
            ORDER BY r.created_at DESC
            LIMIT $3 OFFSET $4
        `;


        const [ratingsResult, reviewsResult] = await Promise.all([
            pool.query(ratingsQuery, [userId, followingIds, limit, offset]),
            pool.query(reviewsQuery, [userId, followingIds, limit, offset])
        ]);


        const activities = [
            ...ratingsResult.rows.map(row => ({ ...row, activity_type: 'rating' })),
            ...reviewsResult.rows.map(row => ({ ...row, activity_type: 'review' }))
        ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, limit);


        const totalRatings = await pool.query('SELECT COUNT(*) as total FROM ratings WHERE user_id = ANY($1::int[])', [followingIds]);
        const totalReviews = await pool.query('SELECT COUNT(*) as total FROM reviews WHERE user_id = ANY($1::int[])', [followingIds]);
        const totalActivities = parseInt(totalRatings.rows[0].total) + parseInt(totalReviews.rows[0].total);

        res.json({
            success: true,
            activities: activities,
            pagination: {
                page: page,
                limit: limit,
                total: totalActivities,
                total_pages: Math.ceil(totalActivities / limit)
            }
        });
    } catch (error) {
        console.error('Feed getirme hatası:', error);
        res.status(500).json({ error: 'Feed alınırken bir hata oluştu', details: error.message });
    }
};

exports.getUserActivities = async (req, res) => {
    try {
        const { userId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        const ratingsQuery = `
            SELECT 
                r.id,
                r.rating,
                r.created_at,
                r.updated_at,
                c.id as content_id,
                c.title,
                c.type,
                c.poster_url,
                c.year,
                'rating' as activity_type
            FROM ratings r
            JOIN contents c ON r.content_id = c.id
            WHERE r.user_id = $1
            ORDER BY r.created_at DESC
            LIMIT $2 OFFSET $3
        `;

        const reviewsQuery = `
            SELECT 
                r.id,
                r.review_text,
                r.created_at,
                r.updated_at,
                c.id as content_id,
                c.title,
                c.type,
                c.poster_url,
                c.year,
                'review' as activity_type
            FROM reviews r
            JOIN contents c ON r.content_id = c.id
            WHERE r.user_id = $1
            ORDER BY r.created_at DESC
            LIMIT $2 OFFSET $3
        `;

        const [ratingsResult, reviewsResult] = await Promise.all([
            pool.query(ratingsQuery, [userId, limit, offset]),
            pool.query(reviewsQuery, [userId, limit, offset])
        ]);

        const activities = [
            ...ratingsResult.rows.map(row => ({
                ...row,
                activity_type: 'rating'
            })),
            ...reviewsResult.rows.map(row => ({
                ...row,
                activity_type: 'review'
            }))
        ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
         .slice(0, limit);

        const totalRatings = await pool.query(
            'SELECT COUNT(*) as total FROM ratings WHERE user_id = $1',
            [userId]
        );
        const totalReviews = await pool.query(
            'SELECT COUNT(*) as total FROM reviews WHERE user_id = $1',
            [userId]
        );
        const totalActivities = parseInt(totalRatings.rows[0].total) + parseInt(totalReviews.rows[0].total);

        res.json({
            success: true,
            activities: activities,
            pagination: {
                page: page,
                limit: limit,
                total: totalActivities,
                total_pages: Math.ceil(totalActivities / limit)
            }
        });
    } catch (error) {
        console.error('Kullanıcı aktiviteleri getirme hatası:', error);
        res.status(500).json({ error: 'Aktiviteler alınırken bir hata oluştu', details: error.message });
    }
};

