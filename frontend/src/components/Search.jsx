import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, Film, Book, Star, Filter, X } from 'lucide-react';
import Navbar from './Navbar';
import { contentAPI } from '../services/api';
//import './Search.css';

const Search = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('film');
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [mode, setMode] = useState('popular'); // 'popular', 'search', 'top', 'filtered'

    // Filtre State'leri
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({ genre: '', year: '', minRating: '' });

    useEffect(() => {
        // Sekme değişince her şeyi sıfırla
        setResults([]);
        setPage(1);
        setHasMore(true);
        setQuery('');
        setMode('popular');
        setFilters({ genre: '', year: '', minRating: '' }); // Filtreleri temizle
        setShowFilters(false);
        loadData(1, 'popular', activeTab);
    }, [activeTab]);

    const loadData = async (pageNum, currentMode, currentType, searchQuery = '', currentFilters = {}) => {
        setLoading(true);
        try {
            let response;
            if (currentMode === 'search') {
                response = await contentAPI.search(searchQuery, currentType, pageNum);
            } else if (currentMode === 'top') {
                response = await contentAPI.getTopRated(currentType, pageNum);
            } else if (currentMode === 'filtered') {
                // Filtreleme isteği
                const params = {
                    type: currentType,
                    page: pageNum,
                    ...currentFilters
                };
                response = await contentAPI.filter(params);
            } else {
                response = await contentAPI.getPopular(currentType, pageNum);
            }

            const newItems = response.data.results || [];

            if (pageNum === 1) {
                setResults(newItems);
            } else {
                setResults(prev => {
                    const existingIds = new Set(prev.map(i => i.id || i.external_id));
                    const filtered = newItems.filter(i => !existingIds.has(i.id || i.external_id));
                    return [...prev, ...filtered];
                });
            }

            if (newItems.length === 0) setHasMore(false);

        } catch (error) {
            console.error('Veri yükleme hatası:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (!query.trim()) return;
        setMode('search');
        setPage(1);
        setHasMore(true);
        setShowFilters(false); // Arama yapınca filtreyi kapat
        loadData(1, 'search', activeTab, query);
    };

    const handleFilterApply = (e) => {
        e.preventDefault();
        setMode('filtered');
        setPage(1);
        setHasMore(true);
        setShowFilters(false);
        loadData(1, 'filtered', activeTab, '', filters);
    };

    const handleFilterClear = () => {
        setFilters({ genre: '', year: '', minRating: '' });
        setMode('popular');
        setPage(1);
        loadData(1, 'popular', activeTab);
        setShowFilters(false);
    };

    const loadMore = () => {
        const nextPage = page + 1;
        setPage(nextPage);
        loadData(nextPage, mode, activeTab, query, filters);
    };

    return (
        <div className="search-page">
            <Navbar />
            <div className="search-container">
                <div className="search-header">
                    <div className="search-tabs">
                        <button className={`search-tab ${activeTab === 'film' ? 'active' : ''}`} onClick={() => setActiveTab('film')}>
                            <Film size={18} /> Filmler
                        </button>
                        <button className={`search-tab ${activeTab === 'kitap' ? 'active' : ''}`} onClick={() => setActiveTab('kitap')}>
                            <Book size={18} /> Kitaplar
                        </button>
                    </div>

                    <form onSubmit={handleSearch} className="search-form">
                        <div className="search-input-wrapper">
                            <SearchIcon className="search-icon" size={20} />
                            <input
                                type="text"
                                className="search-input"
                                placeholder={`${activeTab === 'film' ? 'Film' : 'Kitap'} ara...`}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />
                        </div>
                        <button type="submit" className="search-button">Ara</button>
                        <button type="button" className="filter-button" onClick={() => setShowFilters(!showFilters)}>
                            <Filter size={18} /> Filtrele
                        </button>
                    </form>
                </div>

                {/* FILTRE PANELİ */}
                {showFilters && (
                    <div className="filter-panel fade-in">
                        <div className="filter-header">
                            <h3>Filtreler ({activeTab === 'film' ? 'Film' : 'Kitap'})</h3>
                            <button onClick={() => setShowFilters(false)} className="filter-close"><X size={20}/></button>
                        </div>
                        <form onSubmit={handleFilterApply} className="filter-form">
                            <div className="filter-group">
                                <label>Tür / Konu</label>
                                {activeTab === 'film' ? (
                                    <select value={filters.genre} onChange={e => setFilters({...filters, genre: e.target.value})}>
                                        <option value="">Tümü</option>
                                        <option value="Aksiyon">Aksiyon</option>
                                        <option value="Macera">Macera</option>
                                        <option value="Komedi">Komedi</option>
                                        <option value="Dram">Dram</option>
                                        <option value="Bilim Kurgu">Bilim Kurgu</option>
                                        <option value="Korku">Korku</option>
                                        <option value="Romantik">Romantik</option>
                                        <option value="Animasyon">Animasyon</option>
                                    </select>
                                ) : (
                                    <input
                                        type="text"
                                        placeholder="Örn: Tarih, Bilim, Roman"
                                        value={filters.genre}
                                        onChange={e => setFilters({...filters, genre: e.target.value})}
                                    />
                                )}
                            </div>
                            <div className="filter-group">
                                <label>Yıl</label>
                                <input
                                    type="number"
                                    placeholder="Örn: 2023"
                                    value={filters.year}
                                    onChange={e => setFilters({...filters, year: e.target.value})}
                                />
                            </div>
                            <div className="filter-group">
                                <label>Min. Puan</label>
                                <input
                                    type="number"
                                    placeholder="1 - 10"
                                    min="1" max="10" step="0.1"
                                    value={filters.minRating}
                                    onChange={e => setFilters({...filters, minRating: e.target.value})}
                                />
                            </div>
                            <div className="filter-actions">
                                <button type="button" className="filter-clear" onClick={handleFilterClear}>Temizle</button>
                                <button type="submit" className="filter-apply">Uygula</button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Filters / Quick Links */}
                {mode !== 'search' && mode !== 'filtered' && (
                    <div className="section-buttons">
                        <button className={`section-button ${mode === 'popular' ? 'active' : ''}`} onClick={() => { setMode('popular'); setPage(1); loadData(1, 'popular', activeTab); }}>Popüler</button>
                        <button className={`section-button ${mode === 'top' ? 'active' : ''}`} onClick={() => { setMode('top'); setPage(1); loadData(1, 'top', activeTab); }}>En İyiler</button>
                    </div>
                )}

                <h2 className="section-title">
                    {mode === 'search' ? `"${query}" Sonuçları` :
                        mode === 'filtered' ? 'Filtrelenmiş Sonuçlar' :
                            mode === 'popular' ? 'Popüler İçerikler' : 'En Yüksek Puanlılar'}
                </h2>

                <div className="content-grid">
                    {results.map((item, index) => (
                        <div
                            key={`${item.id}-${index}`}
                            className="content-card"
                            onClick={() => navigate(
                                `/content/${item.db_id || item.external_id || item.id}?type=${activeTab}`,
                                { state: { initialRating: item.rating } } // DÜZELTME: Puan taşınıyor
                            )}
                        >
                            <div className="content-card-image">
                                <img src={item.poster_url || 'https://via.placeholder.com/200x300?text=No+Image'} alt={item.title} onError={(e) => e.target.src='https://via.placeholder.com/200x300'} />
                                {item.rating && <div className="content-rating-badge"><Star size={12} fill="white" /> {Number(item.rating).toFixed(1)}</div>}
                            </div>
                            <div className="content-card-info">
                                <h3 className="content-card-title">{item.title}</h3>
                                <p className="content-card-year">{item.year || '?'}</p>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="load-more-container" style={{textAlign:'center', marginTop:'30px', marginBottom:'50px'}}>
                    {loading && <div className="spinner"></div>}
                    {!loading && hasMore && results.length > 0 && (
                        <button className="load-more-button" onClick={loadMore}>Daha Fazla Yükle</button>
                    )}
                    {!loading && results.length === 0 && (
                        <p style={{color:'#64748b'}}>Sonuç bulunamadı.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Search;