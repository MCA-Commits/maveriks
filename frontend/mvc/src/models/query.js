export const qs = (o) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => v !== "" && v != null && v !== false && p.set(k, v));
  return "?" + p.toString();
};
