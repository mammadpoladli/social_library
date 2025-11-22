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
    updateProfile: (data) => api.put('/profile', data),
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

export default api;