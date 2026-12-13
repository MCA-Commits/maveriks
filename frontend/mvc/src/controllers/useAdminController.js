import { useEffect, useState } from "react";
import { adminModel } from "../models/moderationModel";

export function useAdminController() {
  const [rows, setRows] = useState(null);
  const load = () => adminModel.reports().then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  const act = async (id, action) => {
    if (action === "remove" && !confirm("Remove this content permanently?")) return;
    await adminModel.resolve(id, action); load();
  };
  return { rows, act };
}
