const pool = require('../config/database');

exports.addToLibrary = async (req, res) => {
    try {
        const userId = req.userId;
        const { content_id, status } = req.body;

        if (!content_id || !status) {
            return res.status(400).json({ error: 'İçerik ID ve durum gerekli' });
        }


        const existing = await pool.query(
            'SELECT * FROM user_library WHERE user_id = $1 AND content_id = $2',
            [userId, content_id]
        );


        if (existing.rows.length > 0) {
            const currentItem = existing.rows[0];

            if (currentItem.status === status) {
                await pool.query(
                    'DELETE FROM user_library WHERE id = $1',
                    [currentItem.id]
                );
                return res.json({
                    success: true,
                    action: 'removed',
                    message: 'İçerik kütüphaneden çıkarıldı'
                });
            }

            else {
                const contentCheck = await pool.query('SELECT type FROM contents WHERE id = $1', [content_id]);
                const contentType = contentCheck.rows[0].type;

                if (contentType === 'film' && (status === 'read' || status === 'to_read')) {
                    return res.status(400).json({ error: 'Film için bu durum geçersiz' });
                }
                if (contentType === 'kitap' && (status === 'watched' || status === 'to_watch')) {
                    return res.status(400).json({ error: 'Kitap için bu durum geçersiz' });
                }

                const result = await pool.query(
                    'UPDATE user_library SET status = $1, created_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
                    [status, currentItem.id]
                );

                return res.json({
                    success: true,
                    action: 'updated',
                    message: 'Durum güncellendi',
                    library_item: result.rows[0]
                });
            }
        }



        else {

            const contentCheck = await pool.query('SELECT type FROM contents WHERE id = $1', [content_id]);
            if (contentCheck.rows.length === 0) return res.status(404).json({ error: 'İçerik bulunamadı' });

            const contentType = contentCheck.rows[0].type;
            if (contentType === 'film' && (status === 'read' || status === 'to_read')) {
                return res.status(400).json({ error: 'Film için bu durum geçersiz' });
            }
            if (contentType === 'kitap' && (status === 'watched' || status === 'to_watch')) {
                return res.status(400).json({ error: 'Kitap için bu durum geçersiz' });
            }

            const result = await pool.query(
                `INSERT INTO user_library (user_id, content_id, status)
                 VALUES ($1, $2, $3)
                 RETURNING *`,
                [userId, content_id, status]
            );

            return res.status(201).json({
                success: true,
                action: 'added',
                message: 'Kütüphaneye eklendi',
                library_item: result.rows[0]
            });
        }

    } catch (error) {
        console.error('Kütüphane işlemi hatası:', error);
        res.status(500).json({ error: 'İşlem sırasında hata oluştu', details: error.message });
    }
};

exports.removeFromLibrary = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;

        const libraryCheck = await pool.query(
            'SELECT * FROM user_library WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (libraryCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Kütüphane öğesi bulunamadı veya yetkiniz yok' });
        }

        await pool.query(
            'DELETE FROM user_library WHERE id = $1',
            [id]
        );

        res.json({
            success: true,
            message: 'İçerik kütüphaneden çıkarıldı'
        });
    } catch (error) {
        console.error('Kütüphane çıkarma hatası:', error);
        res.status(500).json({ error: 'İçerik çıkarılırken bir hata oluştu', details: error.message });
    }
};

exports.getUserLibrary = async (req, res) => {
    try {
        const { userId } = req.params;
        const { status } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        let query = `
            SELECT ul.*, c.id as content_id, c.title, c.type, c.poster_url, c.year, 
                   c.director, c.author, c.genres
            FROM user_library ul
            JOIN contents c ON ul.content_id = c.id
            WHERE ul.user_id = $1
        `;
        const params = [userId];
        let paramIndex = 2;

        if (status) {
            query += ` AND ul.status = $${paramIndex}`;
            params.push(status);
            paramIndex++;
        }

        query += ` ORDER BY ul.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
        params.push(limit, offset);

        const result = await pool.query(query, params);

        let countQuery = 'SELECT COUNT(*) as total FROM user_library WHERE user_id = $1';
        const countParams = [userId];
        if (status) {
            countQuery += ' AND status = $2';
            countParams.push(status);
        }
        const countResult = await pool.query(countQuery, countParams);

        res.json({
            success: true,
            library: result.rows,
            pagination: {
                page: page,
                limit: limit,
                total: parseInt(countResult.rows[0].total),
                total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
            }
        });
    } catch (error) {
        console.error('Kütüphane getirme hatası:', error);
        res.status(500).json({ error: 'Kütüphane alınırken bir hata oluştu', details: error.message });
    }
};

exports.getUserLibraryStats = async (req, res) => {
    try {
        const { userId } = req.params;

        const statsResult = await pool.query(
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
            to_read: 0,
            total: 0
        };

        statsResult.rows.forEach(row => {
            stats[row.status] = parseInt(row.count);
            stats.total += parseInt(row.count);
        });

        res.json({
            success: true,
            stats: stats
        });
    } catch (error) {
        console.error('Kütüphane istatistikleri hatası:', error);
        res.status(500).json({ error: 'İstatistikler alınırken bir hata oluştu', details: error.message });
    }
};

