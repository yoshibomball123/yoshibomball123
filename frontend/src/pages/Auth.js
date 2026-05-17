import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export default function Auth() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", username: "", display_name: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k, v) => setForm({ ...form, [k]: v });

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      if (mode === "login") await login(form.email, form.password);
      else await register(form);
      navigate("/");
    } catch (e) {
      const d = e?.response?.data?.detail;
      setErr(typeof d === "string" ? d : "Something went wrong");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-12 fade-up" data-testid="auth-page">
      <div className="w-full max-w-md glass border border-white/10 p-10">
        <p className="label" data-testid="auth-mode-label">{mode === "login" ? "Sign in" : "Create account"}</p>
        <h1 className="heading text-3xl mt-2 mb-8">
          {mode === "login" ? "Welcome back." : "Join the archive."}
        </h1>

        <form onSubmit={submit} className="space-y-4" data-testid="auth-form">
          {mode === "register" && (
            <>
              <div>
                <label className="label">Username</label>
                <input className="input" required value={form.username} onChange={e => set("username", e.target.value)} data-testid="auth-username" />
              </div>
              <div>
                <label className="label">Display name (optional)</label>
                <input className="input" value={form.display_name} onChange={e => set("display_name", e.target.value)} data-testid="auth-display-name" />
              </div>
            </>
          )}
          <div>
            <label className="label">Email or username</label>
            <input className="input" type="text" required value={form.email} onChange={e => set("email", e.target.value)} data-testid="auth-email" />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" required value={form.password} onChange={e => set("password", e.target.value)} data-testid="auth-password" />
          </div>

          {err && <p className="text-xs text-red-400 mono" data-testid="auth-error">{err}</p>}

          <button type="submit" disabled={busy} className="btn primary w-full justify-center" data-testid="auth-submit">
            {busy ? "Working…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <p className="text-xs text-[color:var(--text-muted)] mt-6 text-center">
          {mode === "login" ? "New here?" : "Already have an account?"}{" "}
          <button onClick={() => setMode(mode === "login" ? "register" : "login")} className="text-white underline underline-offset-4" data-testid="auth-toggle">
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </p>
        <p className="text-[10px] mono text-[color:var(--text-muted)] mt-4 text-center border-t border-white/10 pt-4">
          Dev: <span className="text-white">dev@platform.local</span> / <span className="text-white">dev12345</span>
        </p>
      </div>
    </div>
  );
}
