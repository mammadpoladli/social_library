// javascript
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, Film, Book, TrendingUp, Star, Filter, X } from 'lucide-react';
import Navbar from './Navbar';
import { contentAPI } from '../services/api';

const Search = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('film');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [popularContent, setPopularContent] = useState([]);
    const [topRatedContent, setTopRatedContent] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeSection, setActiveSection] = useState('popular');

    // Sayfalama state'leri
    const [currentPage, setCurrentPage] = useState({
        popular: 1,
        topRated: 1,
        search: 1
    });

    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        genre: '',
        year: '',
        minRating: ''
    });

    // Bölümler için paralel istekleri kontrol etmek üzere ref
    const fetchingRef = useRef({
        popular: false,
        topRated: false,
        search: false
    });

    // Yardımcı: benzersiz ID bul
    const getItemId = (item) => {
        return item.db_id || item.google_books_id || item.tmdb_id || item.id || `${item.title || ''}-${item.year || item.publishedDate || ''}`;
    };

    // Yardımcı: duplicate filtrele ve birleştir
    const mergeDedup = (prev, next) => {
        const seen = new Set(prev.map(getItemId));
        const filtered = (next || []).filter(i => {
            const id = getItemId(i);
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
        });
        return [...prev, ...filtered];
    };

    useEffect(() => {
        // Sekme değişince state'leri temizle ve sayfa 1'den yükle
        setPopularContent([]);
        setTopRatedContent([]);
        setSearchResults([]);
        setCurrentPage({ popular: 1, topRated: 1, search: 1 });

        // Her iki listeyi de başta yükle (paralel çalışsın)
        loadPopularContent(1);
        loadTopRatedContent(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

    const loadPopularContent = async (page = 1) => {
        if (fetchingRef.current.popular) return;
        fetchingRef.current.popular = true;
        setLoading(true);
        try {
            const response = await contentAPI.getPopular(activeTab, page);
            const results = response.data?.results || [];
            if (page === 1) {
                setPopularContent(results);
            } else {
                setPopularContent(prev => mergeDedup(prev, results));
            }
            setCurrentPage(prev => ({ ...prev, popular: page }));
        } catch (error) {
            console.error('Popüler içerikler yüklenemedi:', error);
        } finally {
            fetchingRef.current.popular = false;
            setLoading(false);
        }
    };

    const loadTopRatedContent = async (page = 1) => {
        if (fetchingRef.current.topRated) return;
        fetchingRef.current.topRated = true;
        setLoading(true);
        try {
            const response = await contentAPI.getTopRated(activeTab, page);
            const results = response.data?.results || [];
            if (page === 1) {
                setTopRatedContent(results);
            } else {
                setTopRatedContent(prev => mergeDedup(prev, results));
            }
            setCurrentPage(prev => ({ ...prev, topRated: page }));
        } catch (error) {
            console.error('En yüksek puanlılar yüklenemedi:', error);
        } finally {
            fetchingRef.current.topRated = false;
            setLoading(false);
        }
    };

    const handleSearch = async (e, page = 1) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!searchQuery.trim()) return;
        if (fetchingRef.current.search) return;

        fetchingRef.current.search = true;
        setLoading(true);
        setActiveSection('search');
        try {
            const response = await contentAPI.search(searchQuery, activeTab, page);
            const results = response.data?.results || [];
            if (page === 1) {
                setSearchResults(results);
            } else {
                setSearchResults(prev => mergeDedup(prev, results));
            }
            setCurrentPage(prev => ({ ...prev, search: page }));
        } catch (error) {
            console.error('Arama hatası:', error);
            alert('Arama sırasında bir hata oluştu');
        } finally {
            fetchingRef.current.search = false;
            setLoading(false);
        }
    };

    const handleFilterSubmit = async (e, page = 1) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (fetchingRef.current.search) return;

        fetchingRef.current.search = true;
        setLoading(true);
        setActiveSection('filtered');
        try {
            const response = await contentAPI.filter({
                type: activeTab,
                ...filters
            }, page);
            const results = response.data?.results || [];
            if (page === 1) {
                setSearchResults(results);
            } else {
                setSearchResults(prev => mergeDedup(prev, results));
            }
            setCurrentPage(prev => ({ ...prev, search: page }));
        } catch (error) {
            console.error('Filtreleme hatası:', error);
            alert('Filtreleme sırasında bir hata oluştu');
        } finally {
            fetchingRef.current.search = false;
            setLoading(false);
        }
    };

// javascript
// Eklenen/Değiştirilen parçalar - frontend/src/components/Search.jsx

// Yardımcı: bir bölüm için uygun API çağrısını yapar
    const fetchPageForSection = async (section, page) => {
        if (section === 'popular') {
            return await contentAPI.getPopular(activeTab, page);
        } else if (section === 'top-rated') {
            return await contentAPI.getTopRated(activeTab, page);
        } else if (section === 'search') {
            return await contentAPI.search(searchQuery, activeTab, page);
        } else { // 'filtered'
            return await contentAPI.filter({ type: activeTab, ...filters }, page);
        }
    };

// Yeni: "Daha Fazla" tıklanınca yeni benzersiz öğe gelene kadar istek gönderir, toplam süre aşıldığında uyarı verir
    const loadMoreUntilNew = async (timeoutMs = 8000) => {
        if (loading) return;
        const start = Date.now();

        // map activeSection -> state dizisi ve page key
        let pageKey = 'popular';
        let current = currentPage.popular;
        let existing = popularContent;
        if (activeSection === 'top-rated') {
            pageKey = 'topRated';
            current = currentPage.topRated;
            existing = topRatedContent;
        } else if (activeSection === 'search' || activeSection === 'filtered') {
            pageKey = 'search';
            current = currentPage.search;
            existing = searchResults;
        }

        let page = current + 1;
        const seen = new Set(existing.map(getItemId));
        // fetchingRef guard
        const fetchKey = (pageKey === 'topRated') ? 'topRated' : pageKey;
        if (fetchingRef.current[fetchKey]) return;
        fetchingRef.current[fetchKey] = true;
        setLoading(true);

        try {
            while (Date.now() - start < timeoutMs) {
                const response = await fetchPageForSection(activeSection, page);
                const results = response?.data?.results || [];

                // filtrelenmiş yeni öğeler
                const newItems = (results || []).filter(i => {
                    const id = getItemId(i);
                    if (!id || seen.has(id)) return false;
                    seen.add(id);
                    return true;
                });

                if (newItems.length > 0) {
                    // uygun state'e ekle
                    if (activeSection === 'popular') {
                        setPopularContent(prev => [...prev, ...newItems]);
                    } else if (activeSection === 'top-rated') {
                        setTopRatedContent(prev => [...prev, ...newItems]);
                    } else { // search / filtered
                        setSearchResults(prev => [...prev, ...newItems]);
                    }
                    setCurrentPage(prev => ({ ...prev, [pageKey]: page }));
                    return;
                }

                // yeni öğe yoksa sonraki sayfaya geç ve kısa bekle
                page += 1;
                await new Promise(r => setTimeout(r, 250));
            }

            // timeout olduysa uyar
            alert('Başka kitap bulunamıyor veya süre aşıldı.');
        } catch (err) {
            console.error('loadMoreUntilNew hata:', err);
            alert('Veri yüklenirken hata oluştu.');
        } finally {
            fetchingRef.current[fetchKey] = false;
            setLoading(false);
        }
    };

// handleLoadMore'i güncelle
    const handleLoadMore = () => {
        if (loading) return;
        loadMoreUntilNew(8000); // 8000 ms timeout, isterseniz değeri değiştirin
    };


    const clearFilters = () => {
        setFilters({
            genre: '',
            year: '',
            minRating: ''
        });
        setShowFilters(false);
        setActiveSection('popular');
        setCurrentPage({ popular: 1, topRated: 1, search: 1 });
    };

    const ContentCard = ({ item }) => {
        const handleClick = () => {
            const contentId = item.db_id || item.id;
            navigate(`/content/${contentId}?type=${activeTab}`);
        };

        return (
            <div className="content-card" onClick={handleClick}>
                <div className="content-card-image">
                    <img
                        src={item.poster_url || item.poster_path || item.thumbnail || 'https://via.placeholder.com/200x300?text=No+Image'}
                        alt={item.title}
                        onError={(e) => { e.target.src = 'https://via.placeholder.com/200x300?text=No+Image'; }}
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
        if (loading && popularContent.length === 0 && searchResults.length === 0) {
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
                        <ContentCard key={`${getItemId(item)}-${index}`} item={item} />
                    ))}
                </div>
                <div className="load-more-container" style={{ textAlign: 'center', marginTop: '2rem' }}>
                    <button
                        onClick={handleLoadMore}
                        disabled={loading}
                        className="load-more-button"
                        style={{
                            padding: '0.75rem 2rem',
                            backgroundColor: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '0.5rem',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            opacity: loading ? 0.6 : 1
                        }}
                    >
                        {loading ? 'Yükleniyor...' : 'Daha Fazla Göster'}
                    </button>
                </div>
            </div>
        );
    };

    return (
        <div className="search-page">
            <Navbar />

            <div className="search-container">
                <div className="search-header">
                    <div className="search-tabs">
                        <button
                            className={`search-tab ${activeTab === 'film' ? 'active' : ''}`}
                            onClick={() => {
                                setActiveTab('film');
                                setSearchQuery('');
                                setSearchResults([]);
                                setActiveSection('popular');
                                setCurrentPage({ popular: 1, topRated: 1, search: 1 });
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
                                setCurrentPage({ popular: 1, topRated: 1, search: 1 });
                            }}
                        >
                            <Book size={20} />
                            Kitaplar
                        </button>
                    </div>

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
                                    onChange={(e) => setFilters({ ...filters, genre: e.target.value })}
                                />
                            </div>
                            <div className="filter-group">
                                <label>Yıl</label>
                                <input
                                    type="number"
                                    placeholder="Örn: 2024"
                                    value={filters.year}
                                    onChange={(e) => setFilters({ ...filters, year: e.target.value })}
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
                                    onChange={(e) => setFilters({ ...filters, minRating: e.target.value })}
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

                <div className="section-buttons">
                    <button
                        className={`section-button ${activeSection === 'popular' ? 'active' : ''}`}
                        onClick={() => {
                            setActiveSection('popular');
                            setSearchQuery('');
                            setCurrentPage({ popular: 1, topRated: 1, search: 1 });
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
                            setCurrentPage({ popular: 1, topRated: 1, search: 1 });
                        }}
                    >
                        <Star size={18} />
                        En Yüksek Puanlılar
                    </button>
                </div>

                <div className="search-content">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
};

export default Search;
