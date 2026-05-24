const express = require('express');
const router = express.Router();
const {
  registerEmployer, getProfile, updateProfile, getDashboard,
  getApplications, updateApplicationStatus, searchCandidates,
} = require('../controllers/employerController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('EMPLOYER'));

router.post('/register', registerEmployer);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/dashboard', getDashboard);
router.get('/applications', getApplications);
router.put('/applications/:id/status', updateApplicationStatus);
router.get('/candidates', searchCandidates);

module.exports = router;
