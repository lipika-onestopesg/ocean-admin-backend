// Generated shim for analytics.module.css
// Injects the CSS into the browser and exports a proxy mapping of class names.
const css = `
@import url('https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap');

:root {
  --bg: white;
  --textColor: rgb(74, 74, 130);
  --softBg: rgb(245, 245, 245);
  --softTextColor: #45548b;
  --textGreen: rgb(142, 168, 129);
  --font-montserrat: "Montserrat", sans-serif;
  --font-poppins: "Poppins", sans-serif;

  --text-dark: #263238;
  --text-light: #f5f5f5;
  --linkedin-blue: #0077b5;
  --google-red: #db4437;
  --borderColor: rgba(0, 0, 0, 0.08);
}

.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  max-width: 1400px;
  margin: 0 auto;
  padding: 1rem 2rem 2rem 2rem;
  font-family: var(--font-montserrat);
}

.section {
  width: 100%;
  gap: 1rem;
  background: var(--bg);
  border-radius: 16px;
  transition: all 0.2s ease;
}

.title {
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--textColor);
  text-align: center;
  margin-top: 2rem;
  margin-bottom: 1rem;
  letter-spacing: -0.025em;
  position: relative;
}
.Title {
  font-size: 1.75rem;
  font-weight: 600;
  color: var(--textColor);
  text-align: center;
  margin-top: 2rem;
  margin-bottom: 1.5rem;
  letter-spacing: -0.025em;
  position: relative;
}

.lineTitle {
  font-size: 1.75rem;
  font-weight: 600;
  margin-top: 2rem;
  margin-bottom: 1rem;
  color: var(--textColor);
  text-align: center;
  position: relative;
}

.lineTitle::after {
  content: "";
  position: absolute;
  bottom: -11px;
  left: 50%;
  transform: translateX(-50%);
  width: 20%;
  height: 3px;
  border-radius: 2px;
  background: #b81e75;
}

.title::after {
  content: "";
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 100px;
  height: 3px;
  background: var(--textGreen);
  border-radius: 2px;
}
.Title::after {
  content: "";
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 100px;
  height: 3px;
  background: var(--textGreen);
  border-radius: 2px;
}

.subTitle {
  margin: 1rem;
  margin-bottom: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--deepTextColor);
  text-align: center;
  letter-spacing: -0.015em;
}

.titleCards {
  display: flex;
  justify-content: center;
  gap: 0.7rem;
  margin-top: 2rem;
}

.titleCard {
  background-color: var(--jobCardBg);
  min-width: 13%;
  border: 1px solid;
  border-color: rgba(142, 168, 129, 0.2);
  border-radius: 12px;
  padding: 1rem 1rem;
  text-align: center;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04), 0 8px 16px rgba(0, 0, 0, 0.04);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content:flex-end;
}

.titleCard::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: #248773;
}

.cardIcon {
  font-size: 0.7rem;
  margin-bottom: 0.4rem;
  color: #248773;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 26px;
  height: 26px;
  background: rgba(142, 168, 129, 0.1);
  border-radius: 12px;
  margin: 0 auto 1rem auto;
}

.cardNumber {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--textColor);
  margin-bottom: 0.3rem;
  line-height: 1;
}

.cardLabel {
  font-size: 0.65rem;
  color: var(--deepTextColor);
  font-weight: 600;
  letter-spacing: 0.025em;
  text-transform: uppercase;
}

.ratioContainer {
  display: flex;
  justify-content: center;
  gap: 0.3rem;
  align-items: center;
  margin-bottom: 0.2rem;
}

.ratioBadge {
  padding: 0.2rem 0.55rem;
  border-radius: 4px;
  font-size: 0.95rem;
  font-weight: 600;
  color: white;
}

.newBadge {
  background: #4f959d;
}

.returningBadge {
  background: #d398b4;
}

.chartContainer {
  height: auto;
  min-height: 350px;
  width: 100%;
  padding: 1rem;
  padding-right: 2rem;
  padding-left: 2rem;
  background: var(--jobCardBg);
  border-radius: 12px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04), 0 8px 16px rgba(0, 0, 0, 0.04);
}
.TchartContainer {
  min-height: 400px;
  width: 100%;
  margin-top: 1rem;
  padding: 1rem;
  background: var(--jobCardBg);
  border-radius: 12px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04), 0 8px 16px rgba(0, 0, 0, 0.04);
}

.doughnutContainer {
  min-height: 280px;
  width: 100%;
  margin-top: 1.5rem;
}

.mapContainer {
  height: 500px;
  width: 80%;
  margin: 0rem auto;
  padding-right: 2rem;
  border-radius: 4px;
  overflow: hidden;
}

.customLegend{
  font-weight: 600;
  margin-left: 80px;
  color: var(--textColor);
}

.countryList {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 0.5rem;
  margin-top: 2rem;
}

.countryItem {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 0.9rem 1.1rem;
  background: var(--bg);
  border-radius: 14px;
  border: 1.5px solid #b81e7551;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.04);
  transition: all 0.2s ease;
  min-width: 180px;
  min-height: 50px;
}

.countryName {
  font-size: 0.83rem;
  font-weight: 600;
  color: #23235a;
  margin-bottom: 0.2rem;
  letter-spacing: 0.01em;
  line-clamp: 1;
}

.countryUserCount {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--textGreen);
  display: flex;
  align-items: baseline;
  gap: 0.25rem;
}

.countryUsersLabel {
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--softTextColor);
  margin-left: 2px;
}

.goldCountry {
  border: 2px solid #ffd700;
  background: rgba(255, 215, 0, 0.08);
}

.silverCountry {
  border: 2px solid #c0c0c0;
  background: rgba(192, 192, 192, 0.08);
}

.bronzeCountry {
  border: 2px solid #cd7f32;
  background: rgba(205, 127, 50, 0.08);
}

.chatSection {
  width: 100%;
  padding: 1rem;
  background: var(--jobCardBg);
  border: 1px solid rgba(0, 0, 0, 0.05);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04), 0 8px 16px rgba(0, 0, 0, 0.04);
  border-radius: 16px;
  transition: all 0.2s ease;
}

.chartsGrid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
  margin-top: 2rem;
}

.chartItem {
  background: var(--bg);
  border-radius: 16px;
  padding: 1rem;
}

.doughnutContainer {
  min-height: 280px;
  width: 100%;
  margin-top: 0.5rem;
}

.barContainer {
  height: 280px;
  width: 100%;
  margin-top:0.25rem;
}

.loginContainer {
  display: flex;
  justify-content: center;
  align-items: center;
  max-width: 450px;
  margin: 0 auto;
  padding: 2rem;
  background: var(--bg);
  border-radius: 16px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.chartHeader {
  display: flex;
  justify-content: center;
  align-items: center;
  height: auto;
}

.chartToggle {
  display: flex;
  gap: 0.5rem;
}

.toggleIcon {
  font-size: 1.2rem;
  color: var(--softTextColor);
  cursor: pointer;
  transition: color 0.2s ease, transform 0.2s ease;
}

.activeIcon {
  color: #b81e75;
}

.dropdownWrapper {
  margin: 1rem 0;
  display: flex;
  justify-content: flex-end;
}

.dropdown {
  padding: 0.6rem 0.3rem;
  padding-right: 1.2rem;
  font-weight: 500;
  border-radius: 4px;
  border: 0.5px solid #626262;
  background: var(--bg);
  color: var(--textColor);
}

.noData{
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 5rem 2rem 2rem 2rem;
  width: 100%;

`;

if (typeof document !== "undefined") {
  try {
    const el = document.createElement("style");
    el.setAttribute("data-origin", "analytics.module.css.js");
    el.innerHTML = css;
    document.head.appendChild(el);
  } catch (e) {
    // ignore in non-browser environments
  }
}

const styles = new Proxy({}, { get: (_, name) => name });

module.exports = styles;
exports.default = styles;
