const express = require("express");
const app = express();
const cors = require("cors");
const morgan = require("morgan");
const cron = require("node-cron");
const dotenv = require("dotenv");

const openAndCaptureDashboardForAll = require("./company-analytics/puppeteer-client");
const prisma = require("./utils/prismaClient");
const { verify } = require("./utils");

const authRouter = require('./routes/auth');
const postsRouter = require('./routes/posts');
const categorysRouter = require('./routes/categorys')
const usersRouter = require('./routes/users');
const eventRouter = require('./routes/events');
const eventCountriesRouter = require('./routes/eventCountries');
const contactRouter = require('./routes/contacts');
const analyticsRoutes = require('./routes/analytics');
const appUsersRouter = require('./routes/appUsers');
const submittedPosts = require('./routes/submittedPosts');
const pageanalyticsRoutes = require('./routes/pageanalytics');
const advertismentRoutes = require('./routes/adminAds');
const entityAnalytics =  require("./routes/entityAnylitics");
const emailLogs =  require("./routes/emailLogsRoutes");
const { ensureChromeInstalled } = require("./utils/ensureChrome");

const PORT = process.env.PORT || 5001;

morgan.token("username", (req) => {
  return req.headers["x-username"] || "anonymous";
});

app.use(morgan(':method :url :status :res[content-length] - :response-time ms | user: :username'));

dotenv.config();

const corsOpts = {
  origin: "*",
  methods: ["POST","GET", "DELETE", "PUT"],
};

app.use(cors(corsOpts));
app.use(express.json());

const executeEmailSending = async (isManual, email, id) => {
  try {
    await ensureChromeInstalled();
    let res;
    const weekNumber = Math.ceil(new Date().getDate() / 7); // or use ISO week
    if (isManual || weekNumber % 2 === 1) {
      console.log("Running dashboard screenshot scheduled task", isManual ? "(manual trigger)" : "(odd week)");
      let users = await prisma.user.findMany({ 
        where: {
          receiveCompanyReports: true,
          companyId: { not: null }
        },
        include: { company: true } 
      });
      
      console.log(`Found ${users.length} users to process for dashboard screenshots`);
      console.log("Users to process:", users.map(u => u.email));
      console.log("got email", email)
      if(isManual && email){
        users = users.filter(user => user.email === email);
      }
      console.log("Final User(s) to send: ", users.map(u => u.email));
      if (users && users.length > 0) {
        res = await openAndCaptureDashboardForAll(users, id);
      } else {
        console.log('No users found to process');
      }
    }
    return res;
  } catch (error) {
    console.error('Error in dashboard screenshot scheduled task:', error);
    if(isManual){
      throw error;
    }
  }
}

app.use("/api/auth", authRouter);
app.use("/api/posts", postsRouter);
app.use("/api/categorys", categorysRouter);
app.use("/api/users" , usersRouter);
app.use("/api/events", eventRouter);
app.use("/api/eventCountries", eventCountriesRouter);
app.use("/api/contacts", contactRouter);
app.use('/api/analytics', analyticsRoutes);
app.use("/api/appUsers", appUsersRouter);
app.use("/api/pageanalytics", pageanalyticsRoutes);
app.use("/api/submittedPosts", submittedPosts);
app.use("/api/advertisments", advertismentRoutes);
app.use('/api/entityAnalytics', entityAnalytics);
app.use('/api/emailLogs', emailLogs);

//helper api to trigger email job manually
app.post("/api/startEmailJob",verify, async (req, res) => {
  try {
    const currentUserUsername = req.user.username;
    const getCurrentuser = await prisma.adminUser.findUnique({
        where: { username: currentUserUsername },
    });
    if (!getCurrentuser) {
        return res.status(404).json({ error: "User not found!" });
    }
    if (!getCurrentuser.isSuperAdmin) {
        return res
        .status(401)
        .json({ error: "Only SuperAdmin can Access Users Data" });
    }
    const { email, id } =  req.body;
    const resx = await executeEmailSending(true, email, id);
    res.status(200).send(email ? resx[0] : {success: true, data: resx});
  } catch (error) {
    console.error("Error executing email job:", error);
    res.status(500).send({ success: false, message: "Error executing email job" });
  }
});

//Run on Odd Tuesdays at 1 PM UTC (every month)
  cron.schedule('0 13 * * 2', async () => {
    console.log("Executing Sending Email")
    await executeEmailSending(false);
  }, {
    scheduled: true,
    timezone: 'UTC',
  });


app.get("/", async (req, res) => {
  res.send({
    success: true,
    message: "Server working Properly !"
  })
});

app.listen(PORT, () => console.log("Backend server is running", PORT));
