const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      unique: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid Indian mobile number'],
    },
    role: {
      type: String,
      enum: ['JOB_SEEKER', 'EMPLOYER', 'DEPARTMENT_OFFICER', 'SUPER_ADMIN'],
      required: true,
      default: 'JOB_SEEKER',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    blockedReason: String,
    lastLogin: Date,
    refreshToken: String,
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual populate
userSchema.virtual('seekerProfile', {
  ref: 'JobSeeker',
  localField: '_id',
  foreignField: 'user',
  justOne: true,
});

userSchema.virtual('employerProfile', {
  ref: 'Employer',
  localField: '_id',
  foreignField: 'user',
  justOne: true,
});

// Remove sensitive fields from JSON output
userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.refreshToken;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
