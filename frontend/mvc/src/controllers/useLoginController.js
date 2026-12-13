import { useState } from "react";
import { authModel } from "../models/authModel";

export function useLoginController(onLogin) {
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "", department: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const register = mode === "register";
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { onLogin(await (register ? authModel.register(f) : authModel.login(f))); }
    catch (err) { setError(err.message); }
    setBusy(false);
  };
  const toggleMode = () => { setMode(register ? "login" : "register"); setError(""); };

  return { f, set, error, busy, register, submit, toggleMode };
}
