const express = require('express');
const router = express.Router();
const {
    register,
    login,
    getMe,
    sifremiunuttum,
    validateResetToken,
    resetPassword
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/sifremi-unuttum', sifremiunuttum);
router.get('/validate-token/:token', validateResetToken);
router.post('/reset-password/:token', resetPassword);

module.exports = router;