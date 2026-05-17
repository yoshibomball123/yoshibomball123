import { useEffect, useRef, useState } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, Download, Settings } from "lucide-react";
import { fileUrl } from "@/api";

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
const QUALITIES = ["Auto", "1080p", "720p", "480p", "360p"];

function fmt(t) {
  if (!isFinite(t)) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function VideoPlayer({ src, filterString }) {
  const ref = useRef(null);
  const shellRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState("Auto");
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const ontime = () => setTime(v.currentTime);
    const onmeta = () => setDur(v.duration);
    const onplay = () => setPlaying(true);
    const onpause = () => setPlaying(false);
    v.addEventListener("timeupdate", ontime);
    v.addEventListener("loadedmetadata", onmeta);
    v.addEventListener("play", onplay);
    v.addEventListener("pause", onpause);
    return () => {
      v.removeEventListener("timeupdate", ontime);
      v.removeEventListener("loadedmetadata", onmeta);
      v.removeEventListener("play", onplay);
      v.removeEventListener("pause", onpause);
    };
  }, []);

  useEffect(() => { if (ref.current) ref.current.playbackRate = speed; }, [speed]);

  const toggle = () => { const v = ref.current; if (!v) return; if (v.paused) v.play(); else v.pause(); };
  const seek = (e) => { const v = ref.current; if (!v) return; v.currentTime = Number(e.target.value); };
  const toggleMute = () => { const v = ref.current; if (!v) return; v.muted = !v.muted; setMuted(v.muted); };
  const fullscreen = () => { shellRef.current?.requestFullscreen?.(); };
  const download = () => { const a = document.createElement("a"); a.href = fileUrl(src); a.download = ""; a.click(); };

  return (
    <div ref={shellRef} className="video-shell" data-testid="video-player">
      <video ref={ref} src={fileUrl(src)} style={{ filter: filterString }} onClick={toggle} playsInline />
      <div className="video-controls">
        <input
          type="range" min={0} max={dur || 0} step={0.1} value={time}
          onChange={seek} className="scrubber w-full" data-testid="video-scrubber"
        />
        <div className="flex items-center gap-3 mt-2">
          <button onClick={toggle} data-testid="video-play-btn" className="text-white hover:text-[color:var(--accent)]">
            {playing ? <Pause size={18}/> : <Play size={18}/>}
          </button>
          <button onClick={toggleMute} data-testid="video-mute-btn" className="text-white hover:text-[color:var(--accent)]">
            {muted ? <VolumeX size={18}/> : <Volume2 size={18}/>}
          </button>
          <span className="mono text-xs text-white/80">{fmt(time)} / {fmt(dur)}</span>

          <div className="ml-auto flex items-center gap-2 relative">
            <button onClick={() => setShowSettings(s => !s)} data-testid="video-settings-btn" className="text-white hover:text-[color:var(--accent)]">
              <Settings size={18}/>
            </button>
            {showSettings && (
              <div className="absolute right-0 bottom-8 glass border border-white/10 p-3 min-w-[200px] space-y-3" data-testid="video-settings-panel">
                <div>
                  <div className="label !mb-1">Speed</div>
                  <div className="flex flex-wrap gap-1">
                    {SPEEDS.map(s => (
                      <button key={s} onClick={() => setSpeed(s)} className={`tag-chip ${speed === s ? "active" : ""}`} data-testid={`video-speed-${s}`}>
                        {s}x
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="label !mb-1">Quality</div>
                  <div className="flex flex-wrap gap-1">
                    {QUALITIES.map(q => (
                      <button key={q} onClick={() => setQuality(q)} className={`tag-chip ${quality === q ? "active" : ""}`} data-testid={`video-quality-${q}`}>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <button onClick={download} data-testid="video-download-btn" className="text-white hover:text-[color:var(--accent)]">
              <Download size={18}/>
            </button>
            <button onClick={fullscreen} data-testid="video-fullscreen-btn" className="text-white hover:text-[color:var(--accent)]">
              <Maximize size={18}/>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
