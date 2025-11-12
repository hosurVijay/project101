import { asyncHandler } from "../utils/asynchandler.js";
import uploadOnCloudinary from "../utils/cloudinary.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { sendAlertMail } from "../utils/sendMailNotification.js";

const uploadImageMail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const filePath = req.file?.path;

  if (!filePath) throw new ApiError(400, "No image file received");

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "No user found");

  const cloudinaryResponse = await uploadOnCloudinary(filePath);
  if (!cloudinaryResponse?.secure_url) {
    throw new ApiError(500, "Failed to upload the image to Cloudinary");
  }

  user.images.push({
    url: cloudinaryResponse.secure_url,
    alertMailSent: false,
    alertMobileSent: false,
    capturedAt: new Date(),
  });
  await user.save();

  sendAlertMail(user.email, cloudinaryResponse.secure_url)
    .then(async () => {
      console.log(`✅ Alert mail sent to ${user.email}`);
      try {
        const lastImage = user.images[user.images.length - 1];
        lastImage.alertMailSent = true;
        await user.save();
      } catch (err) {
        console.error("Failed to update alertMailSent:", err.message);
      }
    })
    .catch((err) => {
      console.error(`Error sending alert mail:`, err.message);
    });

  return res.status(200).json(
    new ApiResponse(200, "Image uploaded successfully!", {
      imageUrl: cloudinaryResponse.secure_url,
      alertMailSent: true,
    })
  );
});

export { uploadImageMail };
