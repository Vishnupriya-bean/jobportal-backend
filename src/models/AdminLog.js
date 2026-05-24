const mongoose = require('mongoose');

const adminLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'USER_BLOCKED',
        'USER_UNBLOCKED',
        'EMPLOYER_APPROVED',
        'EMPLOYER_REJECTED',
        'JOB_SUSPENDED',
        'JOB_ACTIVATED',
        'USER_ROLE_CHANGED',
        'SYSTEM_SETTING_CHANGED',
        'DATA_EXPORTED',
        'PASSWORD_RESET',
        'BULK_ACTION',
        'LOGIN',
        'LOGOUT',
      ],
    },
    targetType: {
      type: String,
      enum: ['User', 'Employer', 'Job', 'Application', 'SkillProgram', 'System'],
    },
    targetId: mongoose.Schema.Types.ObjectId,
    targetDescription: String,
    details: mongoose.Schema.Types.Mixed,
    ipAddress: String,
    userAgent: String,
  },
  { timestamps: true }
);

adminLogSchema.index({ admin: 1, createdAt: -1 });
adminLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('AdminLog', adminLogSchema);
