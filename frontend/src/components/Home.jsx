import React, { useState, useEffect, useRef } from 'react';
import { Star, Heart, MessageCircle, Clock, Book, Film, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { activityAPI, activityInteractionAPI } from '../services/api';
import { formatTimeAgo } from '../utils/dateUtils';
import Navbar from './Navbar';

const Home = () => {
    console.log('🟢 HOME COMPONENT YÜKLENDI');

    const navigate = useNavigate();
    const [activities, setActivities] = useState([]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [likes, setLikes] = useState({});
    const [error, setError] = useState(null);
    const observerTarget = useRef(null);

    // Backend'den aktiviteleri yükle
    const loadActivities = async () => {
        if (loading || !hasMore) return;

        setLoading(true);
        setError(null);

        try {
            console.log('Aktiviteler yükleniyor, sayfa:', page); // DEBUG
            const response = await activityAPI.getFeed(page);
            console.log('Aktivite response:', response); // DEBUG

            const newActivities = response.data.activities;
            console.log('Yüklenen aktivite sayısı:', newActivities?.length); // DEBUG

            if (!newActivities || newActivities.length === 0) {
                setHasMore(false);
                console.log('Aktivite bulunamadı'); // DEBUG
            } else {
                setActivities(prev => [...prev, ...newActivities]);
                setPage(prev => prev + 1);

                // Beğeni durumlarını yükle
                const likesPromises = newActivities.map(async (activity) => {
                    try {
                        const likeResponse = await activityInteractionAPI.getLikes(
                            activity.activity_type,
                            activity.id
                        );
                        return {
                            key: `${activity.activity_type}_${activity.id}`,
                            data: likeResponse.data
                        };
                    } catch (error) {
                        return {
                            key: `${activity.activity_type}_${activity.id}`,
                            data: { is_liked: false, like_count: 0 }
                        };
                    }
                });

                const likesData = await Promise.all(likesPromises);
                const likesMap = {};
                likesData.forEach(({ key, data }) => {
                    likesMap[key] = data;
                });
                setLikes(prev => ({ ...prev, ...likesMap }));
            }
        } catch (error) {
            console.error('Aktiviteler yüklenemedi:', error);
            console.error('Error response:', error.response); // DEBUG
            setError(error.message || 'Aktiviteler yüklenirken bir hata oluştu');

            if (error.response?.status === 401) {
                localStorage.removeItem('token');
                navigate('/login');
            }
            setHasMore(false);
        } finally {
            setLoading(false);
        }
    };

    // İlk yükleme
    useEffect(() => {
        loadActivities();
    }, []);

    // Infinite scroll için intersection observer
    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && hasMore && !loading) {
                    loadActivities();
                }
            },
            { threshold: 0.1 }
        );

        if (observerTarget.current) {
            observer.observe(observerTarget.current);
        }

        return () => {
            if (observerTarget.current) {
                observer.unobserve(observerTarget.current);
            }
        };
    }, [hasMore, loading]);

    // Beğeni toggle
    const handleLike = async (activity) => {
        const key = `${activity.activity_type}_${activity.id}`;

        try {
            const response = await activityInteractionAPI.toggleLike({
                activity_type: activity.activity_type,
                activity_id: activity.id
            });

            setLikes(prev => ({
                ...prev,
                [key]: {
                    is_liked: response.data.is_liked,
                    like_count: response.data.like_count
                }
            }));
        } catch (error) {
            console.error('Beğeni işlemi başarısız:', error);
        }
    };

    // Aktivite kartı bileşeni
    const ActivityCard = ({ activity }) => {
        const key = `${activity.activity_type}_${activity.id}`;
        const likeData = likes[key] || { is_liked: false, like_count: 0 };
        const isLiked = likeData.is_liked;
        const likeCount = likeData.like_count;

        const renderStars = (rating) => {
            return (
                <div className="flex items-center gap-1 flex-wrap">
                    {[...Array(10)].map((_, i) => (
                        <Star
                            key={i}
                            size={16}
                            className={i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                        />
                    ))}
                    <span className="ml-2 font-bold text-lg">{rating}/10</span>
                </div>
            );
        };

        return (
            <div className="bg-white rounded-lg shadow-md overflow-hidden mb-4 hover:shadow-lg transition-shadow">
                {/* Header */}
                <div className="p-4 flex items-center gap-3 border-b border-gray-200">
                    <img
                        src={activity.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(activity.username)}&background=3b82f6&color=fff`}
                        alt={activity.username}
                        className="w-10 h-10 rounded-full object-cover"
                        onError={(e) => {
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(activity.username)}&background=3b82f6&color=fff`;
                        }}
                    />
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span
                                className="font-semibold text-gray-800 hover:text-blue-600 cursor-pointer"
                                onClick={() => navigate(`/profile/${activity.user_id}`)}
                            >
                                {activity.username}
                            </span>
                            <span className="text-gray-600 text-sm">
                                {activity.activity_type === 'rating'
                                    ? `bir ${activity.type === 'film' ? 'filmi' : 'kitabı'} oyladı`
                                    : `bir ${activity.type === 'film' ? 'film' : 'kitap'} hakkında yorum yaptı`
                                }
                            </span>
                        </div>
                        <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                            <Clock size={14} />
                            <span>{formatTimeAgo(activity.created_at)}</span>
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="p-4">
                    <div className="flex gap-4">
                        {/* Poster/Kapak */}
                        <div className="flex-shrink-0">
                            <img
                                src={activity.poster_url || '/placeholder-poster.jpg'}
                                alt={activity.title}
                                className="w-32 h-48 object-cover rounded shadow-md cursor-pointer hover:opacity-90 transition-opacity"
                                onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                                onError={(e) => {
                                    e.target.src = 'https://via.placeholder.com/128x192?text=No+Image';
                                }}
                            />
                        </div>

                        {/* İçerik Detayları */}
                        <div className="flex-1 min-w-0">
                            <h3
                                className="text-xl font-bold text-gray-800 mb-1 hover:text-blue-600 cursor-pointer truncate"
                                onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                                title={activity.title}
                            >
                                {activity.title}
                            </h3>
                            <p className="text-sm text-gray-600 mb-3 flex items-center gap-1">
                                {activity.year} • {activity.type === 'film' ? <Film size={14} className="inline" /> : <Book size={14} className="inline" />}
                            </p>

                            {/* Rating gösterimi */}
                            {activity.activity_type === 'rating' && activity.rating && (
                                <div className="mt-4">
                                    {renderStars(activity.rating)}
                                </div>
                            )}

                            {/* Review gösterimi */}
                            {activity.activity_type === 'review' && activity.review_text && (
                                <div className="mt-2">
                                    <p className="text-gray-700 leading-relaxed line-clamp-3">
                                        {activity.review_text.length > 200
                                            ? `${activity.review_text.substring(0, 200)}...`
                                            : activity.review_text
                                        }
                                    </p>
                                    {activity.review_text.length > 200 && (
                                        <button
                                            className="text-blue-600 hover:text-blue-800 text-sm font-medium mt-2"
                                            onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                                        >
                                            ...daha fazlasını oku
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer - Etkileşim */}
                <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center gap-4">
                    <button
                        onClick={() => handleLike(activity)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                            isLiked
                                ? 'bg-red-100 text-red-600'
                                : 'bg-white text-gray-600 hover:bg-gray-100'
                        }`}
                    >
                        <Heart size={18} className={isLiked ? 'fill-current' : ''} />
                        <span className="font-medium">{likeCount}</span>
                    </button>

                    <button
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-gray-600 hover:bg-gray-100 transition-colors"
                        onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                    >
                        <MessageCircle size={18} />
                        <span className="font-medium">Yorum Yap</span>
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">
            <Navbar />

            {/* Feed Content */}
            <div className="flex-1 overflow-y-auto">
                <div className="max-w-4xl mx-auto px-4 py-6 pb-20">
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Akışınız</h2>

                    {/* Error message */}
                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                            <p>{error}</p>
                        </div>
                    )}

                    {/* Empty state - boş aktivite */}
                    {activities.length === 0 && !loading && !error && (
                        <div className="text-center py-12 bg-white rounded-lg shadow-sm">
                            <Users size={64} className="mx-auto text-gray-400 mb-4" />
                            <p className="text-gray-500 text-lg mb-2">Henüz aktivite yok</p>
                            <p className="text-gray-400 text-sm mb-4">
                                Takip ettiğiniz kullanıcıların aktiviteleri burada görünecek.
                            </p>
                            <div className="flex gap-3 justify-center flex-wrap">
                                <button
                                    onClick={() => navigate('/account')}
                                    className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    Profilime Git
                                </button>
                                <button
                                    onClick={() => {
                                        // Kullanıcı arama özelliği eklenebilir
                                        alert('Kullanıcı arama özelliği yakında eklenecek!\n\nŞimdilik:\n1. Başka bir hesap oluşturun\n2. O hesapla film/kitap oylayın\n3. Bu hesaptan o kullanıcıyı takip edin');
                                    }}
                                    className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition-colors"
                                >
                                    Nasıl Çalışır?
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Aktivite listesi */}
                    {activities.map(activity => (
                        <ActivityCard key={`${activity.activity_type}_${activity.id}`} activity={activity} />
                    ))}

                    {/* Loading indicator */}
                    {loading && (
                        <div className="text-center py-8">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                            <p className="text-gray-600 mt-2">Yükleniyor...</p>
                        </div>
                    )}

                    {/* Infinite scroll trigger */}
                    {hasMore && <div ref={observerTarget} className="h-4" />}

                    {/* No more content */}
                    {!hasMore && activities.length > 0 && (
                        <div className="text-center py-8 text-gray-500">
                            <p>Tüm aktiviteler yüklendi</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Home;