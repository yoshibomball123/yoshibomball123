import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { fileUrl } from "@/api";
import { useAuth } from "@/contexts/AuthContext";

export default function StoriesRail() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    api.get("/stories").then((r) => setGroups(r.data));
  }, []);

  if (!user && groups.length === 0) return null;

  return (
    <div className="border-b border-white/10 mb-10 pb-6" data-testid="stories-rail">
      <p className="label mb-3">Stories</p>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {user && (
          <Link to={`/u/${user.username}`} className="shrink-0 text-center" data-testid="stories-self">
            <div className="w-16 h-16 rounded-full bg-[color:var(--surface)] border border-white/20 border-dashed flex items-center justify-center text-2xl text-[color:var(--text-muted)]">+</div>
            <p className="mono text-[10px] mt-2 text-[color:var(--text-muted)]">Your story</p>
          </Link>
        )}
        {groups.map((g) => (
          <Link key={g.user_id} to={`/u/${g.username}`} className="shrink-0 text-center" data-testid={`stories-${g.username}`}>
            <div className="w-16 h-16 rounded-full p-0.5 bg-gradient-to-br from-[color:var(--accent)] to-amber-700">
              <div className="w-full h-full rounded-full bg-black flex items-center justify-center overflow-hidden">
                {g.avatar_url ? <img src={fileUrl(g.avatar_url)} alt="" className="w-full h-full object-cover" /> : <span className="text-white">{g.username[0]?.toUpperCase()}</span>}
              </div>
            </div>
            <p className="mono text-[10px] mt-2 text-white truncate max-w-[80px]">@{g.username}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
