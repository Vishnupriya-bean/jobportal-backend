const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'APPLICATION_RECEIVED',
        'APPLICATION_SHORTLISTED',
        'APPLICATION_REJECTED',
        'APPLICATION_SELECTED',
        'INTERVIEW_SCHEDULED',
        'JOB_MATCH',
        'SKILL_PROGRAM_REMINDER',
        'EMPLOYER_VERIFIED',
        'EMPLOYER_REJECTED',
        'SYSTEM',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    link: String,
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    metadata: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
