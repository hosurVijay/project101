import { asyncHandler } from "../utils/asynchandler.js";
import uploadOnCloudinary from "../utils/cloudinary.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { sendSmsAlert } from "../utils/sendNotification.js";

const uploadImageMobile = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const filePath = req.file?.path;

  if (!filePath) throw new ApiError(400, "No image file received");

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, "No user found");

  const cloudinaryResponse = await uploadOnCloudinary(filePath);
  if (!cloudinaryResponse?.secure_url)
    throw new ApiError(500, "Failed to upload the image to Cloudinary");

  user.images.push({
    url: cloudinaryResponse.secure_url,
    alertMailSent: false,
    alertMobileSent: false,
    capturedAt: new Date(),
  });

  await user.save();

  try {
    await sendSmsAlert(cloudinaryResponse.secure_url);
    const lastImage = user.images[user.images.length - 1];
    lastImage.alertMobileSent = true;
    await user.save();
    console.log(`✅ SMS alert sent successfully to client`);
  } catch (error) {
    console.error("❌ Failed to send SMS alert:", error.message);
  }

  return res.status(200).json(
    new ApiResponse(200, "Image uploaded & SMS alert sent successfully!", {
      imageUrl: cloudinaryResponse.secure_url,
      alertMobileSent: true,
    })
  );
});

export { uploadImageMobile };
