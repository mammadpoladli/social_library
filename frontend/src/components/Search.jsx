import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, Film, Book, TrendingUp, Star, Filter, X } from 'lucide-react';
import Navbar from './Navbar';
import { contentAPI } from '../services/api';

const Search = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('film'); // 'film' veya 'kitap'
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [popularContent, setPopularContent] = useState([]);
    const [topRatedContent, setTopRatedContent] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeSection, setActiveSection] = useState('popular'); // 'popular', 'top-rated', 'search'

    // Filtreleme state'leri
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        genre: '',
        year: '',
        minRating: ''
    });

    // Sayfa yüklendiğinde popüler içerikleri getir
    useEffect(() => {
        loadPopularContent();
        loadTopRatedContent();
    }, [activeTab]);

    const loadPopularContent = async () => {
        setLoading(true);
        try {
            const response = await contentAPI.getPopular(activeTab);
            setPopularContent(response.data.results || []);
        } catch (error) {
            console.error('Popüler içerikler yüklenemedi:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadTopRatedContent = async () => {
        try {
            const response = await contentAPI.getTopRated(activeTab);
            setTopRatedContent(response.data.results || []);
        } catch (error) {
            console.error('En yüksek puanlılar yüklenemedi:', error);
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;

        setLoading(true);
        setActiveSection('search');
        try {
            const response = await contentAPI.search(searchQuery, activeTab);
            setSearchResults(response.data.results || []);
        } catch (error) {
            console.error('Arama hatası:', error);
            alert('Arama sırasında bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleFilterSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setActiveSection('filtered');
        try {
            const response = await contentAPI.filter({
                type: activeTab,
                ...filters
            });
            setSearchResults(response.data.results || []);
        } catch (error) {
            console.error('Filtreleme hatası:', error);
            alert('Filtreleme sırasında bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const clearFilters = () => {
        setFilters({
            genre: '',
            year: '',
            minRating: ''
        });
        setShowFilters(false);
        setActiveSection('popular');
    };

    const ContentCard = ({ item }) => {
        const handleClick = () => {
            // db_id varsa onu kullan, yoksa external_id kullan
            const contentId = item.db_id || item.id;
            navigate(`/content/${contentId}?type=${activeTab}`);
        };

        return (
            <div
                className="content-card"
                onClick={handleClick}
            >
                <div className="content-card-image">
                    <img
                        src={item.poster_url || item.poster_path || item.thumbnail || 'https://via.placeholder.com/200x300?text=No+Image'}
                        alt={item.title}
                        onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/200x300?text=No+Image';
                        }}
                    />
                    {item.vote_average && (
                        <div className="content-rating-badge">
                            <Star size={14} className="fill-yellow-400 text-yellow-400" />
                            <span>{parseFloat(item.vote_average).toFixed(1)}</span>
                        </div>
                    )}
                </div>
                <div className="content-card-info">
                    <h3 className="content-card-title" title={item.title}>
                        {item.title}
                    </h3>
                    <p className="content-card-year">
                        {item.year || item.release_date?.split('-')[0] || item.publishedDate?.split('-')[0] || 'Bilinmiyor'}
                    </p>
                    {item.authors && item.authors.length > 0 && (
                        <p className="content-card-author">
                            {item.authors.join(', ')}
                        </p>
                    )}
                </div>
            </div>
        );
    };

    const renderContent = () => {
        if (loading) {
            return (
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Yükleniyor...</p>
                </div>
            );
        }

        let contentToShow = [];
        let sectionTitle = '';

        if (activeSection === 'search' || activeSection === 'filtered') {
            contentToShow = searchResults;
            sectionTitle = activeSection === 'search'
                ? `"${searchQuery}" için sonuçlar`
                : 'Filtrelenmiş Sonuçlar';
        } else if (activeSection === 'top-rated') {
            contentToShow = topRatedContent;
            sectionTitle = 'En Yüksek Puanlılar';
        } else {
            contentToShow = popularContent;
            sectionTitle = 'Popüler İçerikler';
        }

        if (contentToShow.length === 0) {
            return (
                <div className="empty-state">
                    <p>İçerik bulunamadı</p>
                </div>
            );
        }

        return (
            <div>
                <h2 className="section-title">{sectionTitle}</h2>
                <div className="content-grid">
                    {contentToShow.map((item, index) => (
                        <ContentCard key={`${item.id || item.google_books_id || item.tmdb_id}-${index}`} item={item} />
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="search-page">
            <Navbar />

            <div className="search-container">
                {/* Header with Search and Tabs */}
                <div className="search-header">
                    <div className="search-tabs">
                        <button
                            className={`search-tab ${activeTab === 'film' ? 'active' : ''}`}
                            onClick={() => {
                                setActiveTab('film');
                                setSearchQuery('');
                                setSearchResults([]);
                                setActiveSection('popular');
                            }}
                        >
                            <Film size={20} />
                            Filmler
                        </button>
                        <button
                            className={`search-tab ${activeTab === 'kitap' ? 'active' : ''}`}
                            onClick={() => {
                                setActiveTab('kitap');
                                setSearchQuery('');
                                setSearchResults([]);
                                setActiveSection('popular');
                            }}
                        >
                            <Book size={20} />
                            Kitaplar
                        </button>
                    </div>

                    {/* Search Form */}
                    <form onSubmit={handleSearch} className="search-form">
                        <div className="search-input-wrapper">
                            <SearchIcon size={20} className="search-icon" />
                            <input
                                type="text"
                                placeholder={`${activeTab === 'film' ? 'Film' : 'Kitap'} ara...`}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="search-input"
                            />
                        </div>
                        <button type="submit" className="search-button">
                            Ara
                        </button>
                        <button
                            type="button"
                            className="filter-button"
                            onClick={() => setShowFilters(!showFilters)}
                        >
                            <Filter size={18} />
                            Filtrele
                        </button>
                    </form>
                </div>

                {/* Filter Panel */}
                {showFilters && (
                    <div className="filter-panel">
                        <div className="filter-header">
                            <h3>Filtreler</h3>
                            <button onClick={() => setShowFilters(false)} className="filter-close">
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleFilterSubmit} className="filter-form">
                            <div className="filter-group">
                                <label>Tür</label>
                                <input
                                    type="text"
                                    placeholder="Örn: Drama, Aksiyon"
                                    value={filters.genre}
                                    onChange={(e) => setFilters({...filters, genre: e.target.value})}
                                />
                            </div>
                            <div className="filter-group">
                                <label>Yıl</label>
                                <input
                                    type="number"
                                    placeholder="Örn: 2024"
                                    value={filters.year}
                                    onChange={(e) => setFilters({...filters, year: e.target.value})}
                                    min="1900"
                                    max={new Date().getFullYear()}
                                />
                            </div>
                            <div className="filter-group">
                                <label>Minimum Puan</label>
                                <input
                                    type="number"
                                    placeholder="1-10 arası"
                                    value={filters.minRating}
                                    onChange={(e) => setFilters({...filters, minRating: e.target.value})}
                                    min="1"
                                    max="10"
                                    step="0.1"
                                />
                            </div>
                            <div className="filter-actions">
                                <button type="button" onClick={clearFilters} className="filter-clear">
                                    Temizle
                                </button>
                                <button type="submit" className="filter-apply">
                                    Uygula
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Section Buttons */}
                <div className="section-buttons">
                    <button
                        className={`section-button ${activeSection === 'popular' ? 'active' : ''}`}
                        onClick={() => {
                            setActiveSection('popular');
                            setSearchQuery('');
                        }}
                    >
                        <TrendingUp size={18} />
                        Popüler
                    </button>
                    <button
                        className={`section-button ${activeSection === 'top-rated' ? 'active' : ''}`}
                        onClick={() => {
                            setActiveSection('top-rated');
                            setSearchQuery('');
                        }}
                    >
                        <Star size={18} />
                        En Yüksek Puanlılar
                    </button>
                </div>

                {/* Content Grid */}
                <div className="search-content">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
};

export default Search;