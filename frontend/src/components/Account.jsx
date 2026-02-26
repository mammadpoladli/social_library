import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { authAPI, profileAPI, libraryAPI, customListAPI, followAPI, activityAPI } from '../services/api';
import { Book, Film, Star, MessageCircle, Plus, Edit2, UserPlus, UserMinus, LogOut, Home as HomeIcon, X, Camera, Trash2, List } from 'lucide-react';
import Navbar from './Navbar';
import toast from 'react-hot-toast';
import './Account.css';

const API_URL = import.meta.env.VITE_API_URL || 'https://social-library-api.onrender.com';

function Account() {
    const navigate = useNavigate();
    const { userId } = useParams();
    const fileInputRef = useRef(null);

    const [currentUser, setCurrentUser] = useState(null);
    const [profileUser, setProfileUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('watched');

    const [isEditing, setIsEditing] = useState(false);
    const [editBio, setEditBio] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isAvatarDeleted, setIsAvatarDeleted] = useState(false);


    const [library, setLibrary] = useState({ watched: [], toWatch: [], read: [], toRead: [] });
    const [libraryStats, setLibraryStats] = useState({ watched: 0, toWatch: 0, read: 0, toRead: 0 });

    const [customLists, setCustomLists] = useState([]);
    const [recentActivities, setRecentActivities] = useState([]);

    const [showNewListModal, setShowNewListModal] = useState(false);
    const [newListName, setNewListName] = useState('');

    const [statModal, setStatModal] = useState({
        show: false,
        title: '',
        type: '',
        data: [],
        loading: false
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(null);

    const isOwnProfile = !userId;

    useEffect(() => {
        loadData();
        return () => { if (previewUrl && !previewUrl.includes(API_URL)) URL.revokeObjectURL(previewUrl); };
    }, [userId]);

    const getFullAvatarUrl = (url) => {
        if (!url) return null;
        if (url.startsWith('http')) return url;
        return `${API_URL}${url}`;
    };

    const loadData = async () => {
        setLoading(true);
        setError(null);
        try {
            const meResponse = await authAPI.getMe();
            const currentUserData = meResponse?.data?.user;
            if (!currentUserData?.id) { navigate('/login'); return; }
            setCurrentUser(currentUserData);

            const profileUserId = userId || currentUserData.id;
            const profileResponse = await profileAPI.getProfile(profileUserId);
            const userData = profileResponse?.data?.profile;

            if (!userData?.id) throw new Error('Profil bilgileri alınamadı');
            setProfileUser(userData);

            setEditBio(userData.bio || '');
            setPreviewUrl(getFullAvatarUrl(userData.avatar_url));
            setIsAvatarDeleted(false);

            if (userData.library_stats) {
                setLibraryStats({
                    watched: parseInt(userData.library_stats.watched) || 0,
                    toWatch: parseInt(userData.library_stats.to_watch) || 0,
                    read: parseInt(userData.library_stats.read) || 0,
                    toRead: parseInt(userData.library_stats.to_read) || 0
                });
            }

            if (userData.library && Array.isArray(userData.library)) {
                const org = {
                    watched: userData.library.filter(i => i.status === 'watched' && i.type === 'film'),
                    toWatch: userData.library.filter(i => i.status === 'to_watch' && i.type === 'film'),
                    read: userData.library.filter(i => i.status === 'read' && i.type === 'kitap'),
                    toRead: userData.library.filter(i => i.status === 'to_read' && i.type === 'kitap')
                };
                setLibrary(org);
            } else {
                await loadLibrary(profileUserId);
            }

            await Promise.all([
                loadCustomLists(profileUserId),
                loadRecentActivities(profileUserId)
            ]);

        } catch (err) {
            console.error('Veri hatası:', err);
            if (err.response?.status === 401) { localStorage.removeItem('token'); navigate('/login'); }
            else setError(err.message || 'Hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const loadLibrary = async (id) => {
        try {
            const response = await libraryAPI.getUserLibrary(id);
            const data = response.data.library || [];

            const org = {
                watched: data.filter(i => i.status === 'watched' && i.type === 'film'),
                toWatch: data.filter(i => i.status === 'to_watch' && i.type === 'film'),
                read: data.filter(i => i.status === 'read' && i.type === 'kitap'),
                toRead: data.filter(i => i.status === 'to_read' && i.type === 'kitap')
            };
            setLibrary(org);

            const statsResponse = await libraryAPI.getUserLibraryStats(id);
            const apiStats = statsResponse.data.stats;
            if (apiStats) {
                setLibraryStats({
                    watched: parseInt(apiStats.watched) || 0,
                    toWatch: parseInt(apiStats.to_watch) || 0,
                    read: parseInt(apiStats.read) || 0,
                    toRead: parseInt(apiStats.to_read) || 0
                });
            }
        } catch (error) {
            console.error("Kütüphane yüklenirken hata:", error);
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith('image/')) { toast.error('Sadece resim dosyası seçebilirsiniz.'); return; }
            setSelectedFile(file);
            setIsAvatarDeleted(false);
            const newPreviewUrl = URL.createObjectURL(file);
            setPreviewUrl(newPreviewUrl);
        }
    };

    const handleDeleteAvatar = () => {
        setSelectedFile(null);
        setPreviewUrl(null);
        setIsAvatarDeleted(true);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleUpdateProfile = async () => {
        setSaving(true);
        try {
            const formData = new FormData();
            formData.append('bio', editBio);
            if (selectedFile) {
                formData.append('avatar', selectedFile);
            } else if (isAvatarDeleted) {
                formData.append('delete_avatar', 'true');
            }

            const response = await profileAPI.updateProfile(formData);
            setProfileUser(response.data.user);
            setEditBio(response.data.user.bio || '');
            setPreviewUrl(getFullAvatarUrl(response.data.user.avatar_url));
            setSelectedFile(null);
            setIsAvatarDeleted(false);
            setIsEditing(false);

            toast.success('Profil başarıyla güncellendi!');
        } catch (error) {
            toast.error('Profil güncellenemedi: ' + (error.response?.data?.error || error.message));
        } finally {
            setSaving(false);
        }
    };

    const handleOpenStatModal = async (type) => {
        let title = '';
        let endpointType = '';

        if (type === 'followers') { title = 'Takipçiler'; endpointType = 'users'; }
        else if (type === 'following') { title = 'Takip Edilenler'; endpointType = 'users'; }
        else if (type === 'content') { title = 'Kütüphane İçerikleri'; endpointType = 'content'; }
        else if (type === 'lists') { title = 'Özel Listeler'; endpointType = 'lists'; }

        setStatModal({ show: true, title, type: endpointType, data: [], loading: true });

        try {
            let data = [];
            if (type === 'followers') {
                const res = await followAPI.getFollowers(profileUser.id);
                data = res.data.followers || [];
            } else if (type === 'following') {
                const res = await followAPI.getFollowing(profileUser.id);
                data = res.data.following || [];
            } else if (type === 'content') {
                const res = await libraryAPI.getUserLibrary(profileUser.id);
                data = res.data.library || [];
            } else if (type === 'lists') {
                const res = await customListAPI.getUserLists(profileUser.id);
                data = res.data.lists || [];
            }
            setStatModal(prev => ({ ...prev, data, loading: false }));
        } catch (e) {
            console.error(e);
            toast.error('Veriler yüklenemedi');
            setStatModal(prev => ({ ...prev, loading: false }));
        }
    };

    const loadCustomLists = async (id) => {
        try {
            const res = await customListAPI.getUserLists(id);
            setCustomLists(res.data.lists || []);
        } catch (error) {
            console.error("Liste yükleme hatası", error);
        }
    };

    const loadRecentActivities = async (id) => {
        try {
            const res = await activityAPI.getUserActivities(id, 1);
            setRecentActivities(res.data.activities?.slice(0, 10) || []);
        } catch (error) {
            console.error("Aktivite yükleme hatası", error);
        }
    };

    const handleCreateList = async () => {
        if (!newListName.trim()) return;
        try {
            await customListAPI.createList({ name: newListName });
            loadCustomLists(profileUser.id);
            setNewListName('');
            setShowNewListModal(false);
            toast.success('Yeni liste oluşturuldu');
        } catch (e) {
            toast.error('Liste oluşturulamadı');
        }
    };

    const handleFollowToggle = async () => {
        try {
            if (profileUser.is_following) {
                await followAPI.unfollowUser(profileUser.id);
                toast.success('Takipten çıkıldı');
            } else {
                await followAPI.followUser(profileUser.id);
                toast.success('Takip edildi');
            }
            setProfileUser(prev => ({
                ...prev,
                is_following: !prev.is_following,
                followers_count: prev.is_following ? prev.followers_count - 1 : prev.followers_count + 1
            }));
        } catch (e) {
            toast.error('Takip işlemi başarısız');
        }
    };

    const handleLogout = () => { localStorage.removeItem('token'); navigate('/login'); };

    const renderLibraryContent = () => {
        const items = library[activeTab] || [];
        if (items.length === 0) return <div className="empty-library"><Film size={48} className="empty-icon" /><p>Henüz içerik eklenmemiş</p></div>;
        return (
            <div className="library-grid">
                {items.map(item => (
                    <div key={item.id} className="library-card" onClick={() => navigate(`/content/${item.content_id}?type=${item.type}`)}>
                        <div className="library-card-image"><img src={item.poster_url || '/placeholder-poster.jpg'} alt={item.title} onError={(e)=>{e.target.src='https://via.placeholder.com/150x225?text=No+Image'}}/></div>
                        <div className="library-card-content"><h4 className="library-card-title" title={item.title}>{item.title}</h4>{item.rating && <div className="library-card-rating"><Star size={14} className="star-filled"/><span>{item.rating}/10</span></div>}</div>
                    </div>
                ))}
            </div>
        );
    };

    const getTotalContentCount = () => {
        return (libraryStats.watched || 0) +
            (libraryStats.read || 0) +
            (libraryStats.toWatch || 0) +
            (libraryStats.toRead || 0);
    };

    if (loading) return <div className="account-wrapper"><Navbar /><div className="account-loading"><div className="spinner"></div></div></div>;
    if (!profileUser) return <div className="account-wrapper"><Navbar /><div className="account-error"><p>Profil yüklenemedi</p></div></div>;

    const avatarSrc = isEditing && previewUrl ? previewUrl : getFullAvatarUrl(profileUser.avatar_url);

    return (
        <div className="account-wrapper">
            <Navbar />
            {error && <div className="error-banner">{error}</div>}

            <div className="account-container">
                <div className="profile-header">
                    <div className="profile-avatar-section">
                        <div className="profile-avatar">
                            {avatarSrc ? (
                                <img src={avatarSrc} alt={profileUser.username} />
                            ) : (
                                <div className="avatar-placeholder">{profileUser.username.charAt(0).toUpperCase()}</div>
                            )}
                        </div>

                        {isEditing && (
                            <div className="avatar-edit-buttons">
                                <input type="file" ref={fileInputRef} onChange={handleFileSelect} style={{ display: 'none' }} accept="image/*" />

                                <button className="btn-avatar-action upload" onClick={() => fileInputRef.current.click()}>
                                    <Camera size={16} />
                                    <span>Fotoğraf Yükle</span>
                                </button>

                                {(avatarSrc && !isAvatarDeleted) && (
                                    <button className="btn-avatar-action delete" onClick={handleDeleteAvatar}>
                                        <Trash2 size={16} />
                                        <span>Fotoğrafı Sil</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="profile-info-section">
                        <div className="profile-header-top">
                            <div>
                                <h1 className="profile-username">{profileUser.username}</h1>
                                {profileUser.created_at && <p className="profile-join-date">📅 Üyelik: {new Date(profileUser.created_at).toLocaleDateString('tr-TR')}</p>}
                            </div>
                            <div className="profile-actions-top">
                                {isOwnProfile ? (
                                    isEditing ? (
                                        <>
                                            <button className="action-button cancel" onClick={() => { setIsEditing(false); setSelectedFile(null); setIsAvatarDeleted(false); setPreviewUrl(getFullAvatarUrl(profileUser.avatar_url)); setEditBio(profileUser.bio); }}><X size={18} /> <span>İptal</span></button>
                                            <button className="action-button primary" onClick={handleUpdateProfile} disabled={saving}><Edit2 size={18} /> <span>{saving ? '...' : 'Kaydet'}</span></button>
                                        </>
                                    ) : (
                                        <>
                                            <button className="action-button primary" onClick={() => setIsEditing(true)}><Edit2 size={18} /> <span>Düzenle</span></button>
                                            <button className="action-button primary" onClick={() => setShowNewListModal(true)}><Plus size={18} /> <span>Yeni Liste</span></button>
                                        </>
                                    )
                                ) : (
                                    <button className={`action-button ${profileUser.is_following ? 'following' : 'primary'}`} onClick={handleFollowToggle}>
                                        {profileUser.is_following ? <><UserMinus size={18} /> <span>Takipten Çık</span></> : <><UserPlus size={18} /> <span>Takip Et</span></>}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="profile-stats">
                            <div className="stat-card clickable" onClick={() => handleOpenStatModal('content')}>
                                <span className="stat-value">{getTotalContentCount()}</span>
                                <span className="stat-label">İçerik</span>
                            </div>
                            <div className="stat-card clickable" onClick={() => handleOpenStatModal('followers')}>
                                <span className="stat-value">{profileUser.followers_count || 0}</span>
                                <span className="stat-label">Takipçi</span>
                            </div>
                            <div className="stat-card clickable" onClick={() => handleOpenStatModal('following')}>
                                <span className="stat-value">{profileUser.following_count || 0}</span>
                                <span className="stat-label">Takip</span>
                            </div>
                            <div className="stat-card clickable" onClick={() => handleOpenStatModal('lists')}>
                                <span className="stat-value">{customLists.length}</span>
                                <span className="stat-label">Liste</span>
                            </div>
                        </div>

                        {isEditing ? (
                            <div className="profile-edit-form">
                                <div className="form-group">
                                    <label>Biyografi</label>
                                    <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} placeholder="Kendinizden bahsedin..." rows="4" className="form-textarea" />
                                </div>
                            </div>
                        ) : (
                            <p className="profile-bio">{profileUser.bio || 'Henüz bir biyografi eklenmemiş.'}</p>
                        )}
                    </div>
                </div>

                <div className="profile-section">
                    <h2 className="section-title">Kütüphane</h2>
                    <div className="library-tabs">
                        <button className={`tab-button ${activeTab === 'watched' ? 'active' : ''}`} onClick={() => setActiveTab('watched')}>
                            <Film size={16} /><span>İzlediklerim</span>
                            <span className="tab-count">{libraryStats.watched}</span>
                        </button>
                        <button className={`tab-button ${activeTab === 'toWatch' ? 'active' : ''}`} onClick={() => setActiveTab('toWatch')}>
                            <Film size={16} /><span>İzlenecekler</span>
                            <span className="tab-count">{libraryStats.toWatch}</span>
                        </button>
                        <button className={`tab-button ${activeTab === 'read' ? 'active' : ''}`} onClick={() => setActiveTab('read')}>
                            <Book size={16} /><span>Okuduklarım</span>
                            <span className="tab-count">{libraryStats.read}</span>
                        </button>
                        <button className={`tab-button ${activeTab === 'toRead' ? 'active' : ''}`} onClick={() => setActiveTab('toRead')}>
                            <Book size={16} /><span>Okunacaklar</span>
                            <span className="tab-count">{libraryStats.toRead}</span>
                        </button>
                    </div>
                    <div className="library-content">{renderLibraryContent()}</div>
                </div>

                {customLists.length > 0 && (
                    <div className="profile-section">
                        <h2 className="section-title">Özel Listeler</h2>
                        <div className="custom-lists-grid">
                            {customLists.map(list => (
                                <div key={list.id} className="custom-list-card" onClick={() => navigate(`/lists/${list.id}`)}>
                                    <div className="custom-list-content"><h3>{list.name}</h3><p className="list-count">{list.item_count || 0} içerik</p></div>
                                    <div className="custom-list-icon"><Film size={24} /></div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {recentActivities.length > 0 && (
                    <div className="profile-section">
                        <h2 className="section-title">Son Aktiviteler</h2>
                        <div className="activities-list">
                            {recentActivities.map(activity => (
                                <div
                                    key={`${activity.activity_type}_${activity.id}`}
                                    className="activity-item clickable"
                                    onClick={() => navigate(`/content/${activity.content_id}?type=${activity.type}`)}
                                >
                                    <div className={`activity-icon ${activity.activity_type}`}>
                                        {activity.activity_type === 'rating' ? (<Star size={18} />) : (<MessageCircle size={18} />)}
                                    </div>

                                    <div className="activity-content">
                                        <div className="activity-header-row">
                                            <p className="activity-text">
                                                <span style={{fontWeight: '700'}}>{activity.title}</span>
                                                {activity.activity_type === 'rating'
                                                    ? ` - ${activity.rating}/10 puan verdi`
                                                    : ` hakkında yorum yaptı`}
                                            </p>
                                            <span className="activity-date">{new Date(activity.created_at).toLocaleDateString('tr-TR')}</span>
                                        </div>


                                        {activity.activity_type === 'review' && activity.review_text && (
                                            <p className="activity-snippet">
                                                "{activity.review_text.length > 100
                                                ? activity.review_text.substring(0, 100) + '...'
                                                : activity.review_text}"
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {isOwnProfile && (
                    <div className="profile-actions-bottom">
                        <button className="btn-bottom home" onClick={() => navigate('/home')}><HomeIcon size={18} /><span>Ana Sayfaya Git</span></button>
                        <button className="btn-bottom logout" onClick={handleLogout}><LogOut size={18} /><span>Çıkış Yap</span></button>
                    </div>
                )}


                {showNewListModal && (<div className="modal-overlay" onClick={() => setShowNewListModal(false)}><div className="modal-content" onClick={(e) => e.stopPropagation()}><h3 className="modal-title">Yeni Liste Oluştur</h3><input type="text" placeholder="Liste adı..." value={newListName} onChange={(e) => setNewListName(e.target.value)} className="modal-input" autoFocus onKeyPress={(e) => { if (e.key === 'Enter') { handleCreateList(); } }} /><div className="modal-actions"><button className="modal-button cancel" onClick={() => setShowNewListModal(false)}>İptal</button><button className="modal-button create" onClick={handleCreateList}>Oluştur</button></div></div></div>)}


                {statModal.show && (
                    <div className="modal-overlay" onClick={() => setStatModal({ ...statModal, show: false })}>
                        <div className="modal-content user-list-modal" onClick={e => e.stopPropagation()}>
                            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', borderBottom: '1px solid #f1f5f9', paddingBottom: '10px' }}>
                                <h3 className="modal-title" style={{ margin: 0, fontSize: '1.25rem', color: '#1e293b' }}>{statModal.title}</h3>
                                <button onClick={() => setStatModal({ ...statModal, show: false })} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={20} color="#64748b" /></button>
                            </div>
                            <div className="user-list-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                {statModal.loading ? (
                                    <div className="spinner" style={{ margin: '20px auto' }}></div>
                                ) : statModal.data.length === 0 ? (
                                    <p style={{ textAlign: 'center', color: '#94a3b8', padding: '20px' }}>Kayıt bulunamadı.</p>
                                ) : (
                                    <div className="user-list" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {statModal.type === 'users' && statModal.data.map(user => (
                                            <div key={user.id} className="user-list-item" onClick={() => { navigate(`/profile/${user.id}`); setStatModal({ ...statModal, show: false }); }}>
                                                <img src={getFullAvatarUrl(user.avatar_url) || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=667eea&color=fff`} alt={user.username} />
                                                <div className="user-list-info">
                                                    <span className="user-list-title">{user.username}</span>
                                                    {user.bio && <span className="user-list-sub">{user.bio.substring(0, 30)}...</span>}
                                                </div>
                                            </div>
                                        ))}

                                        {statModal.type === 'content' && statModal.data.map(item => (
                                            <div key={item.id} className="user-list-item" onClick={() => { navigate(`/content/${item.content_id}?type=${item.type}`); setStatModal({ ...statModal, show: false }); }}>
                                                <img src={item.poster_url || 'https://via.placeholder.com/40'} alt={item.title} style={{borderRadius: '4px'}} />
                                                <div className="user-list-info">
                                                    <span className="user-list-title">{item.title}</span>
                                                    <span className="user-list-sub">
                                                        {item.status === 'watched' ? 'İzlendi' : item.status === 'to_watch' ? 'İzlenecek' : item.status === 'read' ? 'Okundu' : 'Okunacak'}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}

                                        {statModal.type === 'lists' && statModal.data.map(list => (
                                            <div key={list.id} className="user-list-item" onClick={() => { navigate(`/lists/${list.id}`); setStatModal({ ...statModal, show: false }); }}>
                                                <div style={{width:40, height:40, background:'#e0e7ff', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center'}}><List size={20} color="#6366f1"/></div>
                                                <div className="user-list-info">
                                                    <span className="user-list-title">{list.name}</span>
                                                    <span className="user-list-sub">{list.item_count || 0} içerik</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Account;