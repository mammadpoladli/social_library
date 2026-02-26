const axios = require('axios');
require('dotenv').config();

const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

const formatMovie = (movie) => ({
    id: movie.id.toString(),
    external_id: movie.id.toString(),
    title: movie.title,
    poster_url: movie.poster_path ? `${IMAGE_BASE}${movie.poster_path}` : null,
    year: movie.release_date ? movie.release_date.split('-')[0] : null,
    rating: movie.vote_average,
    type: 'film'
});

const searchMovies = async (query, page = 1) => {
    try {
        const response = await axios.get(`${TMDB_BASE_URL}/search/movie`, {
            params: { api_key: TMDB_API_KEY, query, page, language: 'tr-TR', include_adult: false }
        });
        return {
            success: true,
            results: response.data.results.map(formatMovie),
            total_pages: response.data.total_pages
        };
    } catch (error) {
        console.error('TMDB Search Error:', error.message);
        return { success: false, results: [] };
    }
};

const getPopularMovies = async (page = 1) => {
    try {
        const response = await axios.get(`${TMDB_BASE_URL}/movie/popular`, {
            params: { api_key: TMDB_API_KEY, page, language: 'tr-TR' }
        });
        return {
            success: true,
            results: response.data.results.map(formatMovie),
            total_pages: response.data.total_pages
        };
    } catch (error) {
        return { success: false, results: [] };
    }
};

const getTopRatedMovies = async (page = 1) => {
    try {
        const response = await axios.get(`${TMDB_BASE_URL}/movie/top_rated`, {
            params: { api_key: TMDB_API_KEY, page, language: 'tr-TR' }
        });
        return {
            success: true,
            results: response.data.results.map(formatMovie),
            total_pages: response.data.total_pages
        };
    } catch (error) {
        return { success: false, results: [] };
    }
};

const getMovieDetails = async (tmdbId) => {
    try {
        const response = await axios.get(`${TMDB_BASE_URL}/movie/${tmdbId}`, {
            params: { api_key: TMDB_API_KEY, language: 'tr-TR', append_to_response: 'credits' }
        });
        const m = response.data;
        const director = m.credits.crew.find(p => p.job === 'Director');

        return {
            success: true,
            data: {
                tmdb_id: m.id.toString(),
                external_id: m.id.toString(),
                type: 'film',
                title: m.title,
                description: m.overview,
                poster_url: m.poster_path ? `${IMAGE_BASE}${m.poster_path}` : null,
                year: m.release_date ? m.release_date.split('-')[0] : null,
                director: director ? director.name : null,
                genres: m.genres.map(g => g.name),
                duration: m.runtime,
                rating: m.vote_average
            }
        };
    } catch (error) {
        throw new Error('Film detayı bulunamadı');
    }
};

const discoverMovies = async (filters, page = 1) => {
    try {
        const params = {
            api_key: TMDB_API_KEY,
            page: page,
            language: 'tr-TR',
            include_adult: false,
            sort_by: filters.sort_by || 'popularity.desc',
            ...filters
        };

        Object.keys(params).forEach(key => params[key] === null && delete params[key]);

        const response = await axios.get(`${TMDB_BASE_URL}/discover/movie`, { params });

        return {
            success: true,
            results: response.data.results.map(formatMovie),
            total_pages: response.data.total_pages
        };
    } catch (error) {
        console.error('TMDB Discover Error:', error.message);
        return { success: false, results: [] };
    }
};

module.exports = { searchMovies, getPopularMovies, getTopRatedMovies, getMovieDetails, discoverMovies };