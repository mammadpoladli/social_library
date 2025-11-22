import React, { useState, useEffect } from 'react';
import { Lock, CheckCircle, XCircle } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

function SifreSifirla() {
    const { token } = useParams();
    const navigate = useNavigate();
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [validating, setValidating] = useState(true);
    const [tokenValid, setTokenValid] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        validateToken();
    }, [token]);

    const validateToken = async () => {
        try {
            await authAPI.validateResetToken(token);
            setTokenValid(true);
        } catch (err) {
            setError(err.response?.data?.error || 'Link doğrulanamadı');
        } finally {
            setValidating(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        if (!newPassword || !confirmPassword) {
            setError('Lütfen tüm alanları doldurunuz.');
            setLoading(false);
            return;
        }
        if (newPassword.length < 6) {
            setError('Şifre en az 6 karakter olmalıdır.');
            setLoading(false);
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('Şifreler eşleşmiyor.');
            setLoading(false);
            return;
        }

        try {
            await authAPI.resetPassword(token, {
                password: newPassword,
                passwordConfirm: confirmPassword,
            });

            setSuccess(true);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    if (validating) {
        return (
            <div className="auth-page">
                <div className="auth-container">
                    <div className="auth-card" style={{ textAlign: 'center' }}>
                        <p>Link doğrulanıyor...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!tokenValid) {
        return (
            <div className="auth-page">
                <div className="auth-container">
                    <div className="auth-card" style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
                            <XCircle size={70} color="#dc2626" />
                        </div>
                        <h2 className="auth-title">Geçersiz Link</h2>
                        <p className="auth-subtitle">{error}</p>
                        <button
                            onClick={() => navigate('/sifremiunuttum')}
                            className="submit-button"
                        >
                            Tekrar Dene
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="auth-page">
                <div className="auth-container">
                    <div className="auth-card" style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
                            <CheckCircle size={70} color="#16a34a" />
                        </div>
                        <h2 className="auth-title">Şifre Başarıyla Değiştirildi!</h2>
                        <p className="auth-subtitle">Artık yeni şifrenizle giriş yapabilirsiniz.</p>
                        <button
                            onClick={() => navigate('/login')}
                            className="submit-button"
                        >
                            Giriş Sayfasına Dön
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-page">
            <div className="auth-container">
                <div className="auth-card">
                    <h2 className="auth-title">Yeni Şifre Belirle</h2>
                    <p className="auth-subtitle">Yeni şifrenizi giriniz.</p>

                    <form className="auth-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="newPassword">
                                Yeni Şifre
                            </label>
                            <div className="password-field">
                                <Lock
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: 10,
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#1e3a8a',
                                    }}
                                />
                                <input
                                    type="password"
                                    id="newPassword"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="En az 6 karakter"
                                    className="form-input"
                                    style={{ paddingLeft: 36 }}
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label" htmlFor="confirmPassword">
                                Şifreyi Tekrar Girin
                            </label>
                            <div className="password-field">
                                <Lock
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        left: 10,
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#1e3a8a',
                                    }}
                                />
                                <input
                                    type="password"
                                    id="confirmPassword"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Tekrar şifre"
                                    className="form-input"
                                    style={{ paddingLeft: 36 }}
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        {error && <p className="error-text">{error}</p>}

                        <button type="submit" className="submit-button" disabled={loading}>
                            {loading ? 'Değiştiriliyor...' : 'Şifremi Değiştir'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}

export default SifreSifirla;