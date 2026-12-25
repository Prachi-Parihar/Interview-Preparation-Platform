import api from "../utils/api.js";

export const uploadProfilePicture = async (file) => {
  const formData = new FormData();
  formData.append("profilePicture", file);

  const response = await api.post("/auth/profile-picture", formData);
  return response.data;
};

export const removeProfilePicture = async () => {
  const response = await api.delete("/auth/profile-picture");
  return response.data;
};
