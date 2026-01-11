const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");
const { verify } = require("../utils");

const prisma = new PrismaClient();

router.get("/", async (req, res) => {
  try {
    const posts = await prisma.submittedPost.findMany({
      include: {
        user: true,
        categories: {
          include: {
            category: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    const formattedPosts = posts.map(post => ({
      ...post,
      categories: post.categories.map(c => c.category.slug),
      userCountry: post.userCountry || 'Unknown',
      region: post.region || 'Unknown'
    }));
    
    res.status(200).json(formattedPosts);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;
console.log(id)
  try {
    const post = await prisma.submittedPost.findUnique({
      where: { id },
      include: {
        categories: {
          include: {
            category: true,
          },
        },
        user: true,
        adminUser: true
      }
    });

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    res.status(200).json({
      ...post,
      categories: post.categories.map(c => c.category.slug),
      resolvedBy: post.adminUser?.username || 'Not resolved yet'
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;