import React from 'react';
import { createRoot } from 'react-dom/client';
import AnalyticsReport from './Dashboard';

const mockData = {
  summary: {
    uniqueUsers: 1250,
    totalPageViews: 5430,
    newVsReturning: { new: 450, returning: 800 },
    uniqueCountries: 25,
    monthlyUniqueUsers: 890,
  },
  trafficOvertime: Array.from({ length: 28 }, (_, i) => ({
    date: new Date(Date.now() - (27 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    pageViews: Math.floor(Math.random() * 200) + 50,
    uniqueUsers: Math.floor(Math.random() * 80) + 20,
  })),
  timeTraffic: Array.from({ length: 12 }, (_, i) => ({
    timeStamp: new Date(Date.now() - (11 - i) * 2 * 60 * 60 * 1000).toISOString(),
    views: Math.floor(Math.random() * 50) + 10,
  })),
  eventTypeSplit: [
    { eventType: 'PAGE_VIEW', count: 3200 },
    { eventType: 'CLICK', count: 1500 },
    { eventType: 'FORM_SUBMIT', count: 450 },
  ],
  geographicDistribution: [
    { country: 'United States', users: 450 },
    { country: 'United Kingdom', users: 230 },
    { country: 'Germany', users: 180 },
  ],
  deviceTypeSplit: { desktop: 750, mobile: 420, tablet: 80 },
  topBrowsers: [
    { browser: 'Chrome', users: 680 },
    { browser: 'Safari', users: 320 },
  ],
  topOperatingSystems: [
    { os: 'Windows', users: 560 },
    { os: 'macOS', users: 380 },
  ],
  loginStatus: { loggedIn: 890, anonymous: 360 },
  sectorAnalytics: [
    {
      sectorId: 'tech',
      sectorName: 'Technology',
      trends: Array.from({ length: 28 }, (_, i) => ({
        date: new Date(Date.now() - (27 - i) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        yourCompany: Math.floor(Math.random() * 100) + 20,
        sector: Math.floor(Math.random() * 500) + 100,
      })),
    },
  ],
};

export const renderDashboard = (data) => {
  const root = document.getElementById('root');
  createRoot(root).render(<AnalyticsReport data={data || null} />);
}

window.renderDashboard = renderDashboard;