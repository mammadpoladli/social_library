import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

function Login() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await authAPI.login(formData);
            localStorage.setItem('token', response.data.token);
            toast.success('Giriş başarılı! Yönlendiriliyorsunuz...');
            navigate('/account');
        } catch (err) {
            const errorMsg = err.response?.data?.error || 'Giriş başarısız';
            setError(errorMsg);
            toast.error(errorMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2 className="auth-title">Giriş Yap</h2>
                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="form-group">
                        <label htmlFor="email" className="form-label">E-posta</label>
                        <input
                            id="email"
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
                        <label htmlFor="password" className="form-label">Şifre</label>
                        <div className="password-field">
                            <input
                                id="password"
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

                        <Link to="/sifremiunuttum" style={{ color: '#007bff', textDecoration: 'underline', fontSize: 13 }}>
                            Şifremi Unuttum
                        </Link>


                    {error && <p className="error-text" role="alert">{error}</p>}

                    <button
                        type="submit"
                        disabled={loading}
                        className="submit-button"
                    >
                        {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                    </button>
                </form>
                <p className="auth-hint">
                    Hesabınız yok mu?{' '}
                    <Link to="/register" style={{ color: '#007bff', textDecoration: 'underline' }}>
                        Kayıt ol
                    </Link>
                </p>
            </div>
        </div>
    );
}
export default Login;
