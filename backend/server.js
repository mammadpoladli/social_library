const express = require('express');
const cors = require('cors');
const https = require('https');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const contentRoutes = require('./routes/contentRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const libraryRoutes = require('./routes/libraryRoutes');
const activityRoutes = require('./routes/activityRoutes');
const followRoutes = require('./routes/followRoutes');
const profileRoutes = require('./routes/profileRoutes');
const customListRoutes = require('./routes/customListRoutes');
const activityInteractionRoutes = require('./routes/activityInteractionRoutes');
const usersRouter = require('./routes/users');
const path = require('path');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();


const allowedOrigins = [
    'https://social-library.vercel.app', 
    'https://social-library-5xf4p9aia-mammadpoladlis-projects.vercel.app', 
    'http://localhost:5173', 
    'http://localhost:3000'
];

const corsOptions = {
    origin: function (origin, callback) {
        if (!origin || 
            origin.includes('localhost') || 
            (origin.includes('social-library') && origin.includes('vercel.app'))) {
            callback(null, true);
        } else {
            callback(new Error('CORS policy tarafından engellendi: ' + origin));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'], 
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true
};

app.use(cors(corsOptions));

app.options('*', cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/api/auth', authRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/follow', followRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/lists', customListRoutes);
app.use('/api/activity', activityInteractionRoutes);
app.use('/api/users', usersRouter);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/notifications', notificationRoutes);




app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server çalışıyor' });
});


app.get('/', (req, res) => {
    res.json({
        status: 'OK',
        message: 'API Server çalışıyor',
        endpoints: {
            health: '/api/health',
            auth: '/api/auth',
            content: '/api/content',
            ratings: '/api/ratings',
            reviews: '/api/reviews',
            library: '/api/library',
            activities: '/api/activities',
            follow: '/api/follow',
            profile: '/api/profile',
            lists: '/api/lists',
            activity: '/api/activity',
            testGoogleBooks: '/api/test-google-books'
        }
    });
});


app.get('/api/test-google-books', async (req, res) => {
    try {
        const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
        
        if (!apiKey) {
            return res.status(400).json({
                success: false,
                error: 'GOOGLE_BOOKS_API_KEY .env dosyasında tanımlı değil',
                message: 'Lütfen .env dosyanıza GOOGLE_BOOKS_API_KEY=your_api_key ekleyin'
            });
        }

        const testQuery = 'javascript';
        const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(testQuery)}&key=${apiKey}&maxResults=1`;

        https.get(url, (apiRes) => {
                let data = '';

                apiRes.on('data', (chunk) => {
                    data += chunk;
                });

                apiRes.on('end', () => {
                    try {
                        const jsonData = JSON.parse(data);

                        if (apiRes.statusCode === 200) {
                            res.json({
                                success: true,
                                message: '✅ Google Books API Key çalışıyor!',
                                apiKey: apiKey.substring(0, 10) + '...',
                                testResult: {
                                    statusCode: apiRes.statusCode,
                                    totalItems: jsonData.totalItems || 0,
                                    hasResults: jsonData.items && jsonData.items.length > 0
                                },
                                sampleBook: jsonData.items && jsonData.items.length > 0 ? {
                                    title: jsonData.items[0].volumeInfo.title,
                                    authors: jsonData.items[0].volumeInfo.authors
                                } : null
                            });
                        } else if (apiRes.statusCode === 403) {

                            res.status(403).json({
                                success: false,
                                error: '❌ API Key geçersiz veya yetkisiz',
                                message: 'API key\'inizi kontrol edin. Google Cloud Console\'da Books API\'nin aktif olduğundan emin olun.',
                                apiResponse: jsonData
                            });
                        } else if (apiRes.statusCode === 400) {
                            res.status(400).json({
                                success: false,
                                error: '❌ API Key formatı hatalı',
                                message: jsonData.error?.message || 'API key formatını kontrol edin',
                                apiResponse: jsonData
                            });
                        } else {
                            res.status(apiRes.statusCode).json({
                                success: false,
                                error: `❌ API isteği başarısız (Status: ${apiRes.statusCode})`,
                                apiResponse: jsonData
                            });
                        }
                    } catch (parseError) {
                        res.status(500).json({
                            success: false,
                            error: 'API yanıtı parse edilemedi',
                            details: parseError.message,
                            rawResponse: data.substring(0, 500)
                        });
                    }
                });
        }).on('error', (error) => {
            res.status(500).json({
                success: false,
                error: 'Google Books API\'ye bağlanılamadı',
                details: error.message
            });
        });
    } catch (error) {
        console.error('Google Books API test hatası:', error);
        res.status(500).json({
            success: false,
            error: 'Test sırasında bir hata oluştu',
            details: error.message
        });
    }
});


app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Sunucu hatası' });
});

const PORT = process.env.PORT || 5002;

app.listen(PORT, () => {
    console.log(`🚀 Server ${PORT} portunda çalışıyor`);
    console.log(`📍 http://localhost:${PORT}`);
});
