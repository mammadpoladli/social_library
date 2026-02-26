const axios = require('axios');
require('dotenv').config();

const GOOGLE_BOOKS_API_KEY = process.env.GOOGLE_BOOKS_API_KEY;
const GOOGLE_BOOKS_BASE_URL = 'https://www.googleapis.com/books/v1';


const getSecureImage = (imageLinks) => {
    if (!imageLinks) return null;
    let url = imageLinks.thumbnail || imageLinks.smallThumbnail;
    if (url && url.startsWith('http:')) {
        url = url.replace('http:', 'https:');
    }
    return url;
};

const searchBooks = async (query, page = 1) => {
    try {
        const maxResults = 20;
        const startIndex = (page - 1) * maxResults;

        const q = query || 'subject:fiction';
        const orderBy = query ? 'relevance' : 'newest';

        const response = await axios.get(`${GOOGLE_BOOKS_BASE_URL}/volumes`, {
            params: {
                q: q,
                key: GOOGLE_BOOKS_API_KEY,
                maxResults: maxResults,
                startIndex: startIndex,
                orderBy: orderBy,
                langRestrict: 'tr',
                printType: 'books'
            }
        });

        const items = response.data.items || [];

        const results = items.map(book => {
            const info = book.volumeInfo || {};
            return {
                id: book.id,
                external_id: book.id,
                title: info.title,
                poster_url: getSecureImage(info.imageLinks),
                year: info.publishedDate ? info.publishedDate.split('-')[0] : null,
                author: info.authors ? info.authors.join(', ') : null,
                rating: info.averageRating || null,
                type: 'kitap'
            };
        });

        return { success: true, results: results, total_pages: 50 };
    } catch (error) {
        console.error('Google Books Service Hatası:', error.message);
        return { success: false, results: [] };
    }
};

const getBookDetails = async (bookId) => {
    try {
        const response = await axios.get(`${GOOGLE_BOOKS_BASE_URL}/volumes/${bookId}`, {
            params: { key: GOOGLE_BOOKS_API_KEY }
        });
        const info = response.data.volumeInfo || {};

        return {
            success: true,
            data: {
                google_books_id: response.data.id,
                external_id: response.data.id,
                type: 'kitap',
                title: info.title,
                description: info.description ? info.description.replace(/<[^>]*>?/gm, '') : '',
                poster_url: getSecureImage(info.imageLinks),
                year: info.publishedDate ? info.publishedDate.split('-')[0] : null,
                author: info.authors ? info.authors.join(', ') : null,
                genres: info.categories || [],
                pages: info.pageCount,
                rating: info.averageRating
            }
        };
    } catch (error) {
        return { success: false, error: 'Kitap detayı bulunamadı' };
    }
};

module.exports = {
    searchBooks,
    getBookDetails,
    getPopularBooks: (page) => searchBooks(null, page)
};