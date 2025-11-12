import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

const generateAccessRefreshToken = async (userID) => {
  try {
    const user = await User.findById(userID);
    const refreshToken = await user.generateRefreshToken();
    const accessToken = await user.generateAccessToken();

    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(
      500,
      "Something went wrong while generating Access token and Refresh token."
    );
  }
};

const registerUser = asyncHandler(async (req, res) => {
  const { username, password, fullname, email, confirmPassword, phonenumber } =
    req.body;

  // ✅ 1️⃣ Check if all fields are provided
  if (
    [username, fullname, password, email, confirmPassword, phonenumber].some(
      (field) => field?.toString().trim() === ""
    )
  ) {
    throw new ApiError(400, "All fields are required.");
  }

  // ✅ 2️⃣ Check for existing user
  const existedUser = await User.findOne({
    $or: [{ username }, { email }, { phonenumber }],
  });
  if (existedUser) {
    throw new ApiError(
      400,
      "User already exists with given username, email, or phone number."
    );
  }

  // ✅ 3️⃣ Validate password match
  if (password !== confirmPassword) {
    throw new ApiError(400, "Password and Confirm password do not match.");
  }

  // ✅ 4️⃣ Create new user
  const user = await User.create({
    fullname,
    username: username.toLowerCase(),
    password,
    email,
    phonenumber,
  });

  // ✅ 5️⃣ Generate tokens
  const { accessToken, refreshToken } = await generateAccessRefreshToken(
    user._id
  );

  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  if (!createdUser) {
    throw new ApiError(
      500,
      "Something went wrong while registering the user. Please try again after some time."
    );
  }

  // ✅ 6️⃣ Store token in cookie
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    sameSite: "Lax",
    secure: false,
    maxAge: 10 * 24 * 60 * 60 * 1000,
  });

  // ✅ 7️⃣ Return success response
  return res
    .status(200)
    .json(new ApiResponse(200, "User created successfully", createdUser));
});

const loginUser = asyncHandler(async (req, res) => {
  const { username, password, email, phonenumber } = req.body;

  if (!(username || email || phonenumber)) {
    throw new ApiError(400, "Username, Email, or Phone number is required.");
  }

  const user = await User.findOne({
    $or: [{ username }, { email }, { phonenumber }],
  });

  if (!user) {
    throw new ApiError(400, "No such user found.");
  }

  const validatePassword = await user.isPasswordCorrect(password);
  if (!validatePassword) {
    throw new ApiError(400, "Invalid Password.");
  }

  const { accessToken, refreshToken } = await generateAccessRefreshToken(
    user._id
  );

  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  if (!loggedInUser) {
    throw new ApiError(400, "Failed to login. Try again.");
  }

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
    maxAge: 10 * 24 * 60 * 60 * 1000,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, "User logged in successfully", loggedInUser));
});

const logOutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    { $unset: { refreshToken: 1 } },
    { new: true }
  );

  const option = { httpOnly: true, secure: false };

  return res
    .status(200)
    .clearCookie("refreshToken", option)
    .clearCookie("accessToken", option)
    .json(new ApiResponse(200, "User logged out successfully", null));
});

const changeUserPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const user = await User.findById(req.user?._id);

  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
  if (!isPasswordCorrect) {
    throw new ApiError(400, "Invalid Old Password!");
  }

  user.password = newPassword;
  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiResponse(200, "Password successfully updated.", {}));
});

const getUserData = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);

  if (!user) throw new ApiError(404, "User not found");

  res
    .status(200)
    .json(new ApiResponse(200, "User data fetched successfully", { user }));
});

const getUser = asyncHandler(async (req, res) => {
  const user = req.user;
  if (!user) {
    return res
      .status(401)
      .json(new ApiResponse(401, null, "Unauthorized: No user found"));
  }
  return res
    .status(200)
    .json(new ApiResponse(200, { user }, "User fetched successfully"));
});

const updateFcmToken = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { fcmToken } = req.body;

  if (!fcmToken) {
    throw new ApiError(400, "FCM token is required.");
  }

  const user = await User.findByIdAndUpdate(
    id,
    { fcmToken },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "FCM token updated successfully", user));
});

export {
  registerUser,
  loginUser,
  logOutUser,
  changeUserPassword,
  generateAccessRefreshToken,
  getUserData,
  getUser,
  updateFcmToken,
};
