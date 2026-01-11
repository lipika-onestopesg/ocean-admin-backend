const { PrismaClient } = require("@prisma/client");
const CryptoJS = require("crypto-js");
require("dotenv").config();

const prisma = new PrismaClient();

async function createAdmin() {
  const password = "admin123";

  const encryptedPassword = CryptoJS.AES.encrypt(
    password,
    process.env.SECRET_KEY
  ).toString();

  const admin = await prisma.adminUser.create({
    data: {
      name: "admin",
      email: "lipika.arya@onestopesg.com",
      username: "admin",
      password: encryptedPassword,
      isAdmin: true,
      isSuperAdmin: true,
      createdBy: "system",
    },
  });

  console.log("Super Admin created:", admin);
}

createAdmin()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
