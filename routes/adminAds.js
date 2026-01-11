const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const { verify } = require("../utils");

async function assertAdmin(username) {
  const user = await prisma.adminUser.findUnique({ where: { username } });
  if (!user) throw { status: 404, message: "User not found" };
  if (!user.isSuperAdmin) throw { status: 401, message: "Admins only" };
  return user;
}

async function resolveCategoryIds({ categoryIds = [], categorySlugs = [] }) {
  let ids = Array.isArray(categoryIds) ? categoryIds.filter(Boolean) : [];
  if (Array.isArray(categorySlugs) && categorySlugs.length) {
    const cats = await prisma.category.findMany({ where: { slug: { in: categorySlugs } }, select: { id: true } });
    ids = ids.concat(cats.map(c => c.id));
  }
  return Array.from(new Set(ids));
}

router.post("/ads", verify, async (req, res) => {
  try {

    await assertAdmin(req.user.username);

    const {
      title, imageUrl, redirectUrl,
      description, label, adType, isActive = true,
      campaignName, advertiserName,
      startDate, endDate,
      priorityWeight = 1,
      geos = [],                  
      categoryIds = [],           
      categorySlugs = []          
    } = req.body || {};

    if (!title || !imageUrl || !redirectUrl || !adType) {
      return res.status(400).json({ error: "title, imageUrl, redirectUrl, adType are required" });
    }

    const resolvedCategoryIds = await resolveCategoryIds({ categoryIds, categorySlugs });

    const banner = await prisma.banner.create({
      data: {
        title,
        description: description || null,
        imageUrl,
        redirectUrl,
        label: label || "Advertisement",
        adType,
        isActive,
        campaignName: campaignName || null,
        advertiserName: advertiserName || null,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : null,
        priorityWeight: Number(priorityWeight) || 1,
        createdBy: req.user.username,
        updatedBy: req.user.username,
        geos: {
          create: (Array.isArray(geos) ? geos : []).map(g => ({
            country: g.country || null,
            region: g.region || null,
            city: g.city || null
          }))
        },
        categories: {
          create: resolvedCategoryIds.map(id => ({
            category: { connect: { id } }
          }))
        }
      },
      include: {
        geos: true,
        categories: { include: { category: true } }
      }
    });

    return res.status(201).json(banner);
  } catch (err) {
    console.error("create ad error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});


router.put("/ads/:id", verify, async (req, res) => {
  const { id } = req.params;
  try {
    await assertAdmin(req.user.username);

    const {
      title, imageUrl, redirectUrl,
      description, label, adType, isActive,
      campaignName, advertiserName,
      startDate, endDate,
      priorityWeight,
      geos,                   
      categoryIds,            
      categorySlugs           
    } = req.body || {};

    // ensure exists
    const existing = await prisma.banner.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: "Banner not found" });

    
    if (Array.isArray(geos) && geos.length > 0) {
      await prisma.bannerGeo.deleteMany({ where: { bannerId: id } });
      await prisma.bannerGeo.createMany({
        data: geos.map(g => ({
          bannerId: id,
          country: g.country || null,
          region: g.region || null,
          city: g.city || null
        }))
      });
    }

    if (Array.isArray(categoryIds) || Array.isArray(categorySlugs)) {
      const resolvedCategoryIds = await resolveCategoryIds({ categoryIds, categorySlugs });
      await prisma.bannerCategory.deleteMany({ where: { bannerId: id } });
      if (resolvedCategoryIds.length) {
        await prisma.bannerCategory.createMany({
          data: resolvedCategoryIds.map(cid => ({ bannerId: id, categoryId: cid }))
        });
      }
    }

    const banner = await prisma.banner.update({
      where: { id },
      data: {
        title: title ?? undefined,
        description: description === undefined ? undefined : (description || null),
        imageUrl: imageUrl ?? undefined,
        redirectUrl: redirectUrl ?? undefined,
        label: label ?? undefined,
        adType: adType ?? undefined,
        isActive: typeof isActive === "boolean" ? isActive : undefined,
        campaignName: campaignName === undefined ? undefined : (campaignName || null),
        advertiserName: advertiserName === undefined ? undefined : (advertiserName || null),
        startDate: startDate === undefined ? undefined : (startDate ? new Date(startDate) : null),
        endDate: endDate === undefined ? undefined : (endDate ? new Date(endDate) : null),
        priorityWeight: priorityWeight === undefined ? undefined : (Number(priorityWeight) || 1),
        updatedBy: req.user.username
      },
      include: {
        geos: true,
        categories: { include: { category: true } }
      }
    });

    return res.status(200).json(banner);
  } catch (err) {
    console.error("update ad error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});


router.put("/ads/:id/activate", verify, async (req, res) => {
  const { id } = req.params;
  try {
    await assertAdmin(req.user.username);
    const banner = await prisma.banner.update({ where: { id }, data: { isActive: true } });
    return res.status(200).json(banner);
  } catch (err) {
    console.error("activate ad error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});

router.put("/ads/:id/deactivate", verify, async (req, res) => {
  const { id } = req.params;
  try {
    await assertAdmin(req.user.username);
    const banner = await prisma.banner.update({ where: { id }, data: { isActive: false } });
    return res.status(200).json(banner);
  } catch (err) {
    console.error("deactivate ad error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});


router.put("/ads/:id/weight", verify, async (req, res) => {
  const { id } = req.params;
  const { priorityWeight } = req.body || {};
  try {
    await assertAdmin(req.user.username);
    if (priorityWeight === undefined) return res.status(400).json({ error: "priorityWeight required" });
    const banner = await prisma.banner.update({
      where: { id },
      data: { priorityWeight: Number(priorityWeight) || 1 }
    });
    return res.status(200).json(banner);
  } catch (err) {
    console.error("weight ad error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});


router.get("/ads", verify, async (req, res) => {
  try {
    await assertAdmin(req.user.username);

    const {
      q,               // search in title/campaign/advertiser
      campaign,
      adType,
      isActive,        // "true"/"false"
      page = 1,
      limit = 20
    } = req.query;

    const where = {};
    if (q) {
      where.OR = [
        { title: { contains: String(q), mode: "insensitive" } },
        { campaignName: { contains: String(q), mode: "insensitive" } },
        { advertiserName: { contains: String(q), mode: "insensitive" } }
      ];
    }
    if (campaign) where.campaignName = { contains: String(campaign), mode: "insensitive" };
    if (adType) where.adType = String(adType);
    if (isActive === "true" || isActive === "false") where.isActive = isActive === "true";

    const skip = (Number(page) - 1) * Number(limit);
    const [rows, total] = await Promise.all([
      prisma.banner.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { updatedAt: "desc" },
        include: {
          geos: true,
          categories: { include: { category: true } }
        }
      }),
      prisma.banner.count({ where })
    ]);


    const rowsWithCtr = rows.map(b => ({
      ...b,
      ctr: b.impressions > 0 ? (b.clicks / b.impressions) * 100 : 0
    }));

    return res.status(200).json({
      page: Number(page),
      limit: Number(limit),
      total,
      items: rowsWithCtr
    });
  } catch (err) {
    console.error("list ads error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});


router.get("/ads/:id", verify, async (req, res) => {
  const { id } = req.params;
  try {
    await assertAdmin(req.user.username);
    const banner = await prisma.banner.findUnique({
      where: { id },
      include: {
        geos: true,
        categories: { include: { category: true } }
      }
    });
    if (!banner) return res.status(404).json({ error: "Banner not found" });
    banner.ctr = banner.impressions > 0 ? (banner.clicks / banner.impressions) * 100 : 0;
    return res.status(200).json(banner);
  } catch (err) {
    console.error("get ad error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});


router.get("/ads/analytics/summary", verify, async (req, res) => {
  try {
    await assertAdmin(req.user.username);

    const { from, to, campaign } = req.query;
    const match = {};
    if (from || to) {
      match.servedAt = {};
      if (from) match.servedAt.$gte = new Date(from);
      if (to)   match.servedAt.$lte = new Date(to);
    }
    if (campaign) {
      // join via raw pipeline — filter logs by banner.campaignName
      // We'll filter in a second stage using $lookup
    }

    const pipeline = [
      ...(Object.keys(match).length ? [{ $match: match }] : []),
      {
        $lookup: {
          from: "Banner",         
          localField: "bannerId",
          foreignField: "_id",
          as: "banner"
        }
      },
      { $unwind: "$banner" },
      ...(campaign ? [{ $match: { "banner.campaignName": { $regex: campaign, $options: "i" } } }] : []),
      {
        $group: {
          _id: "$bannerId",
          impressions: {
            $sum: { $cond: [{ $eq: ["$eventType", "IMPRESSION"] }, 1, 0] }
          },
          clicks: {
            $sum: { $cond: [{ $eq: ["$eventType", "CLICK"] }, 1, 0] }
          },
          lastServedAt: { $max: "$servedAt" },
          adTitle: { $first: "$banner.title" },
          campaignName: { $first: "$banner.campaignName" },
          adType: { $first: "$banner.adType" }
        }
      },
      {
        $project: {
          bannerId: "$_id",
          adTitle: 1,
          adType: 1,
          campaignName: 1,
          impressions: 1,
          clicks: 1,
          ctr: {
            $cond: [
              { $gt: ["$impressions", 0] },
              { $multiply: [{ $divide: ["$clicks", "$impressions"] }, 100] },
              0
            ]
          },
          lastServedAt: 1,
          _id: 0
        }
      },
      { $sort: { lastServedAt: -1 } }
    ];

    const summary = await prisma.bannerLog.aggregateRaw({ pipeline });
    return res.status(200).json({ items: summary });
  } catch (err) {
    console.error("analytics summary error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});


router.get("/ads/:id/analytics/timeseries", verify, async (req, res) => {
  const { id } = req.params;
  try {
    await assertAdmin(req.user.username);
    const { from, to, tz = "Asia/Kolkata" } = req.query;

    const match = { bannerId: id };
    if (from || to) {
      match.servedAt = {};
      if (from) match.servedAt.$gte = new Date(from);
      if (to)   match.servedAt.$lte = new Date(to);
    }

    const pipeline = [
      { $match: match },
      {
        $project: {
          day: { $dateToString: { format: "%Y-%m-%d", date: "$servedAt", timezone: tz } },
          isImp: { $cond: [{ $eq: ["$eventType", "IMPRESSION"] }, 1, 0] },
          isClk: { $cond: [{ $eq: ["$eventType", "CLICK"] }, 1, 0] }
        }
      },
      {
        $group: {
          _id: "$day",
          impressions: { $sum: "$isImp" },
          clicks: { $sum: "$isClk" }
        }
      },
      {
        $project: {
          date: "$._id",
          impressions: 1,
          clicks: 1,
          ctr: {
            $cond: [
              { $gt: ["$impressions", 0] },
              { $multiply: [{ $divide: ["$clicks", "$impressions"] }, 100] },
              0
            ]
          },
          _id: 0
        }
      },
      { $sort: { date: 1 } }
    ];

    const series = await prisma.bannerLog.aggregateRaw({ pipeline });
    return res.status(200).json({ bannerId: id, series });
  } catch (err) {
    console.error("analytics timeseries error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});

router.get("/ads/logs", verify, async (req, res) => {
  try {
    await assertAdmin(req.user.username);

    const {
      adId, eventType, placement, clientId,
      from, to,
      page = 1, limit = 50
    } = req.query;

    const where = {};
    if (adId) where.bannerId = String(adId);
    if (eventType) where.eventType = String(eventType);
    if (placement) where.placement = String(placement);
    if (clientId) where.clientId = String(clientId);
    if (from || to) {
      where.servedAt = {};
      if (from) where.servedAt.gte = new Date(from);
      if (to) where.servedAt.lte = new Date(to);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [rows, total] = await Promise.all([
      prisma.bannerLog.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { servedAt: "desc" }
      }),
      prisma.bannerLog.count({ where })
    ]);

    return res.status(200).json({
      page: Number(page),
      limit: Number(limit),
      total,
      items: rows
    });
  } catch (err) {
    console.error("logs list error", err);
    return res.status(err.status || 500).json({ error: err.message || "Internal server error" });
  }
});

module.exports = router;
