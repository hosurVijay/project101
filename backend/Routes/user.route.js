import { Router } from "express";
import {
  loginUser,
  logOutUser,
  registerUser,
  updateFcmToken,
} from "../src/controller/user.controller.js";
import { verifyUser } from "../src/middleware/auth.middleware.js";

const router = Router();

router.route("/login").post(loginUser);
router.route("/logout").post(verifyUser, logOutUser);
router.route("/register").post(registerUser);
router.route("/update-fcm/:id").post(updateFcmToken);
export default router;
