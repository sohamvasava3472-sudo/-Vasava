import { useEffect, useRef, useState } from "react";
import { Film, Pause, Play, SkipForward } from "lucide-react";
import type { SessionPhase } from "../hooks/useMayaLiveSession";
import mahiFilmFrameImg from "../assets/images/mahi_film_frame_1796444762875.jpg";
import mahiPortraitImg from "../assets/images/mahi_portrait_1796442894445.jpg";
import girlsFilmFrameImg from "../assets/images/girls_film_frame_1796444762973.jpg";
import mahiGirlfriendLookImg from "../assets/images/mahi_girlfriend_look_1796443420009.jpg";

export type FilmId = "maya-film" | "girls-film";

interface FilmScene {
  title: string;
  src: string;
  panX: number;
  panY: number;
  zoomStart: number;
  zoomEnd: number;
  particleStyle: "rain" | "bokeh";
}

interface FilmDefinition {
  id: FilmId;
  label: string;
  subtitle: string;
  scenes: FilmScene[];
}

export const FILM_CATALOG: Record<FilmId, FilmDefinition> = {
  "maya-film": {
    id: "maya-film",
    label: "माया फ़िल्म",
    subtitle: "सोलो शाम की रील · 3 सीन",
    scenes: [
      {
        title: "बारिश की शाम कैफ़े",
        src: mahiFilmFrameImg,
        panX: -0.04,
        panY: -0.015,
        zoomStart: 1.02,
        zoomEnd: 1.12,
        particleStyle: "rain",
      },
      {
        title: "लाल गुलाब पोर्ट्रेट",
        src: "/assets/aistudio/IMG_d340ea4a-c6ca-431e-b2ad-cd2f423fe5dc_5f886af6.jpg",
        panX: 0.025,
        panY: -0.03,
        zoomStart: 1.06,
        zoomEnd: 1.16,
        particleStyle: "bokeh",
      },
      {
        title: "स्टूडियो की रात",
        src: mahiPortraitImg,
        panX: -0.02,
        panY: 0.02,
        zoomStart: 1.04,
        zoomEnd: 1.14,
        particleStyle: "bokeh",
      },
    ],
  },
  "girls-film": {
    id: "girls-film",
    label: "गर्ल्स फ़िल्म",
    subtitle: "दोस्तों की रूफ़टॉप रील · 3 सीन",
    scenes: [
      {
        title: "छत की रोशनी",
        src: girlsFilmFrameImg,
        panX: 0.04,
        panY: -0.01,
        zoomStart: 1.02,
        zoomEnd: 1.12,
        particleStyle: "bokeh",
      },
      {
        title: "सुनहरी शाम की गपशप",
        src: mahiGirlfriendLookImg,
        panX: -0.03,
        panY: -0.02,
        zoomStart: 1.05,
        zoomEnd: 1.15,
        particleStyle: "bokeh",
      },
      {
        title: "गुलदस्ता और शहर",
        src: "/assets/aistudio/IMG_d340ea4a-c6ca-431e-b2ad-cd2f423fe5dc_5f886af6.jpg",
        panX: 0.02,
        panY: -0.025,
        zoomStart: 1.04,
        zoomEnd: 1.14,
        particleStyle: "rain",
      },
    ],
  },
};

const SCENE_DURATION_SEC = 6;

interface FilmStagePlayerProps {
  activeFilm: FilmId;
  onSelectFilm: (filmId: FilmId) => void;
  phase: SessionPhase;
  outputLevel: number;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
  alpha: number
) {
  if (!img.complete || img.naturalWidth === 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = width / height;

  let drawW = width;
  let drawH = height;
  if (imgRatio > boxRatio) {
    drawH = height;
    drawW = height * imgRatio;
  } else {
    drawW = width;
    drawH = width / imgRatio;
  }

  drawW *= zoom;
  drawH *= zoom;

  const x = (width - drawW) / 2 + panX * width;
  const y = (height - drawH) * 0.28 + panY * height;

  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

export function FilmStagePlayer({
  activeFilm,
  onSelectFilm,
  phase,
  outputLevel,
}: FilmStagePlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [elapsedInReel, setElapsedInReel] = useState(0);

  const stateRef = useRef({
    activeFilm,
    isPlaying,
    phase,
    outputLevel,
  });
  stateRef.current = { activeFilm, isPlaying, phase, outputLevel };

  const clockSecRef = useRef(0);

  useEffect(() => {
    clockSecRef.current = 0;
    setSceneIndex(0);
    setElapsedInReel(0);
  }, [activeFilm]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Preload all unique film frame images
    const imageMap = new Map<string, HTMLImageElement>();
    Object.values(FILM_CATALOG).forEach((film) => {
      film.scenes.forEach((scene) => {
        if (!imageMap.has(scene.src)) {
          const img = new Image();
          img.referrerPolicy = "no-referrer";
          img.src = scene.src;
          imageMap.set(scene.src, img);
        }
      });
    });

    // Ambient cinema particles (rain streaks / warm bokeh motes)
    const particles = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: ((i * 61) % 100) / 100,
      speed: 0.08 + ((i * 19) % 10) * 0.025,
      size: 1.5 + (i % 4) * 1.4,
      alpha: 0.14 + (i % 5) * 0.06,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let lastTimestamp = performance.now();
    let rafId = 0;
    let uiSyncTick = 0;

    const renderFrame = (now: number) => {
      const dt = Math.max(0, Math.min((now - lastTimestamp) / 1000, 0.1));
      lastTimestamp = now;

      const {
        activeFilm: filmId,
        isPlaying: playing,
        phase: voicePhase,
        outputLevel: voiceLevel,
      } = stateRef.current;

      const film = FILM_CATALOG[filmId] ?? FILM_CATALOG["maya-film"];
      const sceneCount = Math.max(1, film.scenes.length);
      const totalDuration = sceneCount * SCENE_DURATION_SEC;

      if (playing) {
        clockSecRef.current = (clockSecRef.current + dt) % totalDuration;
      }

      const tTotal =
        ((clockSecRef.current % totalDuration) + totalDuration) % totalDuration;
      const curIdx = Math.floor(tTotal / SCENE_DURATION_SEC) % sceneCount;
      const nextIdx = (curIdx + 1) % sceneCount;
      const sceneProgress = (tTotal % SCENE_DURATION_SEC) / SCENE_DURATION_SEC;

      uiSyncTick++;
      if (uiSyncTick % 8 === 0) {
        setSceneIndex(curIdx);
        setElapsedInReel(Math.floor(tTotal));
      }

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      const curScene = film.scenes[curIdx] ?? film.scenes[0];
      const nextScene = film.scenes[nextIdx] ?? curScene;
      if (width <= 0 || height <= 0 || !curScene) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }

      ctx.fillStyle = "#0C0C0F";
      ctx.fillRect(0, 0, width, height);

      const curImg = imageMap.get(curScene.src);
      const nextImg = nextScene ? imageMap.get(nextScene.src) : undefined;

      const motionFactor = prefersReducedMotion ? 0 : 1;
      const curZoom =
        curScene.zoomStart +
        (curScene.zoomEnd - curScene.zoomStart) * sceneProgress * motionFactor;
      const curPanX = curScene.panX * sceneProgress * motionFactor;
      const curPanY = curScene.panY * sceneProgress * motionFactor;

      // Crossfade during final 18% of scene
      const fadeWindow = 0.18;
      const fadeAlpha =
        sceneProgress > 1 - fadeWindow
          ? (sceneProgress - (1 - fadeWindow)) / fadeWindow
          : 0;

      if (curImg) {
        drawCoverImage(
          ctx,
          curImg,
          width,
          height,
          curZoom,
          curPanX,
          curPanY,
          1 - fadeAlpha
        );
      }

      if (fadeAlpha > 0 && nextImg) {
        drawCoverImage(
          ctx,
          nextImg,
          width,
          height,
          nextScene.zoomStart,
          0,
          0,
          fadeAlpha
        );
      }

      // Warm cinematic vignette + audio-reactive coral edge pulse
      const vignette = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.25,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.72
      );
      vignette.addColorStop(0, "rgba(12, 12, 15, 0)");
      vignette.addColorStop(
        1,
        voicePhase === "speaking"
          ? `rgba(255, 90, 54, ${0.12 + voiceLevel * 0.18})`
          : "rgba(12, 12, 15, 0.58)"
      );
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric particles (rain or warm rooftop bokeh)
      if (!prefersReducedMotion) {
        particles.forEach((p, idx) => {
          if (playing) {
            if (curScene.particleStyle === "rain") {
              p.y = (p.y + dt * p.speed * 2.4) % 1;
              p.x = (p.x - dt * 0.03 + 1) % 1;
            } else {
              p.y = (p.y - dt * p.speed * 0.35 + 1) % 1;
              p.x = (p.x + Math.sin(now * 0.001 + idx) * dt * 0.015 + 1) % 1;
            }
          }
          const px = p.x * width;
          const py = p.y * height;

          if (curScene.particleStyle === "rain") {
            ctx.strokeStyle = `rgba(244, 243, 240, ${p.alpha * 0.7})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - 4, py + 14);
            ctx.stroke();
          } else {
            ctx.fillStyle =
              idx % 2 === 0
                ? `rgba(255, 166, 94, ${p.alpha})`
                : `rgba(255, 90, 54, ${p.alpha * 0.85})`;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // Cinema letterbox framing bars
      const barH = 22;
      ctx.fillStyle = "#0C0C0F";
      ctx.fillRect(0, 0, width, barH);
      ctx.fillRect(0, height - barH, width, barH);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const film = FILM_CATALOG[activeFilm];
  const totalSeconds = film.scenes.length * SCENE_DURATION_SEC;
  const currentScene = film.scenes[sceneIndex] ?? film.scenes[0];

  const handleNextScene = () => {
    const nextIdx = (sceneIndex + 1) % film.scenes.length;
    clockSecRef.current = nextIdx * SCENE_DURATION_SEC;
    setSceneIndex(nextIdx);
    setElapsedInReel(nextIdx * SCENE_DURATION_SEC);
  };

  return (
    <div className="relative h-full w-full bg-[#0C0C0F] overflow-hidden">
      <canvas
        ref={canvasRef}
        aria-label={`${film.label} animated reel`}
        className="h-full w-full block"
      />

      {/* Top Cinema Switcher */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0C0C0F]/90 border border-white/12">
          {(["maya-film", "girls-film"] as FilmId[]).map((id) => {
            const active = activeFilm === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectFilm(id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#FF5A36] text-[#0C0C0F] font-semibold"
                    : "text-[#A3A19B] hover:text-[#F4F3F0]"
                }`}
              >
                {FILM_CATALOG[id].label}
              </button>
            );
          })}
        </div>

        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0C0C0F]/85 text-[11px] text-[#A3A19B]">
          <Film className="h-3.5 w-3.5 text-[#FF5A36]" />
          <span>{currentScene.title}</span>
        </div>
      </div>

      {/* Bottom Film Transport Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#0C0C0F]/90 border border-white/12">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? "फ़िल्म रोकें" : "फ़िल्म चलाएं"}
            className="inline-flex items-center justify-center h-7 w-7 rounded-md bg-white/10 text-[#F4F3F0] hover:bg-white/20 transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleNextScene}
            aria-label="अगला सीन"
            className="inline-flex items-center justify-center h-7 w-7 rounded-md bg-white/5 text-[#A3A19B] hover:text-[#F4F3F0] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <span className="text-xs font-medium text-[#F4F3F0] ml-1 whitespace-nowrap">
            {film.label}
          </span>
          <span className="hidden sm:inline text-xs text-[#A3A19B] whitespace-nowrap">
            · सीन {sceneIndex + 1}/{film.scenes.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            {film.scenes.map((scene, idx) => (
              <button
                key={scene.title}
                type="button"
                aria-label={`सीन ${scene.title} पर जाएं`}
                onClick={() => {
                  clockSecRef.current = idx * SCENE_DURATION_SEC;
                  setSceneIndex(idx);
                  setElapsedInReel(idx * SCENE_DURATION_SEC);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === sceneIndex
                    ? "w-5 bg-[#FF5A36]"
                    : "w-2 bg-white/25 hover:bg-white/45"
                }`}
              />
            ))}
          </div>

          <span className="font-mono tabular-nums text-[11px] text-[#A3A19B]">
            {`00:${String(elapsedInReel).padStart(2, "0")} / 00:${String(
              totalSeconds
            ).padStart(2, "0")}`}
          </span>
        </div>
      </div>
    </div>
  );
}
