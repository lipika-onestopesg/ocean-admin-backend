import React, { useState } from "react";
const styles = require("./analytics.module.css.js");
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Line, Doughnut, Bar } from "react-chartjs-2";
import { Chart } from "react-google-charts";
import { FiUsers, FiEye, FiGlobe, FiMonitor } from "react-icons/fi";
import { IoIosSad } from "react-icons/io";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// Force global chart animation to be instantaneous (useful for automated screenshots)
try {
  if (!ChartJS.defaults) ChartJS.defaults = {};
  if (!ChartJS.defaults.animation) ChartJS.defaults.animation = {};
  ChartJS.defaults.animation.duration = 0;
  ChartJS.defaults.animation.easing = 'linear';
} catch (e) {
  // ignore if defaults can't be modified
}

// Utility function to format event type labels
function formatEventTypeLabel(str) {
  if (!str) return "";
  return str
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// Utility function for date duration label
function getDataAgeNotice() {
  const startDate = new Date("2025-07-26");
  const now = new Date();

  let years = now.getFullYear() - startDate.getFullYear();
  let months = now.getMonth() - startDate.getMonth();
  let days = now.getDate() - startDate.getDate();

  if (days < 0) {
    months -= 1;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  let relative = "";
  if (years > 0 && months > 0) {
    relative = `${years} year${years > 1 ? "s" : ""} ${months} month${months > 1 ? "s" : ""}`;
  } else if (years > 0) {
    relative = `${years} year${years > 1 ? "s" : ""}`;
  } else if (months > 0) {
    relative = `${months} month${months > 1 ? "s" : ""}`;
  } else {
    relative = "less than a month";
  }

  return `${relative}`;
}

// Chart Card Component with no-data handling
const ChartCard = ({
  title,
  lineData,
  doughnutData,
  chartOptions,
  doughnutOptions,
  defaultType = "line",
}) => {
  const [chartType, setChartType] = useState(defaultType);

  function hasNonZeroData(data) {
    if (!data || !data.datasets) return false;
    return data.datasets.some((dataset) =>
      dataset.data.some((value) => value > 0)
    );
  }

  const shouldRender =
    (chartType === "line" && hasNonZeroData(lineData)) ||
    (chartType === "bar" && hasNonZeroData(lineData)) ||
    (chartType === "doughnut" && hasNonZeroData(doughnutData));
  // Ensure animations are disabled for deterministic, instant rendering
  const noAnimBase = {
    animation: { duration: 0, easing: 'linear', animateRotate: false, animateScale: false },
    animations: { x: { duration: 0 }, y: { duration: 0 }, tension: { duration: 0 } },
  };

  const mergedChartOptions = Object.assign({}, chartOptions || {}, noAnimBase, {
    animations: Object.assign({}, (chartOptions && chartOptions.animations) || {}, noAnimBase.animations),
  });

  const mergedDoughnutOptions = Object.assign({}, doughnutOptions || {}, noAnimBase, {
    animations: Object.assign({}, (doughnutOptions && doughnutOptions.animations) || {}, noAnimBase.animations),
  });

  return (
    <div className={styles.chartItem}>
      {title && (
        <div className={styles.chartHeader}>
          <h3 className={styles.subTitle}>{title}</h3>
        </div>
      )}

      <div
        className={
          chartType === "doughnut"
            ? styles.doughnutContainer
            : styles.chartContainer
        }
      >
        {shouldRender ? (
          chartType === "line" && lineData ? (
            <Line data={lineData} options={chartOptions} />
          ) : chartType === "bar" && lineData ? (
            <Bar data={lineData} options={chartOptions} />
          ) : (
            <Doughnut data={doughnutData} options={doughnutOptions} />
          )
        ) : (
          <div className={styles.noData}>
            <IoIosSad className={styles.noDataIcon} />
            <div className={styles.noDataMsg}>No data available to display</div>
          </div>
        )}
      </div>
    </div>
  );
};

const AnalyticsReport = ({ data }) => {
  // Handle empty/no data state
  if (!data) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "400px",
          textAlign: "center",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <IoIosSad style={{ fontSize: "4rem", color: "#999" }} />
        <h3 style={{ color: "#666", margin: 0 }}>No Analytics Data Available</h3>
        <p style={{ color: "#999", margin: 0 }}>
          Data will appear here once analytics events are tracked
        </p>
      </div>
    );
  }

  const {
    summary,
    trafficOvertime,
    geographicDistribution,
    deviceTypeSplit,
    topBrowsers,
    topOperatingSystems,
    loginStatus,
    timeTraffic,
    eventTypeSplit,
    sectorAnalytics,
  } = data;

  const [selectedTimezone, setSelectedTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  );

  // === Chart.js data prep ===
  const trafficChartData = {
    labels: trafficOvertime?.map((item) => item.date.slice(2)) || [],
    datasets: [
      {
        label: "Page Views",
        data: trafficOvertime?.map((item) => item.pageViews) || [],
        borderColor: "#ab1f6e",
        backgroundColor: "#8f1e5e",
        tension: 0.4,
      },
      {
        label: "Unique Users",
        data: trafficOvertime?.map((item) => item.uniqueUsers) || [],
        borderColor: " #2db398",
        backgroundColor: "#248773",
        tension: 0.4,
      },
    ],
  };

  const deviceChartData = {
    labels: ["Desktop", "Mobile", "Tablet"],
    datasets: [
      {
        data: [
          deviceTypeSplit?.desktop || 0,
          deviceTypeSplit?.mobile || 0,
          deviceTypeSplit?.tablet || 0,
        ],
        backgroundColor: ["#4F959D", "#205781", "#98D2C0"],
        borderWidth: 0.5,
        borderColor: "#fff",
      },
    ],
  };

  const browserCount = topBrowsers?.length || 0;
  const browserBgColors = Array.from(
    { length: browserCount },
    (_, i) => `rgba(32,87,129,${1 - i * 0.1})`
  );
  const browsersChartData = {
    labels: topBrowsers?.map((item) => item.browser) || [],
    datasets: [
      {
        label: "Users",
        data: topBrowsers?.map((item) => item.users) || [],
        backgroundColor: browserBgColors,
        borderWidth: 0.5,
        borderColor: "#fff",
      },
    ],
  };

  const osCount = topOperatingSystems?.length || 0;
  const osBgColors = Array.from(
    { length: osCount },
    (_, i) => `rgba(79,149,157,${1 - i * 0.1})`
  );
  const osChartData = {
    labels: topOperatingSystems?.map((item) => item.os) || [],
    datasets: [
      {
        label: "Users",
        data: topOperatingSystems?.map((item) => item.users) || [],
        backgroundColor: osBgColors,
        borderWidth: 0.5,
        borderColor: "#fff",
      },
    ],
  };

  const loginChartData = {
    labels: ["Logged In", "Anonymous"],
    datasets: [
      {
        data: [loginStatus?.loggedIn || 0, loginStatus?.anonymous || 0],
        backgroundColor: ["#b8267e", "#d398b4"],
        color: "#7d7d86",
        borderWidth: 0.5,
        borderColor: "#fff",
      },
    ],
  };

  const newVsReturningChartData = {
    labels: ["New", "Returning"],
    datasets: [
      {
        data: [
          summary?.newVsReturning?.new || 0,
          summary?.newVsReturning?.returning || 0,
        ],
        backgroundColor: ["#802051", "#d398b4"],
        borderWidth: 0.5,
        borderColor: "#fff",
      },
    ],
  };

  const eventTypeChartData = {
    labels:
      eventTypeSplit?.map((item) => formatEventTypeLabel(item.eventType)) || [],
    datasets: [
      {
        data: eventTypeSplit?.map((item) => item.count) || [],
        backgroundColor: [
          "#4F959D",
          "#205781",
          "#98D2C0",
          "#b8267e",
          "#d398b4",
        ],
        borderWidth: 0,
        borderColor: "#fff",
      },
    ],
  };

  const brightLabelColor = "#5b5b6bff";

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: brightLabelColor,
        },
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || "";
            if (label) {
              label += ": ";
            }
            if (context.parsed.y !== null) {
              label += context.parsed.y;
            }
            return label;
          },
        },
        bodyColor: brightLabelColor,
        titleColor: brightLabelColor,
        backgroundColor: "#fff",
        borderColor: brightLabelColor,
        borderWidth: 1,
      },
      title: {
        color: brightLabelColor,
      },
    },
    scales: {
      x: {
        title: {
          color: brightLabelColor,
        },
        ticks: {
          color: brightLabelColor,
        },
      },
      y: {
        title: {
          color: brightLabelColor,
        },
        ticks: {
          color: brightLabelColor,
        },
      },
    },
  };

  const trafficchartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: brightLabelColor,
        },
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || "";
            if (label) {
              label += ": ";
            }
            if (context.parsed.y !== null) {
              label += context.parsed.y;
            }
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((context.parsed.y / total) * 100).toFixed(1);
            label += ` (${percentage}%)`;
            return label;
          },
        },
        bodyColor: brightLabelColor,
        titleColor: brightLabelColor,
        backgroundColor: "#fff",
        borderColor: brightLabelColor,
        borderWidth: 1,
      },
      title: {
        color: brightLabelColor,
      },
    },
    scales: {
      x: {
        title: {
          color: brightLabelColor,
        },
        ticks: {
          color: brightLabelColor,
        },
      },
      y: {
        title: {
          color: brightLabelColor,
        },
        ticks: {
          color: brightLabelColor,
        },
      },
    },
  };

  const sectorChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: brightLabelColor,
        },
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || "";
            if (label) {
              label += ": ";
            }
            if (context.parsed.y !== null) {
              label += context.parsed.y;
            }
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((context.parsed.y / total) * 100).toFixed(1);
            label += ` (${percentage}%)`;
            return label;
          },
        },
        bodyColor: brightLabelColor,
        titleColor: brightLabelColor,
        backgroundColor: "#fff",
        borderColor: brightLabelColor,
        borderWidth: 1,
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: "Date",
          color: brightLabelColor,
        },
        ticks: {
          color: brightLabelColor,
        },
      },
      y: {
        title: {
          display: true,
          text: "Number of Views",
          color: brightLabelColor,
        },
        ticks: {
          color: brightLabelColor,
        },
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      color: brightLabelColor,
      legend: {
        position: "top",
        labels: {
          color: brightLabelColor,
          generateLabels: (chart) => {
            const data = chart.data;
            if (data.labels.length && data.datasets.length) {
              return data.labels.map((label, i) => {
                const meta = chart.getDatasetMeta(0);
                const style = meta.controller.getStyle(i);
                const value = data.datasets[0].data[i];
                const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                return {
                  text: `${label}: ${value} (${percentage}%)`,
                  fillStyle: style.backgroundColor,
                  strokeStyle: style.borderColor,
                  lineWidth: style.borderWidth,
                  hidden: isNaN(data.datasets[0].data[i]) || meta.data[i].hidden,
                  index: i,
                };
              });
            }
            return [];
          },
        },
      },
      labels: {
        color: brightLabelColor,
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            const label = context.label || "";
            const value = context.parsed;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} (${percentage}%)`;
          },
        },
        bodyColor: brightLabelColor,
        titleColor: brightLabelColor,
        backgroundColor: "#fff",
        borderColor: brightLabelColor,
        borderWidth: 1,
      },
      title: {
        color: brightLabelColor,
      },
    },
  };

  const TdoughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          color: brightLabelColor,
          generateLabels: (chart) => {
            const data = chart.data;
            if (data.labels.length && data.datasets.length) {
              return data.labels.map((label, i) => {
                const meta = chart.getDatasetMeta(0);
                const style = meta.controller.getStyle(i);
                const value = data.datasets[0].data[i];
                const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                return {
                  text: `${label}: ${value} (${percentage}%)`,
                  fillStyle: style.backgroundColor,
                  strokeStyle: style.borderColor,
                  lineWidth: style.borderWidth,
                  hidden: isNaN(data.datasets[0].data[i]) || meta.data[i].hidden,
                  index: i,
                };
              });
            }
            return [];
          },
        },
      },
      tooltip: {
        callbacks: {
          label: function (context) {
            const label = context.label || "";
            const value = context.parsed;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ${value} (${percentage}%)`;
          },
        },
        bodyColor: brightLabelColor,
        titleColor: brightLabelColor,
        backgroundColor: "#fff",
        borderColor: brightLabelColor,
        borderWidth: 1,
      },
      title: {
        display: true,
        color: brightLabelColor,
        font: { size: 16 },
      },
    },
  };

  // === Sector chart data ===
  const selectedSector = sectorAnalytics && sectorAnalytics.length > 0 ? sectorAnalytics[0] : null;
  const sectorChartData = selectedSector
    ? {
        labels: selectedSector.trends.map((t) => t.date.slice(2)),
        datasets: [
          {
            label: "Your Company",
            data: selectedSector.trends.map((t) => t.yourCompany),
            borderColor: "#ab1f6e",
            backgroundColor: "#ab1f6e",
            tension: 0.3,
          },
          {
            label: `${selectedSector.sectorName} (Sector)`,
            data: selectedSector.trends.map((t) => t.sector),
            borderColor: "#2db398",
            backgroundColor: "#2db398",
            tension: 0.3,
          },
        ],
      }
    : null;

  // === GeoChart Data ===
  const totalUsers =
    geographicDistribution?.reduce((sum, item) => sum + item.users, 0) || 0;

  var geoChartData = [["Country", ""]];
  var list = geographicDistribution || [];
  for (var i = 0; i < list.length; i++) {
    const item = list[i];
    const percent = totalUsers
      ? Math.round((item.users / totalUsers) * 10000) / 100
      : 0;
    geoChartData.push([item.country, percent]);
  }

  const dataWithPercentage = geoChartData.map((row, index) =>
    index === 0 ? row : [row[0], { v: row[1], f: `${row[1]}%` }]
  );

  const total = geoChartData.slice(1).reduce((acc, row) => acc + row[1], 0);
  const remaining = Math.max(0, 100 - total);

  const geoChartOptions = {
    colorAxis: {
      colors: ["#E0F2F1", "#7eb1ab", "#005f5f"],
      minValue: 0,
      maxValue: 100,
    },
    backgroundColor: "transparent",
    datalessRegionColor: "#E5E7EB",
    legend: "none",
  };

  const newPercentage =
    ((summary?.newVsReturning?.new || 0) /
      (summary?.newVsReturning?.new + summary?.newVsReturning?.returning || 1)) *
    100;
  const returningPercentage =
    ((summary?.newVsReturning?.returning || 0) /
      (summary?.newVsReturning?.new + summary?.newVsReturning?.returning || 1)) *
    100;


  return (
    <div className={styles.container}>
      {/* Summary Cards */}
      <div className={styles.section}>
        <h2 className={styles.lineTitle}>Analytics Summary</h2>
        <div className={styles.titleCards}>
          <div className={styles.titleCard}>
            <div className={styles.cardIcon}>
              <FiUsers />
            </div>
            <div className={styles.cardNumber}>{summary?.uniqueUsers || 0}</div>
            <div className={styles.cardLabel}>Unique Users</div>
          </div>
          <div className={styles.titleCard}>
            <div className={styles.cardIcon}>
              <FiEye />
            </div>
            <div className={styles.cardNumber}>{summary?.totalPageViews || 0}</div>
            <div className={styles.cardLabel}>Page Views</div>
          </div>
          <div className={styles.titleCard}>
            <div className={styles.cardIcon}>
              <FiGlobe />
            </div>
            <div className={styles.cardNumber}>{summary?.uniqueCountries || 0}</div>
            <div className={styles.cardLabel}>Countries</div>
          </div>
          <div className={styles.titleCard}>
            <div className={styles.cardIcon}>
              <FiMonitor />
            </div>
            <div className={styles.cardNumber}>{summary?.monthlyUniqueUsers || 0}</div>
            <div className={styles.cardLabel}>Monthly Users</div>
          </div>
        </div>
      </div>

      {/* Traffic Over Time */}
      <div className={styles.section}>
        <h3 className={styles.lineTitle}>Traffic Over Time (Last 28 Days)</h3>
        <ChartCard
          lineData={trafficChartData}
          chartOptions={trafficchartOptions}
          defaultType="line"
        />
      </div>

      {/* Time Traffic */}
      
      {/* Sector Comparison */}
      {sectorAnalytics?.length > 0 && (
        <div className={styles.section}>
          <h3 className={styles.lineTitle}>Your Company vs Sector Average</h3>
          {sectorChartData ? (
            <ChartCard
              lineData={sectorChartData}
              chartOptions={sectorChartOptions}
              defaultType="line"
            />
          ) : (
            <div className={styles.noData}>No sector data available</div>
          )}
        </div>
      )}

      {/* Event Types */}
      <div className={styles.section}>
        <h3 className={styles.lineTitle}>Event Type Distribution</h3>
        <ChartCard
          doughnutData={eventTypeChartData}
          doughnutOptions={TdoughnutOptions}
          defaultType="doughnut"
        />
      </div>

      {/* Geographic Distribution */}
      <div className={styles.section}>
        <h3 className={styles.lineTitle}>Geographic Distribution</h3>
        {geoChartData.length > 1 ? (
          <div style={{ width: "100%", height: "400px" }}>
            <Chart
              chartType="GeoChart"
              width="100%"
              height="100%"
              data={dataWithPercentage}
              options={geoChartOptions}
              chartEvents={[
                {
                  eventName: 'ready',
                  callback: () => {
                    // Signal that Google Chart is ready
                    document.body.setAttribute('data-geochart-ready', 'true');
                  }
                }
              ]}
            />
          </div>
        ) : (
          <div className={styles.noData}>
            <IoIosSad className={styles.noDataIcon} />
            <div className={styles.noDataMsg}>No geographic data available</div>
          </div>
        )}
      </div>

      {/* Device, Browser, OS Analytics */}
      
      {/* User Behavior */}
      <div className={styles.section}>
        <h3 className={styles.lineTitle}>User Behavior</h3>
        <div className={styles.chartsGrid}>
          <ChartCard
            title="Login Status"
            doughnutData={loginChartData}
            doughnutOptions={doughnutOptions}
            defaultType="doughnut"
          />
          <ChartCard
            title="New vs Returning Visitors"
            doughnutData={newVsReturningChartData}
            doughnutOptions={doughnutOptions}
            defaultType="doughnut"
          />
        </div>
      </div>
    </div>
  );
};

export default AnalyticsReport;
