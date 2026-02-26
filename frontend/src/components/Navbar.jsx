import { useNavigate, useLocation } from 'react-router-dom';
import { Search, User, Home as HomeIcon, BookOpen, Menu, X, Bell } from 'lucide-react';
import { useState, useEffect } from 'react';
import { authAPI, notificationAPI } from '../services/api';
import './Navbar.css';

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);


    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const response = await authAPI.getMe();
                setUser(response.data.user);
            } catch (error) {
                console.error('Kullanıcı bilgisi alınamadı:', error);
            }
        };
        fetchUser();
    }, []);

    useEffect(() => {
        if (user) {
            loadNotifications();
            const interval = setInterval(loadNotifications, 60000);
            return () => clearInterval(interval);
        }
    }, [user]);

    const loadNotifications = async () => {
        try {
            const res = await notificationAPI.getAll();
            setNotifications(res.data.notifications || []);
            setUnreadCount(res.data.unread_count || 0);
        } catch (error) {
            console.error('Bildirim hatası:', error);
        }
    };

    const handleNotificationClick = async () => {
        setShowNotifications(!showNotifications);
        if (!showNotifications && unreadCount > 0) {
            try {
                await notificationAPI.markAllRead();
                setUnreadCount(0);
            } catch (error) {
                console.error('Okundu işaretleme hatası:', error);
            }
        }
    };

    const handleNotificationItemClick = (notif) => {
        setShowNotifications(false);

        if (notif.type === 'follow') {
            navigate(`/profile/${notif.actor_id}`);
        }
        else if (['like', 'comment', 'reply'].includes(notif.type)) {
            if (notif.content_id && notif.content_type) {
                navigate(`/content/${notif.content_id}?type=${notif.content_type}`);
            } else {
                console.warn('Bildirim detayına gidilemedi, eksik bilgi.');
                navigate('/home');
            }
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        setMobileMenuOpen(false);
        navigate('/login');
    };

    const isActive = (path) => location.pathname.startsWith(path);

    const navItems = [
        { path: '/home', label: 'Ana Sayfa', icon: HomeIcon },
        { path: '/search', label: 'Keşfet', icon: Search },
        { path: '/library', label: 'Kütüphanem', icon: BookOpen },
    ];

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    };

    return (
        <nav className="navbar">
            <div className="navbar-container">
                <div className="navbar-content">
                    <div
                        className="navbar-logo"
                        onClick={() => {
                            navigate('/home');
                            setMobileMenuOpen(false);
                        }}
                    >
                        Sosyal Kütüphane
                    </div>

                    <div className="navbar-desktop">
                        <div className="nav-links">
                            {navItems.map(({ path, label, icon: Icon }) => (
                                <button
                                    key={path}
                                    onClick={() => navigate(path)}
                                    className={`nav-link ${isActive(path) ? 'active' : ''}`}
                                >
                                    <Icon size={18} />
                                    <span>{label}</span>
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <div className="notification-wrapper" style={{ position: 'relative' }}>
                                <button
                                    onClick={handleNotificationClick}
                                    className="nav-icon-btn"
                                    style={{
                                        position: 'relative',
                                        background: 'none',
                                        border: 'none',
                                        color: '#cbd5e1',
                                        cursor: 'pointer',
                                        padding: '8px',
                                        display: 'flex',
                                        alignItems: 'center'
                                    }}
                                >
                                    <Bell size={20} />
                                    {unreadCount > 0 && (
                                        <span style={{
                                            position: 'absolute',
                                            top: '0',
                                            right: '0',
                                            background: '#ef4444',
                                            color: 'white',
                                            borderRadius: '50%',
                                            fontSize: '10px',
                                            padding: '2px 5px',
                                            fontWeight: 'bold',
                                            minWidth: '18px',
                                            textAlign: 'center'
                                        }}>
                                            {unreadCount > 9 ? '9+' : unreadCount}
                                        </span>
                                    )}
                                </button>

                                {showNotifications && (
                                    <div className="notification-dropdown fade-in" style={{
                                        position: 'absolute',
                                        top: '100%',
                                        right: '-50px',
                                        width: '320px',
                                        background: 'white',
                                        borderRadius: '12px',
                                        boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                                        zIndex: 1000,
                                        marginTop: '15px',
                                        maxHeight: '400px',
                                        overflowY: 'auto',
                                        border: '1px solid #e2e8f0'
                                    }}>
                                        <div style={{ padding: '15px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <h4 style={{ margin: 0, color: '#1e293b', fontSize: '15px' }}>Bildirimler</h4>
                                            {unreadCount > 0 && <span style={{fontSize: '12px', color: '#64748b'}}>Tümü okundu</span>}
                                        </div>

                                        {notifications.length === 0 ? (
                                            <div style={{ padding: '30px 20px', textAlign: 'center', color: '#94a3b8' }}>
                                                <Bell size={32} style={{ opacity: 0.3, marginBottom: '10px' }} />
                                                <p style={{ margin: 0, fontSize: '14px' }}>Henüz bildirim yok</p>
                                            </div>
                                        ) : (
                                            <div>
                                                {notifications.map(notif => (
                                                    <div
                                                        key={notif.id}
                                                        onClick={() => handleNotificationItemClick(notif)}
                                                        style={{
                                                            padding: '12px 15px',
                                                            borderBottom: '1px solid #f8fafc',
                                                            display: 'flex',
                                                            gap: '12px',
                                                            cursor: 'pointer',
                                                            backgroundColor: notif.is_read ? 'white' : '#f8fafc',
                                                            transition: 'background 0.2s'
                                                        }}
                                                        onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                                                        onMouseLeave={(e) => e.currentTarget.style.background = notif.is_read ? 'white' : '#f8fafc'}
                                                    >
                                                        <img
                                                            src={notif.actor_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(notif.actor_name)}&background=random`}
                                                            style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }}
                                                            alt="avatar"
                                                        />
                                                        <div style={{ flex: 1 }}>
                                                            <div style={{ fontSize: '13px', color: '#334155', lineHeight: '1.4' }}>
                                                                <span style={{ fontWeight: '600', color: '#0f172a' }}>{notif.actor_name}</span>
                                                                {notif.type === 'like' && ' gönderini beğendi.'}
                                                                {notif.type === 'comment' && ' gönderine yorum yaptı.'}
                                                                {notif.type === 'reply' && ' yorumuna yanıt verdi.'}
                                                                {notif.type === 'follow' && ' seni takip etmeye başladı.'}
                                                            </div>
                                                            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                                                                {formatDate(notif.created_at)}
                                                            </div>
                                                        </div>
                                                        {!notif.is_read && (
                                                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6', alignSelf: 'center' }}></div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="user-menu">
                                <button className="user-button">
                                    {user?.avatar_url ? (
                                        <img
                                            src={user.avatar_url}
                                            alt={user.username}
                                            className="user-avatar"
                                        />
                                    ) : (
                                        <div className="user-avatar-placeholder">
                                            <User size={18} />
                                        </div>
                                    )}
                                    <span className="user-name">{user?.username || 'Kullanıcı'}</span>
                                </button>

                                <div className="dropdown-menu">
                                    <button
                                        onClick={() => navigate(`/account`)}
                                        className="dropdown-item"
                                    >
                                        Profilim
                                    </button>
                                    <div className="dropdown-divider"></div>
                                    <button
                                        onClick={handleLogout}
                                        className="dropdown-item logout"
                                    >
                                        Çıkış Yap
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <button
                        className="mobile-menu-toggle"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        aria-label="Menu"
                    >
                        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>

                {mobileMenuOpen && (
                    <div className="mobile-menu fade-in">
                        <div className="mobile-nav-links">
                            {navItems.map(({ path, label, icon: Icon }) => (
                                <button
                                    key={path}
                                    onClick={() => {
                                        navigate(path);
                                        setMobileMenuOpen(false);
                                    }}
                                    className={`mobile-nav-link ${isActive(path) ? 'active' : ''}`}
                                >
                                    <Icon size={18} />
                                    <span>{label}</span>
                                </button>
                            ))}

                            <button
                                onClick={() => {
                                    navigate('/home');
                                    setMobileMenuOpen(false);
                                }}
                                className="mobile-nav-link"
                            >
                                <Bell size={18} />
                                <span>Bildirimler {unreadCount > 0 && `(${unreadCount})`}</span>
                            </button>
                        </div>
                        <div className="mobile-user-section">
                            <button
                                onClick={() => {
                                    navigate(`/account`);
                                    setMobileMenuOpen(false);
                                }}
                                className="mobile-user-button"
                            >
                                {user?.avatar_url ? (
                                    <img
                                        src={user.avatar_url}
                                        alt={user.username}
                                        className="user-avatar"
                                    />
                                ) : (
                                    <div className="user-avatar-placeholder">
                                        <User size={18} />
                                    </div>
                                )}
                                <span>{user?.username || 'Kullanıcı'}</span>
                            </button>
                            <button
                                onClick={handleLogout}
                                className="mobile-logout-button"
                            >
                                Çıkış Yap
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </nav>
    );
};

export default Navbar;