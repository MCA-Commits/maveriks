import { useState } from "react";
import { postModel } from "../models/postModel";

const empty = { title: "", number: "", difficulty: "Medium", url: "", explanation: "", language: "", code: "" };

export function usePostFormController(onCreated) {
  const [f, setF] = useState(empty);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      onCreated(await postModel.create(postModel.fromQuickForm(f)));
      setF(empty);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };
  return { f, set, err, busy, submit };
}
