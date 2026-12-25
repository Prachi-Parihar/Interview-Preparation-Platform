import React from "react";

function ProfilePicture({
  user,
  className = "h-10 w-10",
  imageClassName = "",
}) {
  const displayName =
    user?.name?.trim() || user?.username?.trim() || "Developer";
  const initial = displayName.charAt(0).toUpperCase();

  if (user?.profilePicture) {
    return (
      <img
        src={user.profilePicture}
        alt={`${displayName}'s profile`}
        className={`${className} rounded-full object-cover ${imageClassName}`}
      />
    );
  }

  return (
    <div
      className={`${className} flex items-center justify-center rounded-full bg-[var(--color-coral-primary)] text-sm font-bold text-white ${imageClassName}`}
      aria-label={`${displayName}'s default avatar`}
    >
      {initial}
    </div>
  );
}

export default ProfilePicture;
