const path = require('path');
const puppeteer = require('puppeteer');
const prisma = require('../utils/prismaClient');
const { fetchCompanyAnalytics } = require('./services/companyServices');
const { sendEmailAndLog } = require('../utils/email');
const uploadImageAndGetUrl = require('../utils/uploadImageAndGetUrl');

async function openAndCaptureDashboardForAll(data, id) {
  const BATCH_SIZE = 10; // Process 10 users at a time
  let browser;
  
  try {
    browser = await puppeteer.launch({ 
      headless: true, // Use old headless mode (better Canvas rendering)
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--no-zygote",
        "--single-process"
      ]
    });
    
    const results = [];
    
    // Process users in batches
    for (let i = 0; i < data.length; i += BATCH_SIZE) {
      const batch = data.slice(i, i + BATCH_SIZE);
      
      for (const userData of batch) {
        if (!userData.companyId) {
          console.log(`Skipping user ${userData.email}: No company associated`);
          continue;
        }
        
        let page;
        try {
          page = await browser.newPage();
          
          // Set a larger viewport to ensure charts render properly
          await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 });
          
          const url = `file://${path.join(__dirname, 'dist', 'index.html')}`;
          await page.goto(url, { waitUntil: 'networkidle0' });
          await page.waitForFunction(() => typeof window.renderDashboard === 'function', { timeout: 5000 });
          
          const analytics = await fetchCompanyAnalytics(userData.companyId);
          analytics.company = userData.company;
          
          await page.evaluate((analytics) => {
            window.renderDashboard(analytics);
          }, analytics);
          
          // Wait for root element to have content
          await page.waitForFunction(() => {
            const root = document.getElementById('root');
            const geoChartReady = document.body.getAttribute('data-geochart-ready') === 'true';
            return root && root.children.length > 0 && geoChartReady;
          }, { timeout: 10000 });
          
          // Wait for charts to appear
          await page.waitForSelector('canvas', { timeout: 15000 }).catch(() => console.log('No canvas elements found'));
          
          await new Promise((res) => setTimeout(res, 5000));
          
          await page.evaluate(() => {
            window.scrollBy(0, 1);
            window.scrollBy(0, -1);
          });

          // Capture screenshot as base64
          const base64Screenshot = await page.screenshot({ fullPage: true, encoding: 'base64' });
          const fileName = `dashboard-${userData.company.slug || userData.companyId}-${Date.now()}.png`;

          // Upload image
          let imageUrl = '';
          try {
            imageUrl = await uploadImageAndGetUrl({ data: base64Screenshot, name: fileName }, 'company/images/screenshots');
            console.log(`Uploaded screenshot for ${userData.email}:`, imageUrl);
          } catch (uploadErr) {
            console.error(`Failed to upload screenshot for ${userData.email}:`, uploadErr);
          }

          // Send email and log
          if (imageUrl) {
            const emailOptions = {
              from: `Marketplace | Onestop ESG <${process.env.MARKETPLACE_SENDER_EMAIL}>`,
              to: userData.email,
              cc: [process.env.CC_EMAIL_ADDRESS],
              subject: `${userData.company ? userData.company.name : 'Your Company'} Weekly Analytics Report`,
              template: process.env.COMPANY_REPORT_TEMPLATE_ID,
              templateVars: {
                companyName: userData.company ? userData.company.name : 'Your Company',
                name: userData.name || '',
                dashboardUrl: 'https://onestopesg.com/dashboard/mycompany',
                profileUrl: `https://onestopesg.com/marketplace/${userData.company.slug}`,
              },
              asm: {
                groupId: parseInt(process.env.UNSUBSCRIBE_GROUP_ID),                  // <---- Replace with your unsubscribe group ID       // optional – shows list to user in unsubscribe UI
              },
              inline: [
                {
                  filename: "dashboard-image.png",
                  data: Buffer.from(base64Screenshot, 'base64'),
                  contentType: 'image/png',
                }
              ]
            };

            const logDetails = {
              userId: userData.id,
              emailType: 'COMPANY_ANALYTICS_REPORT',
              imageBucketUrl: imageUrl,
              base64SizeBytes: Buffer.byteLength(base64Screenshot, 'base64'),
              originalFileName: fileName,
              contentType: 'image/png'
            };
            console.log(`Sending Email to ${userData.email}`)
            const res = await sendEmailAndLog(emailOptions, logDetails, id);
            if (res.success) console.log(`✓ Email sent to ${userData.email}`);
            else console.error(`✗ Failed to send email to ${userData.email}: ${res.error}`);
          }

          results.push({ companyId: userData.companyId, email: userData.email, success: !!imageUrl, screenshotUrl: imageUrl });
          
        } catch (userError) {
          console.error(`Error processing user ${userData.email}:`, userError);
          results.push({ companyId: userData.companyId, email: userData.email, success: false, error: userError.message });
        } finally {
          if (page) {
            await page.close();
          }
        }
      }
      
      // Small delay between batches
      if (i + BATCH_SIZE < data.length) {
        console.log('Waiting 5 min before next batch...');
        await new Promise(res => setTimeout(res, 300000));
      }
    }
    
    return results;

  } catch (err) {
    console.error('puppeteer-client failed:', err);
    throw err;
  } finally {
    if (browser) {
      await browser.close();
      console.log('Browser closed');
    }
  }
}

module.exports = openAndCaptureDashboardForAll;
