import { api } from "./http";

export const reportModel = {
  submit: (target_type, target_id, reason, note) => api.post("/reports", { target_type, target_id, reason, note: note || null }),
};

export const adminModel = {
  reports: () => api.get("/admin/reports"),
  resolve: (id, action) => api.post(`/admin/reports/${id}/resolve`, { action }),
};
