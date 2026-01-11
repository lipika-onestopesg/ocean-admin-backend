const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");
const { verify } = require("../utils");

const prisma = new PrismaClient();


router.post("/create-post", verify, async (req, res) => {
  const { slug, title, desc, img, username, catSlugs, overview, isThoughtLeadershipPiece, externalProfile ,showAds , maxAds} = req.body;

  if (!slug || !title || !desc || !username || !catSlugs) {
    return res
      .status(400)
      .json({ error: "Slug, title, description, username and category are required" });
  }

  // Validate thought leadership data if it's a thought leadership piece
  if (isThoughtLeadershipPiece) {
    if (!externalProfile || !externalProfile.name || !externalProfile.desc) {
      return res
        .status(400)
        .json({ error: "External profile name and description are required for thought leadership pieces" });
    }
  }

  try {
    if(catSlugs.includes("featured")){
      if(!overview){
        return res
          .status(400)
          .json({ error: "Please include overview for the post when its featured"  });
      }
    }

    const user = await prisma.adminUser.findUnique({
      where: { username },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const categories = await Promise.all(
      catSlugs.map(async (catSlug) => {
        let category = await prisma.category.findUnique({ where: { slug: catSlug } });
        if (!category) {
          category = await prisma.category.create({
            data: { slug: catSlug, title: catSlug.charAt(0).toUpperCase() + catSlug.slice(1) },
          });
        }
        return category;
      })
    );

    // Prepare post data
    const postData = {
      slug,
      title,
      desc,
      img: img ? img : null,
      user: { connect: { username } },
      postedBy: user.name,
      lastUpdatedBy: username,
      overview: overview || "",
      showAds,
      maxAds,
      isThoughtLeadershipPiece: isThoughtLeadershipPiece || false,
      categories: {
        create: categories.map((category) => ({
          category: { connect: { id: category.id } },
        })),
      },
    };

    // If it's a thought leadership piece, create the external profile
    if (isThoughtLeadershipPiece && externalProfile) {
      postData.externalProfile = {
        create: {
          name: externalProfile.name,
          desc: externalProfile.desc,
          imgUrl: externalProfile.imgUrl || "",
          designation: externalProfile.designation || "",
          company: externalProfile.company || "",
          linkedIn: externalProfile.linkedIn || ""
        }
      };
    }

    const post = await prisma.post.create({
      data: postData,
      include: {
        externalProfile: true
      }
    });

    res.status(201).json(post);
  } catch (error) {
    console.log(error);
    if (error.code === "P2002" && error.meta.target.includes("slug")) {
      res.status(409).json({ error: "Slug already exists" });
    } else if (error.code === "P2025" && error.meta.modelName.includes("Post")) {
        res.status(409).json({ error: error.meta.cause });
      } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

router.put("/update-post/:id", verify, async (req, res) => {
  const { id } = req.params;
  const { slug, title, desc, img, username, catSlugs, overview, isThoughtLeadershipPiece, externalProfile ,showAds , maxAds } = req.body;

  if (!slug || !title || !desc || !username || !catSlugs) {
    return res
      .status(400)
      .json({ error: "Slug, title, description, username and category are required" });
  }

  try {
    if(catSlugs.includes("featured")){
      if(!overview){
        return res
          .status(400)
          .json({ error: "Please include overview for the post when its featured" });
      }
    }

    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        externalProfile: true
      }
    });

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    const user = await prisma.adminUser.findUnique({
      where: { username },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (!(username === post.username) && !req.user.isAdmin) {
      return res
        .status(401)
        .json({ error: "User dont have access to update this post!" });
    }

    const categories = await Promise.all(
      catSlugs.map(async (catSlug) => {
        let category = await prisma.category.findUnique({ where: { slug: catSlug } });
        if (!category) {
          category = await prisma.category.create({
            data: { slug: catSlug, title: catSlug },
          });
        }
        return category;
      })
    );

    await prisma.postCategory.deleteMany({
      where: {
        postId: id,
      },
    });

    // Prepare update data
    const updateData = {
      slug,
      title,
      desc,
      img: img ? img : null,
      lastUpdatedBy: username,
      overview: overview || "",
      isThoughtLeadershipPiece: isThoughtLeadershipPiece || false,
      showAds,
      maxAds,
      categories: {
        create: categories.map((category) => ({
          category: { connect: { id: category.id } },
        })),
      },
    };

    // Handle external profile updates if it's a thought leadership piece
    if (isThoughtLeadershipPiece && externalProfile) {
      if (post.externalProfile) {
        // Update existing external profile
        updateData.externalProfile = {
          update: {
            name: externalProfile.name,
            desc: externalProfile.desc,
            imgUrl: externalProfile.imgUrl || "",
            designation: externalProfile.designation || "",
            company: externalProfile.company || "",
            linkedIn: externalProfile.linkedIn || ""
          }
        };
      } else {
        // Create new external profile
        updateData.externalProfile = {
          create: {
            name: externalProfile.name,
            desc: externalProfile.desc,
            imgUrl: externalProfile.imgUrl || "",
            designation: externalProfile.designation || "",
            company: externalProfile.company || "",
            linkedIn: externalProfile.linkedIn || ""
          }
        };
      }
    } else if (post.externalProfile) {
      // Remove external profile if it's no longer a thought leadership piece
      updateData.externalProfile = { delete: true };
    }

    const updatedPost = await prisma.post.update({
      where: { id },
      data: updateData,
      include: {
        externalProfile: true
      }
    });

    res.status(200).json(updatedPost);
  } catch (error) {
    console.log(error);
    if (error.code === "P2002" && error.meta.target.includes("slug")) {
      res.status(409).json({ error: "Slug already exists" });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});


router.put("/recover-post/:id", verify, async (req, res) => {
  
  const { id } = req.params;
  console.log("delete req", id);

  const {username } = req.user;
  
  console.log(username)
  try {
    const post = await prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    if (!username) {
      return res
        .status(401)
        .json({ error: "User dont have access to update this post!" });
    }

    const postUpdated = await prisma.post.update({
      where: { id },
      data: {
        isDeleted: false,
        lastUpdatedBy: username
      }
    });

    res.status(202).json(postUpdated);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete Post Endpoint
router.delete("/delete-post/:id", verify, async (req, res) => {
  
  const { id } = req.params;
  console.log("delete req", id);

  const {username } = req.user;
  
  console.log(username)
  try {
    const post = await prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    if (!username) {
      return res
        .status(401)
        .json({ error: "User dont have access to update this post!" });
    }

    await prisma.post.update({
      where: { id },
      data: {
        isDeleted: true,
        lastUpdatedBy: username
      }
    });

    res.status(204).json("Post deleted successfully");
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const posts = await prisma.post.findMany();
    res.status(200).json(posts);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        categories: {
          include: {
            category: true,
          },
        },
        externalProfile: true
      },

    });

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    res.status(200).json({...post, categories: post.categories.length > 0 ? post.categories.map(c => c.category.slug) : []});
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});



module.exports = router;
