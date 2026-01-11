const router = require('express').Router();
const {PrismaClient} = require('@prisma/client');
const {verify} = require('../utils');

const prisma = new PrismaClient();

router.put('/update-contact/:id', verify, async (req, res) => {
  const {id} = req.params;
  const {isResolved} = req.body;

  try {
    const currentUserUsername = req.user.username;
    const getCurrentuser = await prisma.adminUser.findUnique({
      where: {username: currentUserUsername},
    });

    if (!getCurrentuser) {
      return res.status(404).json({error: 'User not found!'});
    }
    if (!getCurrentuser.isSuperAdmin) {
      return res.status(401).json({error: 'Only SuperAdmin Resolve Feedback'});
    }

    const contact = await prisma.contactSubmission.update({
      where: {id},
      data: {
        isResolved,
        resolvedBy: getCurrentuser.name,
      },
    });
    res.status(200).json(contact);
  } catch (error) {
    console.error(error);
    if (error.code === 'P2025') {
      // Record to update not found
      res.status(404).json({error: 'Info not found'});
    } else {
      res.status(500).json({error: 'Internal server error'});
    }
  }
});

router.get('/get-newsletters-signups', verify, async (req, res) => {
  try {
    const currentUserUsername = req.user.username;
    const getCurrentuser = await prisma.adminUser.findUnique({
      where: {username: currentUserUsername},
    });

    if (!getCurrentuser) {
      return res.status(404).json({error: 'User not found!'});
    }
    if (!getCurrentuser.isAdmin) {
      return res
        .status(401)
        .json({error: 'Only Admins can Access Newsletter Signups'});
    }

    const signups = await prisma.newsletterSignup.findMany();
    res.status(200).json(signups);
  } catch (error) {
    console.error(error);
    res.status(500).json({error: 'Internal server error'});
  }
});

router.get('/', verify, async (req, res) => {
  try {
    const currentUserUsername = req.user.username;
    const getCurrentuser = await prisma.adminUser.findUnique({
      where: {username: currentUserUsername},
    });

    if (!getCurrentuser) {
      return res.status(404).json({error: 'User not found!'});
    }
    if (!getCurrentuser.isSuperAdmin) {
      return res
        .status(401)
        .json({error: 'Only SuperAdmin can Access Contact Submissions'});
    }

    const contacts = await prisma.contactSubmission.findMany();
    res.status(200).json(contacts);
  } catch (error) {
    console.error(error);
    res.status(500).json({error: 'Internal server error'});
  }
});

router.get('/:id', verify, async (req, res) => {
  const {id} = req.params;

  try {
    const currentUserUsername = req.user.username;

    const getCurrentuser = await prisma.adminUser.findUnique({
      where: {username: currentUserUsername},
    });

    if (!getCurrentuser) {
      return res.status(404).json({error: 'User not found!'});
    }
    if (!getCurrentuser.isSuperAdmin) {
      return res.status(401).json({error: 'Only SuperAdmin can Access Data'});
    }
    const contactInfo = await prisma.contactSubmission.findUnique({
      where: {id},
    });

    if (!contactInfo) {
      return res.status(404).json({error: 'Info not found'});
    }

    res.status(200).json(contactInfo);
  } catch (error) {
    console.error(error);
    res.status(500).json({error: 'Internal server error'});
  }
});

module.exports = router;
