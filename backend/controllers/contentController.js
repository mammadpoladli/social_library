const tmdbService = require('../services/tmdbService');
const booksService = require('../services/booksService');
const contentSyncService = require('../services/contentSyncService');
const pool = require('../config/database');

const enrichResultsWithDbIds = async (results, type) => {
    return await Promise.all(results.map(async (item) => {
        const dbCheck = await pool.query(
            "SELECT id FROM contents WHERE external_id = $1 AND type = $2",
            [item.external_id, type]
        );
        return {
            ...item,
            db_id: dbCheck.rows.length > 0 ? dbCheck.rows[0].id : null
        };
    }));
};

exports.searchContent = async (req, res) => {
    try {
        const { q, type } = req.query;
        const page = parseInt(req.query.page) || 1;

        let result;
        if (type === 'film') {
            result = await tmdbService.searchMovies(q, page);
        } else {
            result = await booksService.searchBooks(q, page);
        }

        const enrichedResults = await enrichResultsWithDbIds(result.results, type);

        res.json({
            success: true,
            results: enrichedResults,
            total_pages: result.total_pages || 10,
            page: page
        });
    } catch (error) {
        console.error('Arama Hatası:', error);
        res.status(500).json({ error: 'Arama sırasında hata' });
    }
};

exports.getPopularContent = async (req, res) => {
    try {
        const { type } = req.query;
        const page = parseInt(req.query.page) || 1;

        let result;
        if (type === 'film') {
            result = await tmdbService.getPopularMovies(page);
        } else {
            result = await booksService.getPopularBooks(page);
        }

        const enrichedResults = await enrichResultsWithDbIds(result.results, type);

        res.json({
            success: true,
            results: enrichedResults,
            page: page,
            total_pages: result.total_pages || 10
        });
    } catch (error) {
        console.error('Popüler içerik hatası:', error);
        res.status(500).json({ error: 'Popüler içerik hatası' });
    }
};

exports.getTopRatedContent = async (req, res) => {
    try {
        const { type } = req.query;
        const page = parseInt(req.query.page) || 1;

        if (type === 'film') {
            const result = await tmdbService.getTopRatedMovies(page);
            const enrichedResults = await enrichResultsWithDbIds(result.results, type);

            return res.json({
                success: true,
                results: enrichedResults,
                page
            });
        } else {
            const dbResult = await pool.query(
                `SELECT c.*, c.id as db_id, AVG(r.rating) as user_rating_avg 
                 FROM contents c 
                 JOIN ratings r ON c.id = r.content_id 
                 WHERE c.type = 'kitap' 
                 GROUP BY c.id 
                 ORDER BY user_rating_avg DESC 
                 LIMIT 20 OFFSET $1`,
                [(page - 1) * 20]
            );

            if (dbResult.rows.length > 0) {
                return res.json({
                    success: true,
                    results: dbResult.rows,
                    page
                });
            }

            else {
                const apiResult = await booksService.searchBooks('subject:fiction', page);


                const enrichedResults = await enrichResultsWithDbIds(apiResult.results, 'kitap');

                return res.json({
                    success: true,
                    results: enrichedResults,
                    page,
                    message: "Yerel veri bulunamadığı için API sonuçları gösteriliyor."
                });
            }
        }
    } catch (error) {
        console.error('Top rated hatası:', error);
        res.status(500).json({ error: 'Top rated hatası' });
    }
};

exports.getContentDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const { type } = req.query;

        let content;
        if (!isNaN(id)) {
            const dbContent = await contentSyncService.getContentById(id);
            if(dbContent) content = dbContent;
        }

        if (!content && type) {
            let apiData;
            if (type === 'film') {
                apiData = await tmdbService.getMovieDetails(id);
                if(apiData.success) content = await contentSyncService.syncContentFromTMDB(apiData.data);
            } else {
                apiData = await booksService.getBookDetails(id);
                if(apiData.success) content = await contentSyncService.syncContentFromGoogleBooks(apiData.data);
            }
        }

        if (!content) return res.status(404).json({ error: 'İçerik bulunamadı' });

        const [ratingRes, userRatingRes, libRes] = await Promise.all([
            pool.query('SELECT AVG(rating) as avg, COUNT(*) as count FROM ratings WHERE content_id = $1', [content.id]),
            req.userId ? pool.query('SELECT rating FROM ratings WHERE user_id = $1 AND content_id = $2', [req.userId, content.id]) : { rows: [] },
            req.userId ? pool.query('SELECT status FROM user_library WHERE user_id = $1 AND content_id = $2', [req.userId, content.id]) : { rows: [] }
        ]);

        res.json({
            success: true,
            content: {
                ...content,
                platform_rating: parseFloat(ratingRes.rows[0].avg || 0).toFixed(1),
                total_ratings: parseInt(ratingRes.rows[0].count),
                user_rating: userRatingRes.rows[0]?.rating || 0,
                library_status: libRes.rows[0]?.status || null
            }
        });

    } catch (error) {
        console.error('Detay hatası:', error);
        res.status(500).json({ error: 'Detay alınamadı' });
    }
};

exports.filterContent = async (req, res) => {
    try {
        const { type, genre, year, minRating } = req.query;
        const page = parseInt(req.query.page) || 1;

        let results = [];
        let total_pages = 1;

        if (type === 'film') {
            const genreMap = {
                'Aksiyon': 28, 'Macera': 12, 'Animasyon': 16, 'Komedi': 35,
                'Suç': 80, 'Belgesel': 99, 'Dram': 18, 'Aile': 10751,
                'Fantastik': 14, 'Tarih': 36, 'Korku': 27, 'Müzik': 10402,
                'Gizem': 9648, 'Romantik': 10749, 'Bilim Kurgu': 878, 'Gerilim': 53
            };

            const filters = {
                with_genres: genre ? genreMap[genre] : null,
                primary_release_year: year || null,
                'vote_average.gte': minRating || null,
                sort_by: 'popularity.desc'
            };

            const tmdbRes = await tmdbService.discoverMovies(filters, page);
            results = tmdbRes.results;
            total_pages = tmdbRes.total_pages;
        }
        else if (type === 'kitap') {
            let queryParts = [];
            if (genre) queryParts.push(`subject:${genre}`);
            const q = queryParts.length > 0 ? queryParts.join('+') : 'subject:fiction';

            const booksRes = await booksService.searchBooks(q, page);
            let bookResults = booksRes.results;

            if (minRating) {
                bookResults = bookResults.filter(book => (book.rating || 0) >= parseFloat(minRating));
            }
            if (year) {
                bookResults = bookResults.filter(book => book.year && parseInt(book.year) === parseInt(year));
            }

            results = bookResults;
            total_pages = 50;
        }

        const enrichedResults = await enrichResultsWithDbIds(results, type);

        res.json({
            success: true,
            results: enrichedResults,
            page: page,
            total_pages: total_pages
        });

    } catch (error) {
        console.error('Filtreleme hatası:', error);
        res.status(500).json({ error: 'Filtreleme sırasında hata oluştu' });
    }
};