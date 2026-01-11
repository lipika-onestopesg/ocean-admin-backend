const { storage } = require("../lib/firebase");
const { ref, uploadBytes, getDownloadURL } = require("firebase/storage");

const uploadImageAndGetUrl = async (image, folder = "company/images") => {
  let url = "";
  const today = new Date().toISOString().split("T")[0];
  const MAX_SIZE_MB = 5 * 1024 * 1024; // 5MB

  if (image && image.data) {
    const base64Data = typeof image.data === 'string' ? image.data : String(image.data);
    
    const base64Size = Buffer.from(base64Data, "base64").length;
    if (base64Size > MAX_SIZE_MB) {
      throw new Error("Image size exceeds the 5MB limit.");
    }
    const buffer = Buffer.from(base64Data, "base64");

    const firebaseRef = ref(
      storage,
      `${folder}/${today}/${image.name}`
    );

    const snapshot = await uploadBytes(firebaseRef, buffer);
    url = await getDownloadURL(snapshot.ref);
  }

  return url;
};

module.exports = uploadImageAndGetUrl;
