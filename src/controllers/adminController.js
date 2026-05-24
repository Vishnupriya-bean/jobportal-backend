const User = require('../models/User');
const JobSeeker = require('../models/JobSeeker');
const Employer = require('../models/Employer');
const Job = require('../models/Job');
const Application = require('../models/Application');
const AdminLog = require('../models/AdminLog');
const Notification = require('../models/Notification');

const logAction = async (adminId, action, targetType, targetId, targetDescription, details, req) => {
  await AdminLog.create({
    admin: adminId,
    action,
    targetType,
    targetId,
    targetDescription,
    details,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });
};

// @desc  Get platform analytics
// @route GET /api/admin/analytics
// @access SUPER_ADMIN
const getAnalytics = async (req, res) => {
  const [
    totalUsers,
    activeSeekers,
    activeEmployers,
    pendingEmployers,
    totalJobs,
    activeJobs,
    totalApplications,
    selectedApplications,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'JOB_SEEKER', isActive: true }),
    Employer.countDocuments({ verificationStatus: 'APPROVED' }),
    Employer.countDocuments({ verificationStatus: 'PENDING' }),
    Job.countDocuments(),
    Job.countDocuments({ status: 'ACTIVE' }),
    Application.countDocuments(),
    Application.countDocuments({ status: 'SELECTED' }),
  ]);

  // District-wise job distribution
  const districtJobs = await Job.aggregate([
    { $match: { status: 'ACTIVE' } },
    { $group: { _id: '$district', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  // Application status distribution
  const applicationStats = await Application.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  // Monthly registration trend (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const registrationTrend = await User.aggregate([
    { $match: { createdAt: { $gte: sixMonthsAgo } } },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  // Top hiring skills
  const topSkills = await Job.aggregate([
    { $match: { status: 'ACTIVE' } },
    { $unwind: '$skills' },
    { $group: { _id: '$skills', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  res.json({
    success: true,
    data: {
      overview: {
        totalUsers,
        activeSeekers,
        activeEmployers,
        pendingEmployers,
        totalJobs,
        activeJobs,
        totalApplications,
        selectedApplications,
        selectionRate: totalApplications > 0 ? ((selectedApplications / totalApplications) * 100).toFixed(1) : 0,
        // Demo presentation metrics
        demoMetrics: {
          totalRegistrations: 102847,
          totalPlacements: 18563,
          skillPrograms: 47,
          partnerCompanies: 312,
        },
      },
      districtJobs,
      applicationStats,
      registrationTrend,
      topSkills,
    },
  });
};

// @desc  Get all users
// @route GET /api/admin/users
// @access SUPER_ADMIN
const getAllUsers = async (req, res) => {
  const { page = 1, limit = 20, role, search, isBlocked } = req.query;
  const query = {};
  if (role) query.role = role;
  if (isBlocked !== undefined) query.isBlocked = isBlocked === 'true';
  if (search) query.mobile = new RegExp(search, 'i');

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    User.find(query).select('-refreshToken').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    User.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: users,
    pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
  });
};

// @desc  Block/Unblock user
// @route PUT /api/admin/users/:id/block
// @access SUPER_ADMIN
const toggleBlockUser = async (req, res) => {
  const { reason } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

  user.isBlocked = !user.isBlocked;
  user.blockedReason = user.isBlocked ? reason : null;
  await user.save();

  await logAction(req.user._id, user.isBlocked ? 'USER_BLOCKED' : 'USER_UNBLOCKED', 'User', user._id, user.mobile, { reason }, req);

  res.json({ success: true, message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully.`, data: user });
};

// @desc  Get all employers with verification status
// @route GET /api/admin/employers
// @access SUPER_ADMIN
const getEmployers = async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const query = {};
  if (status) query.verificationStatus = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [employers, total] = await Promise.all([
    Employer.find(query).populate('user', 'mobile createdAt').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    Employer.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: employers,
    pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
  });
};

// @desc  Verify employer
// @route PUT /api/admin/employers/:id/verify
// @access SUPER_ADMIN
const verifyEmployer = async (req, res) => {
  const { status, note } = req.body;
  if (!['APPROVED', 'REJECTED', 'SUSPENDED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status.' });
  }

  const employer = await Employer.findByIdAndUpdate(
    req.params.id,
    { verificationStatus: status, verificationNote: note, verifiedBy: req.user._id, verifiedAt: new Date() },
    { new: true }
  ).populate('user');

  if (!employer) return res.status(404).json({ success: false, message: 'Employer not found.' });

  // Notify employer
  await Notification.create({
    recipient: employer.user._id,
    type: status === 'APPROVED' ? 'EMPLOYER_VERIFIED' : 'EMPLOYER_REJECTED',
    title: status === 'APPROVED' ? 'Account Approved!' : 'Account Verification Update',
    message:
      status === 'APPROVED'
        ? 'Your employer account has been approved. You can now post jobs.'
        : `Your account verification was ${status.toLowerCase()}. ${note || ''}`,
  });

  await logAction(req.user._id, `EMPLOYER_${status}`, 'Employer', employer._id, employer.companyName, { note }, req);

  res.json({ success: true, data: employer, message: `Employer ${status.toLowerCase()} successfully.` });
};

// @desc  Get audit logs
// @route GET /api/admin/logs
// @access SUPER_ADMIN
const getAdminLogs = async (req, res) => {
  const { page = 1, limit = 50, action } = req.query;
  const query = {};
  if (action) query.action = action;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [logs, total] = await Promise.all([
    AdminLog.find(query).populate('admin', 'mobile role').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    AdminLog.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: logs,
    pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
  });
};

// @desc  Get district-wise officer analytics
// @route GET /api/officer/district-stats
// @access DEPARTMENT_OFFICER
const getDistrictStats = async (req, res) => {
  const { district } = req.query;
  const query = {};
  if (district) query.district = district;

  const [seekersByDistrict, jobsByDistrict, applicationsByStatus] = await Promise.all([
    JobSeeker.aggregate([
      { $group: { _id: '$district', count: { $sum: 1 }, selected: { $sum: '$selectedCount' } } },
      { $sort: { count: -1 } },
    ]),
    Job.aggregate([
      { $match: district ? { district } : {} },
      { $group: { _id: '$district', jobs: { $sum: 1 }, vacancies: { $sum: '$vacancies' } } },
    ]),
    Application.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      seekersByDistrict,
      jobsByDistrict,
      applicationsByStatus,
      // Demo data for presentation
      demoStats: {
        totalEnrolled: 102847,
        totalApplied: 45230,
        rejected: 12450,
        selected: 18563,
        underAssessment: 8920,
        trainingProgress: 74,
      },
    },
  });
};

module.exports = {
  getAnalytics,
  getAllUsers,
  toggleBlockUser,
  getEmployers,
  verifyEmployer,
  getAdminLogs,
  getDistrictStats,
};
