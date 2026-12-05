import { useEffect, useRef, type RefObject } from "react";
import type { SessionPhase } from "../hooks/useMahiLiveSession";

interface AcousticStageCanvasProps {
  phase: SessionPhase;
  isMuted: boolean;
  isTestingMic: boolean;
  inputAnalyserRef: RefObject<AnalyserNode | null>;
  outputAnalyserRef: RefObject<AnalyserNode | null>;
}

export function AcousticStageCanvas({
  phase,
  isMuted,
  isTestingMic,
  inputAnalyserRef,
  outputAnalyserRef,
}: AcousticStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const inputTimeData = new Uint8Array(new ArrayBuffer(256));
    const outputTimeData = new Uint8Array(new ArrayBuffer(256));
    let rafId = 0;
    let tick = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      const cx = width / 2;
      const cy = height / 2;
      const baseRadius = Math.min(width, height) * 0.31;

      ctx.clearRect(0, 0, width, height);
      tick += prefersReducedMotion ? 0.005 : 0.025;

      let inputEnergy = 0;
      if (inputAnalyserRef.current && !isMuted) {
        inputAnalyserRef.current.getByteTimeDomainData(inputTimeData);
        let sum = 0;
        for (let i = 0; i < inputTimeData.length; i++) {
          const v = (inputTimeData[i] - 128) / 128;
          sum += v * v;
        }
        inputEnergy = Math.min(1, Math.sqrt(sum / inputTimeData.length) * 3.8);
      }

      let outputEnergy = 0;
      if (outputAnalyserRef.current) {
        outputAnalyserRef.current.getByteTimeDomainData(outputTimeData);
        let sum = 0;
        for (let i = 0; i < outputTimeData.length; i++) {
          const v = (outputTimeData[i] - 128) / 128;
          sum += v * v;
        }
        outputEnergy = Math.min(1, Math.sqrt(sum / outputTimeData.length) * 3.8);
      }

      const isMahiSpeaking = phase === "speaking" || outputEnergy > 0.03;
      const isUserLive =
        phase === "listening" || phase === "speaking" || isTestingMic;

      // Subtle precision studio calibration rings
      const guideRadii = [baseRadius * 0.78, baseRadius * 1.15, baseRadius * 1.46];
      guideRadii.forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle =
          idx === 1
            ? "rgba(255, 255, 255, 0.08)"
            : "rgba(255, 255, 255, 0.04)";
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Outer harmonic ring driven by Mahi output audio (or calm idle breath)
      const spokes = 72;
      const activeSamples = isMahiSpeaking ? outputTimeData : inputTimeData;
      const energy = isMahiSpeaking
        ? Math.max(0.14, outputEnergy)
        : isUserLive
        ? Math.max(0.05, inputEnergy)
        : 0.02;

      ctx.beginPath();
      for (let i = 0; i <= spokes; i++) {
        const idx = i % spokes;
        const angle = (idx / spokes) * Math.PI * 2 - Math.PI / 2;
        const sampleIdx = Math.floor((idx / spokes) * activeSamples.length);
        const sampleNorm =
          phase === "idle" && !isTestingMic
            ? 0
            : (activeSamples[sampleIdx] - 128) / 128;

        const harmonic =
          Math.sin(angle * 3 + tick * 1.4) * (energy * 12) +
          Math.cos(angle * 5 - tick * 1.1) * (energy * 7);

        const radius =
          baseRadius +
          harmonic +
          sampleNorm * (isMahiSpeaking ? 36 : 24) +
          (prefersReducedMotion ? 0 : Math.sin(tick) * 2);

        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      if (isMahiSpeaking) {
        ctx.strokeStyle = "rgba(255, 90, 54, 0.95)";
        ctx.fillStyle = "rgba(255, 90, 54, 0.12)";
        ctx.lineWidth = 2.5;
      } else if (phase === "connecting") {
        ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
        ctx.fillStyle = "rgba(245, 158, 11, 0.08)";
        ctx.lineWidth = 2;
      } else if (isUserLive) {
        ctx.strokeStyle = isMuted
          ? "rgba(239, 68, 68, 0.55)"
          : "rgba(244, 243, 240, 0.85)";
        ctx.fillStyle = isMuted
          ? "rgba(239, 68, 68, 0.06)"
          : "rgba(244, 243, 240, 0.06)";
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = "rgba(255, 90, 54, 0.45)";
        ctx.fillStyle = "rgba(255, 90, 54, 0.04)";
        ctx.lineWidth = 1.5;
      }

      ctx.fill();
      ctx.stroke();

      // Inner halo ring framing the centered Girl Model portrait
      const innerRadius =
        baseRadius * 0.64 +
        (isMuted ? 0 : inputEnergy * 14) +
        (isMahiSpeaking ? outputEnergy * 10 : 0);

      ctx.beginPath();
      ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
      ctx.fillStyle = isMahiSpeaking
        ? "rgba(255, 90, 54, 0.24)"
        : isUserLive && !isMuted
        ? "rgba(244, 243, 240, 0.14)"
        : "rgba(255, 255, 255, 0.04)";
      ctx.fill();
      ctx.strokeStyle = isMahiSpeaking
        ? "rgba(255, 128, 96, 0.7)"
        : "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Horizontal waveform trace across the studio stage baseline
      if (isUserLive || isMahiSpeaking) {
        const waveWidth = Math.min(width * 0.72, 420);
        const startX = cx - waveWidth / 2;
        const waveY = height - 28;

        ctx.beginPath();
        for (let i = 0; i < 64; i++) {
          const t = i / 63;
          const x = startX + t * waveWidth;
          const sIdx = Math.floor(t * (activeSamples.length - 1));
          const val = (activeSamples[sIdx] - 128) / 128;
          const envelope = Math.sin(t * Math.PI);
          const y = waveY + val * envelope * 20;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isMahiSpeaking
          ? "rgba(255, 90, 54, 0.75)"
          : "rgba(244, 243, 240, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [phase, isMuted, isTestingMic, inputAnalyserRef, outputAnalyserRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="h-full w-full block"
    />
  );
}
