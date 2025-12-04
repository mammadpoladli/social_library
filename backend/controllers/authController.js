const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const pool = require('../config/database');
const { sendPasswordResetEmail } = require('../config/email');


const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE,
    });
};


exports.register = async (req, res) => {
    try {
        const { username, email, password, passwordConfirm } = req.body;


        if (!username || !email || !password || !passwordConfirm) {
            return res.status(400).json({ error: 'Tüm alanları doldurun' });
        }

        if (password !== passwordConfirm) {
            return res.status(400).json({ error: 'Şifreler eşleşmiyor' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Şifre en az 6 karakter olmalı' });
        }


        const emailCheck = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        if (emailCheck.rows.length > 0) {
            return res.status(400).json({ error: 'Bu e-posta zaten kullanımda' });
        }


        const usernameCheck = await pool.query(
            'SELECT * FROM users WHERE username = $1',
            [username]
        );

        if (usernameCheck.rows.length > 0) {
            return res.status(400).json({ error: 'Bu kullanıcı adı zaten kullanımda' });
        }


        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);


        const result = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, created_at',
            [username, email, passwordHash]
        );

        const user = result.rows[0];
        const token = generateToken(user.id);

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
            },
        });
    } catch (error) {
        console.error('Kayıt hatası:', error);
        res.status(500).json({ error: 'Kayıt sırasında bir hata oluştu' });
    }
};


exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;


        if (!email || !password) {
            return res.status(400).json({ error: 'E-posta ve şifre gerekli' });
        }


        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'E-posta veya şifre hatalı' });
        }

        const user = result.rows[0];


        const isPasswordValid = await bcrypt.compare(password, user.password_hash);

        if (!isPasswordValid) {
            return res.status(401).json({ error: 'E-posta veya şifre hatalı' });
        }

        const token = generateToken(user.id);

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
            },
        });
    } catch (error) {
        console.error('Giriş hatası:', error);
        res.status(500).json({ error: 'Giriş sırasında bir hata oluştu' });
    }
};


exports.getMe = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, username, email, avatar_url, bio, created_at FROM users WHERE id = $1',
            [req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
        }

        res.json({ user: result.rows[0] });
    } catch (error) {
        console.error('Kullanıcı bilgisi hatası:', error);
        res.status(500).json({ error: 'Kullanıcı bilgisi alınamadı' });
    }
};


exports.sifremiunuttum = async (req, res) => {
    try {
        const { email } = req.body;

        console.log('Şifre sıfırlama isteği alındı:', email);


        if (!email) {
            return res.status(400).json({ error: 'E-posta gerekli' });
        }


        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Bu e-posta sistemde kayıtlı değil' });
        }

        const user = result.rows[0];


        const resetToken = crypto.randomBytes(32).toString('hex');
        const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');


        const expiresAt = new Date(Date.now() + 3600000);

        await pool.query(
            'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)',
            [user.id, hashedToken, expiresAt]
        );

        console.log('Token veritabanına kaydedildi');


        try {
            await sendPasswordResetEmail(email, resetToken);
            console.log('E-posta başarıyla gönderildi');
        } catch (emailError) {
            console.error('E-posta gönderme hatası:', emailError);
            return res.status(500).json({
                error: 'E-posta gönderilemedi. SMTP ayarlarınızı kontrol edin.',
                details: emailError.message
            });
        }

        res.json({
            success: true,
            message: 'Şifre sıfırlama linki e-posta adresinize gönderildi',
        });
    } catch (error) {
        console.error('Şifre sıfırlama hatası:', error);
        res.status(500).json({
            error: 'Doğrulama linki gönderimi sırasında bir hata oluştu',
            details: error.message
        });
    }
};


exports.validateResetToken = async (req, res) => {
    try {
        const { token } = req.params;

        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        const result = await pool.query(
            'SELECT * FROM password_reset_tokens WHERE token = $1 AND expires_at > NOW()',
            [hashedToken]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ error: 'Geçersiz veya süresi dolmuş token' });
        }

        res.json({ success: true, message: 'Token geçerli' });
    } catch (error) {
        console.error('Token doğrulama hatası:', error);
        res.status(500).json({ error: 'Token doğrulama hatası' });
    }
};


exports.resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password, passwordConfirm } = req.body;


        if (!password || !passwordConfirm) {
            return res.status(400).json({ error: 'Tüm alanları doldurun' });
        }

        if (password !== passwordConfirm) {
            return res.status(400).json({ error: 'Şifreler eşleşmiyor' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Şifre en az 6 karakter olmalı' });
        }

        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');


        const tokenResult = await pool.query(
            'SELECT * FROM password_reset_tokens WHERE token = $1 AND expires_at > NOW()',
            [hashedToken]
        );

        if (tokenResult.rows.length === 0) {
            return res.status(400).json({ error: 'Geçersiz veya süresi dolmuş token' });
        }

        const userId = tokenResult.rows[0].user_id;


        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);


        await pool.query(
            'UPDATE users SET password_hash = $1 WHERE id = $2',
            [passwordHash, userId]
        );


        await pool.query(
            'DELETE FROM password_reset_tokens WHERE user_id = $1',
            [userId]
        );

        res.json({
            success: true,
            message: 'Şifreniz başarıyla değiştirildi',
        });
    } catch (error) {
        console.error('Şifre sıfırlama hatası:', error);
        res.status(500).json({ error: 'Şifre sıfırlama sırasında bir hata oluştu' });
    }
};