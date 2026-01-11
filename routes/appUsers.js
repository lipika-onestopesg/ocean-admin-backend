  const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");
const { verify } = require("../utils");

const prisma = new PrismaClient();

  
router.get("/",verify,  async (req, res) => {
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

            const courses = await prisma.user.findMany();
            res.status(200).json(courses);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Internal server error" });
        }
});

module.exports = router;