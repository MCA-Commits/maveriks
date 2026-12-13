import { api } from "./http";

export const authModel = {
  me: () => api.get("/auth/me"),
  login: ({ email, password }) => api.post("/auth/login", { email, password }),
  register: (form) => api.post("/auth/register", { ...form, department: form.department || null }),
  logout: () => api.post("/auth/logout"),
};
