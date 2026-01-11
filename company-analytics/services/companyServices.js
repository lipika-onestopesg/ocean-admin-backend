const prisma = require("../../utils/prismaClient.js");
const { startOfMonth, format } = require('date-fns');

const fetchCompanyAnalytics = async (companyId) => {
  try {

    if (!companyId) {
      return { error: 'Company ID is required', status: 400 };
    }

    // Verify company exists
    const company = await prisma.company.findUnique({
      where: {id: companyId},
    });

    if (!company) {
      return { error: 'Company not found', status: 404 };
    }

    const events = await prisma.analyticsEvent.findMany({
      where: {companyId: companyId},
      select: {
        visitorId: true,
        country: true,
        createdAt: true,
        eventType: true,
        deviceType: true,
        browser: true,
        os: true,
        userId: true,
        email: true,
        authProvider: true,
      },
    });

    if (events.length === 0) {
      return {
        summary: {
          uniqueUsers: 0,
          totalPageViews: 0,
          newVsReturning: {new: 0, returning: 0},
          uniqueCountries: 0,
          monthlyUniqueUsers: 0,
        },
        trafficOvertime: [],
        timeTraffic: [],
        eventTypeSplit: [],
        geographicDistribution: [],
        deviceTypeSplit: {desktop: 0, mobile: 0, tablet: 0},
        topBrowsers: [],
        topOperatingSystems: [],
        loginStatus: {loggedIn: 0, anonymous: 0},
        sectorAnalytics: [],
      };
    }

    for (let i = 0; i < events.length; i++) {
      events[i].createdAt = new Date(events[i].createdAt);
    }

    // Unique visitors
    let uniqueVisitorsList = [];
    for (let i = 0; i < events.length; i++) {
      const vid = events[i].visitorId;
      if (vid && !uniqueVisitorsList.includes(vid)) {
        uniqueVisitorsList.push(vid);
      }
    }
    const lifetimeUniqueVisitors = uniqueVisitorsList.length;
    const lifetimePageViews = events.length;

    // New vs returning
    const visitCountMap = {};
    for (let i = 0; i < events.length; i++) {
      const vid = events[i].visitorId || 'anon-' + i;
      if (!visitCountMap[vid]) visitCountMap[vid] = 0;
      visitCountMap[vid] += 1;
    }
    let lifetimeNew = 0;
    let lifetimeReturning = 0;
    for (let vid in visitCountMap) {
      if (visitCountMap[vid] === 1) lifetimeNew += 1;
      else if (visitCountMap[vid] > 1) lifetimeReturning += 1;
    }

    // Unique countries
    let uniqueCountriesList = [];
    for (let i = 0; i < events.length; i++) {
      const country = events[i].country;
      if (country && !uniqueCountriesList.includes(country))
        uniqueCountriesList.push(country);
    }
    const lifetimeUniqueCountries = uniqueCountriesList.length;

    // Monthly unique users
    const monthStart = startOfMonth(new Date());
    let monthlyUniqueVisitorsList = [];
    for (let i = 0; i < events.length; i++) {
      if (events[i].createdAt >= monthStart) {
        const vid = events[i].visitorId;
        if (vid && !monthlyUniqueVisitorsList.includes(vid)) {
          monthlyUniqueVisitorsList.push(vid);
        }
      }
    }
    const monthlyUniqueUsers = monthlyUniqueVisitorsList.length;

    const summary = {
      uniqueUsers: lifetimeUniqueVisitors,
      totalPageViews: lifetimePageViews,
      newVsReturning: {new: lifetimeNew, returning: lifetimeReturning},
      uniqueCountries: lifetimeUniqueCountries,
      monthlyUniqueUsers,
    };

    // TRAFFIC OVERTIME
    let today = new Date();
    let past28 = new Date();
    past28.setDate(today.getDate() - 28);

    let trafficOvertime = [];
    for (let d = 0; d <= 28; d++) {
      const day = new Date(past28);
      day.setDate(past28.getDate() + d);
      const dateStr = format(day, 'yyyy-MM-dd');
      trafficOvertime.push({
        date: dateStr,
        pageViews: 0,
        uniqueVisitorsList: [],
      });
    }

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.createdAt < past28) continue;
      const evDate = format(ev.createdAt, 'yyyy-MM-dd');

      let index = -1;
      for (let j = 0; j < trafficOvertime.length; j++) {
        if (trafficOvertime[j].date === evDate) {
          index = j;
          break;
        }
      }
      if (index !== -1) {
        trafficOvertime[index].pageViews += 1;
        const vid = ev.visitorId;
        if (vid && !trafficOvertime[index].uniqueVisitorsList.includes(vid)) {
          trafficOvertime[index].uniqueVisitorsList.push(vid);
        }
      }
    }

    for (let i = 0; i < trafficOvertime.length; i++) {
      trafficOvertime[i].uniqueUsers =
        trafficOvertime[i].uniqueVisitorsList.length;
      delete trafficOvertime[i].uniqueVisitorsList;
    }

    // TIME TRAFFIC
    let now = new Date();
    const dayAgoMs = 24 * 60 * 60 * 1000;
    let timeTraffic = [];

    for (let s = 0; s < 12; s++) {
      const start = new Date(now.getTime() - dayAgoMs + s * 2 * 60 * 60 * 1000);
      const slotIso = start.toISOString();
      timeTraffic.push({timeStamp: slotIso, views: 0});
    }

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const t = ev.createdAt.getTime();
      const from = now.getTime() - dayAgoMs;
      if (t < from) continue;

      const diffMs = t - from;
      const slotIndex = Math.floor(diffMs / (2 * 60 * 60 * 1000));
      if (slotIndex >= 0 && slotIndex < 12) {
        timeTraffic[slotIndex].views += 1;
      }
    }

    // EVENT TYPE SPLIT
    let eventTypeSplit = [];
    for (let i = 0; i < events.length; i++) {
      const type = events[i].eventType || 'UNKNOWN';
      let found = false;
      for (let j = 0; j < eventTypeSplit.length; j++) {
        if (eventTypeSplit[j].eventType === type) {
          eventTypeSplit[j].count++;
          found = true;
          break;
        }
      }
      if (!found) eventTypeSplit.push({eventType: type, count: 1});
    }
    eventTypeSplit.sort((a, b) => b.count - a.count);

    // GEOGRAPHIC DISTRIBUTION
    let geographicDistributionMap = new Map();
    for (let i = 0; i < events.length; i++) {
      const countryName = events[i].country || 'Unknown';
      const vid = events[i].visitorId || 'anon-' + i;

      if (!geographicDistributionMap.has(countryName)) {
        geographicDistributionMap.set(countryName, new Set());
      }
      geographicDistributionMap.get(countryName).add(vid);
    }

    let geographicDistribution = Array.from(
      geographicDistributionMap,
      ([country, visitors]) => ({
        country,
        users: visitors.size,
      })
    );

    geographicDistribution.sort((a, b) => b.users - a.users);
    geographicDistribution = geographicDistribution.slice(0, 12);

    // Helper to count fields
    const countField = (fieldName) => {
      let list = [];
      for (let i = 0; i < events.length; i++) {
        let val = 'Unknown';
        if (fieldName === 'deviceType') val = events[i].deviceType || 'Unknown';
        else if (fieldName === 'browser') val = events[i].browser || 'Unknown';
        else if (fieldName === 'os') val = events[i].os || 'Unknown';

        let found = false;
        for (let j = 0; j < list.length; j++) {
          if (list[j].name === val) {
            list[j].count++;
            found = true;
            break;
          }
        }
        if (!found) list.push({name: val, count: 1});
      }
      list.sort((a, b) => b.count - a.count);
      return list;
    };

    const deviceList = countField('deviceType');
    const browserList = countField('browser');
    const osList = countField('os');

    let deviceTypeSplit = {desktop: 0, mobile: 0, tablet: 0};
    for (let i = 0; i < deviceList.length; i++) {
      const deviceName = (deviceList[i].name || '').toLowerCase();
      if (deviceName === 'desktop')
        deviceTypeSplit.desktop = deviceList[i].count;
      else if (deviceName === 'mobile')
        deviceTypeSplit.mobile = deviceList[i].count;
      else if (deviceName === 'tablet')
        deviceTypeSplit.tablet = deviceList[i].count;
    }

    const topBrowsers = browserList.slice(0, 6).map((x) => ({
      browser: x.name,
      users: x.count,
    }));

    const topOperatingSystems = osList.slice(0, 5).map((x) => ({
      os: x.name,
      users: x.count,
    }));

    let loginStatus = {loggedIn: 0, anonymous: 0};
    for (let i = 0; i < events.length; i++) {
      if (events[i].userId || events[i].email || events[i].authProvider) {
        loginStatus.loggedIn += 1;
      } else {
        loginStatus.anonymous += 1;
      }
    }

    const sectorsToProcess = await prisma.sectorOnCompany.findMany({
      where: {companyId},
      select: {
        sectorId: true,
        sector: {
          select: {name: true},
        },
      },
    });

    const past28days = new Date();
    past28days.setDate(past28days.getDate() - 28);

    let sectorAnalytics = [];

    for (let s = 0; s < sectorsToProcess.length; s++) {
      const sectorId = sectorsToProcess[s].sectorId;
      const sectorName = sectorsToProcess[s].sector.name;

      // Get all companies in this sector
      const sectorCompanies = await prisma.sectorOnCompany.findMany({
        where: {sectorId},
        select: {companyId: true},
      });

      const sectorCompanyIds = sectorCompanies.map((sc) => sc.companyId);

      const sectorEvents = await prisma.analyticsEvent.findMany({
        where: {
          companyId: {in: sectorCompanyIds},
          createdAt: {gte: past28days},
        },
        select: {companyId: true, createdAt: true},
      });

      let trends = [];
      for (let d = 0; d <= 28; d++) {
        const day = new Date(past28days);
        day.setDate(past28days.getDate() + d);
        const dateStr = format(day, 'yyyy-MM-dd');
        trends.push({date: dateStr, yourCompany: 0, sector: 0});
      }

      for (let i = 0; i < sectorEvents.length; i++) {
        const ev = sectorEvents[i];
        const evDate = format(ev.createdAt, 'yyyy-MM-dd');

        const index = trends.findIndex((t) => t.date === evDate);
        if (index !== -1) {
          if (ev.companyId === companyId) {
            trends[index].yourCompany += 1;
          } else {
            trends[index].sector += 1;
          }
        }
      }

      sectorAnalytics.push({
        sectorId,
        sectorName,
        trends,
      });
    }

    return {
      summary,
      trafficOvertime,
      timeTraffic,
      eventTypeSplit,
      geographicDistribution,
      deviceTypeSplit,
      topBrowsers,
      topOperatingSystems,
      loginStatus,
      sectorAnalytics,
    };
  } catch (error) {
    console.error(error);
    return { error: 'Internal server error', details: error.message };
  }
};


module.exports = {fetchCompanyAnalytics};