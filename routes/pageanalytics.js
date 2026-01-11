// routes/analytics.js
const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/* ------------ helpers ------------- */
const PAGE_VIEW_FILTER = {
  OR: [
    { eventType: { endsWith: '_PAGE_VIEW', mode: 'insensitive' } },
    { eventType: { equals: 'PAGE_VIEW', mode: 'insensitive' } },
  ],
};

function getRange(q) {
  const start = q.startDate && !isNaN(new Date(q.startDate))
    ? new Date(q.startDate)
    : new Date('2025-07-26');
  const end = q.endDate && !isNaN(new Date(q.endDate))
    ? new Date(q.endDate)
    : new Date();
  return { start, end };
}

function normBucketsToArray(countsMap) {
  return Object.entries(countsMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

/* ------------ TIME SERIES ------------ */
router.get('/page-views/time-series', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);
    const groupBy = req.query.groupBy || 'day';

    const rows = await prisma.analyticsEvent.findMany({
      where: {
        ...PAGE_VIEW_FILTER,
        createdAt: { gte: start, lte: end },
      },
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const buckets = {};
    for (const { createdAt } of rows) {
      const d = new Date(createdAt);
      let key;
      if (groupBy === 'month') {
        key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      } else if (groupBy === 'week') {
        const jan1 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        const dayMs = 86400000;
        const diffDays = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - jan1) / dayMs);
        const week = Math.ceil((diffDays + jan1.getUTCDay() + 1) / 7);
        key = `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
      } else {
        key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      }
      buckets[key] = (buckets[key] || 0) + 1;
    }

    const result = Object.entries(buckets).map(([period, count]) => ({ period, count }));
    res.json(result);
  } catch (err) {
    console.error('Error fetching time series:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ PAGE TYPES (only *_PAGE_VIEW) ------------ */
router.get('/page-views/by-type', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);

    const groups = await prisma.analyticsEvent.groupBy({
      by: ['eventType'],
      where: {
        ...PAGE_VIEW_FILTER,
        createdAt: { gte: start, lte: end },
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    res.json(groups.map(g => ({ name: g.eventType, value: g._count.id })));
  } catch (err) {
    console.error('Error fetching by-type:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ TRAFFIC SOURCES ------------ */
router.get('/traffic-sources', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);
    const groups = await prisma.analyticsEvent.groupBy({
      by: ['referrerType'],
      where: {
        ...PAGE_VIEW_FILTER,
        createdAt: { gte: start, lte: end },
        AND: [{ referrerType: { not: null } }, { referrerType: { not: '' } }],
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    res.json(groups.map(g => ({ name: g.referrerType || 'DIRECT', value: g._count.id })));
  } catch (err) {
    console.error('Error fetching traffic sources:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ GEO (countries) ------------ */
router.get('/geo-distribution', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);
    const groups = await prisma.analyticsEvent.groupBy({
      by: ['country'],
      where: {
        ...PAGE_VIEW_FILTER,
        createdAt: { gte: start, lte: end },
        AND: [{ country: { not: null } }, { country: { not: '' } }],
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    res.json(groups.map(g => ({ name: g.country, value: g._count.id })));
  } catch (err) {
    console.error('Error fetching geo distribution:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ DEVICES ------------ */
router.get('/device-breakdown', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);
    const groups = await prisma.analyticsEvent.groupBy({
      by: ['deviceType'],
      where: {
        ...PAGE_VIEW_FILTER,
        createdAt: { gte: start, lte: end },
        AND: [{ deviceType: { not: null } }, { deviceType: { not: '' } }],
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });

    res.json(groups.map(g => ({ name: g.deviceType, value: g._count.id })));
  } catch (err) {
    console.error('Error fetching device breakdown:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ CAPTURED EMAILS (latest seen) ------------ */
router.get('/captured-emails', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const skip = (page - 1) * limit;

    const latestPerEmail = await prisma.analyticsEvent.findMany({
      where: {
        email: { not: null },
        createdAt: { gte: start, lte: end },
      },
      select: { email: true, createdAt: true, eventType: true, slug: true },
      orderBy: { createdAt: 'desc' },
      distinct: ['email'], // get most-recent doc for each email
      skip,
      take: limit,
    });

    const totalDistinct = await prisma.analyticsEvent.groupBy({
      by: ['email'],
      where: {
        email: { not: null },
        createdAt: { gte: start, lte: end },
      },
      _count: { email: true },
    });

    res.json({
      emails: latestPerEmail.map(e => ({
        email: e.email,
        lastSeen: e.createdAt,
        lastEventType: e.eventType,
        slug: e.slug,
      })),
      total: totalDistinct.length,
      page,
      totalPages: Math.ceil(totalDistinct.length / limit),
    });
  } catch (err) {
    console.error('Error fetching captured emails:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ USER JOURNEY (by email, only page views) ------------ */
router.get('/user-journey/:email', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);
    const email = decodeURIComponent(req.params.email);

    const journey = await prisma.analyticsEvent.findMany({
      where: {
        email,
        createdAt: { gte: start, lte: end },
      },
      select: { eventType: true, createdAt: true, slug: true, url: true, duration: true, scrollDepth: true },
      orderBy: { createdAt: 'asc' },
    });

    res.json(journey);
  } catch (err) {
    console.error('Error fetching user journey:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ TOP PAGES (by slug) ------------ */
router.get('/top-pages', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);
    const limit = parseInt(req.query.limit || '10', 10);

    const groups = await prisma.analyticsEvent.groupBy({
      by: ['slug'],
      where: {
        ...PAGE_VIEW_FILTER,
        createdAt: { gte: start, lte: end },
        AND: [{ slug: { not: null } }, { slug: { not: '' } }],
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: limit,
    });

    res.json(groups.map(g => ({ name: g.slug, value: g._count.id })));
  } catch (err) {
    console.error('Error fetching top pages:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ ENGAGEMENT METRICS ------------ */
router.get('/engagement-metrics', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);

    const result = await prisma.analyticsEvent.aggregate({
      where: {
        ...PAGE_VIEW_FILTER,
        createdAt: { gte: start, lte: end },
      },
      _avg: { duration: true, scrollDepth: true },
      _max: { duration: true, scrollDepth: true },
      _min: { duration: true, scrollDepth: true },
      _count: { _all: true },
    });
    res.json(result);
  } catch (err) {
    console.error('Error fetching engagement metrics:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ------------ VISITORS LOYALTY (recurring emails) ------------ */
router.get('/visitors/loyalty', async (req, res) => {
  try {
    const { start, end } = getRange(req.query);

    // Pull only the minimum needed for emails
    const rows = await prisma.analyticsEvent.findMany({
      where: {
        ...PAGE_VIEW_FILTER,
        email: { not: null },
        createdAt: { gte: start, lte: end },
      },
      select: { email: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const byEmail = new Map();
    for (const r of rows) {
      const key = r.email;
      if (!byEmail.has(key)) {
        byEmail.set(key, {
          email: key,
          firstSeen: r.createdAt,
          lastSeen: r.createdAt,
          totalPageViews: 0,
          daysActiveSet: new Set(),
        });
      }
      const rec = byEmail.get(key);
      rec.totalPageViews++;
      if (r.createdAt < rec.firstSeen) rec.firstSeen = r.createdAt;
      if (r.createdAt > rec.lastSeen) rec.lastSeen = r.createdAt;
      const day = new Date(Date.UTC(r.createdAt.getUTCFullYear(), r.createdAt.getUTCMonth(), r.createdAt.getUTCDate()))
        .toISOString()
        .slice(0, 10);
      rec.daysActiveSet.add(day);
    }

    const out = [];
    for (const rec of byEmail.values()) {
      const daysActive = rec.daysActiveSet.size;
      out.push({
        email: rec.email,
        firstSeen: rec.firstSeen,
        lastSeen: rec.lastSeen,
        totalPageViews: rec.totalPageViews,
        daysActive,
      });
    }

    out.sort((a, b) => b.daysActive - a.daysActive || b.totalPageViews - a.totalPageViews);

    res.json(out.slice(0, 100)); // top 100 recurring
  } catch (err) {
    console.error('Error computing loyalty:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
