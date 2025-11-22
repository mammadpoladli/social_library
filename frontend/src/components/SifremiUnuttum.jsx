import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import { authAPI } from '../services/api';

function SifremiUnuttum() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email) {
            setError('Lütfen e-posta adresinizi giriniz.');
            setLoading(false);
            return;
        }
        if (!emailRegex.test(email)) {
            setError('Geçerli bir e-posta adresi giriniz.');
            setLoading(false);
            return;
        }

        try {
            const response = await authAPI.sifremiunuttum({ email });
            
            setSuccess(true);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="auth-page">
                <div className="auth-container">
                    <div className="auth-card" style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
                            <CheckCircle size={70} color="#16a34a" />
                        </div>
                        <h2 className="auth-title">E-posta Gönderildi!</h2>
                        <p className="auth-subtitle">
                            <strong>{email}</strong> adresine şifre sıfırlama linki gönderildi.
                            Lütfen e-postanızı kontrol edin.
                        </p>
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
                    <button
                        onClick={() => window.history.back()}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: '#1e3a8a',
                            display: 'flex',
                            alignItems: 'center',
                            marginBottom: 16,
                            fontWeight: 600,
                            cursor: 'pointer',
                        }}
                    >
                        <ArrowLeft size={18} style={{ marginRight: 6 }} /> Geri
                    </button>

                    <h2 className="auth-title">Şifremi Unuttum</h2>
                    <p className="auth-subtitle">
                        E-posta adresinizi girin, size şifre sıfırlama linki gönderelim.
                    </p>

                    <form className="auth-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="email">
                                E-posta
                            </label>
                            <div className="password-field">
                                <Mail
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
                                    type="email"
                                    id="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="ornek@mail.com"
                                    className="form-input"
                                    style={{ paddingLeft: 36 }}
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        {error && <p className="error-text">{error}</p>}

                        <button type="submit" className="submit-button" disabled={loading}>
                            {loading ? 'Gönderiliyor...' : 'Sıfırlama Linki Gönder'}
                        </button>
                    </form>

                    <p className="auth-hint">
                        Şifrenizi hatırladınız mı?{' '}
                        <Link to="/login" style={{ color: '#1e40af', fontWeight: 600 }}>
                            Giriş Yap
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}

export default SifremiUnuttum;