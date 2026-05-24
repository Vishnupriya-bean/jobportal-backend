const Job = require('../models/Job');
const Application = require('../models/Application');
const JobSeeker = require('../models/JobSeeker');
const Employer = require('../models/Employer');
const Notification = require('../models/Notification');

// @desc  Get all active jobs with filters
// @route GET /api/jobs
// @access Public
const getJobs = async (req, res) => {
  const {
    page = 1,
    limit = 10,
    district,
    skill,
    jobType,
    qualification,
    search,
    salaryMin,
    salaryMax,
    sortBy = 'createdAt',
  } = req.query;

  const query = { status: 'ACTIVE' };

  if (district) query.district = district;
  if (jobType) query.jobType = jobType;
  if (qualification) query.qualificationRequired = qualification;
  if (skill) query.skills = { $in: [new RegExp(skill, 'i')] };
  if (salaryMin) query.salaryMin = { $gte: parseInt(salaryMin) };
  if (salaryMax) query.salaryMax = { $lte: parseInt(salaryMax) };
  if (search) {
    query.$text = { $search: search };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Job.countDocuments(query);

  const jobs = await Job.find(query)
    .populate('employer', 'companyName logo address verificationStatus')
    .sort({ [sortBy]: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  // Increment views
  const jobIds = jobs.map((j) => j._id);
  await Job.updateMany({ _id: { $in: jobIds } }, { $inc: { views: 1 } });

  res.json({
    success: true,
    data: jobs,
    pagination: {
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      limit: parseInt(limit),
    },
  });
};

// @desc  Get single job
// @route GET /api/jobs/:id
// @access Public
const getJobById = async (req, res) => {
  const job = await Job.findById(req.params.id).populate('employer');
  if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
  res.json({ success: true, data: job });
};

// @desc  Get recommended jobs for logged-in seeker
// @route GET /api/jobs/recommended
// @access Protected (JOB_SEEKER)
const getRecommendedJobs = async (req, res) => {
  const profile = await JobSeeker.findOne({ user: req.user._id });
  if (!profile) return res.status(404).json({ success: false, message: 'Profile not found.' });

  const query = {
    status: 'ACTIVE',
    applicationDeadline: { $gte: new Date() },
  };

  // Match by skills
  if (profile.skills?.length > 0) {
    query.skills = { $in: profile.skills };
  }

  // Prefer same district
  if (profile.district) {
    query.district = profile.district;
  }

  const jobs = await Job.find(query)
    .populate('employer', 'companyName logo')
    .sort({ createdAt: -1 })
    .limit(10);

  res.json({ success: true, data: jobs });
};

// @desc  Create job posting
// @route POST /api/jobs
// @access Protected (EMPLOYER)
const createJob = async (req, res) => {
  let employer = await Employer.findOne({ user: req.user._id });
  if (!employer) {
    // Auto-create employer profile as PENDING
    employer = await Employer.create({
      user: req.user._id,
      companyName: req.body.companyName || 'My Company',
      industry: req.body.industry || 'Other',
      address: { district: req.body.district || 'Visakhapatnam', state: 'Andhra Pradesh' },
      hrContact: { name: 'HR', email: `hr@${req.user._id}.ap` },
      verificationStatus: 'PENDING',
    });
  }

  if (employer.verificationStatus !== 'APPROVED') {
    return res.status(403).json({
      success: false,
      message: 'Your account is pending verification. You can only post jobs once the department has approved your profile.',
    });
  }

  const job = await Job.create({
    ...req.body,
    employer: employer._id,
    postedBy: req.user._id,
  });

  await Employer.findByIdAndUpdate(employer._id, { $inc: { totalJobsPosted: 1 } });

  res.status(201).json({ success: true, data: job, message: 'Job posted successfully.' });
};


// @desc  Update job
// @route PUT /api/jobs/:id
// @access Protected (EMPLOYER)
const updateJob = async (req, res) => {
  const job = await Job.findOne({ _id: req.params.id, postedBy: req.user._id });
  if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });

  const updated = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json({ success: true, data: updated });
};

// @desc  Delete job
// @route DELETE /api/jobs/:id
// @access Protected (EMPLOYER / ADMIN)
const deleteJob = async (req, res) => {
  const query = req.user.role === 'SUPER_ADMIN' ? { _id: req.params.id } : { _id: req.params.id, postedBy: req.user._id };
  const job = await Job.findOneAndUpdate(query, { status: 'CLOSED' }, { new: true });
  if (!job) return res.status(404).json({ success: false, message: 'Job not found.' });
  res.json({ success: true, message: 'Job closed successfully.' });
};

// @desc  Apply for a job
// @route POST /api/jobs/:id/apply
// @access Protected (JOB_SEEKER)
const applyForJob = async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job || job.status !== 'ACTIVE') {
    return res.status(404).json({ success: false, message: 'Job not found or no longer active.' });
  }

  if (new Date(job.applicationDeadline) < new Date()) {
    return res.status(400).json({ success: false, message: 'Application deadline has passed.' });
  }

  // Get or auto-create a seeker profile for the user
  let profile = await JobSeeker.findOne({ user: req.user._id });
  if (!profile) {
    profile = await JobSeeker.create({
      user: req.user._id,
      fullName: req.user.name || '',
      email: '',
    });
  }

  // Check duplicate
  const existing = await Application.findOne({ job: job._id, applicant: req.user._id });
  if (existing) {
    return res.status(400).json({ success: false, message: 'You have already applied for this job.' });
  }

  const application = await Application.create({
    job: job._id,
    applicant: req.user._id,
    seekerProfile: profile._id,
    employer: job.employer,
    coverLetter: req.body.coverLetter || '',
    resumeSnapshot: profile.resume,
    statusHistory: [{ status: 'APPLIED', note: 'Application submitted' }],
  });

  await Job.findByIdAndUpdate(job._id, { $inc: { totalApplications: 1 } });
  await JobSeeker.findByIdAndUpdate(profile._id, { $inc: { totalApplications: 1 } });

  // Notify employer
  try {
    await Notification.create({
      recipient: job.postedBy,
      type: 'APPLICATION_RECEIVED',
      title: 'New Application Received',
      message: `New application received for ${job.title}`,
      link: `/employer/applications/${application._id}`,
      metadata: { applicationId: application._id, jobId: job._id },
    });
  } catch (_) { /* non-critical */ }

  res.status(201).json({ success: true, data: application, message: 'Application submitted successfully.' });
};


// @desc  Get top skills in demand
// @route GET /api/jobs/stats/top-skills
// @access Public
const getTopSkills = async (req, res) => {
  const skills = await Job.aggregate([
    { $match: { status: 'ACTIVE' } },
    { $unwind: '$skills' },
    { $group: { _id: '$skills', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 20 },
  ]);
  res.json({ success: true, data: skills });
};

module.exports = { getJobs, getJobById, getRecommendedJobs, createJob, updateJob, deleteJob, applyForJob, getTopSkills };
