import { useState } from "react";
import { reportModel } from "../models/moderationModel";

export function useReportController(type, id) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [state, setState] = useState("form");
  const [err, setErr] = useState("");

  const submit = async () => {
    if (!reason) return setErr("Choose a reason.");
    setState("busy"); setErr("");
    try { await reportModel.submit(type, id, reason, note); setState("done"); }
    catch (e) { setErr(e.message); setState("form"); }
  };
  return { reason, setReason, note, setNote, state, err, submit };
}
