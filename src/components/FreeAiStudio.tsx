import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Download,
  Film,
  FlipHorizontal,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sparkles,
  UserCheck,
  Video,
  X,
} from "lucide-react";
import {
  createParticles,
  drawParticles,
  drawSceneFrame,
  drawSceneOverlay,
  getDimensionsForAspect,
  loadSvgImage,
  renderAiVideoBlobUrl,
  renderSvgToPngDataUrl,
  type FreeMediaAspectRatio,
  type FreeMusicMood,
  type GeneratedVideoScenePayload,
} from "../lib/freeStudioRenderer";

export interface ExternalAiMediaRequest {
  id: string;
  mediaType: "image" | "video";
  prompt: string;
  aspectRatio?: FreeMediaAspectRatio;
}

export interface ExternalPhotoEditRequest {
  id: string;
  src: string;
  title?: string;
}

interface GeneratedMediaItem {
  id: string;
  mediaType: "image" | "video";
  title: string;
  caption: string;
  prompt: string;
  aspectRatio: FreeMediaAspectRatio;
  imageDataUrl?: string;
  videoUrl?: string;
  videoMimeType?: string;
  thumbnailDataUrl?: string;
  durationSec?: number;
  isInteractiveFallback?: boolean;
  scenes?: GeneratedVideoScenePayload[];
}

interface FreeAiStudioProps {
  accentColor: string;
  accentTextColor: string;
  externalRequest?: ExternalAiMediaRequest | null;
  activeModelSrc?: string;
  externalEditPhoto?: ExternalPhotoEditRequest | null;
  onApplyEditedPhoto?: (dataUrl: string) => void;
}

type StudioTab = "image" | "video" | "edit";

interface PhotoEditSettings {
  presetId: string;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  blur: number;
  vignette: number;
  rotationDeg: number;
  flipX: boolean;
  overlayText: string;
  overlayColor: string;
}

const DEFAULT_PHOTO_EDIT: PhotoEditSettings = {
  presetId: "normal",
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  blur: 0,
  vignette: 0,
  rotationDeg: 0,
  flipX: false,
  overlayText: "",
  overlayColor: "#FFFFFF",
};

const PHOTO_PRESETS: Array<{
  id: string;
  label: string;
  patch: Partial<PhotoEditSettings>;
}> = [
  {
    id: "normal",
    label: "नॉर्मल",
    patch: { brightness: 100, contrast: 100, saturation: 100, warmth: 0, blur: 0, vignette: 0 },
  },
  {
    id: "cinematic",
    label: "सिनेमैटिक",
    patch: { brightness: 96, contrast: 122, saturation: 92, warmth: -10, blur: 0, vignette: 35 },
  },
  {
    id: "golden",
    label: "सुनहरी चमक",
    patch: { brightness: 108, contrast: 108, saturation: 125, warmth: 26, blur: 0, vignette: 18 },
  },
  {
    id: "vintage",
    label: "विंटेज",
    patch: { brightness: 102, contrast: 92, saturation: 72, warmth: 24, blur: 0, vignette: 42 },
  },
  {
    id: "bw",
    label: "ब्लैक & व्हाइट",
    patch: { brightness: 102, contrast: 126, saturation: 0, warmth: 0, blur: 0, vignette: 24 },
  },
  {
    id: "soft",
    label: "सॉफ्ट ग्लो",
    patch: { brightness: 112, contrast: 94, saturation: 110, warmth: 12, blur: 0.8, vignette: 12 },
  },
  {
    id: "vivid",
    label: "पॉप कलर",
    patch: { brightness: 105, contrast: 116, saturation: 145, warmth: 6, blur: 0, vignette: 10 },
  },
];

const OVERLAY_COLORS = ["#FFFFFF", "#FFE066", "#FF5A36", "#38BDF8"] as const;

const STYLE_OPTIONS = [
  { id: "cinematic digital painting, rich dramatic lighting", label: "सिनेमैटिक" },
  { id: "vibrant anime art, luminous eyes and soft highlights", label: "एनीमे" },
  { id: "neon cyberpunk city glow, rain reflections", label: "साइबरपंक" },
  { id: "dreamy watercolor & golden hour illustration", label: "सपनीला आर्ट" },
] as const;

const QUICK_IDEAS = [
  "चांदनी रात में ताजमहल और चमकता आसमान",
  "बारिश में नियॉन लाइट्स वाली चमकती सड़क",
  "लाल गुलाबों का जादुई बगीचा, सुनहरी रोशनी",
  "अंतरिक्ष में चमकते ग्रह और तैरता यात्री",
];

async function parseApiJsonSafely<T>(res: Response): Promise<T & { error?: string }> {
  const raw = await res.text();
  if (!raw.trim()) {
    return (
      res.status === 503
        ? {
            error:
              "अभी AI मॉडल पर बहुत ज़्यादा ट्रैफ़िक (503) है। कृपया कुछ सेकंड बाद दोबारा प्रयास करें।",
          }
        : {}
    ) as T & { error?: string };
  }
  try {
    return JSON.parse(raw) as T & { error?: string };
  } catch {
    return {
      error:
        res.status === 503
          ? "अभी AI मॉडल पर बहुत ज़्यादा ट्रैफ़िक (503) है। कृपया कुछ सेकंड बाद दोबारा प्रयास करें।"
          : "सर्वर से सही जवाब नहीं मिला। कृपया दोबारा प्रयास करें।",
    } as T & { error?: string };
  }
}

async function loadEditableImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("फ़ोटो लोड नहीं हो सकी। कृपया दूसरी फ़ोटो चुनें।"));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("फ़ाइल पढ़ी नहीं जा सकी।"));
      }
    };
    reader.onerror = () => reject(new Error("फ़ाइल पढ़ी नहीं जा सकी।"));
    reader.readAsDataURL(file);
  });
}

function renderEditedPhotoToCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  settings: PhotoEditSettings,
  maxSide: number
) {
  const srcW = Math.max(1, img.naturalWidth || img.width || 800);
  const srcH = Math.max(1, img.naturalHeight || img.height || 800);
  const rotated = settings.rotationDeg % 180 !== 0;
  const targetSrcW = rotated ? srcH : srcW;
  const targetSrcH = rotated ? srcW : srcH;

  const scale = Math.min(1, maxSide / Math.max(targetSrcW, targetSrcH));
  const outW = Math.max(2, Math.round(targetSrcW * scale));
  const outH = Math.max(2, Math.round(targetSrcH * scale));

  if (canvas.width !== outW) canvas.width = outW;
  if (canvas.height !== outH) canvas.height = outH;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, outW, outH);
  ctx.fillStyle = "#090a0f";
  ctx.fillRect(0, 0, outW, outH);

  const filterParts: string[] = [
    `brightness(${settings.brightness}%)`,
    `contrast(${settings.contrast}%)`,
    `saturate(${settings.saturation}%)`,
  ];
  if (settings.warmth > 0) {
    filterParts.push(`sepia(${Math.round(settings.warmth * 0.9)}%)`);
  } else if (settings.warmth < 0) {
    filterParts.push(`hue-rotate(${Math.round(settings.warmth * 0.45)}deg)`);
  }
  if (settings.blur > 0) {
    filterParts.push(`blur(${(settings.blur * scale).toFixed(2)}px)`);
  }

  ctx.save();
  ctx.filter = filterParts.join(" ");
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((settings.rotationDeg * Math.PI) / 180);
  ctx.scale(settings.flipX ? -1 : 1, 1);

  const drawW = rotated ? outH : outW;
  const drawH = rotated ? outW : outH;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  if (settings.warmth !== 0) {
    ctx.save();
    ctx.fillStyle =
      settings.warmth > 0
        ? `rgba(255, 168, 76, ${Math.min(0.22, settings.warmth / 190)})`
        : `rgba(86, 175, 255, ${Math.min(0.22, Math.abs(settings.warmth) / 190)})`;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  if (settings.vignette > 0) {
    const vig = ctx.createRadialGradient(
      outW / 2,
      outH / 2,
      Math.min(outW, outH) * 0.25,
      outW / 2,
      outH / 2,
      Math.max(outW, outH) * 0.72
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, `rgba(6, 7, 12, ${Math.min(0.85, settings.vignette / 100)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, outW, outH);
  }

  const caption = settings.overlayText.trim();
  if (caption) {
    ctx.save();
    const fontSize = Math.max(18, Math.round(Math.min(outW, outH) * 0.06));
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = settings.overlayColor || "#FFFFFF";
    ctx.fillText(caption.slice(0, 60), outW / 2, outH - fontSize * 0.65, outW - 32);
    ctx.restore();
  }
}

function InteractiveSceneVideoPlayer({
  scenes,
  aspectRatio,
}: {
  scenes: GeneratedVideoScenePayload[];
  aspectRatio: FreeMediaAspectRatio;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const isPlayingRef = useRef(true);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scenes.length) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = getDimensionsForAspect(aspectRatio, "video");
    canvas.width = width;
    canvas.height = height;

    let cancelled = false;
    let rafId = 0;

    void Promise.all(
      scenes.map((s) => loadSvgImage(s.svgMarkup, width, height, s.accentHex || "#FF5A36"))
    ).then((images) => {
      if (cancelled) return;
      const durations = scenes.map((s) =>
        Math.max(1.6, Math.min(3.5, s.durationSec || 2.2))
      );
      const total = durations.reduce((a, b) => a + b, 0);
      const starts: number[] = [];
      let acc = 0;
      for (const d of durations) {
        starts.push(acc);
        acc += d;
      }

      const particles = createParticles(40, width, height);
      let elapsed = 0;
      let lastMs = performance.now();
      const transitionSec = 0.4;

      const tick = (nowMs: number) => {
        if (cancelled) return;
        const dt = Math.max(0, Math.min(0.08, (nowMs - lastMs) / 1000));
        lastMs = nowMs;

        if (isPlayingRef.current) {
          elapsed = (elapsed + dt) % total;
        }

        let idx = 0;
        for (let i = 0; i < starts.length; i++) {
          if (elapsed >= starts[i]) idx = i;
        }
        const scene = scenes[idx];
        const dur = durations[idx];
        const localT = Math.min(dur, Math.max(0, elapsed - starts[idx]));
        const progress = Math.min(1, localT / dur);

        ctx.fillStyle = "#08090e";
        ctx.fillRect(0, 0, width, height);

        if (idx > 0 && localT < transitionSec) {
          const prev = scenes[idx - 1];
          const blend = localT / transitionSec;
          drawSceneFrame(ctx, images[idx - 1], width, height, prev.cameraMotion, 1, 1 - blend);
          drawSceneFrame(ctx, images[idx], width, height, scene.cameraMotion, progress, blend);
        } else {
          drawSceneFrame(ctx, images[idx], width, height, scene.cameraMotion, progress, 1);
        }

        drawParticles(
          ctx,
          particles,
          scene.particleEffect,
          scene.accentHex || "#FF5A36",
          width,
          height,
          elapsed,
          isPlayingRef.current ? dt : 0
        );
        drawSceneOverlay(ctx, width, height, scene.caption, scene.accentHex || "#FF5A36");

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [aspectRatio, scenes]);

  return (
    <div className="relative h-full w-full flex items-center justify-center bg-black">
      <canvas ref={canvasRef} className="max-h-full max-w-full object-contain" />
      <button
        type="button"
        onClick={() => setIsPlaying((p) => !p)}
        aria-label={isPlaying ? "वीडियो रोकें" : "वीडियो चलाएं"}
        className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-black/75 border border-white/15 text-xs text-white hover:bg-black/90 cursor-pointer"
      >
        {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        <span>{isPlaying ? "रोकें" : "चलाएं"}</span>
      </button>
    </div>
  );
}

export function FreeAiStudio({
  accentColor,
  accentTextColor,
  externalRequest,
  activeModelSrc,
  externalEditPhoto,
  onApplyEditedPhoto,
}: FreeAiStudioProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>("image");
  const [aspectRatio, setAspectRatio] = useState<FreeMediaAspectRatio>("1:1");
  const [style, setStyle] = useState<string>(STYLE_OPTIONS[0].id);
  const [prompt, setPrompt] = useState<string>(QUICK_IDEAS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<GeneratedMediaItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [videoElementFailedId, setVideoElementFailedId] = useState<string | null>(null);

  // Photo Editor state
  const [editPhotoSrc, setEditPhotoSrc] = useState<string | null>(null);
  const [editPhotoTitle, setEditPhotoTitle] = useState<string>("फ़ोटो एडिट");
  const [editSettings, setEditSettings] = useState<PhotoEditSettings>(DEFAULT_PHOTO_EDIT);
  const [editError, setEditError] = useState<string | null>(null);
  const [editAppliedNotice, setEditAppliedNotice] = useState(false);
  const loadedEditImgRef = useRef<HTMLImageElement | null>(null);
  const editCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);
  const lastExternalEditIdRef = useRef<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const videoUrlsRef = useRef<string[]>([]);
  const lastExternalIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      for (const u of videoUrlsRef.current) {
        URL.revokeObjectURL(u);
      }
      videoUrlsRef.current = [];
    };
  }, []);

  const activeItem =
    history.find((item) => item.id === selectedId) ?? history[0] ?? null;

  const openPhotoInEditor = useCallback((src: string, title = "फ़ोटो एडिट") => {
    setEditError(null);
    setEditAppliedNotice(false);
    setEditPhotoSrc(src);
    setEditPhotoTitle(title);
    setEditSettings(DEFAULT_PHOTO_EDIT);
    setStudioTab("edit");
  }, []);

  // Load image into canvas whenever editPhotoSrc or editSettings changes
  useEffect(() => {
    if (studioTab !== "edit") return;
    const source = editPhotoSrc || activeModelSrc;
    if (!source) return;
    if (!editPhotoSrc && activeModelSrc) {
      setEditPhotoSrc(activeModelSrc);
    }

    let cancelled = false;
    void loadEditableImageElement(source)
      .then((img) => {
        if (cancelled) return;
        loadedEditImgRef.current = img;
        setEditError(null);
        if (editCanvasRef.current) {
          renderEditedPhotoToCanvas(editCanvasRef.current, img, editSettings, 960);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        loadedEditImgRef.current = null;
        setEditError(
          err instanceof Error ? err.message : "फ़ोटो लोड नहीं हो सकी।"
        );
      });

    return () => {
      cancelled = true;
    };
  }, [studioTab, editPhotoSrc, activeModelSrc, editSettings]);

  // Re-render preview quickly when sliders adjust while image is already loaded
  useEffect(() => {
    if (studioTab !== "edit") return;
    const img = loadedEditImgRef.current;
    const canvas = editCanvasRef.current;
    if (!img || !canvas) return;
    renderEditedPhotoToCanvas(canvas, img, editSettings, 960);
  }, [studioTab, editSettings]);

  const handleEditFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setEditError("कृपया केवल इमेज फ़ाइल (JPG/PNG/WEBP) चुनें।");
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      openPhotoInEditor(dataUrl, file.name || "आपकी फ़ोटो");
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "फ़ोटो खोली नहीं जा सकी।");
    }
  };

  const handleDownloadEditedPhoto = () => {
    const img = loadedEditImgRef.current;
    if (!img) return;
    const exportCanvas = document.createElement("canvas");
    renderEditedPhotoToCanvas(exportCanvas, img, editSettings, 1600);
    const pngUrl = exportCanvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `maya-edited-photo-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleApplyEditedToMaya = () => {
    const img = loadedEditImgRef.current;
    if (!img || !onApplyEditedPhoto) return;
    const exportCanvas = document.createElement("canvas");
    renderEditedPhotoToCanvas(exportCanvas, img, editSettings, 1024);
    const dataUrl = exportCanvas.toDataURL("image/jpeg", 0.86);
    onApplyEditedPhoto(dataUrl);
    setEditAppliedNotice(true);
    window.setTimeout(() => setEditAppliedNotice(false), 2400);
  };

  const handleCancel = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsGenerating(false);
    setProgressPct(0);
    setStatusLabel("");
  }, []);

  const runGeneration = useCallback(
    async (opts: {
      targetType: "image" | "video";
      targetPrompt: string;
      targetAspect: FreeMediaAspectRatio;
      targetStyle: string;
    }) => {
      const cleanPrompt = opts.targetPrompt.trim();
      if (!cleanPrompt) {
        setError("कृपया इमेज या वीडियो बनाने के लिए कुछ लिखें।");
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setError(null);
      setVideoElementFailedId(null);
      setIsGenerating(true);
      setProgressPct(opts.targetType === "video" ? 8 : 25);
      setStatusLabel(
        opts.targetType === "video"
          ? "माया AI वीडियो की कहानी व 4 सीन बना रही है..."
          : "माया फ़्री AI इमेज डिज़ाइन कर रही है..."
      );

      try {
        if (opts.targetType === "image") {
          const res = await fetch("/api/free-studio/image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              prompt: cleanPrompt,
              aspectRatio: opts.targetAspect,
              style: opts.targetStyle,
            }),
          });
          const data = await parseApiJsonSafely<{
            title?: string;
            caption?: string;
            svgMarkup?: string;
            aspectRatio?: FreeMediaAspectRatio;
          }>(res);
          if (!res.ok || !data.svgMarkup) {
            throw new Error(data.error || "फ़्री AI इमेज तैयार नहीं हो सकी।");
          }
          setProgressPct(75);
          setStatusLabel("हाई-क्वालिटी PNG तैयार हो रही है...");

          const resolvedRatio = data.aspectRatio || opts.targetAspect;
          const pngUrl = await renderSvgToPngDataUrl(data.svgMarkup, resolvedRatio);
          if (controller.signal.aborted) return;

          const newItem: GeneratedMediaItem = {
            id: `img-${Date.now()}`,
            mediaType: "image",
            title: data.title || "माया AI इमेज",
            caption: data.caption || cleanPrompt,
            prompt: cleanPrompt,
            aspectRatio: resolvedRatio,
            imageDataUrl: pngUrl,
          };
          setHistory((prev) => [newItem, ...prev.slice(0, 7)]);
          setSelectedId(newItem.id);
          setProgressPct(100);
        } else {
          const res = await fetch("/api/free-studio/video", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              prompt: cleanPrompt,
              aspectRatio: opts.targetAspect,
              style: opts.targetStyle,
            }),
          });
          const data = await parseApiJsonSafely<{
            title?: string;
            musicMood?: FreeMusicMood;
            aspectRatio?: FreeMediaAspectRatio;
            scenes?: GeneratedVideoScenePayload[];
          }>(res);
          if (!res.ok || !Array.isArray(data.scenes) || data.scenes.length === 0) {
            throw new Error(data.error || "फ़्री AI वीडियो तैयार नहीं हो सका।");
          }

          const resolvedRatio = data.aspectRatio || opts.targetAspect;
          setProgressPct(22);
          setStatusLabel("AI वीडियो सीन और साउंड रेंडर हो रहे हैं...");

          const rendered = await renderAiVideoBlobUrl({
            scenes: data.scenes,
            aspectRatio: resolvedRatio,
            musicMood: data.musicMood || "cinematic",
            previewCanvas: previewCanvasRef.current,
            signal: controller.signal,
            onProgress: (pct) => {
              setProgressPct(Math.max(22, Math.round(22 + pct * 0.78)));
            },
          });
          if (controller.signal.aborted) {
            if (rendered.videoUrl) URL.revokeObjectURL(rendered.videoUrl);
            return;
          }

          if (rendered.videoUrl) {
            videoUrlsRef.current.push(rendered.videoUrl);
          }
          const newItem: GeneratedMediaItem = {
            id: `vid-${Date.now()}`,
            mediaType: "video",
            title: data.title || "माया AI वीडियो",
            caption: data.scenes[0]?.caption || cleanPrompt,
            prompt: cleanPrompt,
            aspectRatio: resolvedRatio,
            videoUrl: rendered.videoUrl || undefined,
            videoMimeType: rendered.mimeType,
            thumbnailDataUrl: rendered.thumbnailDataUrl,
            durationSec: rendered.durationSec,
            isInteractiveFallback: rendered.isInteractiveFallback,
            scenes: rendered.scenes || data.scenes,
          };
          setHistory((prev) => [newItem, ...prev.slice(0, 7)]);
          setSelectedId(newItem.id);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "AI क्रिएटिव बनाते समय समस्या आई।"
        );
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsGenerating(false);
          setStatusLabel("");
        }
      }
    },
    []
  );

  // Triggered automatically when user asks Maya via Voice or Chat
  useEffect(() => {
    if (!externalRequest || externalRequest.id === lastExternalIdRef.current) {
      return;
    }
    lastExternalIdRef.current = externalRequest.id;
    const nextRatio: FreeMediaAspectRatio =
      externalRequest.aspectRatio ||
      (externalRequest.mediaType === "video" ? "16:9" : "1:1");
    setStudioTab(externalRequest.mediaType);
    setAspectRatio(nextRatio);
    setPrompt(externalRequest.prompt);
    void runGeneration({
      targetType: externalRequest.mediaType,
      targetPrompt: externalRequest.prompt,
      targetAspect: nextRatio,
      targetStyle: style,
    });
  }, [externalRequest, runGeneration, style]);

  // Triggered when user clicks "फ़ोटो एडिट करें" from Persona card
  useEffect(() => {
    if (!externalEditPhoto || externalEditPhoto.id === lastExternalEditIdRef.current) {
      return;
    }
    lastExternalEditIdRef.current = externalEditPhoto.id;
    openPhotoInEditor(externalEditPhoto.src, externalEditPhoto.title || "आपकी फ़ोटो");
  }, [externalEditPhoto, openPhotoInEditor]);

  const handleDownload = (item: GeneratedMediaItem) => {
    const link = document.createElement("a");
    if (item.mediaType === "image" && item.imageDataUrl) {
      link.href = item.imageDataUrl;
      link.download = `maya-ai-image-${Date.now()}.png`;
    } else if (item.mediaType === "video" && item.videoUrl) {
      link.href = item.videoUrl;
      const ext = item.videoMimeType?.includes("mp4") ? "mp4" : "webm";
      link.download = `maya-ai-video-${Date.now()}.${ext}`;
    } else if (item.mediaType === "video" && item.thumbnailDataUrl) {
      link.href = item.thumbnailDataUrl;
      link.download = `maya-ai-video-poster-${Date.now()}.png`;
    } else {
      return;
    }
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#0C0C0F] text-[#F4F3F0] p-3 sm:p-4 gap-2.5 overflow-y-auto">
      {/* Top Studio Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#141419] border border-white/10">
          <button
            type="button"
            onClick={() => setStudioTab("image")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              studioTab === "image"
                ? "font-semibold"
                : "text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
            style={
              studioTab === "image"
                ? { backgroundColor: accentColor, color: accentTextColor }
                : undefined
            }
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>AI इमेज (फ़्री)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStudioTab("video");
              if (aspectRatio === "1:1") setAspectRatio("16:9");
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              studioTab === "video"
                ? "font-semibold"
                : "text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
            style={
              studioTab === "video"
                ? { backgroundColor: accentColor, color: accentTextColor }
                : undefined
            }
          >
            <Video className="h-3.5 w-3.5" />
            <span>AI वीडियो (फ़्री)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!editPhotoSrc && activeModelSrc) {
                setEditPhotoSrc(activeModelSrc);
              }
              setStudioTab("edit");
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              studioTab === "edit"
                ? "font-semibold"
                : "text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
            style={
              studioTab === "edit"
                ? { backgroundColor: accentColor, color: accentTextColor }
                : undefined
            }
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>फोटो एडिट</span>
          </button>
        </div>

        {/* Aspect Ratio Selector (for AI image / video modes) */}
        {studioTab !== "edit" && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141419] border border-white/10">
            {(["1:1", "16:9", "9:16"] as const).map((ratio) => {
              const active = aspectRatio === ratio;
              return (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`px-2 py-1 rounded text-[11px] font-mono font-medium cursor-pointer transition-colors ${
                    active
                      ? "bg-white/16 text-[#F4F3F0]"
                      : "text-[#A3A19B] hover:text-[#F4F3F0]"
                  }`}
                >
                  {ratio}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {studioTab === "edit" ? (
        <div className="flex-1 min-h-0 flex flex-col gap-2.5">
          <input
            ref={editFileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleEditFileUpload(e)}
            className="hidden"
          />

          {/* Photo Editor Top Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => editFileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 bg-[#141419] hover:bg-white/10 text-[11px] font-medium text-[#F4F3F0] cursor-pointer whitespace-nowrap"
              >
                <ImagePlus className="h-3.5 w-3.5" style={{ color: accentColor }} />
                <span>गैलरी से चुनें</span>
              </button>
              {activeModelSrc && (
                <button
                  type="button"
                  onClick={() => openPhotoInEditor(activeModelSrc, "माया की फ़ोटो")}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/12 bg-[#141419] hover:bg-white/10 text-[11px] font-medium text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer whitespace-nowrap"
                >
                  <span>माया की फ़ोटो</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setEditSettings((prev) => ({
                    ...prev,
                    rotationDeg: (prev.rotationDeg + 90) % 360,
                  }))
                }
                title="90° घुमाएं"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-white/12 bg-[#141419] hover:bg-white/10 text-[11px] text-[#F4F3F0] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">घुमाएं</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setEditSettings((prev) => ({ ...prev, flipX: !prev.flipX }))
                }
                title="फ़्लिप करें"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-white/12 bg-[#141419] hover:bg-white/10 text-[11px] text-[#F4F3F0] cursor-pointer"
              >
                <FlipHorizontal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">फ़्लिप</span>
              </button>
              <button
                type="button"
                onClick={() => setEditSettings(DEFAULT_PHOTO_EDIT)}
                title="रीसेट करें"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-white/12 bg-[#141419] hover:bg-white/10 text-[11px] text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>रीसेट</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {onApplyEditedPhoto && (
                <button
                  type="button"
                  onClick={handleApplyEditedToMaya}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-[#F4F3F0] cursor-pointer whitespace-nowrap"
                >
                  {editAppliedNotice ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                      <span>माया पर लग गई!</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5" style={{ color: accentColor }} />
                      <span>माया पर लगाएं</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={handleDownloadEditedPhoto}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: accentColor, color: accentTextColor }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>PNG डाउनलोड</span>
              </button>
            </div>
          </div>

          {editError && (
            <div className="rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-1.5 text-xs text-[#FCA5A5]">
              {editError}
            </div>
          )}

          {/* Split Canvas Preview + Controls */}
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="md:col-span-7 rounded-lg border border-white/10 bg-[#090A0E] flex items-center justify-center overflow-hidden min-h-[175px] p-1">
              {editPhotoSrc || activeModelSrc ? (
                <canvas
                  ref={editCanvasRef}
                  aria-label={editPhotoTitle}
                  className="max-h-full max-w-full rounded object-contain"
                />
              ) : (
                <p className="text-xs text-[#A3A19B] px-4 text-center">
                  एडिट करने के लिए ऊपर “गैलरी से चुनें” दबाएं।
                </p>
              )}
            </div>

            <div className="md:col-span-5 rounded-lg border border-white/10 bg-[#141419] p-2.5 flex flex-col gap-2 overflow-y-auto">
              {/* Filter Presets */}
              <div className="flex flex-wrap gap-1">
                {PHOTO_PRESETS.map((preset) => {
                  const active = editSettings.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setEditSettings((prev) => ({
                          ...prev,
                          ...preset.patch,
                          presetId: preset.id,
                        }))
                      }
                      className={`px-2 py-1 rounded text-[11px] border cursor-pointer whitespace-nowrap ${
                        active
                          ? "border-white/35 bg-white/15 text-[#F4F3F0] font-semibold"
                          : "border-white/10 bg-[#0C0C0F] text-[#A3A19B] hover:text-[#F4F3F0]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Adjustments */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                <label className="space-y-0.5">
                  <div className="flex justify-between text-[#A3A19B]">
                    <span>ब्राइटनेस</span>
                    <span className="font-mono tabular-nums">{editSettings.brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={150}
                    value={editSettings.brightness}
                    onChange={(e) =>
                      setEditSettings((p) => ({ ...p, presetId: "custom", brightness: Number(e.target.value) }))
                    }
                    className="w-full accent-[#FF5A36] cursor-pointer"
                  />
                </label>

                <label className="space-y-0.5">
                  <div className="flex justify-between text-[#A3A19B]">
                    <span>कॉन्ट्रास्ट</span>
                    <span className="font-mono tabular-nums">{editSettings.contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={150}
                    value={editSettings.contrast}
                    onChange={(e) =>
                      setEditSettings((p) => ({ ...p, presetId: "custom", contrast: Number(e.target.value) }))
                    }
                    className="w-full accent-[#FF5A36] cursor-pointer"
                  />
                </label>

                <label className="space-y-0.5">
                  <div className="flex justify-between text-[#A3A19B]">
                    <span>रंग (सैचुरेशन)</span>
                    <span className="font-mono tabular-nums">{editSettings.saturation}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    value={editSettings.saturation}
                    onChange={(e) =>
                      setEditSettings((p) => ({ ...p, presetId: "custom", saturation: Number(e.target.value) }))
                    }
                    className="w-full accent-[#FF5A36] cursor-pointer"
                  />
                </label>

                <label className="space-y-0.5">
                  <div className="flex justify-between text-[#A3A19B]">
                    <span>गर्माहट (टोन)</span>
                    <span className="font-mono tabular-nums">{editSettings.warmth}</span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={editSettings.warmth}
                    onChange={(e) =>
                      setEditSettings((p) => ({ ...p, presetId: "custom", warmth: Number(e.target.value) }))
                    }
                    className="w-full accent-[#FF5A36] cursor-pointer"
                  />
                </label>

                <label className="space-y-0.5">
                  <div className="flex justify-between text-[#A3A19B]">
                    <span>सॉफ्ट ब्लर</span>
                    <span className="font-mono tabular-nums">{editSettings.blur.toFixed(1)}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.5}
                    value={editSettings.blur}
                    onChange={(e) =>
                      setEditSettings((p) => ({ ...p, presetId: "custom", blur: Number(e.target.value) }))
                    }
                    className="w-full accent-[#FF5A36] cursor-pointer"
                  />
                </label>

                <label className="space-y-0.5">
                  <div className="flex justify-between text-[#A3A19B]">
                    <span>विगनेट बॉर्डर</span>
                    <span className="font-mono tabular-nums">{editSettings.vignette}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={70}
                    value={editSettings.vignette}
                    onChange={(e) =>
                      setEditSettings((p) => ({ ...p, presetId: "custom", vignette: Number(e.target.value) }))
                    }
                    className="w-full accent-[#FF5A36] cursor-pointer"
                  />
                </label>
              </div>

              {/* Caption Overlay */}
              <div className="flex items-center gap-1.5 pt-1 border-t border-white/8">
                <input
                  type="text"
                  value={editSettings.overlayText}
                  onChange={(e) =>
                    setEditSettings((p) => ({ ...p, overlayText: e.target.value }))
                  }
                  placeholder="फ़ोटो पर टेक्स्ट / नाम लिखें..."
                  className="flex-1 min-w-0 rounded bg-[#0C0C0F] border border-white/12 px-2 py-1 text-[11px] text-[#F4F3F0] placeholder-[#7C7972] focus:outline-none focus:border-white/30"
                />
                <div className="flex items-center gap-1 shrink-0">
                  {OVERLAY_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setEditSettings((p) => ({ ...p, overlayColor: hex }))}
                      aria-label={`टेक्स्ट कलर ${hex}`}
                      className={`h-4 w-4 rounded-full border cursor-pointer ${
                        editSettings.overlayColor === hex
                          ? "border-white scale-110"
                          : "border-white/25"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Prompt Input & Quick Styles */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runGeneration({
                targetType: studioTab === "video" ? "video" : "image",
                targetPrompt: prompt,
                targetAspect: aspectRatio,
                targetStyle: style,
              });
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                studioTab === "video"
                  ? "AI वीडियो आइडिया लिखें (जैसे: बारिश में नियॉन शहर)..."
                  : "AI इमेज आइडिया लिखें (जैसे: चांदनी में ताजमहल)..."
              }
              className="flex-1 min-w-0 rounded-lg bg-[#141419] border border-white/12 px-3 py-2 text-xs text-[#F4F3F0] placeholder-[#7C7972] focus:outline-none focus:border-white/30"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: accentColor, color: accentTextColor }}
              >
                {isGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>
                  {isGenerating
                    ? "बन रहा है..."
                    : studioTab === "video"
                    ? "फ़्री वीडियो बनाएं"
                    : "फ़्री इमेज बनाएं"}
                </span>
              </button>

              {isGenerating && (
                <button
                  type="button"
                  onClick={handleCancel}
                  aria-label="रद्द करें"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-white/12 bg-white/5 text-[#A3A19B] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </form>

          {/* Style & Quick Ideas Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {STYLE_OPTIONS.map((opt) => {
              const active = style === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStyle(opt.id)}
                  className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer transition-colors ${
                    active
                      ? "border-white/35 bg-white/12 text-[#F4F3F0] font-medium"
                      : "border-white/8 bg-[#141419] text-[#A3A19B] hover:text-[#F4F3F0]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <span className="text-[10px] text-[#66635C] mx-0.5">·</span>
            {QUICK_IDEAS.slice(0, 3).map((idea) => (
              <button
                key={idea}
                type="button"
                onClick={() => setPrompt(idea)}
                className="px-2 py-0.5 rounded text-[11px] bg-[#141419] border border-white/8 text-[#A3A19B] hover:text-[#F4F3F0] truncate max-w-[160px] cursor-pointer"
              >
                {idea}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-1.5 text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}

          {/* Main Preview Canvas / Result Viewer */}
          <div className="relative flex-1 min-h-[165px] rounded-lg border border-white/10 bg-[#090A0E] overflow-hidden flex items-center justify-center">
            {isGenerating ? (
              <div className="relative h-full w-full flex flex-col items-center justify-center p-4 gap-3">
                <canvas
                  ref={previewCanvasRef}
                  className={`max-h-full max-w-full rounded object-contain ${
                    studioTab === "video" ? "block" : "hidden"
                  }`}
                />
                <div className="flex flex-col items-center gap-2 text-center bg-[#0C0C0F]/80 px-4 py-2.5 rounded-lg border border-white/10">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#F4F3F0]">
                    <Loader2 className="h-4 w-4 animate-spin" style={{ color: accentColor }} />
                    <span>{statusLabel || "तैयार हो रहा है..."}</span>
                    <span className="font-mono text-[11px] text-[#A3A19B]">
                      {progressPct}%
                    </span>
                  </div>
                  <div className="w-48 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full transition-all duration-200"
                      style={{ width: `${progressPct}%`, backgroundColor: accentColor }}
                    />
                  </div>
                </div>
              </div>
            ) : activeItem ? (
              <div className="relative h-full w-full flex items-center justify-center bg-black/50">
                {activeItem.mediaType === "image" && activeItem.imageDataUrl ? (
                  <img
                    src={activeItem.imageDataUrl}
                    alt={activeItem.title}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : activeItem.mediaType === "video" &&
                  activeItem.videoUrl &&
                  !activeItem.isInteractiveFallback &&
                  videoElementFailedId !== activeItem.id ? (
                  <video
                    key={activeItem.id}
                    src={activeItem.videoUrl}
                    poster={activeItem.thumbnailDataUrl}
                    controls
                    autoPlay
                    loop
                    playsInline
                    onError={() => setVideoElementFailedId(activeItem.id)}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : activeItem.mediaType === "video" &&
                  activeItem.scenes &&
                  activeItem.scenes.length > 0 ? (
                  <InteractiveSceneVideoPlayer
                    scenes={activeItem.scenes}
                    aspectRatio={activeItem.aspectRatio}
                  />
                ) : null}

                {/* Result Overlay Action Bar */}
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none">
                  <div className="pointer-events-auto max-w-[55%] rounded-md bg-[#0C0C0F]/85 border border-white/12 px-2.5 py-1">
                    <div className="text-[11px] font-semibold text-[#F4F3F0] truncate">
                      {activeItem.title}
                    </div>
                    <div className="text-[10px] text-[#A3A19B] truncate">
                      {activeItem.caption}
                    </div>
                  </div>

                  <div className="pointer-events-auto flex items-center gap-1.5">
                    {activeItem.mediaType === "image" && activeItem.imageDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          openPhotoInEditor(activeItem.imageDataUrl!, activeItem.title)
                        }
                        title="फ़ोटो एडिट करें"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#141419]/90 border border-white/15 text-[11px] font-medium text-[#F4F3F0] hover:bg-white/15 cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" style={{ color: accentColor }} />
                        <span>एडिट</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void runGeneration({
                          targetType: activeItem.mediaType,
                          targetPrompt: activeItem.prompt,
                          targetAspect: activeItem.aspectRatio,
                          targetStyle: style,
                        })
                      }
                      title="दोबारा बनाएं"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#141419]/90 border border-white/15 text-[11px] font-medium text-[#F4F3F0] hover:bg-white/15 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span className="hidden sm:inline">दोबारा</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(activeItem)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer shadow"
                      style={{ backgroundColor: accentColor, color: accentTextColor }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>डाउनलोड</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-center px-6">
                <div className="flex items-center gap-2 text-[#A3A19B]">
                  <ImageIcon className="h-5 w-5" style={{ color: accentColor }} />
                  <Film className="h-5 w-5" style={{ color: accentColor }} />
                </div>
                <p className="text-xs font-medium text-[#F4F3F0]">
                  माया फ़्री AI इमेज, वीडियो और फोटो एडिट स्टूडियो तैयार है
                </p>
                <p className="text-[11px] text-[#A3A19B] max-w-sm">
                  ऊपर कोई आइडिया लिखें या “फोटो एडिट” टैब से अपनी फ़ोटो को फ़िल्टर और एडिट करें।
                </p>
              </div>
            )}
          </div>

          {/* Session Creations Thumbnails */}
          {history.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {history.map((item) => {
                const thumb = item.imageDataUrl || item.thumbnailDataUrl;
                const active = item.id === activeItem?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`relative h-10 w-14 rounded overflow-hidden border shrink-0 cursor-pointer ${
                      active ? "border-white" : "border-white/15 opacity-75 hover:opacity-100"
                    }`}
                  >
                    {thumb && (
                      <img
                        src={thumb}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute bottom-0.5 right-0.5 rounded bg-black/75 px-1 text-[9px] font-mono text-white">
                      {item.mediaType === "video" ? "VID" : "IMG"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
