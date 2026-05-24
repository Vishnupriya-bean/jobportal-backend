const express = require('express');
const router = express.Router();
const { sendOTPController, verifyOTPController, refreshToken, logout, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { otpLimiter, authLimiter } = require('../middleware/rateLimiter');

router.post('/send-otp', otpLimiter, sendOTPController);
router.post('/verify-otp', authLimiter, verifyOTPController);
router.post('/refresh', refreshToken);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

module.exports = router;
