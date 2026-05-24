const mongoose = require('mongoose');

const otpSessionSchema = new mongoose.Schema(
  {
    mobile: {
      type: String,
      required: true,
      index: true,
    },
    otp: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isExpired: {
      type: Boolean,
      default: false,
    },
    purpose: {
      type: String,
      enum: ['LOGIN', 'REGISTER', 'RESET'],
      default: 'LOGIN',
    },
    ipAddress: String,
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 }, // TTL index — auto delete
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('OtpSession', otpSessionSchema);
