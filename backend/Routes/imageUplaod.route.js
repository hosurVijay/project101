import { Router } from "express";
import { upload } from "../src/middleware/multer.middleware.js";
import { uploadImageMail } from "../src/controller/imageUploadMail.controller.js";
import { uploadImageMobile } from "../src/controller/imageUplaodMobile.controller.js";

const router = Router();
router.post("/uploadMail/:id", upload.single("image"), uploadImageMail);
router.post("/uploadMobile/:id", upload.single("image"), uploadImageMobile);

export default router;
