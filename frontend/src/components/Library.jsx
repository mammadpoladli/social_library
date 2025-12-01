import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, Book, List, Star, Filter, CheckCircle, Clock, Search } from 'lucide-react';
import Navbar from './Navbar';
import { authAPI, libraryAPI, customListAPI } from '../services/api';
import './Library.css';

const Library = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('all'); // 'all', 'film', 'kitap', 'lists'
    const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'finished', 'planned'
    const [searchQuery, setSearchQuery] = useState('');

    const [libraryItems, setLibraryItems] = useState([]);
    const [customLists, setCustomLists] = useState([]);
    const [stats, setStats] = useState({ movies: 0, books: 0, lists: 0 });

    useEffect(() => {
        loadLibraryData();
    }, []);

    const loadLibraryData = async () => {
        setLoading(true);
        try {
            const userRes = await authAPI.getMe();
            const userId = userRes.data.user.id;

            // Kütüphane ve Listeleri paralel çek
            const [libRes, listRes] = await Promise.all([
                libraryAPI.getUserLibrary(userId),
                customListAPI.getUserLists(userId)
            ]);

            const items = libRes.data.library || [];
            const lists = listRes.data.lists || [];

            setLibraryItems(items);
            setCustomLists(lists);

            // Basit istatistikler
            setStats({
                movies: items.filter(i => i.type === 'film').length,
                books: items.filter(i => i.type === 'kitap').length,
                lists: lists.length
            });

        } catch (error) {
            console.error('Kütüphane verisi alınamadı:', error);
        } finally {
            setLoading(false);
        }
    };

    // FİLTRELEME MANTIĞI
    const getFilteredItems = () => {
        let items = libraryItems;

        // 1. Tip Filtresi (Film/Kitap)
        if (activeTab === 'film') {
            items = items.filter(i => i.type === 'film');
        } else if (activeTab === 'kitap') {
            items = items.filter(i => i.type === 'kitap');
        }

        // 2. Durum Filtresi (Bitenler/Planlananlar)
        if (statusFilter === 'finished') {
            items = items.filter(i => ['watched', 'read'].includes(i.status));
        } else if (statusFilter === 'planned') {
            items = items.filter(i => ['to_watch', 'to_read'].includes(i.status));
        }

        // 3. Arama Filtresi
        if (searchQuery) {
            items = items.filter(i => i.title.toLowerCase().includes(searchQuery.toLowerCase()));
        }

        return items;
    };

    const filteredItems = getFilteredItems();
    const filteredLists = customLists.filter(l => l.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const renderContent = () => {
        // LİSTELER SEKMESİ
        if (activeTab === 'lists') {
            if (filteredLists.length === 0) return <EmptyState type="list" />;
            return (
                <div className="lib-grid">
                    {filteredLists.map(list => (
                        <div key={list.id} className="lib-list-card" onClick={() => navigate(`/lists/${list.id}`)}>
                            <div className="lib-list-icon">
                                <List size={32} />
                            </div>
                            <div className="lib-list-info">
                                <h3>{list.name}</h3>
                                <p>{list.item_count || 0} içerik</p>
                            </div>
                        </div>
                    ))}
                </div>
            );
        }

        // FİLMLER VE KİTAPLAR
        if (filteredItems.length === 0) return <EmptyState type="content" />;

        return (
            <div className="lib-grid">
                {filteredItems.map(item => (
                    <div key={item.id} className="lib-card" onClick={() => navigate(`/content/${item.content_id}?type=${item.type}`)}>
                        <div className="lib-poster-wrapper">
                            <img
                                src={item.poster_url || 'https://via.placeholder.com/200x300'}
                                alt={item.title}
                                className="lib-poster"
                                onError={(e) => e.target.src='https://via.placeholder.com/200x300'}
                            />
                            <div className={`lib-status-badge ${item.status}`}>
                                {getStatusIcon(item.status)}
                                <span>{getStatusLabel(item.status)}</span>
                            </div>
                            {item.rating && (
                                <div className="lib-rating-badge">
                                    <Star size={10} fill="#fbbf24" stroke="none" />
                                    {item.rating}
                                </div>
                            )}
                        </div>
                        <div className="lib-info">
                            <h4 className="lib-title">{item.title}</h4>
                            <p className="lib-meta">
                                {item.type === 'film' ? <Film size={12}/> : <Book size={12}/>}
                                <span>{item.year || 'N/A'}</span>
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    // Yardımcı Fonksiyonlar
    const getStatusLabel = (status) => {
        const map = {
            'watched': 'İzlendi', 'to_watch': 'İzlenecek',
            'read': 'Okundu', 'to_read': 'Okunacak'
        };
        return map[status] || status;
    };

    const getStatusIcon = (status) => {
        if (['watched', 'read'].includes(status)) return <CheckCircle size={12} />;
        return <Clock size={12} />;
    };

    const EmptyState = ({ type }) => (
        <div className="lib-empty">
            {type === 'list' ? <List size={48} /> : <Film size={48} />}
            <h3>Burada hiç {type === 'list' ? 'liste' : 'içerik'} yok.</h3>
            <button onClick={() => navigate('/search')} className="btn-browse">Keşfetmeye Başla</button>
        </div>
    );

    if (loading) return <div className="lib-page"><Navbar /><div className="spinner-container"><div className="spinner"></div></div></div>;

    return (
        <div className="lib-page">
            <Navbar />
            <div className="lib-container">
                {/* HEADER & STATS */}
                <div className="lib-header">
                    <div className="lib-title-section">
                        <h1>Kütüphanem</h1>
                        <p className="lib-subtitle">Tüm koleksiyonunuz tek bir yerde.</p>
                    </div>
                    <div className="lib-stats">
                        <div className="stat-pill">
                            <Film size={16} /> <span>{stats.movies} Film</span>
                        </div>
                        <div className="stat-pill">
                            <Book size={16} /> <span>{stats.books} Kitap</span>
                        </div>
                        <div className="stat-pill">
                            <List size={16} /> <span>{stats.lists} Liste</span>
                        </div>
                    </div>
                </div>

                {/* CONTROLS */}
                <div className="lib-controls">
                    <div className="lib-tabs">
                        <button className={`lib-tab ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>Tümü</button>
                        <button className={`lib-tab ${activeTab === 'film' ? 'active' : ''}`} onClick={() => setActiveTab('film')}>Filmler</button>
                        <button className={`lib-tab ${activeTab === 'kitap' ? 'active' : ''}`} onClick={() => setActiveTab('kitap')}>Kitaplar</button>
                        <button className={`lib-tab ${activeTab === 'lists' ? 'active' : ''}`} onClick={() => setActiveTab('lists')}>Listelerim</button>
                    </div>

                    <div className="lib-filters">
                        {activeTab !== 'lists' && (
                            <select
                                className="lib-select"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="all">Tüm Durumlar</option>
                                <option value="finished">Bitirdiklerim (İzlendi/Okundu)</option>
                                <option value="planned">Planlananlar (İzlenecek/Okunacak)</option>
                            </select>
                        )}
                        <div className="lib-search">
                            <Search size={16} className="lib-search-icon"/>
                            <input
                                type="text"
                                placeholder="Kütüphanede ara..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                {/* CONTENT */}
                <div className="lib-content">
                    {renderContent()}
                </div>
            </div>
        </div>
    );
};

export default Library;