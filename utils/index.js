const jwt = require('jsonwebtoken');
const axios = require('axios');

const getMedias = async (medias) => {
  // Make sure we are processing each media asynchronously
  if(medias.length === 0) {
    return []
  }

  const mediaPromises = medias.map(async (media) => {
    try {
      // Call the third-party API

      const response = await axios.get(`https://api.linkpreview.net?q=${media.link}`, {
        headers: {
          'X-Linkpreview-Api-Key': process.env.GET_PREVIEW_API_KEY, // Replace with your actual API key
        },
      });

      // Extract relevant data from the response
      const { title, description, image, url } = response.data;

      // Return the formatted response including the original link
      return {
        title : title || "",
        description: description || "",
        image : image || "",
        url: url || "",
        link: media.link,  // Add the original link field to the result
      };
    } catch (error) {
      console.error(`Error fetching data for link ${media.link}:`, error.message);
      console.log(error)
      // Return null or handle the error as needed (e.g., return default values)
      return {
        title : "",
        description: "",
        image :  "",
        url:  "",
        link: media.link,
      };
    }
  });

  // Wait for all promises to resolve
  const results = await Promise.all(mediaPromises);

  // Filter out any failed requests (null values)
  return results.filter(result => result !== null);
};

const generateAccessToken = (user) => {
    return jwt.sign({ id: user.id, isAdmin: user.isAdmin, username: user.username }, process.env.ACCESS_TOKEN_KEY, {
      expiresIn: "60m",
    });
  };
  
  const genrateRefreshToken = (user) => {
    return jwt.sign({ id: user.id, isAdmin: user.isAdmin , username: user.username}, process.env.REFRESH_TOKEN_KEY);
  };


 const verify = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const token = authHeader.split(" ")[1];
      jwt.verify(token, process.env.ACCESS_TOKEN_KEY, (err, user) => {
        if (err) {
          return res.status(403).json("Token is not valid");
        }
  
        req.user = user;
        next();
      });
    } else {
      res.status(401).json("You are not authenticated");
    }
  };



  module.exports = {genrateRefreshToken, generateAccessToken, verify, getMedias}