const express = require('express');
const router = express.Router();
const SkillProgram = require('../models/SkillProgram');
const { protect, authorize } = require('../middleware/auth');

// Get all programs
router.get('/', async (req, res) => {
  const { category, status, district, page = 1, limit = 12 } = req.query;
  const query = {};
  if (category) query.category = category;
  if (status) query.status = status;
  if (district) query['location.district'] = district;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [programs, total] = await Promise.all([
    SkillProgram.find(query).sort({ isFeatured: -1, createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    SkillProgram.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: programs,
    pagination: { total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) },
  });
});

// Get single program
router.get('/:id', async (req, res) => {
  const program = await SkillProgram.findById(req.params.id);
  if (!program) return res.status(404).json({ success: false, message: 'Program not found.' });
  res.json({ success: true, data: program });
});

// Admin: Create program
router.post('/', protect, authorize('SUPER_ADMIN', 'DEPARTMENT_OFFICER'), async (req, res) => {
  const program = await SkillProgram.create(req.body);
  res.status(201).json({ success: true, data: program });
});

// Admin: Update program
router.put('/:id', protect, authorize('SUPER_ADMIN', 'DEPARTMENT_OFFICER'), async (req, res) => {
  const program = await SkillProgram.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!program) return res.status(404).json({ success: false, message: 'Program not found.' });
  res.json({ success: true, data: program });
});

module.exports = router;
