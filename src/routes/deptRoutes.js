const express = require('express');
const router = express.Router();
const User = require('../models/User');
const JobSeeker = require('../models/JobSeeker');
const Employer = require('../models/Employer');
const Application = require('../models/Application');
const Job = require('../models/Job');
const { protect, authorize, generateTokens, setTokenCookies } = require('../middleware/auth');
const { deptLimiter } = require('../middleware/rateLimiter');

const DEPT_USER = 'jobportal';
const DEPT_PASS = 'jobportal2026';

/**
 * POST /api/dept/login
 * Public/Portal — Rate-limited login for department portal
 */
router.post('/login', deptLimiter, async (req, res) => {
  const { username, password } = req.body;
  if (username !== DEPT_USER || password !== DEPT_PASS) {
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });
  }

  // Find or create the DEPARTMENT_OFFICER DB user
  let user = await User.findOne({ mobile: '9999999998' });
  if (!user) {
    user = await User.create({
      mobile: '9999999998',
      role: 'DEPARTMENT_OFFICER',
      isActive: true,
      isVerified: true,
    });
  }

  const { accessToken, refreshToken } = generateTokens(user._id);
  user.refreshToken = refreshToken;
  await user.save();

  setTokenCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    message: 'Department login successful.',
    accessToken,
    user: user.toSafeJSON(),
  });
});

/**
 * GET /api/dept/analytics
 * Protected — Department portal analytics.
 */
router.get('/analytics', protect, authorize('DEPARTMENT_OFFICER', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const sixMonthsAgo = new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000);

    const [
      enrolled,
      totalApplications,
      applied,
      shortlisted,
      selected,
      rejected,
      underReview,
      activeJobs,
      totalJobs,
      totalEmployers,
      companiesRaw,
      qualificationBreakdown,
      districtBreakdown,
      recentHires,
      enrollmentByMonth,
      applicationsByMonth,
    ] = await Promise.all([
      // Platform totals
      User.countDocuments({ role: 'JOB_SEEKER', isActive: true }),
      Application.countDocuments({}),
      Application.countDocuments({ status: 'APPLIED' }),
      Application.countDocuments({ status: 'SHORTLISTED' }),
      Application.countDocuments({ status: 'SELECTED' }),
      Application.countDocuments({ status: 'REJECTED' }),
      Application.countDocuments({ status: 'UNDER_REVIEW' }),
      Job.countDocuments({ status: 'ACTIVE' }),
      Job.countDocuments({}),
      Employer.countDocuments({}),

      // Per-company stats via aggregation
      Application.aggregate([
        {
          $group: {
            _id: '$employer',
            totalApplications: { $sum: 1 },
            shortlisted: { $sum: { $cond: [{ $eq: ['$status', 'SHORTLISTED'] }, 1, 0] } },
            selected:    { $sum: { $cond: [{ $eq: ['$status', 'SELECTED']    }, 1, 0] } },
            rejected:    { $sum: { $cond: [{ $eq: ['$status', 'REJECTED']    }, 1, 0] } },
            underReview: { $sum: { $cond: [{ $eq: ['$status', 'UNDER_REVIEW']}, 1, 0] } },
          },
        },
        { $sort: { totalApplications: -1 } },
        { $limit: 15 },
        {
          $lookup: {
            from: 'employers',
            localField: '_id',
            foreignField: '_id',
            as: 'employer',
          },
        },
        { $unwind: { path: '$employer', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            companyName: { $ifNull: ['$employer.companyName', 'Unknown Company'] },
            industry:    { $ifNull: ['$employer.industry', 'N/A'] },
            totalApplications: 1,
            shortlisted: 1,
            selected: 1,
            rejected: 1,
            underReview: 1,
          },
        },
      ]),

      // Seeker qualification breakdown
      JobSeeker.aggregate([
        { $match: { highestQualification: { $exists: true, $ne: '' } } },
        { $group: { _id: '$highestQualification', value: { $sum: 1 } } },
        { $sort: { value: -1 } },
      ]),

      // Seeker district distribution (top 10)
      JobSeeker.aggregate([
        { $match: { district: { $exists: true, $ne: '' } } },
        { $group: { _id: '$district', value: { $sum: 1 } } },
        { $sort: { value: -1 } },
        { $limit: 10 },
      ]),

      // Recent selections
      Application.find({ status: 'SELECTED' })
        .populate('seekerProfile', 'fullName highestQualification district')
        .populate({ path: 'job', populate: { path: 'employer', select: 'companyName' } })
        .sort({ updatedAt: -1 })
        .limit(10),

      // Seeker registrations per month (last 6 months)
      User.aggregate([
        { $match: { role: 'JOB_SEEKER', createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),

      // Applications per month (last 6 months)
      Application.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ]);

    const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const formatMonth = ({ year, month }) => `${MONTHS[month - 1]} '${String(year).slice(-2)}`;

    res.json({
      success: true,
      data: {
        stats: {
          enrolled,
          totalApplications,
          applied,
          shortlisted,
          selected,
          rejected,
          underReview,
          activeJobs,
          totalJobs,
          totalEmployers,
        },
        companies: companiesRaw.map(c => ({
          name: c.companyName,
          industry: c.industry,
          total: c.totalApplications,
          shortlisted: c.shortlisted,
          selected: c.selected,
          rejected: c.rejected,
          underReview: c.underReview,
        })),
        qualificationBreakdown: qualificationBreakdown.map(q => ({
          name: q._id,
          value: q.value,
        })),
        districtBreakdown: districtBreakdown.map(d => ({
          name: d._id,
          value: d.value,
        })),
        recentHires: recentHires.map(h => ({
          seekerName:  h.seekerProfile?.fullName || 'N/A',
          qualification: h.seekerProfile?.highestQualification || 'N/A',
          district:    h.seekerProfile?.district || 'N/A',
          company:     h.job?.employer?.companyName || 'N/A',
          jobTitle:    h.job?.title || 'N/A',
          date:        h.updatedAt,
        })),
        enrollmentByMonth: enrollmentByMonth.map(e => ({
          month: formatMonth(e._id),
          enrollments: e.count,
        })),
        applicationsByMonth: applicationsByMonth.map(e => ({
          month: formatMonth(e._id),
          applications: e.count,
        })),
      },
    });
  } catch (err) {
    console.error('Dept analytics error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch analytics data.' });
  }
});

/**
 * GET /api/dept/pending-employers
 * Protected — Fetch all employers with verificationStatus = 'PENDING'
 */
router.get('/pending-employers', protect, authorize('DEPARTMENT_OFFICER', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const employers = await Employer.find({ verificationStatus: 'PENDING' })
      .populate('user', 'mobile createdAt')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: employers
    });
  } catch (err) {
    console.error('Error fetching pending employers:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch pending employers.' });
  }
});

/**
 * PUT /api/dept/verify-employer
 * Protected — Verify an employer (approve/reject)
 */
router.put('/verify-employer', protect, authorize('DEPARTMENT_OFFICER', 'SUPER_ADMIN'), async (req, res) => {
  const { employerId, status, note } = req.body;
  
  if (!employerId || !['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid employer ID or status.' });
  }

  try {
    const Notification = require('../models/Notification');
    const employer = await Employer.findByIdAndUpdate(
      employerId,
      {
        verificationStatus: status,
        verificationNote: note || '',
        verifiedAt: new Date()
      },
      { new: true }
    );

    if (!employer) {
      return res.status(404).json({ success: false, message: 'Employer not found.' });
    }

    // Send notification to employer
    await Notification.create({
      recipient: employer.user,
      type: status === 'APPROVED' ? 'EMPLOYER_VERIFIED' : 'EMPLOYER_REJECTED',
      title: status === 'APPROVED' ? 'Account Approved! 🎉' : 'Account Verification Update',
      message: status === 'APPROVED'
        ? 'Your employer account has been approved by the department. You can now post jobs.'
        : `Your account verification has been rejected by the department. ${note || ''}`
    });

    res.json({
      success: true,
      data: employer,
      message: `Employer successfully ${status === 'APPROVED' ? 'approved' : 'rejected'}.`
    });
  } catch (err) {
    console.error('Error verifying employer:', err);
    res.status(500).json({ success: false, message: 'Failed to verify employer.' });
  }
});

module.exports = router;
