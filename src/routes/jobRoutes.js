const express = require('express');
const router = express.Router();
const {
  getJobs, getJobById, getRecommendedJobs, createJob, updateJob, deleteJob, applyForJob, getTopSkills,
} = require('../controllers/jobController');
const { protect, authorize } = require('../middleware/auth');

// Public routes
router.get('/', getJobs);
router.get('/stats/top-skills', getTopSkills);
router.get('/:id', getJobById);

// Job Seeker routes
router.get('/recommended/me', protect, authorize('JOB_SEEKER'), getRecommendedJobs);
router.post('/:id/apply', protect, authorize('JOB_SEEKER'), applyForJob);

// Employer routes
router.post('/', protect, authorize('EMPLOYER'), createJob);
router.put('/:id', protect, authorize('EMPLOYER', 'SUPER_ADMIN'), updateJob);
router.delete('/:id', protect, authorize('EMPLOYER', 'SUPER_ADMIN'), deleteJob);

module.exports = router;
