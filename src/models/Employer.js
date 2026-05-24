const mongoose = require('mongoose');

const employerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    companyType: {
      type: String,
      enum: ['Private Limited', 'Public Limited', 'Partnership', 'Proprietorship', 'Government PSU', 'NGO', 'Other'],
      default: 'Private Limited',
    },
    industry: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      maxlength: 1000,
    },
    website: String,
    logo: {
      filename: String,
      path: String,
    },
    address: {
      street: String,
      city: String,
      district: { type: String, required: true },
      pincode: String,
      state: { type: String, default: 'Andhra Pradesh' },
    },
    skills: [{ type: String }],
    packageDetails: String,
    experience: String,
    vacancies: {
      type: Number,
      min: 0,
      default: 0,
    },
    hrContact: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      mobile: String,
      designation: String,
    },
    gstin: String,
    panNumber: String,
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: 'PENDING',
    },
    verificationNote: String,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: Date,
    totalJobsPosted: {
      type: Number,
      default: 0,
    },
    totalHired: {
      type: Number,
      default: 0,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Employer', employerSchema);
