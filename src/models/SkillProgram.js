const mongoose = require('mongoose');

const skillProgramSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['IT & Technology', 'Manufacturing', 'Healthcare', 'Agriculture', 'Retail', 'Finance', 'Textile', 'Tourism', 'Construction', 'Other'],
      required: true,
    },
    skills: [String],
    eligibility: {
      minQualification: {
        type: String,
        enum: ['SSC', 'Intermediate', 'Diploma', 'Any'],
        default: 'Any',
      },
      ageMin: { type: Number, default: 18 },
      ageMax: { type: Number, default: 45 },
    },
    duration: {
      weeks: Number,
      hours: Number,
    },
    mode: {
      type: String,
      enum: ['Online', 'Offline', 'Hybrid'],
      default: 'Offline',
    },
    location: {
      district: String,
      address: String,
    },
    conductedBy: {
      type: String, // Training partner org name
    },
    governmentScheme: {
      name: String,
      fundedBy: String,
    },
    placementAssistance: {
      type: Boolean,
      default: true,
    },
    expectedSalaryRange: {
      min: { type: Number, default: 30000 },
      max: { type: Number, default: 70000 },
    },
    batchStartDate: Date,
    batchEndDate: Date,
    totalSeats: { type: Number, default: 30 },
    enrolledCount: { type: Number, default: 0 },
    completedCount: { type: Number, default: 0 },
    placedCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED'],
      default: 'UPCOMING',
    },
    image: {
      filename: String,
      path: String,
    },
    tags: [String],
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

skillProgramSchema.index({ category: 1, status: 1 });
skillProgramSchema.index({ skills: 1 });

module.exports = mongoose.model('SkillProgram', skillProgramSchema);
