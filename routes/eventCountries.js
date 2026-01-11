const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");

router.get("/", async (req, res) => {
    try {
      const eventsCountries = await prisma.eventCountry.findMany();
      res.status(200).json(eventsCountries);
    } catch (error) {
      console.log(error);
      res.status(500).json({ error: "Internal server error" });
    }
  });


const prisma = new PrismaClient();


module.exports = router;