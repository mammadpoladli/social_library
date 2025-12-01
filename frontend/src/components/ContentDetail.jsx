import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { Star, BookmarkPlus, BookmarkCheck, Clock, Calendar, User, Book, List, Plus, Trash2, Edit2, X } from 'lucide-react';
import Navbar from './Navbar';
import { contentAPI, libraryAPI, ratingAPI, reviewAPI, customListAPI, authAPI } from '../services/api';
import toast from 'react-hot-toast';

const ContentDetail = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const type = searchParams.get('type');
    const navigate = useNavigate();
    const location = useLocation(); // DÜZELTME: Eklendi

    const [content, setContent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState(null);

    // Rating & Library States
    const [userRating, setUserRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [libraryStatus, setLibraryStatus] = useState(null);

    // Review States
    const [reviews, setReviews] = useState([]);
    const [newReview, setNewReview] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);
    const [editingReviewId, setEditingReviewId] = useState(null);
    const [editReviewText, setEditReviewText] = useState('');

    // Custom List States
    const [showListModal, setShowListModal] = useState(false);
    const [userLists, setUserLists] = useState([]);
    const [loadingLists, setLoadingLists] = useState(false);

    // DÜZELTME: Yan sayfadan gelen puanı al
    const previewRating = location.state?.initialRating;

    useEffect(() => {
        loadCurrentUser();
        loadContentDetails();
        loadReviews();
    }, [id, type]);

    const loadCurrentUser = async () => {
        try {
            const response = await authAPI.getMe();
            setCurrentUser(response.data.user);
        } catch (error) {
            console.error('Kullanıcı bilgisi alınamadı', error);
        }
    };

    const loadContentDetails = async () => {
        setLoading(true);
        try {
            const response = await contentAPI.getDetails(id, type);
            setContent(response.data.content);
            setUserRating(response.data.content.user_rating || 0);
            setLibraryStatus(response.data.content.library_status);
        } catch (error) {
            console.error('İçerik detayı yüklenemedi:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadReviews = async () => {
        try {
            const response = await reviewAPI.getContentReviews(id);
            setReviews(response.data.reviews || []);
        } catch (error) {
            console.error('Yorumlar yüklenemedi:', error);
        }
    };

    const handleOpenListModal = async () => {
        setShowListModal(true);
        if (currentUser && userLists.length === 0) {
            setLoadingLists(true);
            try {
                const response = await customListAPI.getUserLists(currentUser.id);
                setUserLists(response.data.lists || []);
            } catch (error) {
                console.error('Listeler çekilemedi:', error);
            } finally {
                setLoadingLists(false);
            }
        }
    };

    const handleAddToList = async (listId) => {
        try {
            await customListAPI.addItemToList(listId, { content_id: content.id });
            toast.success('İçerik listeye eklendi!'); // Başarılı
            setShowListModal(false);
        } catch (error) {
            toast.error(error.response?.data?.error || 'Ekleme başarısız'); // Hata
        }
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (!newReview.trim() || newReview.trim().length < 1) {
            toast.error('Lütfen bir yorum yazın'); // Uyarı
            return;
        }

        setSubmittingReview(true);
        try {
            await reviewAPI.create({ content_id: content.id, review_text: newReview.trim() });
            setNewReview('');
            await loadReviews();
            toast.success('Yorumunuz paylaşıldı!'); // Başarılı
        } catch (error) {
            toast.error('Yorum gönderilemedi'); // Hata
        } finally {
            setSubmittingReview(false);
        }
    };

    const handleDeleteReview = async (reviewId) => {
        if (window.confirm('Bu yorumu silmek istediğinize emin misiniz?')) {
            try {
                await reviewAPI.delete(reviewId);
                await loadReviews();
            } catch (error) {
                alert('Silme işlemi başarısız');
            }
        }
    };

    const startEditingReview = (review) => {
        setEditingReviewId(review.id);
        setEditReviewText(review.review_text);
    };

    const handleUpdateReview = async (reviewId) => {
        if (!editReviewText.trim() || editReviewText.trim().length < 1) {
            toast.error('Yorum boş olamaz');
            return;
        }
        try {
            await reviewAPI.update(reviewId, { review_text: editReviewText });
            setEditingReviewId(null);
            await loadReviews();
            toast.success('Yorum güncellendi');
        } catch (error) {
            toast.error('Güncelleme başarısız');
        }
    };

    const handleRatingClick = async (rating) => {
        try {
            await ratingAPI.createOrUpdate({
                content_id: content.id,
                rating: rating
            });
            setUserRating(rating);
            await loadContentDetails();
        } catch (error) {
            alert('Puanlama hatası');
        }
    };

    const handleLibraryAction = async (status) => {
        try {
            if (libraryStatus === status) return;
            await libraryAPI.addToLibrary({ content_id: content.id, status: status });
            setLibraryStatus(status);

            // Duruma göre özel mesaj
            const messages = {
                'watched': 'İzledim listesine eklendi 🎬',
                'to_watch': 'İzlenecekler listesine eklendi 🍿',
                'read': 'Okudum listesine eklendi 📚',
                'to_read': 'Okunacaklar listesine eklendi 📖'
            };
            toast.success(messages[status] || 'Kütüphane güncellendi');
        } catch (error) {
            toast.error('İşlem başarısız');
        }
    };

    const renderStars = (rating, interactive = false, size = 24) => {
        return (
            <div className="star-rating">
                {[...Array(10)].map((_, i) => {
                    const starValue = i + 1;
                    const isActive = interactive ?
                        (hoverRating >= starValue || (!hoverRating && userRating >= starValue)) :
                        (rating >= starValue);

                    return (
                        <Star
                            key={i}
                            size={size}
                            className={`star ${isActive ? 'active' : ''} ${interactive ? 'interactive' : ''}`}
                            onClick={() => interactive && handleRatingClick(starValue)}
                            onMouseEnter={() => interactive && setHoverRating(starValue)}
                            onMouseLeave={() => interactive && setHoverRating(0)}
                        />
                    );
                })}
            </div>
        );
    };

    if (loading) {
        return (
            <div className="content-detail-page">
                <Navbar />
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Yükleniyor...</p>
                </div>
            </div>
        );
    }

    if (!content) {
        return (
            <div className="content-detail-page">
                <Navbar />
                <div className="error-container">
                    <p>İçerik bulunamadı</p>
                    <button onClick={() => navigate('/search')} className="btn-back">Aramaya Dön</button>
                </div>
            </div>
        );
    }

    return (
        <div className="content-detail-page">
            <Navbar />

            <div className="content-detail-container">
                <div className="content-hero">
                    <div className="content-hero-overlay"></div>
                    <img
                        src={content.poster_url || 'https://via.placeholder.com/1920x1080'}
                        alt={content.title}
                        className="content-hero-bg"
                    />
                    <div className="content-hero-content">
                        <div className="content-poster-section">
                            <img
                                src={content.poster_url || 'https://via.placeholder.com/300x450'}
                                alt={content.title}
                                className="content-poster"
                            />
                        </div>
                        <div className="content-info-section">
                            <h1 className="content-title">{content.title}</h1>

                            <div className="content-meta">
                                {content.year && <span className="meta-item"><Calendar size={16} />{content.year}</span>}
                                {content.duration && <span className="meta-item"><Clock size={16} />{content.duration} dk</span>}
                                {content.pages && <span className="meta-item"><Book size={16} />{content.pages} sayfa</span>}
                                {content.director && <span className="meta-item"><User size={16} />{content.director}</span>}
                                {content.author && <span className="meta-item"><User size={16} />{content.author}</span>}
                            </div>

                            {content.genres && (
                                <div className="content-genres">
                                    {content.genres.map((g, i) => <span key={i} className="genre-tag">{g}</span>)}
                                </div>
                            )}

                            {/* DÜZELTME: GÜNCELLENEN PUAN ALANI */}
                            <div className="content-rating-section" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '20px' }}>

                                {/* 1. KUTU: DIŞ KAYNAK PUANI */}
                                <div className="external-rating">
                                    <div className="rating-label" style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                                        {type === 'film' ? 'TMDb Puanı' : 'Google Books'}
                                    </div>
                                    <div className="rating-value" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Star size={28} className="star-filled" style={{ color: '#3b82f6', fill: '#3b82f6' }} />
                                        <span className="rating-number" style={{ fontSize: '2rem', fontWeight: '800' }}>
                                            {content.rating
                                                ? Number(content.rating).toFixed(1)
                                                : (previewRating ? Number(previewRating).toFixed(1) : 'N/A')
                                            }
                                        </span>
                                        <span className="rating-total" style={{ fontSize: '0.9rem', opacity: 0.7 }}>/ 10</span>
                                    </div>
                                </div>

                                {/* 2. KUTU: PLATFORM PUANI */}
                                <div className="platform-rating">
                                    <div className="rating-label" style={{ color: '#fbbf24', fontSize: '0.9rem' }}>
                                        Sosyal Kütüphane
                                    </div>
                                    <div className="rating-value">
                                        <Star className="fill-yellow-400 text-yellow-400" size={28} style={{ color: '#fbbf24', fill: '#fbbf24' }} />
                                        <span className="rating-number" style={{ fontSize: '2rem', fontWeight: '800' }}>
                                            {content.platform_rating || '0.0'}
                                        </span>
                                        <span className="rating-total" style={{ fontSize: '0.9rem', opacity: 0.7 }}>
                                            / 10 ({content.total_ratings || 0} oy)
                                        </span>
                                    </div>
                                </div>

                                {/* 3. KUTU: KULLANICININ PUANI */}
                                <div className="user-rating">
                                    <div className="rating-label" style={{ color: '#fff', fontSize: '0.9rem' }}>
                                        Puanınız
                                    </div>
                                    {renderStars(userRating, true, 28)}
                                </div>
                            </div>

                            <div className="library-actions">
                                {type === 'film' ? (
                                    <>
                                        <button className={`library-btn ${libraryStatus === 'watched' ? 'active' : ''}`} onClick={() => handleLibraryAction('watched')}>
                                            <BookmarkCheck size={18} /> İzledim
                                        </button>
                                        <button className={`library-btn ${libraryStatus === 'to_watch' ? 'active' : ''}`} onClick={() => handleLibraryAction('to_watch')}>
                                            <BookmarkPlus size={18} /> İzlenecek
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button className={`library-btn ${libraryStatus === 'read' ? 'active' : ''}`} onClick={() => handleLibraryAction('read')}>
                                            <BookmarkCheck size={18} /> Okudum
                                        </button>
                                        <button className={`library-btn ${libraryStatus === 'to_read' ? 'active' : ''}`} onClick={() => handleLibraryAction('to_read')}>
                                            <BookmarkPlus size={18} /> Okunacak
                                        </button>
                                    </>
                                )}
                                <button className="library-btn" onClick={handleOpenListModal}>
                                    <List size={18} /> Listeye Ekle
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {content.description && (
                    <div className="content-section">
                        <h2>Açıklama</h2>
                        <p className="content-description">{content.description}</p>
                    </div>
                )}

                <div className="content-section">
                    <h2>Yorumlar ({reviews.length})</h2>

                    <form onSubmit={handleReviewSubmit} className="review-form">
                        <textarea
                            placeholder="Yorumunuzu yazın..."
                            value={newReview}
                            onChange={(e) => setNewReview(e.target.value)}
                            className="review-textarea"
                            rows="4"
                        />
                        <button type="submit" className="review-submit-btn" disabled={submittingReview || newReview.trim().length < 1}>
                            {submittingReview ? 'Gönderiliyor...' : 'Yorum Yap'}
                        </button>
                    </form>

                    <div className="reviews-list">
                        {reviews.length === 0 ? (
                            <p className="no-reviews">Henüz yorum yapılmamış.</p>
                        ) : (
                            reviews.map((review) => (
                                <div key={review.id} className="review-card">
                                    <div className="review-header">
                                        <div className="review-user">
                                            <img
                                                src={review.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(review.username)}&background=667eea&color=fff`}
                                                alt={review.username}
                                                className="review-avatar"
                                            />
                                            <div>
                                                <span className="review-username">{review.username}</span>
                                                <span className="review-date">{new Date(review.created_at).toLocaleDateString('tr-TR')}</span>
                                            </div>
                                        </div>

                                        {currentUser && currentUser.id === review.user_id && (
                                            <div className="review-actions" style={{ display: 'flex', gap: '10px' }}>
                                                {editingReviewId === review.id ? (
                                                    <button onClick={() => setEditingReviewId(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#64748b' }}>
                                                        <X size={18} />
                                                    </button>
                                                ) : (
                                                    <>
                                                        <button onClick={() => startEditingReview(review)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#667eea' }}>
                                                            <Edit2 size={18} />
                                                        </button>
                                                        <button onClick={() => handleDeleteReview(review.id)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#ef4444' }}>
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {editingReviewId === review.id ? (
                                        <div className="edit-review-area" style={{ marginTop: '10px' }}>
                                            <textarea
                                                value={editReviewText}
                                                onChange={(e) => setEditReviewText(e.target.value)}
                                                className="review-textarea"
                                                style={{ marginBottom: '8px' }}
                                            />
                                            <button onClick={() => handleUpdateReview(review.id)} className="btn-primary" style={{ padding: '6px 12px', fontSize: '14px' }}>
                                                Güncelle
                                            </button>
                                        </div>
                                    ) : (
                                        <p className="review-text">{review.review_text}</p>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {showListModal && (
                <div className="modal-overlay" onClick={() => setShowListModal(false)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <h3>Bir Listeye Ekle</h3>
                        {loadingLists ? (
                            <div className="spinner"></div>
                        ) : userLists.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {userLists.map(list => (
                                    <button
                                        key={list.id}
                                        onClick={() => handleAddToList(list.id)}
                                        style={{
                                            padding: '12px',
                                            textAlign: 'left',
                                            background: '#f8fafc',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center'
                                        }}
                                    >
                                        <span style={{ fontWeight: 600, color: '#1e293b' }}>{list.name}</span>
                                        <Plus size={16} color="#667eea" />
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <p style={{ textAlign: 'center', color: '#64748b' }}>Henüz bir listeniz yok.</p>
                        )}
                        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                            <button className="btn-cancel" onClick={() => setShowListModal(false)}>İptal</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ContentDetail;