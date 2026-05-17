import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/api";
import { useAuth } from "@/contexts/AuthContext";
import { IdCard, CheckCircle2, XCircle, Clock } from "lucide-react";

export default function Apply() {
  const { user, refresh } = useAuth();
  const [reason, setReason] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    api.get("/applications/me").then((r) => setStatus(r.data));
  }, [user]);

  if (!user) return <div className="max-w-xl mx-auto py-20 text-center fade-up"><h1 className="heading text-3xl">Sign in first</h1></div>;
  if (user.role === "creator" || user.role === "dev") {
    return (
      <div className="max-w-xl mx-auto py-20 text-center fade-up" data-testid="apply-already">
        <CheckCircle2 size={36} className="mx-auto text-green-400 mb-3" />
        <h1 className="heading text-3xl">You're already a {user.role === "dev" ? "dev" : "creator"}.</h1>
        <Link to={`/u/${user.username}`} className="btn primary mt-6 inline-flex" data-testid="apply-go-profile">Go to my page</Link>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!window.confirm("Submit this application to the dev team for review?")) return;
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post("/applications", { reason, portfolio_url: portfolio });
      setStatus(data);
      await refresh();
    } catch (e) {
      const d = e?.response?.data?.detail;
      setErr(typeof d === "string" ? d : "Failed to submit");
    } finally { setBusy(false); }
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-12 fade-up" data-testid="apply-page">
      <p className="label flex items-center gap-2"><IdCard size={12}/>Creator application</p>
      <h1 className="heading text-4xl md:text-5xl font-light tracking-tighter mt-2 mb-6">Become a creator.</h1>
      <p className="text-[color:var(--text-muted)] leading-relaxed mb-8">
        Creators get a featured page with banner, the ability to upload original works, and tools to organise their archive.
        Applications are reviewed manually by the platform team.
      </p>

      {status && status.status === "pending" && (
        <div className="border border-yellow-500/30 bg-yellow-500/5 p-5 mb-8 flex items-start gap-3" data-testid="apply-pending">
          <Clock size={18} className="text-yellow-400 shrink-0 mt-0.5"/>
          <div>
            <p className="heading text-lg">Application pending</p>
            <p className="text-xs text-[color:var(--text-muted)] mono mt-1">Submitted {new Date(status.created_at).toLocaleString()}</p>
            <p className="text-sm mt-2 text-[color:var(--text-muted)]">We'll review and update your account when approved.</p>
          </div>
        </div>
      )}

      {status && status.status === "denied" && (
        <div className="border border-red-500/30 bg-red-500/5 p-5 mb-8 flex items-start gap-3" data-testid="apply-denied">
          <XCircle size={18} className="text-red-400 shrink-0 mt-0.5"/>
          <div>
            <p className="heading text-lg">Previously denied</p>
            <p className="text-xs text-[color:var(--text-muted)] mono mt-1">You may submit a new application below.</p>
          </div>
        </div>
      )}

      {(!status || status.status === "none" || status.status === "denied") && (
        <form onSubmit={submit} className="space-y-5" data-testid="apply-form">
          <div>
            <label className="label">Why do you want to be a creator?</label>
            <textarea className="input min-h-[140px]" value={reason} onChange={(e) => setReason(e.target.value)} required data-testid="apply-reason" />
          </div>
          <div>
            <label className="label">Portfolio link (optional)</label>
            <input className="input" value={portfolio} onChange={(e) => setPortfolio(e.target.value)} placeholder="https://…" data-testid="apply-portfolio" />
          </div>
          {err && <p className="text-xs text-red-400 mono" data-testid="apply-error">{err}</p>}
          <button type="submit" disabled={busy} className="btn primary" data-testid="apply-submit">{busy ? "Submitting…" : "Submit application"}</button>
        </form>
      )}
    </div>
  );
}
