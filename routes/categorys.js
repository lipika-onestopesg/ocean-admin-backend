const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");
const { verify } = require("../utils");

const prisma = new PrismaClient();

router.post("/create-category", verify, async (req, res) => {
  const { slug, title, img, username } = req.body;

  if (!req.user.isAdmin) {
    return res.status(401).json({ error: "Only Admin can create Categories!" });
  }

  if (!slug || !title || !username) {
    return res
      .status(400)
      .json({ error: "Slug, title, username and category are required" });
  }

  try {
    const user = await prisma.adminUser.findUnique({
      where: { username },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const category = await prisma.category.create({
      data: {
        slug,
        title,
        img: img ? img : null,
        user: { connect: { username } },
      },
    });

    res.status(201).json(category);
  } catch (error) {
    console.log(error);
    if (error.code === "P2002" && error.meta.target.includes("slug")) {
      res.status(409).json({ error: "Slug already exists" });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

router.put("/update-category/:id", verify, async (req, res) => {
  const { id } = req.params;

  const { slug, title, img, username } = req.body;

  if (!req.user.isAdmin) {
    return res.status(401).json({ error: "Only Admin can update Categories!" });
  }

  if (!slug || !title || !username) {
    return res
      .status(400)
      .json({ error: "Slug, title, username and category are required" });
  }

  try {
    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        slug,
        title,
        img: img || null,
        user: { connect: { username } },
      },
    });

    // // Update related posts with the new category slug
    // await prisma.post.updateMany({
    //   where: { catSlug: category.slug },
    //   data: { catSlug: slug }
    // });

    res.status(200).json(updatedCategory);
  } catch (error) {
    console.log(error);
    if (error.code === "P2002" && error.meta.target.includes("slug")) {
      res.status(409).json({ error: "Slug already exists" });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

router.delete("/delete-category/:id", verify, async (req, res) => {
  const { id } = req.params;
  console.log("delete req", id);

  if (!req.user.isAdmin) {
    return res
      .status(401)
      .json({ error: "User doesn't have access to delete this Category!" });
  }

  try {
    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Delete all PostCategory records related to this category
    await prisma.postCategory.deleteMany({
      where: { categoryId: id },
    });

    // Delete the category itself
    await prisma.category.delete({
      where: { id },
    });

    res.status(204).json("Category deleted successfully");
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const category = await prisma.category.findMany();
    res.status(200).json(category);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    res.status(200).json(category);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
