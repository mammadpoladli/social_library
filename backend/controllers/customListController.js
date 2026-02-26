const pool = require('../config/database');

exports.createList = async (req, res) => {
    try {
        const userId = req.userId;
        const { name, description } = req.body;

        if (!name || name.trim().length === 0) {
            return res.status(400).json({ error: 'Liste adı gerekli' });
        }

        if (name.length > 255) {
            return res.status(400).json({ error: 'Liste adı en fazla 255 karakter olabilir' });
        }

        const result = await pool.query(
            `INSERT INTO custom_lists (user_id, name, description)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [userId, name.trim(), description || null]
        );

        res.status(201).json({
            success: true,
            message: 'Liste oluşturuldu',
            list: result.rows[0]
        });
    } catch (error) {
        console.error('Liste oluşturma hatası:', error);
        res.status(500).json({ error: 'Liste oluşturulurken bir hata oluştu', details: error.message });
    }
};

exports.getUserLists = async (req, res) => {
    try {
        const { userId } = req.params;

        const result = await pool.query(
            `SELECT 
                cl.*,
                COUNT(cli.id) as item_count
             FROM custom_lists cl
             LEFT JOIN custom_list_items cli ON cl.id = cli.list_id
             WHERE cl.user_id = $1
             GROUP BY cl.id
             ORDER BY cl.created_at DESC`,
            [userId]
        );

        res.json({
            success: true,
            lists: result.rows
        });
    } catch (error) {
        console.error('Listeler getirme hatası:', error);
        res.status(500).json({ error: 'Listeler alınırken bir hata oluştu', details: error.message });
    }
};

exports.getListDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = 20;
        const offset = (page - 1) * limit;

        const listResult = await pool.query(
            'SELECT * FROM custom_lists WHERE id = $1',
            [id]
        );

        if (listResult.rows.length === 0) {
            return res.status(404).json({ error: 'Liste bulunamadı' });
        }

        const itemsResult = await pool.query(
            `SELECT 
                cli.*,
                c.id as content_id,
                c.title,
                c.type,
                c.poster_url,
                c.year,
                c.director,
                c.author
             FROM custom_list_items cli
             JOIN contents c ON cli.content_id = c.id
             WHERE cli.list_id = $1
             ORDER BY cli.created_at DESC
             LIMIT $2 OFFSET $3`,
            [id, limit, offset]
        );

        const countResult = await pool.query(
            'SELECT COUNT(*) as total FROM custom_list_items WHERE list_id = $1',
            [id]
        );

        res.json({
            success: true,
            list: {
                ...listResult.rows[0],
                items: itemsResult.rows,
                pagination: {
                    page: page,
                    limit: limit,
                    total: parseInt(countResult.rows[0].total),
                    total_pages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
                }
            }
        });
    } catch (error) {
        console.error('Liste detayı getirme hatası:', error);
        res.status(500).json({ error: 'Liste detayı alınırken bir hata oluştu', details: error.message });
    }
};

exports.updateList = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;
        const { name, description } = req.body;

        const listCheck = await pool.query(
            'SELECT * FROM custom_lists WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (listCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Liste bulunamadı veya yetkiniz yok' });
        }

        const updates = {};
        if (name !== undefined) {
            if (name.trim().length === 0) {
                return res.status(400).json({ error: 'Liste adı boş olamaz' });
            }
            updates.name = name.trim();
        }

        if (description !== undefined) {
            updates.description = description;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ error: 'Güncellenecek alan belirtilmedi' });
        }

        const updateFields = Object.keys(updates).map((key, index) => {
            return `${key} = $${index + 1}`;
        }).join(', ');

        const params = [...Object.values(updates), id];

        const result = await pool.query(
            `UPDATE custom_lists 
             SET ${updateFields}, updated_at = CURRENT_TIMESTAMP
             WHERE id = $${params.length}
             RETURNING *`,
            params
        );

        res.json({
            success: true,
            message: 'Liste güncellendi',
            list: result.rows[0]
        });
    } catch (error) {
        console.error('Liste güncelleme hatası:', error);
        res.status(500).json({ error: 'Liste güncellenirken bir hata oluştu', details: error.message });
    }
};

exports.deleteList = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;

        const listCheck = await pool.query(
            'SELECT * FROM custom_lists WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (listCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Liste bulunamadı veya yetkiniz yok' });
        }

        await pool.query(
            'DELETE FROM custom_lists WHERE id = $1',
            [id]
        );

        res.json({
            success: true,
            message: 'Liste silindi'
        });
    } catch (error) {
        console.error('Liste silme hatası:', error);
        res.status(500).json({ error: 'Liste silinirken bir hata oluştu', details: error.message });
    }
};

exports.addItemToList = async (req, res) => {
    try {
        const userId = req.userId;
        const { id } = req.params;
        const { content_id } = req.body;

        if (!content_id) {
            return res.status(400).json({ error: 'İçerik ID gerekli' });
        }

        const listCheck = await pool.query(
            'SELECT * FROM custom_lists WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (listCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Liste bulunamadı veya yetkiniz yok' });
        }

        const contentCheck = await pool.query(
            'SELECT id FROM contents WHERE id = $1',
            [content_id]
        );

        if (contentCheck.rows.length === 0) {
            return res.status(404).json({ error: 'İçerik bulunamadı' });
        }

        const existingItem = await pool.query(
            'SELECT * FROM custom_list_items WHERE list_id = $1 AND content_id = $2',
            [id, content_id]
        );

        if (existingItem.rows.length > 0) {
            return res.status(400).json({ error: 'Bu içerik zaten listede mevcut' });
        }

        const result = await pool.query(
            `INSERT INTO custom_list_items (list_id, content_id)
             VALUES ($1, $2)
             RETURNING *`,
            [id, content_id]
        );

        res.status(201).json({
            success: true,
            message: 'İçerik listeye eklendi',
            item: result.rows[0]
        });
    } catch (error) {
        console.error('Liste içeriği ekleme hatası:', error);
        res.status(500).json({ error: 'İçerik eklenirken bir hata oluştu', details: error.message });
    }
};

exports.removeItemFromList = async (req, res) => {
    try {
        const userId = req.userId;
        const { id, itemId } = req.params;

        const listCheck = await pool.query(
            'SELECT * FROM custom_lists WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (listCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Liste bulunamadı veya yetkiniz yok' });
        }

        const itemCheck = await pool.query(
            'SELECT * FROM custom_list_items WHERE id = $1 AND list_id = $2',
            [itemId, id]
        );

        if (itemCheck.rows.length === 0) {
            return res.status(404).json({ error: 'İçerik listede bulunamadı' });
        }

        await pool.query(
            'DELETE FROM custom_list_items WHERE id = $1',
            [itemId]
        );

        res.json({
            success: true,
            message: 'İçerik listeden çıkarıldı'
        });
    } catch (error) {
        console.error('Liste içeriği çıkarma hatası:', error);
        res.status(500).json({ error: 'İçerik çıkarılırken bir hata oluştu', details: error.message });
    }
};

