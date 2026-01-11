const router = require('express').Router();
const CryptoJS = require('crypto-js');
const {generateAccessToken, genrateRefreshToken, verify} = require('../utils');
const jwt = require('jsonwebtoken');
const {PrismaClient} = require('@prisma/client');

let refreshTokens = [];

const prisma = new PrismaClient();

router.post('/login', async (req, res) => {
  //console.log("login request")
  const {username, password} = req.body;
  // const user = users.find((u) => {
  //   return u.username === username && u.password === password;
  // });

  try {
    const user = await prisma.adminUser.findUnique({
      where: {username},
    });
    if (!user || user.isDeleted === true) {
      return res.status(404).json({error: 'User not found'});
    }

    const bytes = CryptoJS.AES.decrypt(user.password, process.env.SECRET_KEY);
    const originalText = bytes.toString(CryptoJS.enc.Utf8);

    if (originalText !== password) {
      res.status(401).json('Wrong Username or password');
      return;
    }
    //Genrate an acess token
    const accessToken = generateAccessToken(user);
    const refreshToken = genrateRefreshToken(user);
    refreshTokens.push(refreshToken);
    //console.log(user)

    return res.json({
      name: user.name,
      username: user.username,
      isAdmin: user.isAdmin,
      isSuperAdmin: user.isSuperAdmin,
      accessToken,
      refreshToken,
      img: user.img ? user.img : '',
    });
  } catch (err) {
    console.log(err);
    res.status(500).json('Internal server error');
  }
});

router.post('/logout', verify, (req, res) => {
  //console.log("req", req);
  const refreshToken = req.body.token;
  refreshTokens = refreshTokens.filter((token) => token !== refreshToken);
  res.status(200).json('you logged out succesfully');
});

router.post('/refresh', (req, res) => {
  //take the refresh token from the user

  const refreshToken = req.body.token;

  /// send error if there is not token or it's invalid
  if (!refreshToken) return res.status(401).json('You are not authenticated!');
  if (!refreshTokens.includes(refreshToken)) {
    return res.status(403).json('Refresh token is not valid');
  }
  jwt.verify(refreshToken, process.env.REFRESH_TOKEN_KEY, (err, user) => {
    err && console.log(err);

    refreshTokens = refreshTokens.filter((token) => token !== refreshToken);

    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = genrateRefreshToken(user);

    refreshTokens.push(newRefreshToken);
    res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  });
  // if everything is ok, create new access token,  refresh token and send to user
});

module.exports = router;
