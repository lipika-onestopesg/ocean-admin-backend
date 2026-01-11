const router = require('express').Router();
const { PrismaClient } = require('@prisma/client');
const { verify } = require('../utils');

const prisma = new PrismaClient();

async function verifySuperAdmin(req, res) {
  const currentUserUsername = req.user.username;

  const adminUser = await prisma.adminUser.findUnique({
    where: { username: currentUserUsername },
  });

  if (!adminUser) {
    res.status(404).json({ error: 'User not found' });
    return null;
  }

  if (!adminUser.isSuperAdmin) {
    res.status(401).json({ error: 'Only SuperAdmin can access this resource' });
    return null;
  }

  return adminUser;
}

// Get all email logs with pagination, filtering, and searching
router.get('/', verify, async (req, res) => {
  try {
    const admin = await verifySuperAdmin(req, res);
    if (!admin) return;

    // Pagination
    const page = parseInt(req.query.page || '1', 10);
    const pageSize = parseInt(req.query.pageSize || '20', 10);
    const skip = (page - 1) * pageSize;

    // Filtering
    const { status, emailType, startDate, endDate, search } = req.query;
    
    // Build where clause
    let where = {};
    
    if (status && status !== 'ALL') {
      where.status = status;
    }
    
    if (emailType && emailType !== 'ALL') {
      where.emailType = emailType;
    }
    
    if (startDate || endDate) {
      where.sentAt = {};
      if (startDate) {
        where.sentAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.sentAt.lte = new Date(endDate);
      }
    }
    
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { placeholderData: { contains: search, mode: 'insensitive' } },
        { error: { contains: search, mode: 'insensitive' } },
        {
          user: {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } }
            ]
          }
        }
      ];
    }

    // Get distinct email types for filter dropdown
    const emailTypes = await prisma.emailLog.findMany({
      distinct: ['emailType'],
      select: { emailType: true },
      where: { emailType: { not: null } },
      orderBy: { emailType: 'asc' }
    });

    const [total, logs, statusCounts] = await Promise.all([
      prisma.emailLog.count({ where }),
      prisma.emailLog.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { sentAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.emailLog.groupBy({
        by: ['status'],
        where: {
          ...where,
          ...(status && status !== 'ALL' ? {} : {}) // Only count all if not filtered by status
        },
        _count: {
          status: true,
        },
      }),
    ]);

    res.status(200).json({
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
      emailTypes: emailTypes.map(et => et.emailType).filter(Boolean),
      statusCounts: statusCounts.reduce((acc, curr) => {
        acc[curr.status] = curr._count.status;
        return acc;
      }, {}),
      data: logs,
    });
  } catch (error) {
    console.error('Error fetching email logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update email log status
router.post('/update', verify, async (req, res) => {
  try {
    const admin = await verifySuperAdmin(req, res);
    if (!admin) return;

    const { id, status, error } = req.body;

    // Validate status
    const validStatuses = ['SENT', 'FAILED', 'PENDING', 'QUEUED'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const updateData = {};
    if (status) updateData.status = status;
    if (error !== undefined) updateData.error = error;

    const log = await prisma.emailLog.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!log) {
      return res.status(404).json({ error: 'Email log not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Email log updated successfully',
      data: log,
    });
  } catch (error) {
    console.error('Error updating email log:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'Email log not found' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single email log with all details
router.get('/:id', verify, async (req, res) => {
  try {
    const admin = await verifySuperAdmin(req, res);
    if (!admin) return;

    const { id } = req.params;

    const log = await prisma.emailLog.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
          },
        },
      },
    });

    if (!log) {
      return res.status(404).json({ error: 'Email log not found' });
    }

    res.status(200).json(log);
  } catch (error) {
    console.error('Error fetching email log:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get email log image
router.get('/:id/image', verify, async (req, res) => {
  try {
    const admin = await verifySuperAdmin(req, res);
    if (!admin) return;

    const { id } = req.params;

    const log = await prisma.emailLog.findUnique({
      where: { id },
      select: {
        imageBucketUrl: true,
        originalFileName: true,
        contentType: true,
        base64SizeBytes: true,
      },
    });

    if (!log || !log.imageBucketUrl) {
      return res.status(404).json({ error: 'Image not found for this email' });
    }

    res.status(200).json({
      imageUrl: log.imageBucketUrl,
      fileName: log.originalFileName,
      contentType: log.contentType,
      sizeBytes: log.base64SizeBytes,
    });
  } catch (error) {
    console.error('Error fetching email image:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});



// Bulk update email logs (mark multiple as retried)
router.post('/bulk-update', verify, async (req, res) => {
  try {
    const admin = await verifySuperAdmin(req, res);
    if (!admin) return;

    const { ids, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'No email log IDs provided' });
    }

    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const result = await prisma.emailLog.updateMany({
      where: {
        id: { in: ids },
      },
      data: { status },
    });

    res.status(200).json({
      success: true,
      message: `Updated ${result.count} email log(s)`,
      count: result.count,
    });
  } catch (error) {
    console.error('Error bulk updating email logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get email log statistics
router.get('/stats/summary', verify, async (req, res) => {
  try {
    const admin = await verifySuperAdmin(req, res);
    if (!admin) return;

    const { startDate, endDate } = req.query;
    
    let where = {};
    if (startDate || endDate) {
      where.sentAt = {};
      if (startDate) where.sentAt.gte = new Date(startDate);
      if (endDate) where.sentAt.lte = new Date(endDate);
    }

    const [
      totalCount,
      sentCount,
      failedCount,
      pendingCount,
      recentFailures,
      byEmailType,
    ] = await Promise.all([
      prisma.emailLog.count({ where }),
      prisma.emailLog.count({ where: { ...where, status: 'SENT' } }),
      prisma.emailLog.count({ where: { ...where, status: 'FAILED' } }),
      prisma.emailLog.count({ where: { ...where, status: 'PENDING' } }),
      prisma.emailLog.findMany({
        where: { ...where, status: 'FAILED' },
        take: 10,
        orderBy: { sentAt: 'desc' },
        select: { id: true, email: true, error: true, sentAt: true },
      }),
      prisma.emailLog.groupBy({
        by: ['emailType'],
        where,
        _count: {
          emailType: true,
        },
        orderBy: {
          _count: {
            emailType: 'desc',
          },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        total: totalCount,
        sent: sentCount,
        failed: failedCount,
        pending: pendingCount,
        successRate: totalCount > 0 ? ((sentCount / totalCount) * 100).toFixed(2) : 0,
        recentFailures,
        byEmailType,
      },
    });
  } catch (error) {
    console.error('Error fetching email stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;