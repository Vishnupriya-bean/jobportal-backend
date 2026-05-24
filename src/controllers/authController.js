const User = require('../models/User');
const JobSeeker = require('../models/JobSeeker');
const Employer = require('../models/Employer');
const { sendOTP, verifyOTP } = require('../services/otpService');
const { generateTokens, setTokenCookies } = require('../middleware/auth');
const jwt = require('jsonwebtoken');

// @desc  Send OTP
// @route POST /api/auth/send-otp
// @access Public
const sendOTPController = async (req, res) => {
  const { mobile, purpose = 'LOGIN' } = req.body;

  if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number.' });
  }

  const result = await sendOTP(mobile, purpose, req.ip);
  res.status(200).json(result);
};

// @desc  Verify OTP & Login/Register
// @route POST /api/auth/verify-otp
// @access Public
const verifyOTPController = async (req, res) => {
  const { mobile, otp, role = 'JOB_SEEKER', purpose = 'LOGIN' } = req.body;

  if (!mobile || !otp) {
    return res.status(400).json({ success: false, message: 'Mobile and OTP are required.' });
  }

  const verification = await verifyOTP(mobile, otp, purpose);
  if (!verification.success) {
    return res.status(400).json(verification);
  }

  // Find or create user
  let user = await User.findOne({ mobile });
  let isNewUser = false;

  if (!user) {
    user = await User.create({ mobile, role, isVerified: true });
    isNewUser = true;
  } else {
    user.lastLogin = new Date();
    user.isVerified = true;
    await user.save();
  }

  const { accessToken, refreshToken } = generateTokens(user._id);

  // Save refresh token
  user.refreshToken = refreshToken;
  await user.save();

  setTokenCookies(res, accessToken, refreshToken);

  // Check profile completion
  let profileComplete = false;
  if (user.role === 'JOB_SEEKER') {
    const profile = await JobSeeker.findOne({ user: user._id });
    profileComplete = profile?.isProfileComplete || false;
  } else if (user.role === 'EMPLOYER') {
    const profile = await Employer.findOne({ user: user._id });
    profileComplete = !!profile;
  } else {
    profileComplete = true;
  }

  res.status(200).json({
    success: true,
    message: isNewUser ? 'Account created successfully.' : 'Login successful.',
    data: {
      user: user.toSafeJSON(),
      accessToken,
      isNewUser,
      profileComplete,
    },
  });
};

// @desc  Refresh access token
// @route POST /api/auth/refresh
// @access Public (with refresh token)
const refreshToken = async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;

  if (!token) {
    return res.status(401).json({ success: false, message: 'No refresh token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== token) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id);
    user.refreshToken = newRefreshToken;
    await user.save();

    setTokenCookies(res, accessToken, newRefreshToken);
    res.json({ success: true, accessToken });
  } catch (err) {
    res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
  }
};

// @desc  Logout
// @route POST /api/auth/logout
// @access Protected
const logout = async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { refreshToken: null });
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.json({ success: true, message: 'Logged out successfully.' });
};

// @desc  Get current user
// @route GET /api/auth/me
// @access Protected
const getMe = async (req, res) => {
  const user = await User.findById(req.user._id).select('-refreshToken');
  let profile = null;

  if (user.role === 'JOB_SEEKER') {
    profile = await JobSeeker.findOne({ user: user._id });
  } else if (user.role === 'EMPLOYER') {
    profile = await Employer.findOne({ user: user._id });
  }

  res.json({ success: true, data: { user, profile } });
};

module.exports = { sendOTPController, verifyOTPController, refreshToken, logout, getMe };
