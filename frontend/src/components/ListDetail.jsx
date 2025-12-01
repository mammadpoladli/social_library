import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Minus, Film, Book, Calendar } from 'lucide-react'; // Minus eklendi
import Navbar from './Navbar';
import { customListAPI, authAPI } from '../services/api';
import './ListDetail.css';
import toast from 'react-hot-toast';

const ListDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [list, setList] = useState(null);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        setLoading(true);
        try {
            const userRes = await authAPI.getMe();
            setCurrentUser(userRes.data.user);

            const listRes = await customListAPI.getListDetails(id);
            setList(listRes.data.list);
            setItems(listRes.data.list.items || []);
        } catch (err) {
            console.error('Liste yüklenemedi:', err);
            setError('Liste bulunamadı veya erişim izniniz yok.');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteList = async () => {
        if (!window.confirm('Bu listeyi silmek istediğinize emin misiniz?')) return;
        // Not: window.confirm şimdilik kalsın, çünkü "Emin misin?" sorusu için modal yapmak gerekir.
        // Ama işlem sonucunu toast ile gösterebiliriz:

        try {
            await customListAPI.deleteList(id);
            toast.success('Liste silindi'); // Başarılı
            navigate('/account');
        } catch (error) {
            toast.error('Liste silinemedi'); // Hata
        }
    };

    const handleRemoveItem = async (e, itemId) => {
        e.stopPropagation();
        if (!window.confirm('Listeden çıkarmak istediğinize emin misiniz?')) return;

        try {
            await customListAPI.removeItemFromList(id, itemId);
            setItems(prev => prev.filter(item => item.id !== itemId));
            toast.success('İçerik listeden çıkarıldı'); // Başarılı
        } catch (error) {
            toast.error('İşlem başarısız'); // Hata
        }
    };

    if (loading) {
        return (
            <div className="list-detail-page">
                <Navbar />
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Liste yükleniyor...</p>
                </div>
            </div>
        );
    }

    if (error || !list) {
        return (
            <div className="list-detail-page">
                <Navbar />
                <div className="error-container">
                    <p>{error || 'Liste bulunamadı'}</p>
                    <button onClick={() => navigate('/account')} className="btn-back">Geri Dön</button>
                </div>
            </div>
        );
    }

    const isOwner = currentUser && currentUser.id === list.user_id;

    return (
        <div className="list-detail-page">
            <Navbar />

            <div className="list-container">
                <div className="list-header">
                    <button onClick={() => navigate(-1)} className="back-link">
                        <ArrowLeft size={20} /> Listelere Dön
                    </button>

                    <div className="list-info">
                        <div className="list-title-row">
                            <h1>{list.name}</h1>
                            {isOwner && (
                                <button onClick={handleDeleteList} className="btn-delete-list" title="Listeyi Sil">
                                    <Minus size={18} /> Listeyi Sil
                                </button>
                            )}
                        </div>
                        {list.description && <p className="list-description">{list.description}</p>}
                        <div className="list-meta">
                            <span><Calendar size={14} /> {new Date(list.created_at).toLocaleDateString('tr-TR')}</span>
                            <span>•</span>
                            <span>{items.length} içerik</span>
                        </div>
                    </div>
                </div>

                <div className="list-items-grid">
                    {items.length === 0 ? (
                        <div className="empty-list">
                            <p>Bu listede henüz içerik yok.</p>
                            {isOwner && (
                                <button onClick={() => navigate('/search')} className="btn-primary">
                                    İçerik Ekle
                                </button>
                            )}
                        </div>
                    ) : (
                        items.map(item => (
                            <div
                                key={item.id}
                                className="list-item-card"
                                onClick={() => navigate(`/content/${item.content_id}?type=${item.type}`)}
                            >
                                <div className="item-poster-wrapper">
                                    <img
                                        src={item.poster_url || 'https://via.placeholder.com/300x450'}
                                        alt={item.title}
                                        className="item-poster"
                                    />
                                    {isOwner && (
                                        <button
                                            className="btn-remove-item"
                                            onClick={(e) => handleRemoveItem(e, item.id)}
                                            title="Listeden Çıkar"
                                        >
                                            {/* Kalın bir Eksi işareti */}
                                            <Minus size={20} strokeWidth={3} />
                                        </button>
                                    )}
                                    <div className="item-type-badge">
                                        {item.type === 'film' ? <Film size={12} /> : <Book size={12} />}
                                    </div>
                                </div>
                                <div className="item-info">
                                    <h3 className="item-title">{item.title}</h3>
                                    <p className="item-sub">{item.year || item.director || item.author}</p>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default ListDetail;