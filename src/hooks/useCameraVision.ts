import { useCallback, useEffect, useRef, useState } from "react";

export type CameraFacingMode = "user" | "environment";

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
}

export interface CameraPresenceState {
  /** Normalized horizontal position of the user (-1 left .. +1 right) */
  x: number;
  /** Normalized vertical position of the user (-1 down .. +1 up) */
  y: number;
  /** Live motion/proximity activity level (0 .. 1) */
  intensity: number;
  /** True when the user's presence or movement is sensed in frame */
  detected: boolean;
}

const IDLE_PRESENCE: CameraPresenceState = {
  x: 0,
  y: 0,
  intensity: 0,
  detected: false,
};

interface UseCameraVisionOptions {
  selectedCameraId?: string;
  onChangeSelectedCameraId?: (id: string) => void;
  isLiveReady: boolean;
  onSendVideoFrame: (base64Jpeg: string) => void;
}

export function useCameraVision({
  selectedCameraId = "default",
  onChangeSelectedCameraId,
  isLiveReady,
  onSendVideoFrame,
}: UseCameraVisionOptions) {
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>("user");
  const [cameraDevices, setCameraDevices] = useState<CameraDeviceInfo[]>([]);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraPermission, setCameraPermission] = useState<
    "granted" | "prompt" | "denied" | "unknown"
  >("unknown");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [presence, setPresence] = useState<CameraPresenceState>(IDLE_PRESENCE);

  const streamRef = useRef<MediaStream | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const senseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevLumaRef = useRef<Uint8Array | null>(null);
  const lastMotionAtRef = useRef<number>(0);
  const smoothedPresenceRef = useRef<CameraPresenceState>({ ...IDLE_PRESENCE });
  const onSendVideoFrameRef = useRef(onSendVideoFrame);
  onSendVideoFrameRef.current = onSendVideoFrame;

  const refreshCameraDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      let idx = 1;
      const cams: CameraDeviceInfo[] = [];
      for (const dev of devices) {
        if (dev.kind === "videoinput") {
          cams.push({
            deviceId: dev.deviceId,
            label: dev.label || `कैमरा ${idx++}`,
          });
        }
      }
      setCameraDevices(cams);
    } catch {
      // Ignore enumerateDevices errors
    }
  }, []);

  useEffect(() => {
    void refreshCameraDevices();
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "camera" as PermissionName })
        .then((res) => {
          setCameraPermission(res.state);
          res.onchange = () => setCameraPermission(res.state);
        })
        .catch(() => {
          setCameraPermission("unknown");
        });
    }
  }, [refreshCameraDevices]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
    }
    prevLumaRef.current = null;
    smoothedPresenceRef.current = { ...IDLE_PRESENCE };
    setPresence(IDLE_PRESENCE);
    setStream(null);
    setIsCameraOn(false);
  }, []);

  const attachVideoElement = useCallback(
    (node: HTMLVideoElement | null) => {
      videoElRef.current = node;
      if (node && streamRef.current) {
        if (node.srcObject !== streamRef.current) {
          node.srcObject = streamRef.current;
        }
        void node.play().catch(() => {});
      }
    },
    []
  );

  const startCamera = useCallback(
    async (overrideFacing?: CameraFacingMode, overrideDeviceId?: string) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("इस ब्राउज़र में कैमरा सपोर्ट उपलब्ध नहीं है।");
        return false;
      }

      setCameraError(null);
      const activeFacing = overrideFacing ?? facingMode;
      const targetDeviceId = overrideDeviceId ?? selectedCameraId;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      try {
        const videoConstraints: MediaTrackConstraints =
          targetDeviceId && targetDeviceId !== "default" && !overrideFacing
            ? {
                deviceId: { exact: targetDeviceId },
                width: { ideal: 960 },
                height: { ideal: 720 },
              }
            : {
                facingMode: { ideal: activeFacing },
                width: { ideal: 960 },
                height: { ideal: 720 },
              };

        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        streamRef.current = mediaStream;
        setStream(mediaStream);
        setIsCameraOn(true);
        setCameraPermission("granted");

        if (videoElRef.current) {
          videoElRef.current.srcObject = mediaStream;
          void videoElRef.current.play().catch(() => {});
        }

        void refreshCameraDevices();
        return true;
      } catch (err) {
        setIsCameraOn(false);
        setStream(null);
        if (err instanceof Error && err.name === "NotAllowedError") {
          setCameraPermission("denied");
          setCameraError(
            "कैमरा अनुमति बंद है। ब्राउज़र या ऐप सेटिंग में कैमरा (Camera) की अनुमति दें ताकि माही आपको और आपके आसपास देख सके।"
          );
        } else if (err instanceof Error && err.name === "NotFoundError") {
          setCameraError("डिवाइस पर कोई चालू कैमरा नहीं मिला।");
        } else {
          setCameraError(
            "कैमरा शुरू नहीं हो सका — हो सकता है कोई दूसरा ऐप कैमरा इस्तेमाल कर रहा हो।"
          );
        }
        return false;
      }
    },
    [facingMode, refreshCameraDevices, selectedCameraId]
  );

  const toggleCamera = useCallback(async () => {
    if (isCameraOn) {
      stopCamera();
      return false;
    }
    return startCamera();
  }, [isCameraOn, startCamera, stopCamera]);

  const switchFacingMode = useCallback(async () => {
    const nextFacing: CameraFacingMode =
      facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    if (onChangeSelectedCameraId && selectedCameraId !== "default") {
      onChangeSelectedCameraId("default");
    }
    if (isCameraOn) {
      await startCamera(nextFacing, "default");
    }
  }, [facingMode, isCameraOn, onChangeSelectedCameraId, selectedCameraId, startCamera]);

  const captureSnapshotBase64 = useCallback((): string | null => {
    const video = videoElRef.current;
    if (!video || !streamRef.current) return null;
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    const maxWidth = 640;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const width = Math.max(160, Math.round(video.videoWidth * scale));
    const height = Math.max(120, Math.round(video.videoHeight * scale));

    let canvas = canvasRef.current;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvasRef.current = canvas;
    }
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    const commaIdx = dataUrl.indexOf(",");
    return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : null;
  }, []);

  // Lightweight 48x36 visual presence & motion centroid tracking while camera is active
  // so Mahi's 3D eyes naturally look toward the user and feel movement/closeness.
  useEffect(() => {
    if (!isCameraOn) {
      prevLumaRef.current = null;
      smoothedPresenceRef.current = { ...IDLE_PRESENCE };
      setPresence(IDLE_PRESENCE);
      return;
    }

    const SAMPLE_W = 48;
    const SAMPLE_H = 36;
    const TOTAL = SAMPLE_W * SAMPLE_H;

    let canvas = senseCanvasRef.current;
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.width = SAMPLE_W;
      canvas.height = SAMPLE_H;
      senseCanvasRef.current = canvas;
    }
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    if (!prevLumaRef.current || prevLumaRef.current.length !== TOTAL) {
      prevLumaRef.current = new Uint8Array(TOTAL);
    }
    let hasBaseline = false;

    const samplePresence = () => {
      const video = videoElRef.current;
      if (!video || !streamRef.current) return;
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        return;
      }

      ctx.drawImage(video, 0, 0, SAMPLE_W, SAMPLE_H);
      const imgData = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
      const prev = prevLumaRef.current!;

      let motionSumX = 0;
      let motionSumY = 0;
      let motionWeight = 0;
      let lumaSum = 0;
      let changedPixels = 0;

      for (let py = 0; py < SAMPLE_H; py++) {
        for (let px = 0; px < SAMPLE_W; px++) {
          const i = py * SAMPLE_W + px;
          const idx4 = i * 4;
          const luma =
            (imgData[idx4] * 77 + imgData[idx4 + 1] * 150 + imgData[idx4 + 2] * 29) >> 8;
          lumaSum += luma;

          if (hasBaseline) {
            const diff = Math.abs(luma - prev[i]);
            if (diff > 16) {
              changedPixels++;
              const w = diff - 16;
              motionSumX += px * w;
              motionSumY += py * w;
              motionWeight += w;
            }
          }
          prev[i] = luma;
        }
      }

      if (!hasBaseline) {
        hasBaseline = true;
        // Camera is actively seeing a lit scene; mark soft initial presence
        const avgLuma = lumaSum / TOTAL;
        if (avgLuma > 18) {
          lastMotionAtRef.current = Date.now();
          smoothedPresenceRef.current = {
            x: 0,
            y: 0.08,
            intensity: 0.25,
            detected: true,
          };
          setPresence(smoothedPresenceRef.current);
        }
        return;
      }

      const avgLuma = lumaSum / TOTAL;
      const now = Date.now();
      const prevState = smoothedPresenceRef.current;

      if (motionWeight > 120 && changedPixels >= 4) {
        lastMotionAtRef.current = now;
        const normX = (motionSumX / motionWeight / (SAMPLE_W - 1)) * 2 - 1;
        const normY = 1 - (motionSumY / motionWeight / (SAMPLE_H - 1)) * 2;
        const targetX = Math.max(-1, Math.min(1, facingMode === "user" ? -normX : normX));
        const targetY = Math.max(-1, Math.min(1, normY));
        const targetIntensity = Math.min(1, Math.max(0.18, changedPixels / (TOTAL * 0.28)));

        const next: CameraPresenceState = {
          x: prevState.x + (targetX - prevState.x) * 0.42,
          y: prevState.y + (targetY - prevState.y) * 0.42,
          intensity: prevState.intensity + (targetIntensity - prevState.intensity) * 0.38,
          detected: true,
        };
        smoothedPresenceRef.current = next;
        setPresence(next);
      } else {
        const msSinceMotion = now - lastMotionAtRef.current;
        const stillInLitRoom = avgLuma > 22;
        const detected = msSinceMotion < 6000 || stillInLitRoom;
        const next: CameraPresenceState = {
          x: prevState.x * 0.88,
          y: prevState.y * 0.88,
          intensity: Math.max(stillInLitRoom ? 0.14 : 0, prevState.intensity * 0.82),
          detected,
        };
        smoothedPresenceRef.current = next;
        setPresence(next);
      }
    };

    const timer = window.setInterval(samplePresence, 260);
    return () => {
      window.clearInterval(timer);
    };
  }, [facingMode, isCameraOn]);

  // Stream live JPEG frames at 1 FPS when camera is active and Gemini Live session is ready
  useEffect(() => {
    if (!isCameraOn || !isLiveReady) return;

    const sendFrameNow = () => {
      const frame = captureSnapshotBase64();
      if (frame) {
        onSendVideoFrameRef.current(frame);
      }
    };

    const initialTimer = window.setTimeout(sendFrameNow, 250);
    const interval = window.setInterval(sendFrameNow, 1000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [captureSnapshotBase64, isCameraOn, isLiveReady]);

  // Clean up camera tracks on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  return {
    isCameraOn,
    facingMode,
    cameraDevices,
    cameraError,
    cameraPermission,
    stream,
    presence,
    attachVideoElement,
    startCamera,
    stopCamera,
    toggleCamera,
    switchFacingMode,
    captureSnapshotBase64,
    refreshCameraDevices,
    clearCameraError: () => setCameraError(null),
  };
}
