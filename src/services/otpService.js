const twilio = require('twilio');
const OtpSession = require('../models/OtpSession');
const { OTP_EXPIRY_MINUTES, OTP_LENGTH, OTP_MAX_ATTEMPTS } = require('../config/constants');

const generateOTP = () => {
  return Math.floor(Math.pow(10, OTP_LENGTH - 1) + Math.random() * 9 * Math.pow(10, OTP_LENGTH - 1)).toString();
};

const sendOTPviaTwilio = async (mobile, otp) => {
  const messageParams = {
    body: `Your AP Employment Portal OTP is: ${otp}. Valid for ${OTP_EXPIRY_MINUTES} minutes. Do not share with anyone.`,
    to: `+91${mobile}`,
  };

  if (process.env.TWILIO_MESSAGING_SERVICE_SID) {
    messageParams.messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
  } else {
    messageParams.from = process.env.TWILIO_PHONE_NUMBER;
  }

  try {
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create(messageParams);
    return true;
  } catch (error) {
    console.error('❌ Twilio SMS dispatch error:', error);
    if (error.code === 20003 || error.message.includes('Authenticate')) {
      throw new Error('SMS configuration error: Invalid Twilio Auth Token. Please check backend/.env');
    } else if (error.code === 21608) {
      throw new Error(`Mobile number +91${mobile} is unverified. Since this is a Twilio trial account, you can only send to verified numbers.`);
    } else {
      throw new Error(`Twilio SMS dispatch failed: ${error.message}`);
    }
  }
};

const sendOTP = async (mobile, purpose = 'LOGIN', ipAddress = '') => {
  // Invalidate any existing OTPs for this mobile
  await OtpSession.deleteMany({ mobile, purpose, isVerified: false });

  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Save OTP session
  await OtpSession.create({
    mobile,
    otp,
    purpose,
    ipAddress,
    expiresAt,
  });

  // Send via Twilio (or log in demo mode)
  try {
    await sendOTPviaTwilio(mobile, otp);
    return {
      success: true,
      message: `OTP sent to +91${mobile.slice(0, 2)}XXXXXX${mobile.slice(-2)}`,
      expiresIn: OTP_EXPIRY_MINUTES * 60,
    };
  } catch (error) {
    console.error(`⚠️ Twilio SMS dispatch failed: ${error.message}`);
    return {
      success: false,
      message: error.message || 'Unable to send OTP. Please check your SMS gateway configuration.',
    };
  }
};

const verifyOTP = async (mobile, otp, purpose = 'LOGIN') => {
  const session = await OtpSession.findOne({
    mobile,
    purpose,
    isVerified: false,
    isExpired: false,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!session) {
    return { success: false, message: 'OTP expired or not found. Please request a new one.' };
  }

  if (session.attempts >= OTP_MAX_ATTEMPTS) {
    await OtpSession.findByIdAndUpdate(session._id, { isExpired: true });
    return { success: false, message: 'Too many incorrect attempts. Please request a new OTP.' };
  }

  if (session.otp !== otp.toString()) {
    await OtpSession.findByIdAndUpdate(session._id, { $inc: { attempts: 1 } });
    const remaining = OTP_MAX_ATTEMPTS - (session.attempts + 1);
    return {
      success: false,
      message: `Incorrect OTP. ${remaining} attempt(s) remaining.`,
    };
  }

  // Mark as verified
  await OtpSession.findByIdAndUpdate(session._id, { isVerified: true });
  return { success: true, message: 'OTP verified successfully.' };
};

module.exports = { sendOTP, verifyOTP, generateOTP };
