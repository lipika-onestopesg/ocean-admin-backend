const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const CACHE_DIR =
  process.env.PUPPETEER_CACHE_DIR ||
  path.join(process.cwd(), ".cache/puppeteer");

let chromeChecked = false; // prevents repeat installs in same process

async function ensureChromeInstalled() {
  if (chromeChecked) return;

  console.log("Checking Puppeteer Chrome availability...");
  console.log("PUPPETEER_CACHE_DIR:", CACHE_DIR);

  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }

    const result = execSync(
      `find "${CACHE_DIR}" -type f \\( -name chrome -o -name chromium \\) || true`,
      { stdio: ["ignore", "pipe", "ignore"] }
    )
      .toString()
      .trim();

    if (!result) {
      console.log("Chrome not found. Installing via Puppeteer...");
      execSync("npx puppeteer browsers install chrome", {
        stdio: "inherit",
        env: {
          ...process.env,
          PUPPETEER_CACHE_DIR: CACHE_DIR,
        },
      });
      console.log("Chrome installation completed.");
    } else {
      console.log("Chrome already present. Skipping install.");
    }

    chromeChecked = true;
  } catch (err) {
    console.error("Failed to ensure Chrome installation:", err);
    throw err;
  }
}

module.exports = { ensureChromeInstalled };
