import { useState } from "react";
import { FEEDBACK_KEY, feedbackModel } from "../models/feedbackModel";

export function useFeedbackController({ me, view }) {
  const [cat, setCat] = useState("Suggestion");
  const [msg, setMsg] = useState("");
  const [state, setState] = useState("form");
  const [err, setErr] = useState("");

  const send = async () => {
    if (msg.trim().length < 10) return setErr("Please write at least 10 characters.");
    setState("busy"); setErr("");
    try { await feedbackModel.send({ category: cat, message: msg, user: me, page: view }); setState("done"); }
    catch (e) { setErr(e.message || "Could not send feedback. Try again."); setState("form"); }
  };
  return { cat, setCat, msg, setMsg, state, err, send, configured: !!FEEDBACK_KEY };
}
