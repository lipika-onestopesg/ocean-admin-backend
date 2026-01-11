const express = require('express');
const router = express.Router();
const {PrismaClient} = require('@prisma/client');
const prisma = new PrismaClient();
const {subDays, startOfMonth, format} = require('date-fns');
const {verify} = require('../utils');

// 1. Total users
router.get('/total-users', verify, async (req, res) => {
  try {
    const currentUserUsername = req.user.username;
    const getCurrentuser = await prisma.adminUser.findUnique({
      where: {username: currentUserUsername},
    });

    if (!getCurrentuser) {
      return res.status(404).json({error: 'User not found!'});
    }
    if (!getCurrentuser.isSuperAdmin) {
      return res.status(401).json({error: 'Only SuperAdmin can Access'});
    }

    const totalUsers = await prisma.user.count();
    res.status(200).json({totalUsers});
  } catch (error) {
    console.error(error);
    res.status(500).json({error: 'Internal server error'});
  }
});

// 2. Weekly growth comparison
router.get('/weekly-growth', verify, async (req, res) => {
  try {
    const currentUserUsername = req.user.username;
    const getCurrentuser = await prisma.adminUser.findUnique({
      where: {username: currentUserUsername},
    });

    if (!getCurrentuser) {
      return res.status(404).json({error: 'User not found!'});
    }
    if (!getCurrentuser.isSuperAdmin) {
      return res.status(401).json({error: 'Only SuperAdmin can Access'});
    }

    const today = new Date();
    const last7 = subDays(today, 7);
    const prev7 = subDays(last7, 7);

    const last7Users = await prisma.user.count({
      where: {
        createdAt: {
          gte: last7,
          lte: today,
        },
      },
    });

    const prev7Users = await prisma.user.count({
      where: {
        createdAt: {
          gte: prev7,
          lt: last7,
        },
      },
    });

    const percentageGain =
      prev7Users === 0 ? 100 : ((last7Users - prev7Users) / prev7Users) * 100;

    res.status(200).json({
      last7Users,
      prev7Users,
      percentageGain: parseFloat(percentageGain.toFixed(2)),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({error: 'Internal server error'});
  }
});

// 3. Monthly trend
router.get('/monthly-trend', verify, async (req, res) => {
  try {
    const currentUserUsername = req.user.username;
    const getCurrentuser = await prisma.adminUser.findUnique({
      where: {username: currentUserUsername},
    });

    if (!getCurrentuser) {
      return res.status(404).json({error: 'User not found!'});
    }
    if (!getCurrentuser.isSuperAdmin) {
      return res.status(401).json({error: 'Only SuperAdmin can Access'});
    }

    const monthsBack = 6;
    const today = new Date();

    const results = await Promise.all(
      Array.from({length: monthsBack}).map(async (_, i) => {
        const from = startOfMonth(subDays(today, i * 30));
        const to = startOfMonth(subDays(today, (i - 1) * 30));
        const count = await prisma.user.count({
          where: {
            createdAt: {
              gte: from,
              lt: to,
            },
          },
        });
        return {
          month: format(from, 'MMM yyyy'),
          count,
        };
      })
    );

    res.status(200).json(results.reverse());
  } catch (error) {
    console.error(error);
    res.status(500).json({error: 'Internal server error'});
  }
});

module.exports = router;
