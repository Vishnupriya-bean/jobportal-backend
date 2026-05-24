const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employer',
      required: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      maxlength: 5000,
    },
    requirements: [String],
    responsibilities: [String],
    skills: {
      type: [String],
      required: [true, 'At least one skill is required'],
    },
    qualificationRequired: {
      type: String,
      enum: ['SSC', 'Intermediate', 'Diploma', 'B.Tech', 'B.Sc', 'B.Com', 'BA', 'MCA', 'MBA', 'M.Tech', 'Any Graduate', 'Any'],
      required: true,
    },
    experienceRequired: {
      type: String,
      enum: ['Fresher', '0-1 years', '1-2 years', '2-3 years', '3-5 years', '5+ years'],
      default: 'Fresher',
    },
    jobType: {
      type: String,
      enum: ['Full Time', 'Part Time', 'Contract', 'Internship', 'Temporary'],
      default: 'Full Time',
    },
    salaryMin: {
      type: Number,
      required: true,
    },
    salaryMax: {
      type: Number,
      required: true,
    },
    district: {
      type: String,
      required: true,
    },
    location: {
      city: String,
      address: String,
    },
    vacancies: {
      type: Number,
      required: true,
      min: 1,
    },
    applicationDeadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'CLOSED', 'DRAFT', 'SUSPENDED'],
      default: 'ACTIVE',
    },
    isGovernmentScheme: {
      type: Boolean,
      default: false,
    },
    schemeDetails: String,
    tags: [String],
    totalApplications: {
      type: Number,
      default: 0,
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Index for search
jobSchema.index({ title: 'text', description: 'text', skills: 'text' });
jobSchema.index({ district: 1, status: 1 });
jobSchema.index({ skills: 1 });

module.exports = mongoose.model('Job', jobSchema);
