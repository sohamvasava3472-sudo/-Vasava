import { useCallback, useEffect, useRef, useState } from "react";
import type { SessionPhase } from "./useMayaLiveSession";

interface DocumentPiP {
  requestWindow: (options?: {
    width?: number;
    height?: number;
  }) => Promise<Window>;
}

interface UseFloatingMiniWindowOptions {
  phase: SessionPhase;
  isMuted: boolean;
  isVoiceTriggerArmed?: boolean;
  isWakeWordListening?: boolean;
  accentColor: string;
  latestReplyText: string;
  onToggleMute: () => void;
  onStartOrStop: () => void;
}

export function useFloatingMiniWindow({
  phase,
  isMuted,
  isVoiceTriggerArmed = false,
  isWakeWordListening = false,
  accentColor,
  latestReplyText,
  onToggleMute,
  onStartOrStop,
}: UseFloatingMiniWindowOptions) {
  const pipWindowRef = useRef<Window | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const isSupported =
    typeof window !== "undefined" && "documentPictureInPicture" in window;

  const handlersRef = useRef({
    onToggleMute,
    onStartOrStop,
  });
  handlersRef.current = {
    onToggleMute,
    onStartOrStop,
  };

  const renderPipContent = useCallback(
    (win: Window) => {
      const doc = win.document;
      const root = doc.getElementById("maya-pip-root");
      if (!root) return;

      const isLive =
        phase === "connecting" || phase === "listening" || phase === "speaking";
      const statusText =
        phase === "speaking"
          ? "माया बोल रही है"
          : phase === "listening"
          ? isMuted
            ? "माइक म्यूट है"
            : "बाहर सुन रही है"
          : phase === "connecting"
          ? "कॉल जुड़ रही है..."
          : isVoiceTriggerArmed
          ? isWakeWordListening
            ? "“माया” बोलने का इंतज़ार"
            : "बाहर आवाज़ सुन रही है"
          : "तैयार है";

      const dotColor =
        phase === "speaking"
          ? accentColor
          : (phase === "listening" && !isMuted) || (phase === "idle" && isVoiceTriggerArmed)
          ? "#22C55E"
          : "#A3A19B";

      const dotEl = doc.getElementById("maya-pip-dot");
      if (dotEl) dotEl.style.backgroundColor = dotColor;

      const statusEl = doc.getElementById("maya-pip-status");
      if (statusEl) statusEl.textContent = statusText;

      const replyEl = doc.getElementById("maya-pip-reply");
      if (replyEl) {
        replyEl.textContent =
          latestReplyText.trim() ||
          (isVoiceTriggerArmed
            ? "ऐप से बाहर रहते हुए भी 'माया' बोलें — आवाज़ मिलते ही माया तुरंत ऑन हो जाएगी।"
            : "ऐप के बाहर रहते हुए भी सीधे बोलें — माया सुन और जवाब दे रही है।");
      }

      const muteBtn = doc.getElementById("maya-pip-mute") as HTMLButtonElement | null;
      if (muteBtn) {
        muteBtn.style.display = isLive ? "inline-flex" : "none";
        muteBtn.textContent = isMuted ? "अनम्यूट" : "म्यूट";
      }

      const actionBtn = doc.getElementById("maya-pip-action") as HTMLButtonElement | null;
      if (actionBtn) {
        actionBtn.textContent = isLive ? "कॉल बंद" : "बात शुरू करें";
        actionBtn.style.backgroundColor = isLive ? "#EF4444" : accentColor;
        actionBtn.style.color = isLive ? "#FFFFFF" : "#0C0C0F";
      }
    },
    [accentColor, isMuted, isVoiceTriggerArmed, isWakeWordListening, latestReplyText, phase]
  );

  const closeMiniWindow = useCallback(() => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.close();
    }
    pipWindowRef.current = null;
    setIsOpen(false);
  }, []);

  const openMiniWindow = useCallback(async () => {
    if (!isSupported) return false;
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.focus();
      return true;
    }

    try {
      const dpip = (
        window as unknown as { documentPictureInPicture: DocumentPiP }
      ).documentPictureInPicture;
      const pipWin = await dpip.requestWindow({
        width: 340,
        height: 220,
      });
      pipWindowRef.current = pipWin;
      setIsOpen(true);

      const doc = pipWin.document;
      doc.title = "माया — बाहर लाइव वॉइस";
      doc.body.style.margin = "0";
      doc.body.style.backgroundColor = "#0C0C0F";
      doc.body.style.color = "#F4F3F0";
      doc.body.style.fontFamily =
        "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

      const container = doc.createElement("div");
      container.id = "maya-pip-root";
      container.style.cssText =
        "display:flex;flex-direction:column;justify-content:space-between;height:100vh;box-sizing:border-box;padding:14px;gap:10px;";

      const header = doc.createElement("div");
      header.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;";

      const leftStatus = doc.createElement("div");
      leftStatus.style.cssText = "display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;";

      const dot = doc.createElement("span");
      dot.id = "maya-pip-dot";
      dot.style.cssText = "width:9px;height:9px;border-radius:999px;display:inline-block;";

      const status = doc.createElement("span");
      status.id = "maya-pip-status";

      leftStatus.appendChild(dot);
      leftStatus.appendChild(status);
      header.appendChild(leftStatus);

      const replyBox = doc.createElement("div");
      replyBox.id = "maya-pip-reply";
      replyBox.style.cssText =
        "flex:1;overflow-y:auto;font-size:13px;line-height:1.45;color:#D6D3CB;background:#141419;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:10px;";

      const controls = doc.createElement("div");
      controls.style.cssText = "display:flex;align-items:center;gap:8px;";

      const muteBtn = doc.createElement("button");
      muteBtn.id = "maya-pip-mute";
      muteBtn.type = "button";
      muteBtn.style.cssText =
        "padding:8px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.15);background:rgba(255,255,255,0.06);color:#F4F3F0;font-size:12px;font-weight:600;cursor:pointer;";
      muteBtn.onclick = () => handlersRef.current.onToggleMute();

      const actionBtn = doc.createElement("button");
      actionBtn.id = "maya-pip-action";
      actionBtn.type = "button";
      actionBtn.style.cssText =
        "flex:1;padding:8px 12px;border-radius:8px;border:none;font-size:12px;font-weight:700;cursor:pointer;";
      actionBtn.onclick = () => handlersRef.current.onStartOrStop();

      controls.appendChild(muteBtn);
      controls.appendChild(actionBtn);

      container.appendChild(header);
      container.appendChild(replyBox);
      container.appendChild(controls);
      doc.body.appendChild(container);

      pipWin.addEventListener("pagehide", () => {
        pipWindowRef.current = null;
        setIsOpen(false);
      });

      renderPipContent(pipWin);
      return true;
    } catch {
      return false;
    }
  }, [isSupported, renderPipContent]);

  useEffect(() => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      renderPipContent(pipWindowRef.current);
    }
  }, [renderPipContent]);

  useEffect(() => {
    return () => {
      if (pipWindowRef.current && !pipWindowRef.current.closed) {
        pipWindowRef.current.close();
      }
    };
  }, []);

  return {
    isSupported,
    isOpen,
    openMiniWindow,
    closeMiniWindow,
  };
}
