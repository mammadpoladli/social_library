const pool = require('../config/database');

exports.getNotifications = async (req, res) => {
    try {
        const userId = req.userId;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        // SQL GÜNCELLEMESİ:
        // Bildirimin bağlı olduğu içeriğin (Film/Kitap) ID'sini ve Tipini bulmak için
        // ratings ve reviews tablolarıyla LEFT JOIN yapıyoruz.

        const query = `
            SELECT 
                n.*, 
                u.username as actor_name, 
                u.avatar_url as actor_avatar,
                -- Dinamik olarak content_id bulma
                CASE 
                    WHEN n.entity_type = 'rating' THEN (SELECT content_id FROM ratings WHERE id = n.entity_id)
                    WHEN n.entity_type = 'review' THEN (SELECT content_id FROM reviews WHERE id = n.entity_id)
                    ELSE NULL
                END as content_id,
                -- Dinamik olarak content_type bulma (Film mi Kitap mı?)
                CASE 
                    WHEN n.entity_type = 'rating' THEN (SELECT type FROM contents WHERE id = (SELECT content_id FROM ratings WHERE id = n.entity_id))
                    WHEN n.entity_type = 'review' THEN (SELECT type FROM contents WHERE id = (SELECT content_id FROM reviews WHERE id = n.entity_id))
                    ELSE NULL
                END as content_type
            FROM notifications n
            JOIN users u ON n.actor_id = u.id
            WHERE n.user_id = $1
            ORDER BY n.created_at DESC
            LIMIT $2 OFFSET $3
        `;

        const result = await pool.query(query, [userId, limit, offset]);

        const countRes = await pool.query(
            'SELECT COUNT(*) as total FROM notifications WHERE user_id = $1 AND is_read = FALSE',
            [userId]
        );

        res.json({
            notifications: result.rows,
            unread_count: parseInt(countRes.rows[0].total)
        });
    } catch (error) {
        console.error('Bildirim hatası:', error);
        res.status(500).json({ error: 'Bildirimler alınamadı' });
    }
};

exports.markAsRead = async (req, res) => {
    try {
        const userId = req.userId;
        await pool.query(
            'UPDATE notifications SET is_read = TRUE WHERE user_id = $1',
            [userId]
        );
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'İşlem başarısız' });
    }
};

exports.createNotification = async (userId, actorId, type, entityId, entityType) => {
    if (userId === actorId) return;
    try {
        await pool.query(
            `INSERT INTO notifications (user_id, actor_id, type, entity_id, entity_type)
             VALUES ($1, $2, $3, $4, $5)`,
            [userId, actorId, type, entityId, entityType]
        );
    } catch (error) {
        console.error('Bildirim oluşturma hatası:', error);
    }
};