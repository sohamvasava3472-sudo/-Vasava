export type FreeMediaAspectRatio = "1:1" | "16:9" | "9:16";
export type FreeCameraMotion = "zoom-in" | "zoom-out" | "pan-left" | "pan-right";
export type FreeParticleEffect =
  | "sparkles"
  | "rain"
  | "embers"
  | "snow"
  | "petals"
  | "stars";
export type FreeMusicMood = "dreamy" | "cinematic" | "upbeat" | "lofi";

export interface GeneratedVideoScenePayload {
  title: string;
  caption: string;
  durationSec: number;
  cameraMotion: FreeCameraMotion;
  particleEffect: FreeParticleEffect;
  accentHex: string;
  svgMarkup: string;
}

export function getDimensionsForAspect(
  aspectRatio: FreeMediaAspectRatio,
  target: "image" | "video"
): { width: number; height: number } {
  if (target === "image") {
    if (aspectRatio === "16:9") return { width: 1280, height: 720 };
    if (aspectRatio === "9:16") return { width: 720, height: 1280 };
    return { width: 1024, height: 1024 };
  }
  if (aspectRatio === "16:9") return { width: 960, height: 540 };
  if (aspectRatio === "9:16") return { width: 540, height: 960 };
  return { width: 720, height: 720 };
}

function buildFallbackSvg(
  width = 960,
  height = 540,
  accentHex = "#FF5A36"
): string {
  const cx = Math.round(width * 0.5);
  const cy = Math.round(height * 0.44);
  const r = Math.round(Math.min(width, height) * 0.24);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="fbBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#14182b"/><stop offset="52%" stop-color="#2c1d3d"/><stop offset="100%" stop-color="${accentHex}"/></linearGradient><radialGradient id="fbGlow" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="#ffd4a8" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffd4a8" stop-opacity="0"/></radialGradient></defs><rect width="${width}" height="${height}" fill="url(#fbBg)"/><circle cx="${cx}" cy="${cy}" r="${Math.round(r * 1.6)}" fill="url(#fbGlow)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffd4a8" opacity="0.28"/><path d="M0 ${Math.round(height * 0.72)} Q ${Math.round(width * 0.35)} ${Math.round(height * 0.6)} ${width} ${Math.round(height * 0.75)} L ${width} ${height} L 0 ${height} Z" fill="#0d0f1a" opacity="0.72"/></svg>`;
}

export function sanitizeClientSvg(
  svgMarkup: string,
  width = 960,
  height = 540,
  accentHex = "#FF5A36"
): string {
  const escaped = (svgMarkup || "")
    .trim()
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<image\b[^>]*>(?:<\/image>)?/gi, "")
    .replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, "&amp;");

  const match = escaped.match(/<svg[\s\S]*?<\/svg>/i);
  const candidate = match ? match[0] : "";
  if (!candidate) {
    return buildFallbackSvg(width, height, accentHex);
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(candidate, "image/svg+xml");
    if (doc.querySelector("parsererror")) {
      return buildFallbackSvg(width, height, accentHex);
    }
    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== "svg") {
      return buildFallbackSvg(width, height, accentHex);
    }
    if (!root.getAttribute("xmlns")) {
      root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    }
    return new XMLSerializer().serializeToString(root);
  } catch {
    return buildFallbackSvg(width, height, accentHex);
  }
}

function loadSvgBlobUrl(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("SVG render failed"));
    };
    img.src = url;
  });
}

export async function loadSvgImage(
  svgMarkup: string,
  width = 960,
  height = 540,
  accentHex = "#FF5A36"
): Promise<HTMLImageElement> {
  const safeSvg = sanitizeClientSvg(svgMarkup, width, height, accentHex);
  try {
    return await loadSvgBlobUrl(safeSvg);
  } catch {
    const fallback = buildFallbackSvg(width, height, accentHex);
    return await loadSvgBlobUrl(fallback);
  }
}

export async function renderSvgToPngDataUrl(
  svgMarkup: string,
  aspectRatio: FreeMediaAspectRatio
): Promise<string> {
  const { width, height } = getDimensionsForAspect(aspectRatio, "image");
  const img = await loadSvgImage(svgMarkup, width, height);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("कैनवास उपलब्ध नहीं है।");
  }

  ctx.fillStyle = "#090a0f";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const vignette = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    Math.min(width, height) * 0.35,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(6,7,12,0.28)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  return canvas.toDataURL("image/png");
}

export interface StudioParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

export function createParticles(
  count: number,
  width: number,
  height: number
): StudioParticle[] {
  const list: StudioParticle[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.9,
      vy: 0.6 + Math.random() * 1.4,
      size: 1.5 + Math.random() * 3.5,
      alpha: 0.3 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return list;
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: StudioParticle[],
  effect: FreeParticleEffect,
  accentHex: string,
  width: number,
  height: number,
  tSec: number,
  dt: number
) {
  ctx.save();
  for (const p of particles) {
    if (effect === "rain") {
      p.x -= 60 * dt;
      p.y += 420 * p.vy * dt;
      if (p.y > height + 20) {
        p.y = -20;
        p.x = Math.random() * (width + 120);
      }
      ctx.strokeStyle = `rgba(186, 230, 253, ${p.alpha * 0.45})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 4, p.y + 18);
      ctx.stroke();
    } else if (effect === "embers") {
      p.x += Math.sin(tSec * 2 + p.phase) * 28 * dt;
      p.y -= 75 * p.vy * dt;
      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      ctx.fillStyle = `rgba(251, 146, 60, ${p.alpha * 0.78})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else if (effect === "snow") {
      p.x += Math.sin(tSec * 1.4 + p.phase) * 22 * dt;
      p.y += 52 * p.vy * dt;
      if (p.y > height + 10) {
        p.y = -10;
        p.x = Math.random() * width;
      }
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.7})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (effect === "petals") {
      p.x += (24 + Math.sin(tSec * 1.8 + p.phase) * 30) * dt;
      p.y += 58 * p.vy * dt;
      if (p.y > height + 12) {
        p.y = -12;
        p.x = Math.random() * width;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(tSec * 1.5 + p.phase);
      ctx.fillStyle = `rgba(251, 113, 133, ${p.alpha * 0.78})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (effect === "stars") {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(tSec * 2.2 + p.phase));
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * twinkle * 0.8})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y * 0.75, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      p.x += p.vx * 24 * dt;
      p.y -= 28 * p.vy * dt;
      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(tSec * 3.1 + p.phase));
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = p.alpha * pulse * 0.68;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawSceneFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  motion: FreeCameraMotion,
  progress: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const eased = progress * progress * (3 - 2 * progress);

  let zoom = 1.06;
  let offsetX = 0;
  let offsetY = 0;

  if (motion === "zoom-in") {
    zoom = 1.02 + eased * 0.14;
  } else if (motion === "zoom-out") {
    zoom = 1.16 - eased * 0.12;
  } else if (motion === "pan-left") {
    zoom = 1.12;
    offsetX = (0.5 - eased) * width * 0.08;
  } else {
    zoom = 1.12;
    offsetX = (eased - 0.5) * width * 0.08;
  }
  offsetY = Math.sin(eased * Math.PI) * -height * 0.015;

  const drawW = width * zoom;
  const drawH = height * zoom;
  const x = (width - drawW) / 2 + offsetX;
  const y = (height - drawH) / 2 + offsetY;
  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

export function drawSceneOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  caption: string,
  accentHex: string
) {
  const grad = ctx.createLinearGradient(0, height * 0.68, 0, height);
  grad.addColorStop(0, "rgba(8, 9, 14, 0)");
  grad.addColorStop(1, "rgba(8, 9, 14, 0.84)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, height * 0.68, width, height * 0.32);

  if (caption.trim()) {
    ctx.save();
    const fontSize = Math.max(18, Math.round(Math.min(width, height) * 0.036));
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#F4F3F0";
    ctx.fillText(
      caption.trim().slice(0, 68),
      width / 2,
      height - fontSize * 1.15,
      width - 48
    );

    ctx.fillStyle = accentHex;
    ctx.fillRect(width * 0.42, height - fontSize * 0.72, width * 0.16, 3);
    ctx.restore();
  }
}

function pickSupportedRecorderMimeType(hasAudio: boolean): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = hasAudio
    ? [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
        "video/mp4",
      ]
    : [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
        "video/mp4",
      ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Ignore
    }
  }
  return "";
}

async function buildAmbientTrack(
  mood: FreeMusicMood,
  durationSec: number
): Promise<{ stream: MediaStream | null; cleanup: () => void }> {
  try {
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return { stream: null, cleanup: () => {} };
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      try {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 250)),
        ]);
      } catch {
        // Ignore resume rejection
      }
    }

    if (ctx.state !== "running") {
      void ctx.close().catch(() => {});
      return { stream: null, cleanup: () => {} };
    }

    const dest = ctx.createMediaStreamDestination();
    const master = ctx.createGain();
    master.gain.value = 0.001;
    master.connect(dest);

    const now = ctx.currentTime;
    master.gain.linearRampToValueAtTime(0.14, now + 0.6);
    master.gain.setValueAtTime(0.14, Math.max(now + 0.7, now + durationSec - 0.9));
    master.gain.linearRampToValueAtTime(0.0001, now + durationSec);

    const chord =
      mood === "upbeat"
        ? [261.63, 329.63, 392.0, 523.25]
        : mood === "cinematic"
        ? [146.83, 220.0, 261.63, 349.23]
        : mood === "lofi"
        ? [196.0, 246.94, 293.66, 369.99]
        : [220.0, 277.18, 329.63, 440.0];

    const oscs: OscillatorNode[] = [];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now);
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.42 : 0.2;
      osc.connect(voiceGain);
      voiceGain.connect(master);
      osc.start(now);
      osc.stop(now + durationSec + 0.08);
      oscs.push(osc);
    });

    return {
      stream: dest.stream,
      cleanup: () => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // Ignore
          }
        });
        void ctx.close().catch(() => {});
      },
    };
  } catch {
    return { stream: null, cleanup: () => {} };
  }
}

export interface RenderedAiVideoResult {
  videoUrl: string;
  mimeType: string;
  durationSec: number;
  thumbnailDataUrl: string;
  isInteractiveFallback?: boolean;
  scenes?: GeneratedVideoScenePayload[];
}

export async function renderAiVideoBlobUrl(options: {
  scenes: GeneratedVideoScenePayload[];
  aspectRatio: FreeMediaAspectRatio;
  musicMood: FreeMusicMood;
  previewCanvas?: HTMLCanvasElement | null;
  onProgress?: (pct: number) => void;
  signal?: AbortSignal;
}): Promise<RenderedAiVideoResult> {
  const { scenes, aspectRatio, musicMood, previewCanvas, onProgress, signal } = options;
  if (!scenes.length) {
    throw new Error("वीडियो बनाने के लिए कोई सीन उपलब्ध नहीं है।");
  }

  const { width, height } = getDimensionsForAspect(aspectRatio, "video");
  const images = await Promise.all(
    scenes.map((s) => loadSvgImage(s.svgMarkup, width, height, s.accentHex || "#FF5A36"))
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("वीडियो कैनवास तैयार नहीं हो सका।");
  }

  drawSceneFrame(ctx, images[0], width, height, scenes[0].cameraMotion, 0.25, 1);
  drawSceneOverlay(ctx, width, height, scenes[0].caption, scenes[0].accentHex);
  const thumbnailDataUrl = canvas.toDataURL("image/png");

  const sceneDurations = scenes.map((s) =>
    Math.max(1.6, Math.min(3.5, s.durationSec || 2.2))
  );
  const totalDurationSec = sceneDurations.reduce((a, b) => a + b, 0);

  const canCapture =
    typeof MediaRecorder !== "undefined" &&
    typeof canvas.captureStream === "function";

  if (!canCapture) {
    onProgress?.(100);
    return {
      videoUrl: "",
      mimeType: "canvas/interactive",
      durationSec: totalDurationSec,
      thumbnailDataUrl,
      isInteractiveFallback: true,
      scenes,
    };
  }

  const sceneStarts: number[] = [];
  let acc = 0;
  for (const d of sceneDurations) {
    sceneStarts.push(acc);
    acc += d;
  }

  const canvasStream = canvas.captureStream(30);
  const audio = await buildAmbientTrack(musicMood, totalDurationSec);
  const audioTracks = audio.stream ? audio.stream.getAudioTracks() : [];

  const combinedStream = new MediaStream();
  canvasStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));
  audioTracks.forEach((t) => combinedStream.addTrack(t));

  let recorder: MediaRecorder | null = null;
  let chosenMime = pickSupportedRecorderMimeType(audioTracks.length > 0);
  try {
    recorder = chosenMime
      ? new MediaRecorder(combinedStream, {
          mimeType: chosenMime,
          videoBitsPerSecond: 2_200_000,
        })
      : new MediaRecorder(combinedStream);
  } catch {
    // Fallback: try video-only without custom codec options
    audio.cleanup();
    const videoOnlyStream = new MediaStream();
    canvasStream.getVideoTracks().forEach((t) => videoOnlyStream.addTrack(t));
    chosenMime = pickSupportedRecorderMimeType(false);
    try {
      recorder = chosenMime
        ? new MediaRecorder(videoOnlyStream, { mimeType: chosenMime })
        : new MediaRecorder(videoOnlyStream);
    } catch {
      canvasStream.getTracks().forEach((t) => t.stop());
      onProgress?.(100);
      return {
        videoUrl: "",
        mimeType: "canvas/interactive",
        durationSec: totalDurationSec,
        thumbnailDataUrl,
        isInteractiveFallback: true,
        scenes,
      };
    }
  }

  const chunks: Blob[] = [];
  const particles = createParticles(44, width, height);

  return new Promise<RenderedAiVideoResult>((resolve, reject) => {
    let timerId = 0;
    let stopGuardTimerId = 0;
    let settled = false;
    let lastProgressReportMs = 0;

    const finishCleanup = () => {
      window.clearInterval(timerId);
      window.clearTimeout(stopGuardTimerId);
      canvasStream.getTracks().forEach((t) => t.stop());
      audio.cleanup();
    };

    const resolveInteractiveFallback = () => {
      if (settled) return;
      settled = true;
      finishCleanup();
      onProgress?.(100);
      resolve({
        videoUrl: "",
        mimeType: "canvas/interactive",
        durationSec: totalDurationSec,
        thumbnailDataUrl,
        isInteractiveFallback: true,
        scenes,
      });
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      finishCleanup();
      try {
        if (recorder && recorder.state !== "inactive") recorder.stop();
      } catch {
        // Ignore
      }
      reject(new Error("वीडियो रेंडरिंग रद्द कर दी गई।"));
    };

    if (signal?.aborted) {
      handleAbort();
      return;
    }
    signal?.addEventListener("abort", handleAbort, { once: true });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    recorder.onerror = () => {
      resolveInteractiveFallback();
    };

    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      finishCleanup();
      const finalType = recorder?.mimeType || chosenMime || "video/webm";
      const blob = new Blob(chunks, { type: finalType });
      if (blob.size === 0) {
        onProgress?.(100);
        resolve({
          videoUrl: "",
          mimeType: "canvas/interactive",
          durationSec: totalDurationSec,
          thumbnailDataUrl,
          isInteractiveFallback: true,
          scenes,
        });
        return;
      }
      const videoUrl = URL.createObjectURL(blob);
      onProgress?.(100);
      resolve({
        videoUrl,
        mimeType: finalType,
        durationSec: totalDurationSec,
        thumbnailDataUrl,
        scenes,
      });
    };

    const fps = 30;
    const frameMs = 1000 / fps;
    const dt = 1 / fps;
    let elapsed = 0;
    const transitionSec = 0.4;

    try {
      recorder.start(250);
    } catch {
      resolveInteractiveFallback();
      return;
    }

    timerId = window.setInterval(() => {
      if (settled) return;
      let idx = 0;
      for (let i = 0; i < sceneStarts.length; i++) {
        if (elapsed >= sceneStarts[i]) idx = i;
      }
      const scene = scenes[idx];
      const sceneDur = sceneDurations[idx];
      const localT = Math.min(sceneDur, Math.max(0, elapsed - sceneStarts[idx]));
      const progress = Math.min(1, localT / sceneDur);

      ctx.fillStyle = "#08090e";
      ctx.fillRect(0, 0, width, height);

      if (idx > 0 && localT < transitionSec) {
        const prev = scenes[idx - 1];
        const blend = localT / transitionSec;
        drawSceneFrame(
          ctx,
          images[idx - 1],
          width,
          height,
          prev.cameraMotion,
          1,
          1 - blend
        );
        drawSceneFrame(
          ctx,
          images[idx],
          width,
          height,
          scene.cameraMotion,
          progress,
          blend
        );
      } else {
        drawSceneFrame(
          ctx,
          images[idx],
          width,
          height,
          scene.cameraMotion,
          progress,
          1
        );
      }

      drawParticles(
        ctx,
        particles,
        scene.particleEffect,
        scene.accentHex || "#FF5A36",
        width,
        height,
        elapsed,
        dt
      );
      drawSceneOverlay(
        ctx,
        width,
        height,
        scene.caption,
        scene.accentHex || "#FF5A36"
      );

      if (previewCanvas) {
        const pCtx = previewCanvas.getContext("2d");
        if (pCtx) {
          if (previewCanvas.width !== width) previewCanvas.width = width;
          if (previewCanvas.height !== height) previewCanvas.height = height;
          pCtx.drawImage(canvas, 0, 0, width, height);
        }
      }

      const nowMs = performance.now();
      if (nowMs - lastProgressReportMs >= 150) {
        lastProgressReportMs = nowMs;
        onProgress?.(Math.min(98, Math.round((elapsed / totalDurationSec) * 98)));
      }
      elapsed += dt;

      if (elapsed >= totalDurationSec) {
        window.clearInterval(timerId);
        onProgress?.(99);
        try {
          if (recorder && recorder.state !== "inactive") {
            recorder.stop();
          } else {
            resolveInteractiveFallback();
          }
        } catch {
          resolveInteractiveFallback();
        }
        stopGuardTimerId = window.setTimeout(() => {
          resolveInteractiveFallback();
        }, 1600);
      }
    }, frameMs);
  });
}
