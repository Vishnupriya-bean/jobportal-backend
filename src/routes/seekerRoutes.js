const express = require('express');
const router = express.Router();
const { getProfile, upsertProfile, getMyApplications, withdrawApplication, getDashboard } = require('../controllers/seekerController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect, authorize('JOB_SEEKER'));

router.get('/dashboard', getDashboard);
router.get('/profile', getProfile);
router.post('/profile', upload.fields([{ name: 'resume', maxCount: 1 }, { name: 'photo', maxCount: 1 }]), upsertProfile);
router.get('/applications', getMyApplications);
router.put('/applications/:id/withdraw', withdrawApplication);

module.exports = router;
