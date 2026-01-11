
const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");
const { verify } = require("../utils");

const prisma = new PrismaClient();

router.post("/create-event", verify, async (req, res) => {
    const {
        slug,
        name,
        desc,
        img,
        link,
        location,
        startDate,
        endDate,
        organizedBy,
        isFeatured,
        isPaid,
        username,
        country
      } = req.body

      if (!slug || !name || !desc || !startDate || !username) {
        return res.status(400).json({ error: 'Missing required fields' })
      }
    
  
    try {
      const currentUserUsername = req.user.username;
      const getCurrentuser = await prisma.adminUser.findUnique({
        where: { username: currentUserUsername },
      });

      if (!getCurrentuser) {
        return res.status(404).json({ error: "User not found!" });
      }
      if (!getCurrentuser.isAdmin) {
        return res
          .status(401)
          .json({ error: "Only Admin can create Events!" });
      }
  
      // Check if the country exists
    let eventCountry = await prisma.eventCountry.findUnique({
        where: { name: country }
      })
  
      // If the country does not exist, create it
      if (!eventCountry && country) {
        eventCountry = await prisma.eventCountry.create({
          data: { name: country }
        })
      }

    // Create the event
        const event = await prisma.event.create({
            data: {
            slug,
            name,
            desc,
            img,
            link,
            location,
            startDate: new Date(startDate),
            endDate: endDate ? new Date(endDate) : null,
            organizedBy,
            isFeatured,
            isPaid,
            eventCountry: eventCountry ? {
                connect: {
                  name: eventCountry.name,
                },
              } : null,
            user: { connect: { username: currentUserUsername }, }
            }
        })

        return res.status(201).json(event)

    } catch (error) {
      console.log(error);
      if (error.code === "P2002" && error.meta.target.includes("slug")) {
        res.status(409).json({ error: "Slug already exists" });
      } else if (error.code === "P2025" && error.meta.modelName.includes("Event")) {
          res.status(409).json({ error: error.meta.cause });
        } else {
        res.status(500).json({ error: "Internal server error" });
      }
    }
  });


  // Update a event
router.put("/update-event/:id", verify, async (req, res) => {
  const { id } = req.params;
  const {
    slug,
    name,
    desc,
    img,
    link,
    location,
    startDate,
    endDate,
    organizedBy,
    isFeatured,
    isPaid,
    username,
    country
  } = req.body

  if (!id || !slug || !name || !desc || !startDate || !username) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  try {
      const currentUser = await prisma.adminUser.findUnique({
          where: { username: req.user.username },
      });

      if (!currentUser) {
          return res.status(404).json({ error: "User not found" });
      }

      if (!currentUser.isAdmin) {
          return res.status(401).json({ error: "Only Admins can update events" });
      }

       // Check if the country exists
    let eventCountry = await prisma.eventCountry.findUnique({
        where: { name: country }
      })
  
      // If the country does not exist, create it
      if (!eventCountry && country) {
        eventCountry = await prisma.eventCountry.create({
          data: { name: country }
        })
      }
      // Update the event
      
    const event = await prisma.event.update({
        where: { id },
        data: {
          // slug,
          name,
          desc,
          img,
          link,
          location,
          startDate: new Date(startDate),
          endDate: endDate ? new Date(endDate) : null,
          organizedBy,
          isFeatured,
          isPaid,
          eventCountry: eventCountry ? {
            connect: {
              name: eventCountry.name,
            },
          } : null
        }
      })
  
      return res.status(200).json(event)
  } catch (error) {
      console.error(error);
      if (error.code === "P2002" && error.meta.target.includes("slug")) {
          res.status(409).json({ error: "Slug already exists" });
      } else if (error.code === "P2025") {
          res.status(404).json({ error: "Event not found" });
      } else {
          res.status(500).json({ error: "Internal server error" });
      }
  }
});


  // Delete a event
router.delete("/delete-event/:id", verify, async (req, res) => {
  const { id } = req.params;

  try {
      const currentUser = await prisma.adminUser.findUnique({
          where: { username: req.user.username },
      });

      if (!currentUser) {
          return res.status(404).json({ error: "User not found" });
      }

      if (!currentUser.isAdmin) {
          return res.status(401).json({ error: "Only Admins can delete events" });
      }

      await prisma.event.delete({
        where: { id },
      })

      res.status(204).json({ message: "Event deleted successfully" });
  } catch (error) {
      console.error(error);
      if (error.code === "P2025") {
          res.status(404).json({ error: "Event not found" });
      } else {
          res.status(500).json({ error: "Internal server error" });
      }
  }
});

  router.get("/", async (req, res) => {
    try {
        const events = await prisma.event.findMany();
        res.status(200).json(events);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal server error" });
    }
});


  router.get("/:id", async (req, res) => {
    const { id } = req.params;

    try {
        const event = await prisma.event.findUnique({
            where: { id: id },
        });

        if (!event) {
            return res.status(404).json({ error: "Event not found" });
        }

        res.status(200).json(event);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal server error" });
    }
});
  

module.exports = router;
