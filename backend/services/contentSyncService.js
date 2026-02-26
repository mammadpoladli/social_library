const pool = require('../config/database');


const syncContentFromTMDB = async (tmdbData) => {
    try {
        const {
            tmdb_id,
            external_id,
            title,
            description,
            poster_url,
            year,
            director,
            genres,
            duration,
            rating
        } = tmdbData;

        const existingContent = await pool.query(
            `SELECT * FROM contents 
             WHERE (tmdb_id = $1 OR external_id = $2) AND type = 'film'`,
            [tmdb_id, external_id]
        );

        if (existingContent.rows.length > 0) {

            const result = await pool.query(
                `UPDATE contents 
                 SET title = $1, description = $2, poster_url = $3, 
                     year = $4, director = $5, genres = $6, duration = $7,
                     rating = $8, updated_at = CURRENT_TIMESTAMP
                 WHERE id = $9
                 RETURNING *`,
                [
                    title,
                    description,
                    poster_url,
                    year,
                    director,
                    genres,
                    duration,
                    rating,
                    existingContent.rows[0].id
                ]
            );
            return result.rows[0];
        } else {

            const result = await pool.query(
                `INSERT INTO contents 
                 (external_id, type, title, description, poster_url, year, director, genres, duration, tmdb_id, rating)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                 RETURNING *`,
                [
                    external_id || tmdb_id,
                    'film',
                    title,
                    description,
                    poster_url,
                    year,
                    director,
                    genres,
                    duration,
                    tmdb_id,
                    rating
                ]
            );
            return result.rows[0];
        }
    } catch (error) {
        console.error('TMDb içerik senkronizasyon hatası:', error);
        throw error;
    }
};


const syncContentFromGoogleBooks = async (bookData) => {
    try {
        const {
            google_books_id,
            external_id,
            title,
            description,
            author,
            authors,
            year,
            pages,
            genres,
            poster_url,
            rating
        } = bookData;

        const existingContent = await pool.query(
            `SELECT * FROM contents 
             WHERE (google_books_id = $1 OR external_id = $2) AND type = 'kitap'`,
            [google_books_id, external_id]
        );

        if (existingContent.rows.length > 0) {
            const result = await pool.query(
                `UPDATE contents 
                 SET title = $1, description = $2, poster_url = $3, 
                     year = $4, author = $5, genres = $6, pages = $7,
                     rating = $8, updated_at = CURRENT_TIMESTAMP
                 WHERE id = $9
                 RETURNING *`,
                [
                    title,
                    description,
                    poster_url,
                    year,
                    author || (authors && authors.join(', ')),
                    genres,
                    pages,
                    rating,
                    existingContent.rows[0].id
                ]
            );
            return result.rows[0];
        } else {

            const result = await pool.query(
                `INSERT INTO contents 
                 (external_id, type, title, description, poster_url, year, author, genres, pages, google_books_id, rating)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                 RETURNING *`,
                [
                    external_id || google_books_id,
                    'kitap',
                    title,
                    description,
                    poster_url,
                    year,
                    author || (authors && authors.join(', ')),
                    genres,
                    pages,
                    google_books_id,
                    rating
                ]
            );
            return result.rows[0];
        }
    } catch (error) {
        console.error('Google Books içerik senkronizasyon hatası:', error);
        throw error;
    }
};


const getOrCreateContent = async (externalId, type, data) => {
    try {
        const existingContent = await pool.query(
            `SELECT * FROM contents 
             WHERE external_id = $1 AND type = $2`,
            [externalId, type]
        );

        if (existingContent.rows.length > 0) {
            return existingContent.rows[0];
        }

        if (type === 'film') {
            return await syncContentFromTMDB(data);
        } else if (type === 'kitap') {
            return await syncContentFromGoogleBooks(data);
        } else {
            throw new Error('Geçersiz içerik tipi');
        }
    } catch (error) {
        console.error('İçerik getir/oluştur hatası:', error);
        throw error;
    }
};


const getContentById = async (contentId) => {
    try {
        const result = await pool.query(
            'SELECT * FROM contents WHERE id = $1',
            [contentId]
        );

        if (result.rows.length === 0) {
            return null;
        }

        return result.rows[0];
    } catch (error) {
        console.error('İçerik getirme hatası:', error);
        throw error;
    }
};

const getContentByExternalId = async (externalId, type) => {
    try {
        const result = await pool.query(
            'SELECT * FROM contents WHERE external_id = $1 AND type = $2',
            [externalId, type]
        );

        if (result.rows.length === 0) {
            return null;
        }

        return result.rows[0];
    } catch (error) {
        console.error('External ID ile içerik getirme hatası:', error);
        throw error;
    }
};

module.exports = {
    syncContentFromTMDB,
    syncContentFromGoogleBooks,
    getOrCreateContent,
    getContentById,
    getContentByExternalId
};