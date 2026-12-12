import { useState } from "react";
import { api, DEPTS } from "../api";
import { Icon } from "./ui";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "", department: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const register = mode === "register";

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      onLogin(await api.post(register ? "/auth/register" : "/auth/login",
        register ? { ...f, department: f.department || null } : { email: f.email, password: f.password }));
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <div className="login">
      <div className="card">
        <span className="pillchip"><Icon n="school" /> Kongu Engineering College</span>
        <h1>{register ? "Create account" : "Sign in"}</h1>
        <p>Solve one LeetCode problem a day, explain it in your own words, keep the streak alive.</p>
        <form onSubmit={submit}>
          {register && <input required minLength={2} placeholder="Full name" autoComplete="name" value={f.name} onChange={set("name")} />}
          <input required type="email" placeholder="you@kongu.edu" autoComplete="email" value={f.email} onChange={set("email")} />
          {register && (
            <select value={f.department} onChange={set("department")}>
              <option value="">Department (optional)</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          )}
          <input required type="password" minLength={register ? 8 : 1} maxLength={72}
            placeholder={register ? "Password (min 8 characters)" : "Password"}
            autoComplete={register ? "new-password" : "current-password"} value={f.password} onChange={set("password")} />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary wide" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
        </form>
        <p className="mut">
          {register ? "Already registered?" : "New here?"}{" "}
          <button className="link" onClick={() => { setMode(register ? "login" : "register"); setError(""); }}>
            {register ? "Sign in" : "Create an account"}
          </button>
        </p>
        <p className="mut">Only @kongu.edu email addresses can register.</p>
      </div>
    </div>
  );
}
