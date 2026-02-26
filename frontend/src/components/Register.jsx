import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

function Register() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        passwordConfirm: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.passwordConfirm) {
            toast.error('Şifreler eşleşmiyor!');
            return;
        }

        setLoading(true);

        try {
            const response = await authAPI.register(formData);
            localStorage.setItem('token', response.data.token);
            toast.success('Hesabınız oluşturuldu! Hoş geldiniz.');
            navigate('/account');
        } catch (err) {
            const errorMsg = err.response?.data?.error || 'Kayıt başarısız';
            setError(errorMsg);
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2 className="auth-title">Kayıt Ol</h2>
                <p className="auth-subtitle">Yeni hesabınızı oluşturun</p>
                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label htmlFor="username" className="form-label">Kullanıcı Adı</label>
                        <input
                            id="username"
                            type="text"
                            name="username"
                            placeholder="kullaniciadi"
                            value={formData.username}
                            onChange={handleChange}
                            required
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="reg-email" className="form-label">E-posta</label>
                        <input
                            id="reg-email"
                            type="email"
                            name="email"
                            placeholder="ornek@mail.com"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="reg-password" className="form-label">Şifre</label>
                        <div className="password-field">
                            <input
                                id="reg-password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                className="form-input"
                            />
                            <button
                                type="button"
                                className="toggle-password"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                            >
                                {showPassword ? 'Gizle' : 'Göster'}
                            </button>
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="passwordConfirm" className="form-label">Şifre Tekrar</label>
                        <div className="password-field">
                            <input
                                id="passwordConfirm"
                                type={showPasswordConfirm ? 'text' : 'password'}
                                name="passwordConfirm"
                                placeholder="••••••••"
                                value={formData.passwordConfirm}
                                onChange={handleChange}
                                required
                                className="form-input"
                            />
                            <button
                                type="button"
                                className="toggle-password"
                                onClick={() => setShowPasswordConfirm((v) => !v)}
                                aria-label={showPasswordConfirm ? 'Şifreyi gizle' : 'Şifreyi göster'}
                            >
                                {showPasswordConfirm ? 'Gizle' : 'Göster'}
                            </button>
                        </div>
                    </div>

                    {error && <p className="error-text" role="alert">{error}</p>}

                    <button
                        type="submit"
                        disabled={loading}
                        className="submit-button"
                    >
                        {loading ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
                    </button>
                </form>
                <p className="auth-hint">
                    Zaten hesabınız var mı?{' '}
                    <a href="/login" style={{ color: '#007bff', textDecoration: 'underline' }}>
                        Giriş yap
                    </a>
                </p>
            </div>
        </div>
    );
}

export default Register;