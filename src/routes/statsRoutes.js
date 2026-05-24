const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Application = require('../models/Application');
const Job = require('../models/Job');

/**
 * GET /api/stats
 * Public endpoint — returns real-time platform stats from the database.
 * Cached for 60 seconds to avoid hammering the DB on every page load.
 */
let cachedStats = null;
let cacheTime = 0;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

// Force-invalidate on startup so stale cached values don't linger
cachedStats = null; cacheTime = 0;

router.get('/', async (req, res) => {
  try {
    const now = Date.now();

    // Return cached result if still fresh
    if (cachedStats && (now - cacheTime) < CACHE_TTL_MS) {
      return res.json({ success: true, data: cachedStats });
    }

    // Run all counts in parallel
    const [seekers, employers, placements, activeJobs] = await Promise.all([
      User.countDocuments({ role: 'JOB_SEEKER', isActive: true }),
      User.countDocuments({ role: 'EMPLOYER', isActive: true }),
      Application.countDocuments({ status: 'SELECTED' }),
      Job.countDocuments({ status: 'ACTIVE' }), // ACTIVE is the correct enum value
    ]);

    cachedStats = { seekers, employers, placements, activeJobs };
    cacheTime = now;

    res.json({ success: true, data: cachedStats });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
});

module.exports = router;
