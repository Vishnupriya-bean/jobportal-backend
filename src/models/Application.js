const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    seekerProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobSeeker',
      required: true,
    },
    employer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employer',
      required: true,
    },
    coverLetter: {
      type: String,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: [
        'APPLIED',
        'UNDER_REVIEW',
        'SHORTLISTED',
        'ASSESSMENT',
        'INTERVIEW_SCHEDULED',
        'SELECTED',
        'REJECTED',
        'WITHDRAWN',
      ],
      default: 'APPLIED',
    },
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: String,
      },
    ],
    resumeSnapshot: {
      filename: String,
      path: String,
    },
    assessmentScore: Number,
    interviewDate: Date,
    interviewMode: {
      type: String,
      enum: ['In-Person', 'Video', 'Phone'],
    },
    interviewLink: String,
    employerNote: String,
    rejectionReason: String,
    offerDetails: {
      salary: Number,
      joiningDate: Date,
      offerLetter: String,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent duplicate applications
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
applicationSchema.index({ applicant: 1, status: 1 });
applicationSchema.index({ employer: 1, status: 1 });

module.exports = mongoose.model('Application', applicationSchema);
