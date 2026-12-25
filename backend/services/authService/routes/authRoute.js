import express from "express"
import { GoogleAuth, Logout } from "../controllers/auth.js";
import multer from "multer";
import {
  removeProfilePicture,
  uploadProfilePicture,
} from "../controllers/profilePictureController.js";

const authRouter = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      callback(new Error("Only JPG, JPEG, PNG, and WEBP images are allowed"));
      return;
    }

    callback(null, true);
  },
});

const uploadSinglePicture = (req, res, next) => {
  upload.single("profilePicture")(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "Profile picture size must not exceed 5 MB",
      });
    }

    return res.status(400).json({
      message: error.message || "Invalid profile picture upload",
    });
  });
};

authRouter.post("/login", GoogleAuth);

authRouter.get("/logout", Logout);

authRouter.post(
  "/profile-picture",
  uploadSinglePicture,
  uploadProfilePicture
);

authRouter.delete("/profile-picture", removeProfilePicture);

export default authRouter