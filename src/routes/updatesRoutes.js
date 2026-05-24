const express = require('express');
const router = express.Router();
const Job = require('../models/Job');

/**
 * GET /api/updates
 * Public — returns recent active job postings formatted as ticker messages.
 * Cached for 5 minutes so it refreshes reasonably often.
 */
let cachedUpdates = null;
let cacheTime = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

router.get('/', async (req, res) => {
  try {
    const now = Date.now();

    if (cachedUpdates && (now - cacheTime) < CACHE_TTL_MS) {
      return res.json({ success: true, data: cachedUpdates });
    }

    const jobs = await Job.find({ status: 'ACTIVE' })  // ACTIVE is the correct enum value
      .populate('employer', 'companyName')
      .sort({ createdAt: -1 })
      .limit(10)
      .select('title district vacancies employer createdAt jobType');

    const items = jobs.map(j => {
      const company = j.employer?.companyName || 'A company';
      const district = j.district ? ` in ${j.district}` : '';
      const vacancies = j.vacancies > 1 ? ` | ${j.vacancies} openings` : '';
      const type = j.jobType ? ` (${j.jobType})` : '';
      return `💼 ${company} is hiring for ${j.title}${type}${district}${vacancies} — Apply Now`;
    });

    // If no real jobs yet, return a single placeholder
    if (items.length === 0) {
      items.push('🔔 New jobs are being posted. Register now to be the first to apply!');
    }

    cachedUpdates = items;
    cacheTime = now;

    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch updates' });
  }
});

module.exports = router;
