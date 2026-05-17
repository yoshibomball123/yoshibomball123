import { Link } from "react-router-dom";
import { fileUrl } from "@/api";
import { Play, Heart, Eye, BookOpen } from "lucide-react";

export default function MediaCard({ m }) {
  return (
    <Link to={`/m/${m.id}`} className="media-card block group" data-testid={`media-card-${m.id}`}>
      <div className="relative">
        <img
          src={fileUrl(m.thumbnail_url || m.media_url)}
          alt={m.title}
          className="w-full block object-cover"
          loading="lazy"
        />
        {m.media_type === "video" && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur flex items-center justify-center border border-white/30 group-hover:scale-110 transition-transform">
              <Play size={18} className="text-white ml-1" />
            </div>
          </div>
        )}
        {m.media_type === "comic" && (
          <div className="absolute top-2 left-2 bg-black/70 backdrop-blur text-[10px] mono px-2 py-1 flex items-center gap-1.5" data-testid={`media-comic-badge-${m.id}`}>
            <BookOpen size={11} /> {m.page_count || (m.pages?.length || 0)} pages
          </div>
        )}
        <div className="caption">
          <p className="text-sm font-medium truncate">{m.title}</p>
          <div className="flex items-center gap-3 mt-1 text-[10px] mono text-white/70">
            <span>@{m.owner_username}</span>
            <span className="flex items-center gap-1"><Eye size={10}/>{m.views || 0}</span>
            <span className="flex items-center gap-1"><Heart size={10}/>{m.likes || 0}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
