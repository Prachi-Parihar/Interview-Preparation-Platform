import React, { useEffect, useRef, useState } from "react";
import {
  FiCamera,
  FiImage,
  FiLoader,
  FiTrash2,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import {
  removeProfilePicture,
  uploadProfilePicture,
} from "../apis/profilePictureApi.js";
import ProfilePicture from "./ProfilePicture.jsx";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

function ProfilePictureEditor({ user, setUser }) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, JPEG, PNG, and WEBP images are allowed.");
      setIsOpen(true);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Profile picture size must not exceed 5 MB.");
      setIsOpen(true);
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError("");
    setIsOpen(true);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Choose a profile picture first.");
      return;
    }

    setIsUploading(true);
    setError("");

    try {
      const response = await uploadProfilePicture(selectedFile);
      setUser((currentUser) => ({
        ...currentUser,
        profilePicture: response.user.profilePicture,
      }));
      setSelectedFile(null);
      setPreviewUrl("");
      setIsOpen(false);
    } catch (uploadError) {
      setError(
        uploadError.response?.data?.message ||
          "Profile picture upload failed."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = async () => {
    setIsRemoving(true);
    setError("");

    try {
      await removeProfilePicture();
      setUser((currentUser) => ({
        ...currentUser,
        profilePicture: null,
      }));
      setSelectedFile(null);
      setPreviewUrl("");
      setIsOpen(false);
    } catch (removeError) {
      setError(
        removeError.response?.data?.message ||
          "Profile picture removal failed."
      );
    } finally {
      setIsRemoving(false);
    }
  };

  const closeEditor = () => {
    if (isUploading || isRemoving) {
      return;
    }

    setSelectedFile(null);
    setPreviewUrl("");
    setError("");
    setIsOpen(false);
  };

  return (
    <>
      <div className="relative">
        <ProfilePicture
          user={user}
          className="h-10 w-10"
          imageClassName="ring-2 ring-white"
        />
        <button
          type="button"
          onClick={openFilePicker}
          aria-label="Change profile picture"
          className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[var(--color-coral-primary)] text-white shadow-sm transition hover:bg-coral-primary-hover"
        >
          <FiCamera size={10} />
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {isOpen && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-picture-title"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="profile-picture-title"
                  className="text-lg font-bold text-gray-900"
                >
                  Profile Picture
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  JPG, JPEG, PNG or WEBP, up to 5 MB
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditor}
                aria-label="Close profile picture editor"
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="mt-6 flex justify-center">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Selected profile preview"
                  className="h-40 w-40 rounded-full object-cover ring-4 ring-gray-100"
                />
              ) : user?.profilePicture ? (
                <ProfilePicture
                  user={user}
                  className="h-40 w-40"
                  imageClassName="ring-4 ring-gray-100"
                />
              ) : (
                <div className="flex h-40 w-40 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                  <FiImage size={48} />
                </div>
              )}
            </div>

            {error && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {selectedFile ? (
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={isUploading || isRemoving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-coral-primary)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-coral-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isUploading ? (
                    <FiLoader className="animate-spin" size={17} />
                  ) : (
                    <FiUploadCloud size={17} />
                  )}
                  {isUploading ? "Uploading..." : "Upload"}
                </button>
              ) : null}

              <button
                type="button"
                onClick={openFilePicker}
                disabled={isUploading || isRemoving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FiCamera size={17} />
                {user?.profilePicture ? "Change Picture" : "Choose Picture"}
              </button>

              {user?.profilePicture && !selectedFile ? (
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={isUploading || isRemoving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isRemoving ? (
                    <FiLoader className="animate-spin" size={17} />
                  ) : (
                    <FiTrash2 size={17} />
                  )}
                  {isRemoving ? "Removing..." : "Remove Picture"}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ProfilePictureEditor;
