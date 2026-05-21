import { Link } from "react-router-dom";
import { useUploads } from "@/contexts/UploadContext";
import { X, ExternalLink, CheckCircle2, AlertCircle } from "lucide-react";

export default function UploadOverlay() {
  const { jobs, dismiss } = useUploads();
  if (!jobs || jobs.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-2 w-[300px] max-w-[calc(100vw-2rem)]" data-testid="upload-overlay">
      {jobs.map((j) => (
        <div key={j.id} className="glass border border-white/15 p-3 fade-up" data-testid={`upload-job-${j.id}`}>
          <div className="flex items-start gap-2">
            {j.phase === "done" ? <CheckCircle2 size={14} className="text-green-400 mt-0.5 shrink-0" />
              : j.phase === "error" ? <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
              : <div className="w-3.5 h-3.5 mt-0.5 shrink-0 rounded-full border-2 border-[color:var(--accent)] border-t-transparent animate-spin" />}
            <div className="flex-1 min-w-0">
              <p className="text-xs truncate">{j.label}</p>
              <p className="mono text-[10px] text-[color:var(--text-muted)] mt-0.5">
                {j.phase === "error" ? j.error : j.statusText}
              </p>
            </div>
            {(j.phase === "done" || j.phase === "error") && (
              <button onClick={() => dismiss(j.id)} className="text-[color:var(--text-muted)] hover:text-white shrink-0" data-testid={`upload-job-dismiss-${j.id}`}>
                <X size={12}/>
              </button>
            )}
          </div>
          {j.phase !== "error" && (
            <div className="h-0.5 bg-white/10 mt-2 overflow-hidden">
              <div className="h-full bg-[color:var(--accent)] transition-all" style={{ width: `${j.progress}%` }}/>
            </div>
          )}
          {j.phase === "done" && j.mediaId && (
            <Link to={`/m/${j.mediaId}`} onClick={() => dismiss(j.id)} className="mono text-[10px] mt-2 inline-flex items-center gap-1 text-[color:var(--accent)] hover:underline" data-testid={`upload-job-view-${j.id}`}>
              <ExternalLink size={10}/>View
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}
