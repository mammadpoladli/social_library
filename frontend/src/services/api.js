import axios from 'axios';

const API_URL = 'http://localhost:5002/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000, // 10 saniye timeout
});

// Token'ı her istekte ekle
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - hataları yakala
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.code === 'ECONNABORTED') {
            error.message = 'İstek zaman aşımına uğradı. Lütfen tekrar deneyin.';
        } else if (error.message === 'Network Error') {
            error.message = 'Sunucuya bağlanılamıyor. Backend sunucusunun çalıştığından emin olun.';
        }
        return Promise.reject(error);
    }
);

export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    getMe: () => api.get('/auth/me'),
    sifremiunuttum: (data) => api.post('/auth/sifremi-unuttum', data),
    validateResetToken: (token) => api.get(`/auth/validate-token/${token}`),
    resetPassword: (token, data) => api.post(`/auth/reset-password/${token}`, data),
};

export const profileAPI = {
    getProfile: (userId) => api.get(`/profile/${userId}`),
    // Güncellenen kısım:
    updateProfile: (data) => {
        // Eğer data bir FormData objesiyse, başlığı ona göre ayarla
        if (data instanceof FormData) {
            return api.put('/profile', data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
        }
        // Değilse normal JSON olarak gönder (Eski yöntem desteği için)
        return api.put('/profile', data);
    },
};

export const libraryAPI = {
    addToLibrary: (data) => api.post('/library', data),
    removeFromLibrary: (id) => api.delete(`/library/${id}`),
    getUserLibrary: (userId) => api.get(`/library/user/${userId}`),
    getUserLibraryStats: (userId) => api.get(`/library/user/${userId}/stats`),
};

export const customListAPI = {
    createList: (data) => api.post('/lists', data),
    getUserLists: (userId) => api.get(`/lists/user/${userId}`),
    getListDetails: (id) => api.get(`/lists/${id}`),
    updateList: (id, data) => api.put(`/lists/${id}`, data),
    deleteList: (id) => api.delete(`/lists/${id}`),
    addItemToList: (id, data) => api.post(`/lists/${id}/items`, data),
    removeItemFromList: (id, itemId) => api.delete(`/lists/${id}/items/${itemId}`),
};

export const followAPI = {
    followUser: (userId) => api.post(`/follow/${userId}`),
    unfollowUser: (userId) => api.delete(`/follow/${userId}`),
    getFollowStatus: (userId) => api.get(`/follow/status/${userId}`),
    getFollowers: (userId) => api.get(`/follow/followers/${userId}`),
    getFollowing: (userId) => api.get(`/follow/following/${userId}`),
};

export const activityAPI = {
    getFeed: (page = 1) => api.get(`/activities/feed?page=${page}`),
    getUserActivities: (userId, page = 1) => api.get(`/activities/user/${userId}?page=${page}`),
};

// Activity Interaction API - EKSIK OLAN KISIM
export const activityInteractionAPI = {
    toggleLike: (data) => api.post('/activity-interactions/like', data),
    getLikes: (activityType, activityId) => api.get(`/activity-interactions/likes/${activityType}/${activityId}`),
    getComments: (activityType, activityId) => api.get(`/activity-interactions/comments/${activityType}/${activityId}`),
    addComment: (data) => api.post('/activity-interactions/comment', data),
};

// src/services/api.js dosyanıza bu fonksiyonları ekleyin:

export const contentAPI = {
    // İçerik arama
    search: (query, type, page = 1) => api.get(`/content/search?q=${encodeURIComponent(query)}&type=${type}&page=${page}`),

    // Popüler içerikler
    getPopular: (type, page = 1) => api.get(`/content/popular?type=${type}&page=${page}`),

    // En yüksek puanlılar
    getTopRated: (type, page = 1) => api.get(`/content/top-rated?type=${type}&page=${page}`),

    // İçerik detayı
    getDetails: (id, type) => api.get(`/content/${id}?type=${type}`),

    // Filtreleme
    filter: (params) => {
        const queryString = new URLSearchParams(params).toString();
        return api.get(`/content/filter?${queryString}`);
    }
};

// Eğer mevcut api.js dosyanız varsa, bu kısmı ekleyin:
// export const contentAPI = { ... };


// src/services/api.js dosyanıza bu fonksiyonları ekleyin:

export const ratingAPI = {
    createOrUpdate: (data) => api.post('/ratings', data),
    getContentRatings: (contentId, page = 1) => api.get(`/ratings/content/${contentId}?page=${page}`),
    getUserRating: (contentId) => api.get(`/ratings/user/${contentId}`),
    deleteRating: (id) => api.delete(`/ratings/${id}`),
    getUserRatings: (page = 1) => api.get(`/ratings/user?page=${page}`)
};

export const reviewAPI = {
    create: (data) => api.post('/reviews', data),
    getContentReviews: (contentId, page = 1) => api.get(`/reviews/content/${contentId}?page=${page}`),
    update: (id, data) => api.put(`/reviews/${id}`, data),
    delete: (id) => api.delete(`/reviews/${id}`),
    getUserReviews: (page = 1) => api.get(`/reviews/user?page=${page}`)
};

// api.js içine ekleyin
export const userAPI = {
    searchUsers: (query) => api.get(`/users/search?q=${encodeURIComponent(query)}`),
    getUser: (userId) => api.get(`/users/${userId}`),
};

export default api;