import React, { useState, useEffect, useRef } from 'react';
import { Star, Heart, MessageCircle, Clock, Book, Film, Users, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { activityAPI, activityInteractionAPI, userAPI } from '../services/api';
import { formatTimeAgo } from '../utils/dateUtils';
import Navbar from './Navbar';
import './Home.css';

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

    // Kullanıcı Arama State'leri
    const [showUserSearch, setShowUserSearch] = useState(false);
    const [userSearchQuery, setUserSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searchLoading, setSearchLoading] = useState(false);

    const loadActivities = async () => {
        if (loading || !hasMore) return;

        setLoading(true);
        setError(null);

        try {
            const response = await activityAPI.getFeed(page);
            const newActivities = response.data.activities;

            if (!newActivities || newActivities.length === 0) {
                setHasMore(false);
            } else {
                setActivities(prev => [...prev, ...newActivities]);
                setPage(prev => prev + 1);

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

    useEffect(() => {
        loadActivities();
    }, []);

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

    // Kullanıcı Arama Fonksiyonları
    const handleUserSearch = async (query) => {
        if (!query || query.trim().length < 2) {
            setSearchResults([]);
            return;
        }

        setSearchLoading(true);
        try {
            const response = await userAPI.searchUsers(query);
            setSearchResults(response.data.users || []);
        } catch (error) {
            console.error('Kullanıcı arama hatası:', error);
            setSearchResults([]);
        } finally {
            setSearchLoading(false);
        }
    };

    const handleUserSearchChange = (e) => {
        const query = e.target.value;
        setUserSearchQuery(query);

        // Debounce: 500ms sonra ara
        if (window.searchTimeout) clearTimeout(window.searchTimeout);
        window.searchTimeout = setTimeout(() => {
            handleUserSearch(query);
        }, 500);
    };

    const handleUserClick = (userId) => {
        navigate(`/profile/${userId}`);
        setShowUserSearch(false);
        setUserSearchQuery('');
        setSearchResults([]);
    };

    const ActivityCard = ({ activity }) => {
        const key = `${activity.activity_type}_${activity.id}`;
        const likeData = likes[key] || { is_liked: false, like_count: 0 };
        const isLiked = likeData.is_liked;
        const likeCount = likeData.like_count;

        const renderStars = (rating) => {
            return (
                <div className="activity-stars">
                    {[...Array(10)].map((_, i) => (
                        <Star
                            key={i}
                            size={16}
                            className={i < rating ? 'star-filled' : 'star-empty'}
                        />
                    ))}
                    <span className="star-rating">{rating}/10</span>
                </div>
            );
        };

        return (
            <div className="activity-card fade-in">
                <div className="activity-header">
                    <img
                        src={activity.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(activity.username)}&background=646cff&color=fff`}
                        alt={activity.username}
                        className="activity-avatar"
                        onError={(e) => {
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(activity.username)}&background=646cff&color=fff`;
                        }}
                    />
                    <div className="activity-header-info">
                        <div className="activity-title-row">
                            <span
                                className="activity-username"
                                onClick={() => navigate(`/profile/${activity.user_id}`)}
                            >
                                {activity.username}
                            </span>
                            <span className="activity-action">
                                {activity.activity_type === 'rating'
                                    ? `bir ${activity.type === 'film' ? 'filmi' : 'kitabı'} oyladı`
                                    : `bir ${activity.type === 'film' ? 'film' : 'kitap'} hakkında yorum yaptı`
                                }
                            </span>
                        </div>
                        <div className="activity-time">
                            <Clock size={14} />
                            <span>{formatTimeAgo(activity.created_at)}</span>
                        </div>
                    </div>
                </div>

                <div className="activity-body">
                    <div className="activity-content">
                        <div className="activity-poster-wrapper">
                            <img
                                src={activity.poster_url || '/placeholder-poster.jpg'}
                                alt={activity.title}
                                className="activity-poster"
                                onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                                onError={(e) => {
                                    e.target.src = 'https://via.placeholder.com/128x192?text=No+Image';
                                }}
                            />
                        </div>

                        <div className="activity-details">
                            <h3
                                className="activity-item-title"
                                onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                                title={activity.title}
                            >
                                {activity.title}
                            </h3>
                            <p className="activity-metadata">
                                {activity.year} • {activity.type === 'film' ? <Film size={14} /> : <Book size={14} />}
                            </p>

                            {activity.activity_type === 'rating' && activity.rating && (
                                <div className="activity-rating">
                                    {renderStars(activity.rating)}
                                </div>
                            )}

                            {activity.activity_type === 'review' && activity.review_text && (
                                <div className="activity-review">
                                    <p className="review-text">
                                        {activity.review_text.length > 200
                                            ? `${activity.review_text.substring(0, 200)}...`
                                            : activity.review_text
                                        }
                                    </p>
                                    {activity.review_text.length > 200 && (
                                        <button
                                            className="read-more-btn"
                                            onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                                        >
                                            Daha fazlasını oku
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="activity-footer">
                    <button
                        onClick={() => handleLike(activity)}
                        className={`action-button ${isLiked ? 'liked' : ''}`}
                    >
                        <Heart size={18} className={isLiked ? 'fill-current' : ''} />
                        <span>{likeCount}</span>
                    </button>

                    <button
                        className="action-button"
                        onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                    >
                        <MessageCircle size={18} />
                        <span>Yorum</span>
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="home-container">
            <Navbar />

            <div className="home-content">
                <div className="feed-wrapper">
                    {/* Kullanıcı Arama Butonu */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h2 className="feed-title">Akışınız</h2>
                        <button
                            onClick={() => setShowUserSearch(!showUserSearch)}
                            className="btn-primary"
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.2rem' }}
                        >
                            <Users size={18} />
                            Kullanıcı Ara
                        </button>
                    </div>

                    {/* Kullanıcı Arama Modal/Panel */}
                    {showUserSearch && (
                        <div className="user-search-panel fade-in" style={{
                            background: 'rgba(30, 58, 138, 0.15)',
                            border: '1px solid rgba(100, 108, 255, 0.3)',
                            borderRadius: '12px',
                            padding: '1.5rem',
                            marginBottom: '1.5rem'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                <h3 style={{ margin: 0, color: 'var(--text-light)' }}>Kullanıcı Ara</h3>
                                <button
                                    onClick={() => {
                                        setShowUserSearch(false);
                                        setUserSearchQuery('');
                                        setSearchResults([]);
                                    }}
                                    style={{ background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer' }}
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div style={{ position: 'relative' }}>
                                <Search
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: 'rgba(248, 250, 252, 0.5)'
                                    }}
                                />
                                <input
                                    type="text"
                                    placeholder="Kullanıcı adı ile ara..."
                                    value={userSearchQuery}
                                    onChange={handleUserSearchChange}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem 0.75rem 0.75rem 2.5rem',
                                        background: 'rgba(30, 58, 138, 0.2)',
                                        border: '1px solid rgba(100, 108, 255, 0.3)',
                                        borderRadius: '8px',
                                        color: 'var(--text-light)',
                                        fontSize: '0.95rem'
                                    }}
                                />
                            </div>

                            {searchLoading && (
                                <div style={{ textAlign: 'center', padding: '1rem', color: 'rgba(248, 250, 252, 0.7)' }}>
                                    Aranıyor...
                                </div>
                            )}

                            {!searchLoading && searchResults.length > 0 && (
                                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    {searchResults.map(user => (
                                        <div
                                            key={user.id}
                                            onClick={() => handleUserClick(user.id)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '1rem',
                                                padding: '0.75rem',
                                                background: 'rgba(30, 58, 138, 0.2)',
                                                border: '1px solid rgba(100, 108, 255, 0.2)',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                transition: 'all 0.3s ease'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.background = 'rgba(30, 58, 138, 0.3)';
                                                e.currentTarget.style.borderColor = 'rgba(100, 108, 255, 0.4)';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.background = 'rgba(30, 58, 138, 0.2)';
                                                e.currentTarget.style.borderColor = 'rgba(100, 108, 255, 0.2)';
                                            }}
                                        >
                                            <img
                                                src={user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=646cff&color=fff`}
                                                alt={user.username}
                                                style={{
                                                    width: '40px',
                                                    height: '40px',
                                                    borderRadius: '50%',
                                                    objectFit: 'cover',
                                                    border: '2px solid var(--primary-color)'
                                                }}
                                            />
                                            <div>
                                                <div style={{ fontWeight: 600, color: 'var(--text-light)' }}>
                                                    {user.username}
                                                </div>
                                                {user.bio && (
                                                    <div style={{ fontSize: '0.85rem', color: 'rgba(248, 250, 252, 0.6)' }}>
                                                        {user.bio.substring(0, 50)}{user.bio.length > 50 ? '...' : ''}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {!searchLoading && userSearchQuery && searchResults.length === 0 && (
                                <div style={{ textAlign: 'center', padding: '1rem', color: 'rgba(248, 250, 252, 0.5)' }}>
                                    Kullanıcı bulunamadı
                                </div>
                            )}
                        </div>
                    )}

                    {error && (
                        <div className="error-banner fade-in">
                            <p>{error}</p>
                        </div>
                    )}

                    {activities.length === 0 && !loading && !error && (
                        <div className="empty-state fade-in">
                            <Users size={64} className="empty-icon" />
                            <p className="empty-title">Henüz aktivite yok</p>
                            <p className="empty-description">
                                Takip ettiğiniz kullanıcıların aktiviteleri burada görünecek.
                            </p>
                            <div className="empty-actions">
                                <button
                                    onClick={() => navigate('/account')}
                                    className="btn-primary"
                                >
                                    Profilime Git
                                </button>
                                <button
                                    onClick={() => setShowUserSearch(true)}
                                    className="btn-secondary"
                                >
                                    Kullanıcı Ara
                                </button>
                            </div>
                        </div>
                    )}

                    {activities.map(activity => (
                        <ActivityCard key={`${activity.activity_type}_${activity.id}`} activity={activity} />
                    ))}

                    {loading && (
                        <div className="loading-spinner fade-in">
                            <div className="spinner"></div>
                            <p>Yükleniyor...</p>
                        </div>
                    )}

                    {hasMore && <div ref={observerTarget} className="observer-target" />}

                    {!hasMore && activities.length > 0 && (
                        <div className="end-message fade-in">
                            <p>Tüm aktiviteler yüklendi</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Home;