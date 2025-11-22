const nodemailer = require('nodemailer');

// Email config kontrolü
const isEmailConfigured = () => {
    return process.env.EMAIL_HOST && 
           process.env.EMAIL_PORT && 
           process.env.EMAIL_USER && 
           process.env.EMAIL_PASSWORD &&
           process.env.EMAIL_FROM &&
           process.env.FRONTEND_URL;
};

let transporter = null;

if (isEmailConfigured()) {
    transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD,
        },
    });
} else {
    console.warn('⚠️  Email yapılandırması eksik. EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASSWORD, EMAIL_FROM ve FRONTEND_URL environment variable\'larını kontrol edin.');
}

const sendPasswordResetEmail = async (email, resetToken) => {
    if (!transporter) {
        throw new Error('Email yapılandırması eksik. Lütfen .env dosyanızı kontrol edin.');
    }

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    const mailOptions = {
        from: process.env.EMAIL_FROM,
        to: email,
        subject: 'Şifre Sıfırlama İsteği',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #1e40af;">Şifre Sıfırlama</h2>
                <p>Merhaba,</p>
                <p>Şifrenizi sıfırlamak için aşağıdaki linke tıklayın:</p>
                <a href="${resetUrl}" 
                   style="display: inline-block; padding: 12px 24px; background-color: #1e40af; 
                          color: white; text-decoration: none; border-radius: 5px; margin: 20px 0;">
                    Şifremi Sıfırla
                </a>
                <p>Bu link 1 saat geçerlidir.</p>
                <p>Eğer bu işlemi siz yapmadıysanız, bu e-postayı görmezden gelebilirsiniz.</p>
                <hr style="margin: 30px 0; border: none; border-top: 1px solid #ddd;">
                <p style="color: #666; font-size: 12px;">Bu otomatik bir e-postadır, lütfen yanıtlamayın.</p>
            </div>
        `,
    };

    await transporter.sendMail(mailOptions);
};

module.exports = { sendPasswordResetEmail };