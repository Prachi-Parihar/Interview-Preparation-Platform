import User from "../models/userModel.js";
import cloudinary from "../configs/cloudinary.js";
import redis from "../../../shared/redis/redis.js";

const SESSION_TTL = 7 * 24 * 60 * 60;
const PROFILE_PICTURE_FOLDER = "interviewos/profile-pictures";

const uploadBuffer = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: PROFILE_PICTURE_FOLDER,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [
          {
            width: 500,
            height: 500,
            crop: "fill",
            gravity: "face",
            quality: "auto",
          },
        ],
      },
(error, result) => {
  if (error) {
    console.log("Cloudinary status:", error.http_code);
    console.log("Cloudinary message:", error.message);
    console.log("Cloudinary response:", error.response);
    console.log("Cloudinary error:", error);
    reject(error);
    return;
  }

  console.log("CLOUDINARY UPLOAD SUCCESS:", result);
  resolve(result);
}
    );

    stream.end(buffer);
  });

const updateSessionPicture = async (sessionId, profilePicture) => {
  if (!sessionId) {
    throw new Error("Session ID is missing");
  }

  const session = await redis.get(`session:${sessionId}`);

  if (!session) {
    throw new Error("Session not found");
  }

  const sessionData = JSON.parse(session);
  sessionData.profilePicture = profilePicture;

  await redis.set(
    `session:${sessionId}`,
    JSON.stringify(sessionData),
    "EX",
    SESSION_TTL
  );
};

const getAuthenticatedUser = async (req) => {
  const userId = req.headers["x-user-id"];

  if (!userId) {
    const error = new Error("Authenticated user is missing");
    error.status = 401;
    throw error;
  }

  const user = await User.findById(userId);

  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }

  return user;
};

const destroyCloudinaryImage = async (publicId) => {
  if (!publicId) {
    return;
  }

  await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });
};

export const uploadProfilePicture = async (req, res) => {
  let uploadedPublicId;

  try {
    if (!req.file) {
      return res.status(400).json({
        message: "A profile picture file is required",
      });
    }

    const user = await getAuthenticatedUser(req);
    const previousPublicId = user.profilePicturePublicId;
    const uploadResult = await uploadBuffer(req.file.buffer);
    uploadedPublicId = uploadResult.public_id;

    user.profilePicture = uploadResult.secure_url;
    user.profilePicturePublicId = uploadResult.public_id;
    await user.save();

    try {
      await destroyCloudinaryImage(previousPublicId);
    } catch (cleanupError) {
      console.error("Previous profile picture cleanup failed:", cleanupError);
    }

    try {
      await updateSessionPicture(
        req.headers["x-session-id"],
        uploadResult.secure_url
      );
    } catch (sessionError) {
      console.error("Profile picture session update failed:", sessionError);
    }

    return res.status(200).json({
      message: "Profile picture uploaded successfully",
      user: {
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    if (uploadedPublicId) {
      try {
        await destroyCloudinaryImage(uploadedPublicId);
      } catch (cleanupError) {
        console.error("Uploaded profile picture cleanup failed:", cleanupError);
      }
    }

    console.error("Profile picture upload failed:", error);
    return res.status(error.status || 500).json({
      message: error.status ? error.message : "Profile picture upload failed",
    });
  }
};

export const removeProfilePicture = async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);

    if (!user.profilePicturePublicId) {
      return res.status(404).json({
        message: "No profile picture exists",
      });
    }

    await destroyCloudinaryImage(user.profilePicturePublicId);

    user.profilePicture = null;
    user.profilePicturePublicId = null;
    await user.save();

    try {
      await updateSessionPicture(req.headers["x-session-id"], null);
    } catch (sessionError) {
      console.error("Profile picture session update failed:", sessionError);
    }

    return res.status(200).json({
      message: "Profile picture removed successfully",
      user: {
        profilePicture: null,
      },
    });
  } catch (error) {
    console.error("Profile picture removal failed:", error);
    return res.status(error.status || 500).json({
      message: error.status ? error.message : "Profile picture removal failed",
    });
  }
};
