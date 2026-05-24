const mongoose = require('mongoose');

const jobSeekerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    fullName: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    aadhaarNumber: { type: String, select: false },
    aadhaarMasked: { type: String, default: '' },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''] },
    district: { type: String, default: '' },
    mandal: { type: String, default: '' },
    address: {
      street: String,
      village: String,
      pincode: String,
    },
    addressText: { type: String, default: '' },
    sscMarks: { type: Number },
    interMarks: { type: Number },
    group: { type: String, default: '' },
    passedOutYear: { type: Number },
    highestQualification: {
      type: String,
      enum: ['SSC', 'Intermediate', 'Diploma', 'B.Tech', 'B.Sc', 'B.Com', 'BA', 'MCA', 'MBA', 'M.Tech', 'Other', ''],
      default: '',
    },
    skills: [{ type: String, trim: true }],
    computerSkills: { type: String, default: '' },
    resume: {
      filename: String,
      path: String,
      uploadedAt: Date,
    },
    profilePhoto: {
      filename: String,
      path: String,
    },
    isProfileComplete: { type: Boolean, default: false },
    jobAlerts: { type: Boolean, default: true },
    preferredDistricts: [String],
    preferredJobTypes: [String],
    totalApplications: { type: Number, default: 0 },
    selectedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Auto-mask Aadhaar
jobSeekerSchema.pre('save', function (next) {
  if (this.isModified('aadhaarNumber') && this.aadhaarNumber) {
    const digits = this.aadhaarNumber.replace(/\D/g, '');
    const last4 = digits.slice(-4);
    this.aadhaarMasked = `XXXX-XXXX-${last4}`;
  }
  next();
});

// Mark profile complete — all fields optional, just tracks completeness
jobSeekerSchema.pre('save', function (next) {
  const requiredFields = ['fullName', 'email', 'dateOfBirth', 'gender', 'highestQualification', 'district', 'skills'];
  const hasRequired = requiredFields.every((f) => {
    const val = this[f];
    if (Array.isArray(val)) return val.length > 0;
    return val !== undefined && val !== null && String(val).trim() !== '';
  });
  this.isProfileComplete = hasRequired;
  next();
});

module.exports = mongoose.model('JobSeeker', jobSeekerSchema);
