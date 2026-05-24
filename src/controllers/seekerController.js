const JobSeeker = require('../models/JobSeeker');
const Application = require('../models/Application');
const Job = require('../models/Job');
const Notification = require('../models/Notification');

// @desc  Get seeker profile
// @route GET /api/seeker/profile
// @access Protected (JOB_SEEKER)
const getProfile = async (req, res) => {
  const profile = await JobSeeker.findOne({ user: req.user._id });
  // Return null data (not 404) so frontend can show empty form for new users
  res.json({ success: true, data: profile || null });
};

// @desc  Create / Update seeker profile
// @route POST /api/seeker/profile
// @access Protected (JOB_SEEKER)
const upsertProfile = async (req, res) => {
  // Works with both JSON body and FormData (multipart)
  const body = req.body || {};

  // Skills may come as repeated FormData 'skills' fields → array, or as JSON string/array
  let skills = body.skills;
  if (typeof skills === 'string') {
    // Could be comma-separated or a single value
    skills = skills.split(',').map(s => s.trim()).filter(Boolean);
  } else if (!Array.isArray(skills)) {
    skills = [];
  }

  const profileData = {
    user: req.user._id,
  };

  // Only include fields that were actually sent
  const fields = ['fullName', 'email', 'aadhaarNumber', 'dateOfBirth', 'gender', 'district',
    'mandal', 'highestQualification', 'computerSkills', 'addressText',
    'sscMarks', 'interMarks', 'group', 'passedOutYear'];

  fields.forEach(f => {
    if (body[f] !== undefined && body[f] !== '') {
      profileData[f] = body[f];
    }
  });

  if (skills.length > 0) profileData.skills = skills;

  // Handle file uploads
  if (req.files?.resume) {
    profileData.resume = {
      filename: req.files.resume[0].originalname,
      path: req.files.resume[0].path,
      uploadedAt: new Date(),
    };
  }
  if (req.files?.photo) {
    profileData.profilePhoto = {
      filename: req.files.photo[0].originalname,
      path: req.files.photo[0].path,
    };
  }

  // ── Manually handle Aadhaar masking ──────────────────────────────────────
  // findOneAndUpdate bypasses Mongoose pre-save hooks, so we must compute
  // aadhaarMasked ourselves here (mirrors the pre-save hook in JobSeeker.js)
  if (profileData.aadhaarNumber) {
    const digits = String(profileData.aadhaarNumber).replace(/\D/g, '');
    if (digits.length === 12) {
      profileData.aadhaarMasked = `XXXX-XXXX-${digits.slice(-4)}`;
    }
  }

  const profile = await JobSeeker.findOneAndUpdate(
    { user: req.user._id },
    { $set: profileData },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  // ── Manually recompute isProfileComplete ─────────────────────────────────
  // (pre-save hooks don't run on findOneAndUpdate)
  const requiredFields = ['fullName', 'email', 'dateOfBirth', 'gender', 'highestQualification', 'district', 'skills'];
  const isComplete = requiredFields.every(f => {
    const val = profile[f];
    if (Array.isArray(val)) return val.length > 0;
    return val !== undefined && val !== null && String(val).trim() !== '';
  });
  if (profile.isProfileComplete !== isComplete) {
    await JobSeeker.findByIdAndUpdate(profile._id, { $set: { isProfileComplete: isComplete } });
    profile.isProfileComplete = isComplete;
  }

  res.json({ success: true, data: profile, message: 'Profile updated successfully.' });
};


// @desc  Get my applications
// @route GET /api/seeker/applications
// @access Protected (JOB_SEEKER)
const getMyApplications = async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;
  const query = { applicant: req.user._id };
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [applications, total] = await Promise.all([
    Application.find(query)
      .populate({ path: 'job', populate: { path: 'employer', select: 'companyName logo' } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Application.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: applications,
    pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
  });
};

// @desc  Withdraw application
// @route PUT /api/seeker/applications/:id/withdraw
// @access Protected (JOB_SEEKER)
const withdrawApplication = async (req, res) => {
  const application = await Application.findOne({ _id: req.params.id, applicant: req.user._id });
  if (!application) return res.status(404).json({ success: false, message: 'Application not found.' });

  if (['SELECTED', 'REJECTED', 'WITHDRAWN'].includes(application.status)) {
    return res.status(400).json({ success: false, message: 'Cannot withdraw this application.' });
  }

  application.status = 'WITHDRAWN';
  application.statusHistory.push({ status: 'WITHDRAWN', note: 'Withdrawn by applicant' });
  await application.save();

  res.json({ success: true, message: 'Application withdrawn successfully.' });
};

// @desc  Get seeker dashboard stats
// @route GET /api/seeker/dashboard
// @access Protected (JOB_SEEKER)
const getDashboard = async (req, res) => {
  const profile = await JobSeeker.findOne({ user: req.user._id });

  const [
    totalApplications,
    shortlisted,
    selected,
    underReview,
  ] = await Promise.all([
    Application.countDocuments({ applicant: req.user._id }),
    Application.countDocuments({ applicant: req.user._id, status: 'SHORTLISTED' }),
    Application.countDocuments({ applicant: req.user._id, status: 'SELECTED' }),
    Application.countDocuments({ applicant: req.user._id, status: 'UNDER_REVIEW' }),
  ]);

  // Recent applications
  const recentApplications = await Application.find({ applicant: req.user._id })
    .populate({ path: 'job', select: 'title district salaryMin salaryMax employer', populate: { path: 'employer', select: 'companyName' } })
    .sort({ createdAt: -1 })
    .limit(5);

  res.json({
    success: true,
    data: {
      profile,
      stats: { totalApplications, shortlisted, selected, underReview, rejected: totalApplications - shortlisted - selected - underReview },
      recentApplications,
    },
  });
};

module.exports = { getProfile, upsertProfile, getMyApplications, withdrawApplication, getDashboard };
