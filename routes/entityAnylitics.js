// routes/analytics.js
const express = require('express');
const router = express.Router();
const prisma = require("../utils/prismaClient"); 
const { verify } = require("../utils");

async function assertAdmin(username) {
  const user = await prisma.adminUser.findUnique({ where: { username } });
  if (!user) throw { status: 404, message: "User not found" };
  if (!user.isAdmin  && !user.isSuperAdmin) throw { status: 401, message: "Admins only" };
  return user;
}

router.get('/:entityType/:entityId', verify, async (req, res) => {
  try {
    
    await assertAdmin(req.user.username);

    const { entityType, entityId } = req.params;

    // Validate entity type
    const validEntityTypes = ['company', 'post', 'course', 'event', 'job'];
    if (!validEntityTypes.includes(entityType)) {
      return res.status(400).json({ error: 'Invalid entity type' });
    }

    // Get analytics from both tables
    const [entityMetadata, analyticsEvents] = await Promise.all([
      prisma.entityMetadata.findMany({
        where: { entityType, entityId },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.analyticsEvent.findMany({
        where: {
          ...getEventTypeFilter(entityType),
          ...getIdFieldFilter(entityType, entityId)
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    const analysisData = analyzeData(entityMetadata, analyticsEvents);
    res.json(analysisData);

  } catch (error) {
    console.error('Analytics API Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper functions
function getEventTypeFilter(entityType) {
  const eventTypeMap = {
    company: 'COMPANY_VIEW',
    post: 'POST_VIEW', 
    course: 'COURSE_VIEW',
    event: 'EVENT_VIEW',
    job: 'JOB_VIEW'
  };
  return { eventType: eventTypeMap[entityType] };
}

function getIdFieldFilter(entityType, entityId) {
  const idFieldMap = {
    company: 'companyId',
    post: 'postId',
    course: 'courseId', 
    event: 'eventId',
    job: 'jobId'
  };
  return { [idFieldMap[entityType]]: entityId };
}

function analyzeData(entityMetadata, analyticsEvents) {
  // Content Views (Detailed Views)
  const contentViews = {
    total: entityMetadata.length,
    human: entityMetadata.filter(r => !r.isBot && !r.isAI).length,
    bot: entityMetadata.filter(r => r.isBot && !r.isAI).length,
    ai: entityMetadata.filter(r => r.isAI).length,
    
    devices: getBreakdown(entityMetadata, 'deviceType'),
    countries: getBreakdown(entityMetadata, 'country'),
    sources: getBreakdown(entityMetadata, 'source'),
    browsers: getBreakdown(entityMetadata, 'browser')
  };

  // Page Views (General Views)
  const pageViews = {
    total: analyticsEvents.length,
    human: analyticsEvents.filter(r => !r.isBot && !r.isAI).length,
    bot: analyticsEvents.filter(r => r.isBot && !r.isAI).length,
    ai: analyticsEvents.filter(r => r.isAI).length,
    
    devices: getBreakdown(analyticsEvents, 'deviceType'),
    countries: getBreakdown(analyticsEvents, 'country'),
    sources: getBreakdown(analyticsEvents, 'referrerType'),
    browsers: getBreakdown(analyticsEvents, 'browser'),
    
    // User engagement metrics
    uniqueVisitors: new Set(analyticsEvents.map(e => e.visitorId)).size,
    loggedInUsers: new Set(analyticsEvents.filter(e => e.userId).map(e => e.userId)).size,
    usersWithEmails: analyticsEvents.filter(e => e.email).length
  };

  // Overall Summary
  const totalViews = contentViews.total + pageViews.total;
  const engagementRate = pageViews.total > 0 ? 
    Math.round((contentViews.total / pageViews.total) * 100) : 0;

  // Recent Activity with emails
  const recentActivity = [
    ...entityMetadata.slice(0, 20).map(record => ({
      id: record.id,
      createdAt: record.createdAt,
      type: 'Content View',
      deviceType: record.deviceType,
      country: record.country,
      browser: record.browser,
      isBot: record.isBot,
      isAI: record.isAI,
      trafficSource: record.source || 'direct',
      // EntityMetadata doesn't have email
    })),
    ...analyticsEvents.slice(0, 20).map(record => ({
      id: record.id,
      createdAt: record.createdAt,
      type: 'Page View',
      deviceType: record.deviceType,
      country: record.country,
      browser: record.browser,
      isBot: record.isBot,
      isAI: record.isAI,
      trafficSource: record.referrerType || 'direct',
      email: record.email || null, // Include email if available
      visitorId: record.visitorId
    }))
  ]
  .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  .slice(0, 25);

  // Users with emails (for lead generation insights)
  const usersWithEmails = analyticsEvents
    .filter(event => event.email)
    .map(event => ({
      email: event.email,
      lastSeen: event.createdAt,
      visitorId: event.visitorId
    }));

  return {
    summary: {
      totalViews,
      humanViews: contentViews.human + pageViews.human,
      botViews: contentViews.bot + pageViews.bot,
      aiViews: contentViews.ai + pageViews.ai,
      engagementRate,
      uniqueVisitors: pageViews.uniqueVisitors,
      loggedInUsers: pageViews.loggedInUsers,
      usersWithEmails: pageViews.usersWithEmails
    },
    contentViews,
    pageViews,
    recentActivity,
    usersWithEmails: usersWithEmails.slice(0, 10) // Top 10 recent users with emails
  };
}

function getBreakdown(records, field) {
  const breakdown = records.reduce((acc, record) => {
    const value = record[field] || 'Unknown';
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});

  const total = records.length;
  return Object.entries(breakdown)
    .map(([name, count]) => ({
      name,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

module.exports = router;