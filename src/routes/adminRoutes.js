const express = require('express');
const router = express.Router();
const {
  getAnalytics, getAllUsers, toggleBlockUser,
  getEmployers, verifyEmployer, getAdminLogs, getDistrictStats,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

// Admin routes (SUPER_ADMIN only)
const adminRouter = express.Router();
adminRouter.use(protect, authorize('SUPER_ADMIN'));
adminRouter.get('/analytics', getAnalytics);
adminRouter.get('/users', getAllUsers);
adminRouter.put('/users/:id/block', toggleBlockUser);
adminRouter.get('/employers', getEmployers);
adminRouter.put('/employers/:id/verify', verifyEmployer);
adminRouter.get('/logs', getAdminLogs);

// Officer routes (DEPARTMENT_OFFICER + SUPER_ADMIN)
const officerRouter = express.Router();
officerRouter.use(protect, authorize('DEPARTMENT_OFFICER', 'SUPER_ADMIN'));
officerRouter.get('/district-stats', getDistrictStats);

router.use('/admin', adminRouter);
router.use('/officer', officerRouter);

module.exports = router;
