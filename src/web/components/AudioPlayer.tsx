import { useRef, useState, useEffect } from "react";
import { Play, Pause, Volume2, VolumeX, SkipBack, SkipForward } from "lucide-react";
import { Slider } from "@/components/ui/slider";

interface AudioPlayerProps {
  src: string;
  onTimeUpdate?: (time: number) => void;
  seekTo?: number;
}

export function AudioPlayer({ src, onTimeUpdate, seekTo }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState([80]);

  useEffect(() => {
    if (seekTo !== undefined && audioRef.current) {
      audioRef.current.currentTime = seekTo;
      audioRef.current.play();
      setPlaying(true);
    }
  }, [seekTo]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const t = audioRef.current.currentTime;
    setCurrentTime(t);
    onTimeUpdate?.(t);
  };

  const handleLoadedMetadata = () => {
    if (!audioRef.current) return;
    setDuration(audioRef.current.duration);
  };

  const handleSeek = (val: number[]) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = val[0];
    setCurrentTime(val[0]);
  };

  const handleVolumeChange = (val: number[]) => {
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val[0] / 100;
    }
  };

  const skip = (seconds: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(0, Math.min(duration, currentTime + seconds));
  };

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    return `${m}:${String(sec).padStart(2, "0")}`;
  };

  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: "rgba(10, 10, 18, 0.9)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setPlaying(false)}
        preload="metadata"
      />

      {/* Waveform visualization (static) */}
      <div className="flex items-center gap-[2px] h-8 mb-3 px-1">
        {Array.from({ length: 60 }, (_, i) => {
          const height = 20 + Math.sin(i * 0.5) * 12 + Math.random() * 8;
          const progress = duration > 0 ? currentTime / duration : 0;
          const filled = i / 60 <= progress;
          return (
            <div
              key={i}
              className="flex-1 rounded-sm transition-all duration-100"
              style={{
                height: `${Math.max(6, height * 0.7)}%`,
                background: filled ? "#22d3ee" : "rgba(255,255,255,0.1)",
                minHeight: "3px",
              }}
            />
          );
        })}
      </div>

      {/* Seek bar */}
      <div className="mb-3">
        <Slider
          value={[currentTime]}
          max={duration || 100}
          step={0.1}
          onValueChange={handleSeek}
          className="w-full"
          style={{ "--slider-thumb-color": "#d4a853" } as any}
        />
        <div className="flex justify-between mt-1">
          <span className="text-[11px]" style={{ color: "#71717a", fontFamily: "JetBrains Mono" }}>
            {formatTime(currentTime)}
          </span>
          <span className="text-[11px]" style={{ color: "#71717a", fontFamily: "JetBrains Mono" }}>
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => skip(-10)}
          className="p-2 rounded-lg hover:bg-white/5 transition-colors"
          title="Voltar 10s"
        >
          <SkipBack size={16} style={{ color: "#71717a" }} />
        </button>

        <button
          onClick={togglePlay}
          className="w-10 h-10 rounded-full flex items-center justify-center btn-gold"
          style={{ flexShrink: 0 }}
        >
          {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        </button>

        <button
          onClick={() => skip(10)}
          className="p-2 rounded-lg hover:bg-white/5 transition-colors"
          title="Avançar 10s"
        >
          <SkipForward size={16} style={{ color: "#71717a" }} />
        </button>

        <div className="flex-1" />

        <button
          onClick={() => setMuted(!muted)}
          className="p-2 rounded-lg hover:bg-white/5 transition-colors"
        >
          {muted ? (
            <VolumeX size={16} style={{ color: "#71717a" }} />
          ) : (
            <Volume2 size={16} style={{ color: "#71717a" }} />
          )}
        </button>

        <div className="w-20">
          <Slider
            value={volume}
            max={100}
            step={1}
            onValueChange={handleVolumeChange}
          />
        </div>
      </div>
    </div>
  );
}
