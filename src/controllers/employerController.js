const Employer = require('../models/Employer');
const Application = require('../models/Application');
const Job = require('../models/Job');
const JobSeeker = require('../models/JobSeeker');
const Notification = require('../models/Notification');

// @desc  Register / upsert employer profile
// @route POST /api/employer/register
// @access Protected (EMPLOYER)
const registerEmployer = async (req, res) => {
  const existing = await Employer.findOne({ user: req.user._id });
  const isApproved = existing && existing.verificationStatus === 'APPROVED';

  const updateData = {
    ...req.body,
    user: req.user._id,
  };

  if (!isApproved) {
    updateData.verificationStatus = 'PENDING';
    updateData.verifiedAt = undefined;
    updateData.verifiedBy = undefined;
  }

  const employer = await Employer.findOneAndUpdate(
    { user: req.user._id },
    updateData,
    { new: true, upsert: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    data: employer,
    message: isApproved
      ? 'Employer profile updated successfully.'
      : 'Employer profile submitted. Pending department verification.',
  });
};

// @desc  Get employer profile
// @route GET /api/employer/profile
// @access Protected (EMPLOYER)
const getProfile = async (req, res) => {
  const employer = await Employer.findOne({ user: req.user._id });
  if (!employer) return res.status(404).json({ success: false, message: 'Employer profile not found.' });
  res.json({ success: true, data: employer });
};

// @desc  Update employer profile
// @route PUT /api/employer/profile
// @access Protected (EMPLOYER)
const updateProfile = async (req, res) => {
  const employer = await Employer.findOneAndUpdate({ user: req.user._id }, req.body, { new: true, runValidators: true });
  if (!employer) return res.status(404).json({ success: false, message: 'Employer profile not found.' });
  res.json({ success: true, data: employer });
};

// @desc  Get employer dashboard
// @route GET /api/employer/dashboard
// @access Protected (EMPLOYER)
const getDashboard = async (req, res) => {
  const employer = await Employer.findOne({ user: req.user._id });
  if (!employer) return res.status(404).json({ success: false, message: 'Profile not found.' });

  const [totalJobs, activeJobs, totalApplications, shortlisted, selected] = await Promise.all([
    Job.countDocuments({ employer: employer._id }),
    Job.countDocuments({ employer: employer._id, status: 'ACTIVE' }),
    Application.countDocuments({ employer: employer._id }),
    Application.countDocuments({ employer: employer._id, status: 'SHORTLISTED' }),
    Application.countDocuments({ employer: employer._id, status: 'SELECTED' }),
  ]);

  const recentApplications = await Application.find({ employer: employer._id })
    .populate('seekerProfile', 'fullName skills highestQualification district')
    .populate('job', 'title')
    .sort({ createdAt: -1 })
    .limit(5);

  res.json({
    success: true,
    data: {
      employer,
      stats: { totalJobs, activeJobs, totalApplications, shortlisted, selected },
      recentApplications,
    },
  });
};

// @desc  Get all applications for employer's jobs
// @route GET /api/employer/applications
// @access Protected (EMPLOYER)
const getApplications = async (req, res) => {
  const { jobId, status, page = 1, limit = 20 } = req.query;
  const employer = await Employer.findOne({ user: req.user._id });
  if (!employer) return res.status(404).json({ success: false, message: 'Employer not found.' });

  const query = { employer: employer._id };
  if (jobId) query.job = jobId;
  if (status) query.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [applications, total] = await Promise.all([
    Application.find(query)
      .populate('seekerProfile', 'fullName skills highestQualification district gender profilePhoto email dateOfBirth computerSkills addressText mandal group sscMarks interMarks passedOutYear resume')
      .populate('applicant', 'mobile')
      .populate('job', 'title district')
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

// @desc  Update application status
// @route PUT /api/employer/applications/:id/status
// @access Protected (EMPLOYER)
const updateApplicationStatus = async (req, res) => {
  const { status, note, interviewDate, interviewMode, interviewLink } = req.body;
  const employer = await Employer.findOne({ user: req.user._id });

  const application = await Application.findOne({ _id: req.params.id, employer: employer._id });
  if (!application) return res.status(404).json({ success: false, message: 'Application not found.' });

  application.status = status;
  application.employerNote = note;
  application.statusHistory.push({ status, note, changedBy: req.user._id });
  if (interviewDate) {
    application.interviewDate = interviewDate;
    application.interviewMode = interviewMode;
    application.interviewLink = interviewLink;
  }
  if (status === 'REJECTED') application.rejectionReason = note;
  await application.save();

  // Notify applicant
  const notificationTypes = {
    SHORTLISTED: 'APPLICATION_SHORTLISTED',
    SELECTED: 'APPLICATION_SELECTED',
    REJECTED: 'APPLICATION_REJECTED',
    INTERVIEW_SCHEDULED: 'INTERVIEW_SCHEDULED',
  };

  if (notificationTypes[status]) {
    await Notification.create({
      recipient: application.applicant,
      type: notificationTypes[status],
      title: `Application ${status.replace('_', ' ')}`,
      message: note || `Your application status has been updated to ${status}`,
      link: `/seeker/applications`,
    });
  }

  if (status === 'SELECTED') {
    await Employer.findByIdAndUpdate(employer._id, { $inc: { totalHired: 1 } });
    await JobSeeker.findByIdAndUpdate(application.seekerProfile, { $inc: { selectedCount: 1 } });
  }

  res.json({ success: true, data: application, message: 'Application status updated.' });
};

// @desc  Search candidates by skills
// @route GET /api/employer/candidates
// @access Protected (EMPLOYER)
const searchCandidates = async (req, res) => {
  const { skills, qualification, district, page = 1, limit = 50 } = req.query;

  // Base query: seeker must have at least filled in their name
  const query = { fullName: { $ne: '', $exists: true } };

  if (skills && skills.trim()) {
    // Case-insensitive regex match on each skill provided
    const skillArray = skills.split(',').map((s) => s.trim()).filter(Boolean);
    query.skills = {
      $in: skillArray.map((s) => new RegExp(s, 'i')),
    };
  }

  if (qualification && qualification.trim()) {
    // Exact match (it's an enum field)
    query.highestQualification = qualification.trim();
  }

  if (district && district.trim()) {
    // Case-insensitive partial match so "Nellore" matches "SPSR Nellore"
    query.district = new RegExp(district.trim(), 'i');
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [candidates, total] = await Promise.all([
    JobSeeker.find(query)
      .select('fullName skills highestQualification district gender computerSkills passedOutYear')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    JobSeeker.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: candidates,
    pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
  });
};

module.exports = { registerEmployer, getProfile, updateProfile, getDashboard, getApplications, updateApplicationStatus, searchCandidates };
