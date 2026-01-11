const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");
const { verify } = require("../utils");
const CryptoJS = require("crypto-js");

const prisma = new PrismaClient();

router.post("/register", verify, async (req, res) => {
  const { email, name, username, password, isAdmin, isSuperAdmin, img } =
    req.body;

  if (!email || !name || !password || !username) {
    return res
      .status(400)
      .json({ error: "email, name, username and password are required" });
  }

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
        .json({ error: "Only SuperAdmin can create Users!" });
    }

    const newUser = {
      email,
      name,
      username,
      createdBy: req.user.username,
      password: CryptoJS.AES.encrypt(
        req.body.password,
        process.env.SECRET_KEY
      ).toString(),
      isAdmin: isSuperAdmin ? true : isAdmin ? isAdmin : false,
      isSuperAdmin: isSuperAdmin ? isSuperAdmin : false,
      img: img ? img : "",
    };

    const user = await prisma.adminUser.create({
      data: newUser,
    });
    delete user.password;
    delete user.createdAt;
    res.status(201).json(user);
  } catch (error) {
    console.log(error);
    if (error.code === "P2002" && error.meta.target.includes("email")) {
      res.status(409).json({ error: "Email already exists" });
    } else if (
      error.code === "P2002" &&
      error.meta.target.includes("username")
    ) {
      res.status(409).json({ error: "Username already exists" });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});
router.put("/update-user/:id", verify, async (req, res) => {
  const { id } = req.params;

  const { name,  prevPassword, newPassword } =
    req.body;

    console.log(name, prevPassword, newPassword)

  if ( !name) {
    return res
      .status(400)
      .json({ error: "name is required" });
  }

  try {
    const currentUserUsername = req.user.username;
    const updatingCurrentuser = await prisma.adminUser.findUnique({
      where: { id }
    });

    if (!updatingCurrentuser) {
      return res.status(404).json({ error: "User not found!" });
    }
    if (updatingCurrentuser.username !== currentUserUsername) {
      return res
        .status(403)
        .json({ error: "You are not autherized to update this user" });
    }

    const bytes = CryptoJS.AES.decrypt(updatingCurrentuser.password, process.env.SECRET_KEY);
    const originalText = bytes.toString(CryptoJS.enc.Utf8);
    
    if (originalText !== prevPassword) {
      res.status(403).json('Wrong Previous password. Can not update user!');
      return;
    }


    const newUser = {
      name,
      password: CryptoJS.AES.encrypt(
        newPassword,
        process.env.SECRET_KEY
      ).toString(),
    };

    const user = await prisma.adminUser.update({
      where: { id },
      data: newUser,
    });
    delete user.password;
    delete user.createdAt;
    res.status(201).json(user);
  } catch (error) {
    
    if (error.code === "P2002" && error.meta.target.includes("email")) {
      res.status(409).json({ error: "Email already exists" });
    } else if (
      error.code === "P2002" &&
      error.meta.target.includes("username")
    ) {
      res.status(409).json({ error: "Username already exists" });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

router.delete("/delete-user/:id", verify, async (req, res) => {
  const { id } = req.params;
  //console.log("delete req", id);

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
        .json({ error: "Only SuperAdmin can delete Users!" });
    }

    await prisma.adminUser.update({
      where: { id },
      data: {
        isDeleted: true,
      },
    });

    res.status(204).json("User deleted successfully");
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", verify, async (req, res) => {
  const { id } = req.params;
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

    const user = await prisma.adminUser.findUnique({
      where: { id },
    });

    if (!user) {
      return res.status(404).json({ error: "Post not found" });
    }
    delete user.password;
    delete user.createdAt;

    res.status(200).json(user);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", verify, async (req, res) => {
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

    const users = await prisma.adminUser.findMany();

    res.status(200).json(users.map(({ password, ...rest }) => rest));
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
