import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Star, Heart, MessageCircle, BookmarkPlus, BookmarkCheck, Film, Book, Clock, Calendar, User } from 'lucide-react';
import Navbar from './Navbar';
import { contentAPI, libraryAPI, ratingAPI, reviewAPI } from '../services/api';

const ContentDetail = () => {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const type = searchParams.get('type');
    const navigate = useNavigate();

    const [content, setContent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userRating, setUserRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [libraryStatus, setLibraryStatus] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [newReview, setNewReview] = useState('');
    const [submittingReview, setSubmittingReview] = useState(false);

    useEffect(() => {
        loadContentDetails();
        loadReviews();
    }, [id, type]);

    const loadContentDetails = async () => {
        setLoading(true);
        try {
            const response = await contentAPI.getDetails(id, type);
            console.log('Content Details:', response.data);
            setContent(response.data.content);
            setUserRating(response.data.content.user_rating || 0);
            setLibraryStatus(response.data.content.library_status);
        } catch (error) {
            console.error('İçerik detayı yüklenemedi:', error);
            alert('İçerik yüklenirken bir hata oluştu');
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

    const handleRatingClick = async (rating) => {
        try {
            await ratingAPI.createOrUpdate({
                content_id: content.id,
                rating: rating
            });
            setUserRating(rating);
            // İçeriği yeniden yükle (platform puanı güncellensin)
            await loadContentDetails();
        } catch (error) {
            console.error('Puanlama hatası:', error);
            alert('Puanlama sırasında bir hata oluştu');
        }
    };

    const handleLibraryAction = async (status) => {
        try {
            if (libraryStatus === status) {
                // Aynı statüye tekrar tıklanırsa kütüphaneden çıkar
                alert('Kütüphaneden çıkarma özelliği yakında eklenecek');
                return;
            }

            await libraryAPI.addToLibrary({
                content_id: content.id,
                status: status
            });
            setLibraryStatus(status);
        } catch (error) {
            console.error('Kütüphane işlemi hatası:', error);
            alert(error.response?.data?.error || 'Kütüphane işlemi sırasında bir hata oluştu');
        }
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        if (!newReview.trim() || newReview.trim().length < 10) {
            alert('Yorum en az 10 karakter olmalıdır');
            return;
        }

        setSubmittingReview(true);
        try {
            await reviewAPI.create({
                content_id: content.id,
                review_text: newReview.trim()
            });
            setNewReview('');
            await loadReviews();
        } catch (error) {
            console.error('Yorum ekleme hatası:', error);
            alert('Yorum eklenirken bir hata oluştu');
        } finally {
            setSubmittingReview(false);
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
                    <button onClick={() => navigate('/search')} className="btn-back">
                        Aramaya Dön
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="content-detail-page">
            <Navbar />

            <div className="content-detail-container">
                {/* Hero Section */}
                <div className="content-hero">
                    <div className="content-hero-overlay"></div>
                    <img
                        src={content.poster_url || 'https://via.placeholder.com/1920x1080?text=No+Image'}
                        alt={content.title}
                        className="content-hero-bg"
                    />
                    <div className="content-hero-content">
                        <div className="content-poster-section">
                            <img
                                src={content.poster_url || 'https://via.placeholder.com/300x450?text=No+Image'}
                                alt={content.title}
                                className="content-poster"
                                onError={(e) => {
                                    e.target.src = 'https://via.placeholder.com/300x450?text=No+Image';
                                }}
                            />
                        </div>
                        <div className="content-info-section">
                            <h1 className="content-title">{content.title}</h1>

                            <div className="content-meta">
                                {content.year && (
                                    <span className="meta-item">
                                        <Calendar size={16} />
                                        {content.year}
                                    </span>
                                )}
                                {content.duration && (
                                    <span className="meta-item">
                                        <Clock size={16} />
                                        {content.duration} dk
                                    </span>
                                )}
                                {content.pages && (
                                    <span className="meta-item">
                                        <Book size={16} />
                                        {content.pages} sayfa
                                    </span>
                                )}
                                {content.director && (
                                    <span className="meta-item">
                                        <User size={16} />
                                        {content.director}
                                    </span>
                                )}
                                {content.author && (
                                    <span className="meta-item">
                                        <User size={16} />
                                        {content.author}
                                    </span>
                                )}
                            </div>

                            {content.genres && content.genres.length > 0 && (
                                <div className="content-genres">
                                    {content.genres.map((genre, index) => (
                                        <span key={index} className="genre-tag">
                                            {genre}
                                        </span>
                                    ))}
                                </div>
                            )}

                            <div className="content-rating-section">
                                <div className="platform-rating">
                                    <div className="rating-label">Platform Puanı</div>
                                    <div className="rating-value">
                                        <Star className="fill-yellow-400 text-yellow-400" size={28} />
                                        <span className="rating-number">
                                            {content.platform_rating || 'N/A'}
                                        </span>
                                        <span className="rating-total">
                                            / 10 ({content.total_ratings || 0} oy)
                                        </span>
                                    </div>
                                </div>

                                <div className="user-rating">
                                    <div className="rating-label">Puanınız</div>
                                    {renderStars(userRating, true, 28)}
                                    {userRating > 0 && (
                                        <span className="user-rating-text">{userRating}/10</span>
                                    )}
                                </div>
                            </div>

                            {/* Library Actions */}
                            <div className="library-actions">
                                {type === 'film' ? (
                                    <>
                                        <button
                                            className={`library-btn ${libraryStatus === 'watched' ? 'active' : ''}`}
                                            onClick={() => handleLibraryAction('watched')}
                                        >
                                            <BookmarkCheck size={18} />
                                            İzledim
                                        </button>
                                        <button
                                            className={`library-btn ${libraryStatus === 'to_watch' ? 'active' : ''}`}
                                            onClick={() => handleLibraryAction('to_watch')}
                                        >
                                            <BookmarkPlus size={18} />
                                            İzlenecek
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            className={`library-btn ${libraryStatus === 'read' ? 'active' : ''}`}
                                            onClick={() => handleLibraryAction('read')}
                                        >
                                            <BookmarkCheck size={18} />
                                            Okudum
                                        </button>
                                        <button
                                            className={`library-btn ${libraryStatus === 'to_read' ? 'active' : ''}`}
                                            onClick={() => handleLibraryAction('to_read')}
                                        >
                                            <BookmarkPlus size={18} />
                                            Okunacak
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Description */}
                {content.description && (
                    <div className="content-section">
                        <h2>Açıklama</h2>
                        <p className="content-description">{content.description}</p>
                    </div>
                )}

                {/* Reviews Section */}
                <div className="content-section">
                    <h2>Yorumlar ({reviews.length})</h2>

                    {/* Add Review Form */}
                    <form onSubmit={handleReviewSubmit} className="review-form">
                        <textarea
                            placeholder="Yorumunuzu yazın... (En az 10 karakter)"
                            value={newReview}
                            onChange={(e) => setNewReview(e.target.value)}
                            className="review-textarea"
                            rows="4"
                        />
                        <button
                            type="submit"
                            className="review-submit-btn"
                            disabled={submittingReview || newReview.trim().length < 10}
                        >
                            {submittingReview ? 'Gönderiliyor...' : 'Yorum Yap'}
                        </button>
                    </form>

                    {/* Reviews List */}
                    <div className="reviews-list">
                        {reviews.length === 0 ? (
                            <p className="no-reviews">Henüz yorum yapılmamış. İlk yorumu siz yapın!</p>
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
                                                <span className="review-date">
                                                    {new Date(review.created_at).toLocaleDateString('tr-TR')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <p className="review-text">{review.review_text}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContentDetail;