import { useCallback, useEffect, useRef, useState } from "react";
import {
  base64Pcm24ToAudioBuffer,
  computeAnalyserLevel,
  createSilentWavBlobUrl,
  downsampleFloat32,
  float32ToPcm16Base64,
  pcm24ChunksToWavBlobUrl,
} from "../lib/audioCodec";

export type SessionPhase =
  | "idle"
  | "connecting"
  | "listening"
  | "speaking"
  | "error";

export type MayaVibe = "sass" | "roast" | "chill" | "girlfriend";

export type MayaVoice =
  | "Aoede"
  | "Kore"
  | "Zephyr"
  | "Leda"
  | "Puck"
  | "Charon"
  | "Fenrir"
  | "Orus";

export type MayaLanguage =
  | "hi"
  | "hinglish"
  | "en"
  | "gu"
  | "mr"
  | "pa"
  | "bn"
  | "ta"
  | "te";

export type VoiceTriggerSensitivity = "high" | "balanced" | "strict";
export type WakeWordMode = "wake-word" | "any-speech";

export const SENSITIVITY_THRESHOLDS: Record<VoiceTriggerSensitivity, number> = {
  high: 0.08,
  balanced: 0.15,
  strict: 0.24,
};

const SILENCE_NUDGE_MS = 12000;
const BARGE_IN_SPEECH_RMS = 0.14;

const MAYA_WAKE_REGEX =
  /(?:माया|मायाँ|सुनो\s*माया|ओ\s*माया|maya|maaya|mya)/i;

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results?: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives?: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function getSpeechRecLang(language: MayaLanguage): string {
  switch (language) {
    case "en":
      return "en-IN";
    case "gu":
      return "gu-IN";
    case "mr":
      return "mr-IN";
    case "pa":
      return "pa-IN";
    case "bn":
      return "bn-IN";
    case "ta":
      return "ta-IN";
    case "te":
      return "te-IN";
    default:
      return "hi-IN";
  }
}

function extractCommandAfterWakeWord(transcript: string): string {
  const match = MAYA_WAKE_REGEX.exec(transcript);
  if (!match) return "";
  const after = transcript
    .slice(match.index + match[0].length)
    .replace(/^[\s,।.!?:-]+/, "")
    .trim();
  return after.length >= 2 ? after : "";
}

function playWakeChime(): void {
  try {
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    gain.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.frequency.setValueAtTime(880, now + 0.09);
    osc1.connect(gain);
    osc1.start(now);
    osc1.stop(now + 0.3);
    osc1.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    // Ignore audio chime failure
  }
}

function createAudioContext(preferredSampleRate: number): AudioContext {
  try {
    return new AudioContext({ sampleRate: preferredSampleRate });
  } catch {
    return new AudioContext();
  }
}

function computeRms(samples: Float32Array): number {
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sumSq / Math.max(1, samples.length)) * 3.2);
}

export interface TranscriptMessage {
  id: string;
  speaker: "user" | "maya";
  text: string;
  timestamp: number;
  mode: "voice" | "text";
  isStreaming?: boolean;
}

export interface AudioDeviceInfo {
  deviceId: string;
  label: string;
}

export interface ComposeMessageRequest {
  recipient: string;
  messageText: string;
  platform: "whatsapp" | "sms" | "email";
  phoneNumber?: string;
  subject?: string;
}

export interface CreateAiMediaRequest {
  mediaType: "image" | "video";
  prompt: string;
  aspectRatio?: "1:1" | "16:9" | "9:16";
}

export interface OpenProxyStudioRequest {
  mode?: "create" | "freefire" | "browser";
  targetUrl?: string;
}

export interface UseMayaLiveOptions {
  voice: MayaVoice;
  vibe: MayaVibe;
  language: MayaLanguage;
  echoCancellation: boolean;
  autoStartOnSpeak: boolean;
  wakeWordMode?: WakeWordMode;
  backgroundListen: boolean;
  keepScreenAwake: boolean;
  backgroundNotifications?: boolean;
  selectedMicId: string;
  selectedSpeakerId: string;
  speakerVolume: number;
  sensitivity: VoiceTriggerSensitivity;
  allowAppLaunch: boolean;
  directStartOnOpen: boolean;
  isStandbyActive?: boolean;
  contactsSummary?: string;
  onOpenAppRequest?: (appName: string, query?: string) => void;
  onCallContactRequest?: (contactName?: string, phoneNumber?: string) => void;
  onComposeMessageRequest?: (payload: ComposeMessageRequest) => void;
  onCreateAiMediaRequest?: (payload: CreateAiMediaRequest) => void;
  onDeviceStandbyRequest?: (mode: "standby" | "wake", reason?: string) => void;
  onOpenProxyStudioRequest?: (payload: OpenProxyStudioRequest) => void;
  onWakeActivated?: () => void;
}

export function useMayaLiveSession({
  voice,
  vibe,
  language,
  echoCancellation,
  autoStartOnSpeak,
  wakeWordMode = "wake-word",
  backgroundListen,
  keepScreenAwake,
  backgroundNotifications = false,
  selectedMicId,
  selectedSpeakerId,
  speakerVolume,
  sensitivity,
  allowAppLaunch,
  directStartOnOpen,
  isStandbyActive = false,
  contactsSummary = "",
  onOpenAppRequest,
  onCallContactRequest,
  onComposeMessageRequest,
  onCreateAiMediaRequest,
  onDeviceStandbyRequest,
  onOpenProxyStudioRequest,
  onWakeActivated,
}: UseMayaLiveOptions) {
  const [phase, setPhase] = useState<SessionPhase>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [isVoiceTriggerArmed, setIsVoiceTriggerArmed] = useState(false);
  const [isWakeWordListening, setIsWakeWordListening] = useState(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [isBackgroundActive, setIsBackgroundActive] = useState(false);
  const [isSendingText, setIsSendingText] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [micDevices, setMicDevices] = useState<AudioDeviceInfo[]>([]);
  const [speakerDevices, setSpeakerDevices] = useState<AudioDeviceInfo[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const silentGainRef = useRef<GainNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const speakerGainRef = useRef<GainNode | null>(null);
  const speakerMediaDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const speakerAudioRef = useRef<HTMLAudioElement | null>(null);
  const connectedToDestRef = useRef<boolean>(false);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const pendingSuspendedBuffersRef = useRef<AudioBuffer[]>([]);
  const nextStartTimeRef = useRef<number>(0);

  // Background keep-alive & unlocked WAV fallback audio elements (mounted hidden in DOM for OS Home Screen persistence)
  const keepAliveAudioRef = useRef<HTMLAudioElement | null>(null);
  const keepAliveUrlRef = useRef<string | null>(null);
  const bgSpeechAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgSpeechUnlockedRef = useRef<boolean>(false);
  const bgSpeechChunksRef = useRef<string[]>([]);
  const bgSpeechQueueRef = useRef<string[]>([]);
  const bgSpeechActiveUrlRef = useRef<string | null>(null);
  const bgSpeechFlushTimerRef = useRef<number | null>(null);

  // Transcript streaming refs
  const transcriptRef = useRef<TranscriptMessage[]>([]);
  transcriptRef.current = transcript;
  const activeUserTurnIdRef = useRef<string | null>(null);
  const activeMayaTurnIdRef = useRef<string | null>(null);

  // Keep-alive & activity tracking
  const lastActivityAtRef = useRef<number>(Date.now());
  const reconnectTimerRef = useRef<number | null>(null);

  // Passive voice & wake-word trigger refs
  const preRollChunksRef = useRef<string[]>([]);
  const pendingPreRollRef = useRef<string[]>([]);
  const pendingWakeCommandRef = useRef<string>("");
  const consecutiveSpeechFramesRef = useRef<number>(0);
  const cooldownUntilRef = useRef<number>(0);
  const speechRecRunningRef = useRef<boolean>(false);

  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const vibeRef = useRef(vibe);
  vibeRef.current = vibe;

  const languageRef = useRef(language);
  languageRef.current = language;

  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;

  const autoStartRef = useRef(autoStartOnSpeak);
  autoStartRef.current = autoStartOnSpeak;

  const wakeWordModeRef = useRef<WakeWordMode>(wakeWordMode);
  wakeWordModeRef.current = wakeWordMode;

  const backgroundListenRef = useRef(backgroundListen);
  backgroundListenRef.current = backgroundListen;

  const selectedMicIdRef = useRef(selectedMicId);
  selectedMicIdRef.current = selectedMicId;

  const selectedSpeakerIdRef = useRef(selectedSpeakerId);
  selectedSpeakerIdRef.current = selectedSpeakerId;

  const speakerVolumeRef = useRef(speakerVolume);
  speakerVolumeRef.current = speakerVolume;

  const allowAppLaunchRef = useRef(allowAppLaunch);
  allowAppLaunchRef.current = allowAppLaunch;

  const directStartOnOpenRef = useRef(directStartOnOpen);
  directStartOnOpenRef.current = directStartOnOpen;

  const backgroundNotificationsRef = useRef(backgroundNotifications);
  backgroundNotificationsRef.current = backgroundNotifications;

  const contactsSummaryRef = useRef(contactsSummary);
  contactsSummaryRef.current = contactsSummary;

  const needsAudioUnlockRef = useRef(needsAudioUnlock);
  needsAudioUnlockRef.current = needsAudioUnlock;

  const userStoppedRef = useRef(false);
  const initialLaunchHandledRef = useRef(false);
  const autoLaunchingRef = useRef(false);

  const onOpenAppRequestRef = useRef(onOpenAppRequest);
  onOpenAppRequestRef.current = onOpenAppRequest;

  const onCallContactRequestRef = useRef(onCallContactRequest);
  onCallContactRequestRef.current = onCallContactRequest;

  const onComposeMessageRequestRef = useRef(onComposeMessageRequest);
  onComposeMessageRequestRef.current = onComposeMessageRequest;

  const onCreateAiMediaRequestRef = useRef(onCreateAiMediaRequest);
  onCreateAiMediaRequestRef.current = onCreateAiMediaRequest;

  const onDeviceStandbyRequestRef = useRef(onDeviceStandbyRequest);
  onDeviceStandbyRequestRef.current = onDeviceStandbyRequest;

  const onOpenProxyStudioRequestRef = useRef(onOpenProxyStudioRequest);
  onOpenProxyStudioRequestRef.current = onOpenProxyStudioRequest;

  const onWakeActivatedRef = useRef(onWakeActivated);
  onWakeActivatedRef.current = onWakeActivated;

  const pendingStandbyRef = useRef<{ reason?: string } | null>(null);
  const standbySafetyTimerRef = useRef<number | null>(null);
  const enterStandbyModeRef = useRef<(reason?: string) => void>(() => {});

  const notifyInBackground = useCallback((title: string, body: string) => {
    if (!backgroundNotificationsRef.current) return;
    if (document.visibilityState !== "hidden") return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") {
      return;
    }
    try {
      new Notification(title, {
        body: body.slice(0, 180),
        icon: "/pwa-192x192.png",
        tag: "maya-background-update",
      });
    } catch {
      // Ignore notification errors on restricted environments
    }
  }, []);

  const setSessionPhase = useCallback((next: SessionPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const finalizeStreamingTurns = useCallback(() => {
    activeUserTurnIdRef.current = null;
    activeMayaTurnIdRef.current = null;
    setTranscript((prev) => {
      if (!prev.some((m) => m.isStreaming)) return prev;
      return prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m));
    });
  }, []);

  const appendTranscriptDelta = useCallback(
    (speaker: "user" | "maya", delta: string) => {
      if (!delta) return;
      const otherTurnRef =
        speaker === "user" ? activeMayaTurnIdRef : activeUserTurnIdRef;
      const ownTurnRef =
        speaker === "user" ? activeUserTurnIdRef : activeMayaTurnIdRef;

      const closingOtherId = otherTurnRef.current;
      otherTurnRef.current = null;

      let targetId = ownTurnRef.current;
      if (!targetId) {
        targetId = `${speaker}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}`;
        ownTurnRef.current = targetId;
        const createdId = targetId;
        setTranscript((prev) => {
          const updated = closingOtherId
            ? prev.map((m) =>
                m.id === closingOtherId ? { ...m, isStreaming: false } : m
              )
            : prev;
          return [
            ...updated,
            {
              id: createdId,
              speaker,
              text: delta,
              timestamp: Date.now(),
              mode: "voice",
              isStreaming: true,
            },
          ];
        });
      } else {
        const existingId = targetId;
        setTranscript((prev) =>
          prev.map((m) => {
            if (closingOtherId && m.id === closingOtherId) {
              return { ...m, isStreaming: false };
            }
            if (m.id === existingId) {
              return { ...m, text: `${m.text}${delta}` };
            }
            return m;
          })
        );
      }
    },
    []
  );

  const mountHiddenAudioEl = useCallback((id: string): HTMLAudioElement => {
    const existing = document.getElementById(id) as HTMLAudioElement | null;
    if (existing) return existing;
    const el = document.createElement("audio");
    el.id = id;
    el.setAttribute("playsinline", "true");
    el.setAttribute("webkit-playsinline", "true");
    el.setAttribute("aria-hidden", "true");
    el.style.position = "fixed";
    el.style.width = "1px";
    el.style.height = "1px";
    el.style.opacity = "0.001";
    el.style.pointerEvents = "none";
    el.style.left = "-9999px";
    document.body.appendChild(el);
    return el;
  }, []);

  const syncSpeakerRouting = useCallback(() => {
    const outCtx = outputCtxRef.current;
    const gain = speakerGainRef.current;
    if (!outCtx || !gain) return;

    const speakerEl = speakerAudioRef.current;
    const mediaElActivelyPlaying = Boolean(
      speakerEl && !speakerEl.paused && !speakerEl.ended && speakerEl.readyState >= 2
    );

    if (mediaElActivelyPlaying) {
      if (connectedToDestRef.current) {
        try {
          gain.disconnect(outCtx.destination);
        } catch {
          // Ignore
        }
        connectedToDestRef.current = false;
      }
    } else if (!connectedToDestRef.current) {
      try {
        gain.connect(outCtx.destination);
        connectedToDestRef.current = true;
      } catch {
        // Ignore
      }
    }
  }, []);

  const ensurePersistentOutputPipeline = useCallback(async () => {
    let outCtx = outputCtxRef.current;
    if (!outCtx || outCtx.state === "closed") {
      outCtx = createAudioContext(24000);
      outputCtxRef.current = outCtx;
      connectedToDestRef.current = false;
    }

    if (outCtx.state !== "running") {
      void outCtx.resume().catch(() => {});
    }

    if (!outputAnalyserRef.current) {
      const outputAnalyser = outCtx.createAnalyser();
      outputAnalyser.fftSize = 512;
      outputAnalyserRef.current = outputAnalyser;
    }

    if (!speakerGainRef.current) {
      const speakerGain = outCtx.createGain();
      speakerGain.gain.value = speakerVolumeRef.current;
      speakerGainRef.current = speakerGain;
      outputAnalyserRef.current.connect(speakerGain);
    }

    if (
      typeof outCtx.createMediaStreamDestination === "function" &&
      !speakerMediaDestRef.current
    ) {
      try {
        const mediaDest = outCtx.createMediaStreamDestination();
        speakerGainRef.current.connect(mediaDest);
        speakerMediaDestRef.current = mediaDest;

        const speakerEl = mountHiddenAudioEl("maya-speaker-el");
        speakerEl.srcObject = mediaDest.stream;
        speakerEl.autoplay = true;
        speakerEl.volume = 1;
        if (
          selectedSpeakerIdRef.current &&
          "setSinkId" in speakerEl &&
          typeof (
            speakerEl as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }
          ).setSinkId === "function"
        ) {
          void (
            speakerEl as HTMLAudioElement & {
              setSinkId: (id: string) => Promise<void>;
            }
          )
            .setSinkId(selectedSpeakerIdRef.current)
            .catch(() => {});
        }
        speakerEl.onplaying = () => syncSpeakerRouting();
        speakerEl.onpause = () => {
          syncSpeakerRouting();
          if (
            phaseRef.current === "listening" ||
            phaseRef.current === "speaking" ||
            backgroundListenRef.current
          ) {
            void speakerEl.play().catch(() => {});
          }
        };
        speakerEl.onerror = () => syncSpeakerRouting();
        speakerAudioRef.current = speakerEl;
      } catch {
        // Fallback directly to AudioContext destination below
      }
    }

    syncSpeakerRouting();
    if (speakerAudioRef.current && speakerAudioRef.current.paused) {
      await speakerAudioRef.current
        .play()
        .then(() => {
          syncSpeakerRouting();
        })
        .catch(() => {
          syncSpeakerRouting();
        });
    }
  }, [mountHiddenAudioEl, syncSpeakerRouting]);

  const stopBgSpeechFallback = useCallback(() => {
    if (bgSpeechFlushTimerRef.current !== null) {
      window.clearTimeout(bgSpeechFlushTimerRef.current);
      bgSpeechFlushTimerRef.current = null;
    }
    bgSpeechChunksRef.current = [];
    for (const url of bgSpeechQueueRef.current) {
      URL.revokeObjectURL(url);
    }
    bgSpeechQueueRef.current = [];
    if (bgSpeechActiveUrlRef.current) {
      URL.revokeObjectURL(bgSpeechActiveUrlRef.current);
      bgSpeechActiveUrlRef.current = null;
    }
    const bgEl = bgSpeechAudioRef.current;
    if (bgEl) {
      try {
        bgEl.pause();
        bgEl.removeAttribute("src");
        bgEl.load();
      } catch {
        // Ignore
      }
    }
  }, []);

  const playNextBgSpeechUrl = useCallback(() => {
    const bgEl = bgSpeechAudioRef.current;
    if (!bgEl) return;
    if (bgSpeechActiveUrlRef.current) {
      URL.revokeObjectURL(bgSpeechActiveUrlRef.current);
      bgSpeechActiveUrlRef.current = null;
    }
    const nextUrl = bgSpeechQueueRef.current.shift();
    if (!nextUrl) {
      if (pendingStandbyRef.current && bgSpeechChunksRef.current.length === 0) {
        enterStandbyModeRef.current(pendingStandbyRef.current.reason);
        return;
      }
      if (
        activeSourcesRef.current.size === 0 &&
        pendingSuspendedBuffersRef.current.length === 0 &&
        wsRef.current?.readyState === WebSocket.OPEN &&
        phaseRef.current === "speaking"
      ) {
        setSessionPhase("listening");
      }
      return;
    }
    bgSpeechActiveUrlRef.current = nextUrl;
    bgEl.src = nextUrl;
    bgEl.volume = Math.min(1, Math.max(0.1, speakerVolumeRef.current));
    setSessionPhase("speaking");
    bgEl.onended = () => {
      playNextBgSpeechUrl();
    };
    bgEl.onerror = () => {
      playNextBgSpeechUrl();
    };
    void bgEl.play().catch(() => {
      setNeedsAudioUnlock(true);
    });
  }, [setSessionPhase]);

  const flushBgSpeechChunks = useCallback(() => {
    if (bgSpeechFlushTimerRef.current !== null) {
      window.clearTimeout(bgSpeechFlushTimerRef.current);
      bgSpeechFlushTimerRef.current = null;
    }
    if (bgSpeechChunksRef.current.length === 0) return;
    if (!bgSpeechUnlockedRef.current || !bgSpeechAudioRef.current) return;

    const chunks = bgSpeechChunksRef.current.splice(0);
    const wavUrl = pcm24ChunksToWavBlobUrl(chunks);
    if (!wavUrl) return;
    bgSpeechQueueRef.current.push(wavUrl);
    const bgEl = bgSpeechAudioRef.current;
    if (bgEl.paused && !bgSpeechActiveUrlRef.current) {
      playNextBgSpeechUrl();
    }
  }, [playNextBgSpeechUrl]);

  const stopBackgroundKeepAlive = useCallback(() => {
    const audio = keepAliveAudioRef.current;
    if (audio) {
      try {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      } catch {
        // Ignore
      }
    }
    if (keepAliveUrlRef.current) {
      URL.revokeObjectURL(keepAliveUrlRef.current);
      keepAliveUrlRef.current = null;
    }
    setIsBackgroundActive(false);
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.playbackState = "none";
      } catch {
        // Ignore
      }
    }
  }, []);

  const ensureBackgroundKeepAlive = useCallback(() => {
    if (!backgroundListenRef.current) {
      stopBackgroundKeepAlive();
      return;
    }
    try {
      if (!keepAliveUrlRef.current) {
        keepAliveUrlRef.current = createSilentWavBlobUrl();
      }
      if (!keepAliveAudioRef.current) {
        const audio = mountHiddenAudioEl("maya-keepalive-el");
        audio.loop = true;
        audio.volume = 0.03;
        audio.src = keepAliveUrlRef.current;
        audio.onpause = () => {
          if (
            backgroundListenRef.current &&
            (phaseRef.current === "listening" ||
              phaseRef.current === "speaking" ||
              isVoiceTriggerArmed)
          ) {
            void audio.play().catch(() => {});
          }
        };
        keepAliveAudioRef.current = audio;
      }
      const audio = keepAliveAudioRef.current;
      if (!audio.src && keepAliveUrlRef.current) {
        audio.src = keepAliveUrlRef.current;
      }
      if (audio.paused) {
        void audio
          .play()
          .then(() => {
            setIsBackgroundActive(true);
          })
          .catch(() => {
            // Will retry on next user gesture
          });
      } else {
        setIsBackgroundActive(true);
      }
    } catch {
      // Ignore audio keep-alive errors
    }
  }, [isVoiceTriggerArmed, mountHiddenAudioEl, stopBackgroundKeepAlive]);

  const primeBgSpeechOnGesture = useCallback(() => {
    if (bgSpeechUnlockedRef.current) return;
    try {
      const el = bgSpeechAudioRef.current ?? mountHiddenAudioEl("maya-bg-speech-el");
      bgSpeechAudioRef.current = el;
      const silentUrl = createSilentWavBlobUrl();
      el.src = silentUrl;
      el.volume = 0.01;
      void el
        .play()
        .then(() => {
          el.pause();
          el.removeAttribute("src");
          el.load();
          URL.revokeObjectURL(silentUrl);
          bgSpeechUnlockedRef.current = true;
        })
        .catch(() => {
          URL.revokeObjectURL(silentUrl);
        });
    } catch {
      // Ignore
    }
  }, [mountHiddenAudioEl]);

  const scheduleAudioBuffer = useCallback(
    (buffer: AudioBuffer) => {
      const ctx = outputCtxRef.current;
      const analyser = outputAnalyserRef.current;
      if (!ctx || !analyser) return;

      syncSpeakerRouting();

      const now = ctx.currentTime;
      if (nextStartTimeRef.current < now) {
        nextStartTimeRef.current = now + 0.04;
      }

      const bufferSource = ctx.createBufferSource();
      bufferSource.buffer = buffer;
      bufferSource.connect(analyser);
      bufferSource.start(nextStartTimeRef.current);
      activeSourcesRef.current.add(bufferSource);
      lastActivityAtRef.current = Date.now();
      setSessionPhase("speaking");

      bufferSource.onended = () => {
        activeSourcesRef.current.delete(bufferSource);
        lastActivityAtRef.current = Date.now();
        if (
          activeSourcesRef.current.size === 0 &&
          pendingSuspendedBuffersRef.current.length === 0 &&
          bgSpeechChunksRef.current.length === 0 &&
          bgSpeechQueueRef.current.length === 0
        ) {
          if (pendingStandbyRef.current) {
            enterStandbyModeRef.current(pendingStandbyRef.current.reason);
            return;
          }
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            setSessionPhase("listening");
          }
        }
      };

      nextStartTimeRef.current += buffer.duration;
    },
    [setSessionPhase, syncSpeakerRouting]
  );

  const flushSuspendedBuffers = useCallback(() => {
    const outCtx = outputCtxRef.current;
    if (!outCtx || outCtx.state !== "running") return;

    stopBgSpeechFallback();
    if (pendingSuspendedBuffersRef.current.length > 0) {
      nextStartTimeRef.current = outCtx.currentTime + 0.04;
      const queued = pendingSuspendedBuffersRef.current.splice(0);
      for (const buf of queued) {
        scheduleAudioBuffer(buf);
      }
    }
    syncSpeakerRouting();
    setNeedsAudioUnlock(false);
  }, [scheduleAudioBuffer, stopBgSpeechFallback, syncSpeakerRouting]);

  const unlockAudio = useCallback(async () => {
    primeBgSpeechOnGesture();
    if (!outputCtxRef.current) {
      await ensurePersistentOutputPipeline();
    }

    const inCtx = inputCtxRef.current;
    const outCtx = outputCtxRef.current;

    const tasks: Promise<void>[] = [];
    if (inCtx && inCtx.state !== "running") {
      tasks.push(inCtx.resume().catch(() => {}));
    }
    if (outCtx && outCtx.state !== "running") {
      tasks.push(outCtx.resume().catch(() => {}));
    }
    const speakerEl = speakerAudioRef.current;
    if (speakerEl && speakerEl.paused && speakerEl.srcObject) {
      tasks.push(speakerEl.play().catch(() => {}));
    }
    const keepAliveEl = keepAliveAudioRef.current;
    if (keepAliveEl && keepAliveEl.paused && keepAliveEl.src) {
      tasks.push(keepAliveEl.play().catch(() => {}));
    }
    if (tasks.length > 0) {
      await Promise.all(tasks);
    }

    syncSpeakerRouting();
    const outRunning = Boolean(outCtx && outCtx.state === "running");
    const speakerAudible = Boolean(
      connectedToDestRef.current || (speakerEl && !speakerEl.paused)
    );

    if (outRunning && speakerAudible) {
      lastActivityAtRef.current = Date.now();
      flushSuspendedBuffers();
      if (
        phaseRef.current === "listening" ||
        phaseRef.current === "speaking"
      ) {
        setStatusNotice("कनेक्ट हो गया — अब आप कभी भी बोल सकते हैं।");
      }
    }
  }, [
    ensurePersistentOutputPipeline,
    flushSuspendedBuffers,
    primeBgSpeechOnGesture,
    syncSpeakerRouting,
  ]);

  const stopPlaybackQueue = useCallback(() => {
    pendingSuspendedBuffersRef.current = [];
    stopBgSpeechFallback();
    activeSourcesRef.current.forEach((source) => {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    lastActivityAtRef.current = Date.now();
    if (phaseRef.current === "speaking") {
      setSessionPhase("listening");
    }
  }, [setSessionPhase, stopBgSpeechFallback]);

  const cleanupAudioGraph = useCallback(
    (options?: { preserveMicAndKeepAlive?: boolean }) => {
      const preserve = Boolean(options?.preserveMicAndKeepAlive);
      stopPlaybackQueue();

      if (processorRef.current) {
        try {
          processorRef.current.onaudioprocess = null;
          processorRef.current.disconnect();
        } catch {
          // Ignore
        }
        processorRef.current = null;
      }

      if (!preserve) {
        if (inputSourceRef.current) {
          try {
            inputSourceRef.current.disconnect();
          } catch {
            // Ignore
          }
          inputSourceRef.current = null;
        }

        if (silentGainRef.current) {
          try {
            silentGainRef.current.disconnect();
          } catch {
            // Ignore
          }
          silentGainRef.current = null;
        }

        if (micStreamRef.current) {
          micStreamRef.current.getTracks().forEach((track) => track.stop());
          micStreamRef.current = null;
        }

        if (inputCtxRef.current) {
          inputCtxRef.current.onstatechange = null;
          inputCtxRef.current.close().catch(() => {});
          inputCtxRef.current = null;
        }

        if (speakerAudioRef.current) {
          try {
            speakerAudioRef.current.pause();
            speakerAudioRef.current.srcObject = null;
          } catch {
            // Ignore
          }
          speakerAudioRef.current = null;
        }

        if (speakerMediaDestRef.current) {
          try {
            speakerMediaDestRef.current.disconnect();
          } catch {
            // Ignore
          }
          speakerMediaDestRef.current = null;
        }

        if (speakerGainRef.current) {
          try {
            speakerGainRef.current.disconnect();
          } catch {
            // Ignore
          }
          speakerGainRef.current = null;
        }
        connectedToDestRef.current = false;

        if (outputCtxRef.current) {
          outputCtxRef.current.onstatechange = null;
          outputCtxRef.current.close().catch(() => {});
          outputCtxRef.current = null;
        }

        inputAnalyserRef.current = null;
        outputAnalyserRef.current = null;
        stopBackgroundKeepAlive();
      }

      preRollChunksRef.current = [];
      consecutiveSpeechFramesRef.current = 0;
      finalizeStreamingTurns();
      if (!preserve) {
        setIsVoiceTriggerArmed(false);
        setNeedsAudioUnlock(false);
      }
      setInputLevel(0);
      setOutputLevel(0);
    },
    [finalizeStreamingTurns, stopBackgroundKeepAlive, stopPlaybackQueue]
  );

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const stopSession = useCallback(
    (options?: { releaseMic?: boolean }) => {
      pendingStandbyRef.current = null;
      if (standbySafetyTimerRef.current !== null) {
        window.clearTimeout(standbySafetyTimerRef.current);
        standbySafetyTimerRef.current = null;
      }
      userStoppedRef.current = true;
      clearReconnectTimer();
      cooldownUntilRef.current = Date.now() + 1800;
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // Ignore
        }
        wsRef.current = null;
      }
      pendingPreRollRef.current = [];

      const canPreserveMicForWake =
        !options?.releaseMic &&
        autoStartRef.current &&
        Boolean(
          micStreamRef.current?.getAudioTracks().some(
            (t) => t.readyState === "live" && t.enabled
          ) &&
            inputCtxRef.current &&
            inputCtxRef.current.state !== "closed"
        );

      if (canPreserveMicForWake) {
        cleanupAudioGraph({ preserveMicAndKeepAlive: true });
        setIsVoiceTriggerArmed(true);
        if (backgroundListenRef.current) {
          ensureBackgroundKeepAlive();
        }
      } else {
        cleanupAudioGraph();
      }
      setIsTestingMic(false);
      setIsMuted(false);
      setSessionPhase("idle");
    },
    [cleanupAudioGraph, clearReconnectTimer, ensureBackgroundKeepAlive, setSessionPhase]
  );

  const enterStandbyMode = useCallback(
    (reason?: string) => {
      stopSession();
      setStatusNotice(
        "स्लीप / बंद मोड सक्रिय — होम स्क्रीन से भी फिर ऑन करने के लिए 'माया' बोलें।"
      );
      notifyInBackground(
        "माया स्लीप मोड में है",
        "फिर ऑन करने के लिए 'माया' बोलें।"
      );
      onDeviceStandbyRequestRef.current?.("standby", reason);
    },
    [notifyInBackground, stopSession]
  );
  enterStandbyModeRef.current = enterStandbyMode;

  const stopMicTest = useCallback(() => {
    cleanupAudioGraph();
    setIsTestingMic(false);
  }, [cleanupAudioGraph]);

  const startMicTest = useCallback(async () => {
    if (phaseRef.current !== "idle") return;
    cleanupAudioGraph();
    setErrorMessage(null);
    setStatusNotice(null);

    const ctx = createAudioContext(16000);
    inputCtxRef.current = ctx;
    if (ctx.state !== "running") {
      void ctx.resume().catch(() => {});
    }

    try {
      const audioConstraints: MediaTrackConstraints = {
        echoCancellation,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
        ...(selectedMicIdRef.current
          ? { deviceId: { ideal: selectedMicIdRef.current } }
          : {}),
      };
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: audioConstraints,
      });
      micStreamRef.current = stream;

      const source = ctx.createMediaStreamSource(stream);
      inputSourceRef.current = source;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      inputAnalyserRef.current = analyser;
      setIsTestingMic(true);
    } catch (err) {
      cleanupAudioGraph();
      setIsTestingMic(false);
      setErrorMessage(
        err instanceof Error && err.name === "NotAllowedError"
          ? "माइक्रोफ़ोन की अनुमति नहीं मिली। माया से बात करने के लिए ब्राउज़र में माइक अनुमति दें।"
          : "आपका माइक्रोफ़ोन नहीं मिला। कृपया ऑडियो इनपुट जांचें और फिर प्रयास करें।"
      );
    }
  }, [cleanupAudioGraph, echoCancellation]);

  const startSession = useCallback(
    async (
      preRollOverride?: string[],
      voiceOverride?: MayaVoice,
      wakeCommandOverride?: string
    ) => {
      if (
        phaseRef.current === "connecting" ||
        phaseRef.current === "listening" ||
        phaseRef.current === "speaking"
      ) {
        return;
      }

      const canReuseLiveMic = Boolean(
        micStreamRef.current?.getAudioTracks().some(
          (t) => t.readyState === "live" && t.enabled
        ) &&
          inputCtxRef.current &&
          inputCtxRef.current.state !== "closed"
      );

      clearReconnectTimer();
      pendingStandbyRef.current = null;
      if (standbySafetyTimerRef.current !== null) {
        window.clearTimeout(standbySafetyTimerRef.current);
        standbySafetyTimerRef.current = null;
      }
      onWakeActivatedRef.current?.();
      userStoppedRef.current = false;
      pendingPreRollRef.current = preRollOverride ? [...preRollOverride] : [];
      pendingWakeCommandRef.current = (wakeCommandOverride ?? "").trim();
      cleanupAudioGraph({ preserveMicAndKeepAlive: canReuseLiveMic });
      setIsTestingMic(false);
      setIsWakeWordListening(false);
      setIsVoiceTriggerArmed(false);
      setErrorMessage(null);
      setStatusNotice(null);
      setElapsedSeconds(0);
      setIsMuted(false);
      lastActivityAtRef.current = Date.now();
      setSessionPhase("connecting");

      // Create/reuse & resume AudioContexts synchronously BEFORE awaiting getUserMedia
      // so desktop & mobile browsers preserve user-gesture activation and background Home Screen audio!
      if (!inputCtxRef.current || inputCtxRef.current.state === "closed") {
        inputCtxRef.current = createAudioContext(16000);
      }
      const inputCtx = inputCtxRef.current;
      if (inputCtx.state !== "running") {
        void inputCtx.resume().catch(() => {});
      }

      await ensurePersistentOutputPipeline();
      const outputCtx = outputCtxRef.current!;

      if (backgroundListenRef.current) {
        ensureBackgroundKeepAlive();
      }

      const handleCtxStateChange = () => {
        const blocked =
          (inputCtxRef.current && inputCtxRef.current.state !== "running") ||
          (outputCtxRef.current && outputCtxRef.current.state !== "running");
        if (blocked) {
          if (backgroundListenRef.current) {
            void inputCtxRef.current?.resume().catch(() => {});
            void outputCtxRef.current?.resume().catch(() => {});
          }
          if (!bgSpeechUnlockedRef.current) {
            setNeedsAudioUnlock(true);
          }
        } else {
          flushSuspendedBuffers();
        }
      };

      inputCtx.onstatechange = handleCtxStateChange;
      outputCtx.onstatechange = handleCtxStateChange;

      let stream: MediaStream;
      if (canReuseLiveMic && micStreamRef.current) {
        stream = micStreamRef.current;
      } else {
        try {
          const audioConstraints: MediaTrackConstraints = {
            echoCancellation,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
            ...(selectedMicIdRef.current
              ? { deviceId: { ideal: selectedMicIdRef.current } }
              : {}),
          };
          stream = await navigator.mediaDevices.getUserMedia({
            audio: audioConstraints,
          });
          try {
            window.localStorage.setItem("maya_mic_granted", "1");
          } catch {
            // Ignore
          }
        } catch (err) {
          if (err instanceof Error && err.name === "NotAllowedError") {
            try {
              window.localStorage.removeItem("maya_mic_granted");
            } catch {
              // Ignore
            }
          }
          pendingPreRollRef.current = [];
          cleanupAudioGraph();
          setSessionPhase("error");
          setErrorMessage(
            err instanceof Error && err.name === "NotAllowedError"
              ? "माइक की अनुमति बंद है। वॉइस कॉल शुरू करने के लिए माइक्रोफ़ोन अनुमति दें।"
              : "कोई चालू माइक्रोफ़ोन नहीं मिला। माइक जोड़कर फिर प्रयास करें।"
          );
          return;
        }
      }

      // Guard in case user stopped session while permission prompt was open
      if (
        userStoppedRef.current ||
        (phaseRef.current as SessionPhase) !== "connecting"
      ) {
        if (!canReuseLiveMic) {
          stream.getTracks().forEach((t) => t.stop());
        }
        cleanupAudioGraph();
        return;
      }

      micStreamRef.current = stream;

      try {
        if (inputCtx.state !== "running") {
          await inputCtx.resume().catch(() => {});
        }
        if (outputCtx.state !== "running") {
          await outputCtx.resume().catch(() => {});
        }

        syncSpeakerRouting();
        const speakerAudible = Boolean(
          connectedToDestRef.current ||
            (speakerAudioRef.current && !speakerAudioRef.current.paused)
        );
        if (
          inputCtx.state !== "running" ||
          outputCtx.state !== "running" ||
          !speakerAudible
        ) {
          if (!bgSpeechUnlockedRef.current) {
            setNeedsAudioUnlock(true);
          }
        }

        if (!inputSourceRef.current || !inputAnalyserRef.current || !canReuseLiveMic) {
          const inputSource = inputCtx.createMediaStreamSource(stream);
          inputSourceRef.current = inputSource;

          const inputAnalyser = inputCtx.createAnalyser();
          inputAnalyser.fftSize = 512;
          inputAnalyserRef.current = inputAnalyser;
          inputSource.connect(inputAnalyser);
        }

        const inputAnalyser = inputAnalyserRef.current!;
        const processor = inputCtx.createScriptProcessor(2048, 1, 1);
        if (!silentGainRef.current) {
          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;
          silentGainRef.current = silentGain;
        }
        const silentGain = silentGainRef.current;

        inputAnalyser.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(inputCtx.destination);
        processorRef.current = processor;

        const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const activeVoice = voiceOverride ?? voice;
        const contactsParam = contactsSummaryRef.current
          ? `&contacts=${encodeURIComponent(contactsSummaryRef.current)}`
          : "";
        const wsUrl = `${wsProtocol}//${window.location.host}/api/live?voice=${encodeURIComponent(
          activeVoice
        )}&vibe=${encodeURIComponent(vibe)}&language=${encodeURIComponent(
          languageRef.current
        )}&allowApps=${allowAppLaunchRef.current ? "1" : "0"}${contactsParam}`;

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        processor.onaudioprocess = (event) => {
          if (isMutedRef.current) return;
          if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
          if (phaseRef.current !== "listening" && phaseRef.current !== "speaking") return;

          const rawChannel = event.inputBuffer.getChannelData(0);
          const rms = computeRms(rawChannel);

          // Prevent faint speaker bleed from triggering false VAD interruption while Maya is talking
          if (phaseRef.current === "speaking" && rms < BARGE_IN_SPEECH_RMS) {
            return;
          }

          if (rms >= 0.06) {
            lastActivityAtRef.current = Date.now();
          }

          const resampled = downsampleFloat32(rawChannel, inputCtx.sampleRate, 16000);
          const base64Pcm = float32ToPcm16Base64(resampled);
          wsRef.current.send(JSON.stringify({ type: "audio", data: base64Pcm }));
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string) as {
              type?: string;
              status?: string;
              data?: string;
              text?: string;
              message?: string;
              reason?: string;
              appName?: string;
              query?: string;
              contactName?: string;
              phoneNumber?: string;
              recipient?: string;
              messageText?: string;
              platform?: "whatsapp" | "sms" | "email";
              subject?: string;
            };

            if (msg.type === "openApp" && msg.appName) {
              if (allowAppLaunchRef.current) {
                onOpenAppRequestRef.current?.(msg.appName, msg.query);
                notifyInBackground("माया ऐप खोल रही है", msg.appName);
              }
            } else if (msg.type === "callContact") {
              if (allowAppLaunchRef.current && (msg.contactName || msg.phoneNumber)) {
                onCallContactRequestRef.current?.(msg.contactName, msg.phoneNumber);
                notifyInBackground(
                  "माया कॉल कर रही है",
                  msg.contactName || msg.phoneNumber || ""
                );
              }
            } else if (msg.type === "composeMessage" && msg.messageText) {
              if (allowAppLaunchRef.current) {
                const platform =
                  msg.platform === "sms" || msg.platform === "email"
                    ? msg.platform
                    : "whatsapp";
                onComposeMessageRequestRef.current?.({
                  recipient: msg.recipient || "संपर्क",
                  messageText: msg.messageText,
                  platform,
                  phoneNumber: msg.phoneNumber,
                  subject: msg.subject,
                });
                notifyInBackground(
                  `${msg.recipient || "संपर्क"} के लिए मैसेज तैयार`,
                  msg.messageText
                );
              }
            } else if (msg.type === "createAiMedia" && (msg as { prompt?: string }).prompt) {
              const rawMsg = msg as {
                mediaType?: string;
                prompt?: string;
                aspectRatio?: string;
              };
              const mediaType = rawMsg.mediaType === "video" ? "video" : "image";
              const aspectRatio =
                rawMsg.aspectRatio === "16:9" || rawMsg.aspectRatio === "9:16"
                  ? rawMsg.aspectRatio
                  : mediaType === "video"
                  ? "16:9"
                  : "1:1";
              onCreateAiMediaRequestRef.current?.({
                mediaType,
                prompt: rawMsg.prompt || "",
                aspectRatio,
              });
            } else if (msg.type === "deviceStandby") {
              const rawStandby = msg as { mode?: string; reason?: string };
              if (rawStandby.mode === "wake") {
                pendingStandbyRef.current = null;
                onDeviceStandbyRequestRef.current?.("wake", rawStandby.reason);
              } else {
                pendingStandbyRef.current = { reason: rawStandby.reason };
                if (standbySafetyTimerRef.current !== null) {
                  window.clearTimeout(standbySafetyTimerRef.current);
                }
                standbySafetyTimerRef.current = window.setTimeout(() => {
                  if (pendingStandbyRef.current) {
                    enterStandbyModeRef.current(pendingStandbyRef.current.reason);
                  }
                }, 5500);
              }
            } else if (msg.type === "openProxyStudio") {
              const rawProxy = msg as { mode?: string; targetUrl?: string };
              const mode =
                rawProxy.mode === "freefire" || rawProxy.mode === "browser"
                  ? rawProxy.mode
                  : "create";
              onOpenProxyStudioRequestRef.current?.({
                mode,
                targetUrl: rawProxy.targetUrl,
              });
            } else if (msg.type === "inputTranscript" && msg.text) {
              lastActivityAtRef.current = Date.now();
              appendTranscriptDelta("user", msg.text);
            } else if (msg.type === "outputTranscript" && msg.text) {
              lastActivityAtRef.current = Date.now();
              appendTranscriptDelta("maya", msg.text);
            } else if (msg.type === "status" && msg.status === "ready") {
              lastActivityAtRef.current = Date.now();
              setSessionPhase("listening");
              if (backgroundListenRef.current) {
                ensureBackgroundKeepAlive();
              }

              if (
                inputCtxRef.current?.state !== "running" ||
                outputCtxRef.current?.state !== "running"
              ) {
                setNeedsAudioUnlock(true);
                setStatusNotice(
                  "माया जुड़ गई है — आवाज़ सुनने और बोलने के लिए स्क्रीन पर टैप करें।"
                );
              } else {
                setStatusNotice("कनेक्ट हो गया — अब आप कभी भी बोल सकते हैं।");
              }

              if (
                pendingWakeCommandRef.current &&
                ws.readyState === WebSocket.OPEN
              ) {
                const cmd = pendingWakeCommandRef.current;
                pendingWakeCommandRef.current = "";
                ws.send(JSON.stringify({ type: "text", text: cmd }));
                pendingPreRollRef.current = [];
              } else if (
                pendingPreRollRef.current.length > 0 &&
                ws.readyState === WebSocket.OPEN
              ) {
                for (const chunk of pendingPreRollRef.current) {
                  ws.send(JSON.stringify({ type: "audio", data: chunk }));
                }
                pendingPreRollRef.current = [];
              } else if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: "greet" }));
              }
            } else if (
              msg.type === "audio" &&
              msg.data &&
              outputCtxRef.current &&
              outputAnalyserRef.current
            ) {
              const ctx = outputCtxRef.current;
              const buffer = base64Pcm24ToAudioBuffer(msg.data, ctx);

              if (ctx.state === "running") {
                if (pendingSuspendedBuffersRef.current.length > 0) {
                  nextStartTimeRef.current = ctx.currentTime + 0.04;
                  const queued = pendingSuspendedBuffersRef.current.splice(0);
                  for (const q of queued) {
                    scheduleAudioBuffer(q);
                  }
                }
                setNeedsAudioUnlock(false);
                scheduleAudioBuffer(buffer);
              } else {
                pendingSuspendedBuffersRef.current.push(buffer);
                if (pendingSuspendedBuffersRef.current.length > 250) {
                  pendingSuspendedBuffersRef.current.shift();
                }

                if (bgSpeechUnlockedRef.current) {
                  bgSpeechChunksRef.current.push(msg.data);
                  if (bgSpeechFlushTimerRef.current === null) {
                    bgSpeechFlushTimerRef.current = window.setTimeout(() => {
                      flushBgSpeechChunks();
                    }, 380);
                  }
                } else {
                  setNeedsAudioUnlock(true);
                  setStatusNotice(
                    "माया बोल रही है — आवाज़ सुनने के लिए स्क्रीन पर कहीं भी टैप करें।"
                  );
                }

                void ctx
                  .resume()
                  .then(() => {
                    if (outputCtxRef.current?.state === "running") {
                      flushSuspendedBuffers();
                    }
                  })
                  .catch(() => {});
              }
            } else if (msg.type === "interrupted") {
              stopPlaybackQueue();
              finalizeStreamingTurns();
            } else if (msg.type === "turnComplete") {
              lastActivityAtRef.current = Date.now();
              if (bgSpeechChunksRef.current.length > 0) {
                flushBgSpeechChunks();
              }
              const latestMaya = [...transcriptRef.current]
                .reverse()
                .find((item) => item.speaker === "maya");
              if (latestMaya?.text) {
                notifyInBackground("माया का जवाब", latestMaya.text);
              }
              finalizeStreamingTurns();
              if (
                activeSourcesRef.current.size === 0 &&
                pendingSuspendedBuffersRef.current.length === 0 &&
                bgSpeechChunksRef.current.length === 0 &&
                bgSpeechQueueRef.current.length === 0
              ) {
                if (pendingStandbyRef.current) {
                  enterStandbyModeRef.current(pendingStandbyRef.current.reason);
                  return;
                }
                if (wsRef.current?.readyState === WebSocket.OPEN) {
                  setSessionPhase("listening");
                }
              }
            } else if (msg.type === "info" && msg.message) {
              setStatusNotice(msg.message);
            } else if (msg.type === "error") {
              setErrorMessage(msg.message || "लाइव वॉइस कनेक्शन में समस्या आई।");
              setSessionPhase("error");
              cleanupAudioGraph();
              ws.close();
            } else if (msg.type === "closed") {
              if (phaseRef.current !== "error" && phaseRef.current !== "idle") {
                setStatusNotice(msg.reason || "कॉल दोबारा जोड़ी जा रही है...");
                cooldownUntilRef.current = Date.now() + 1500;
                const willReconnect =
                  !userStoppedRef.current &&
                  (directStartOnOpenRef.current || backgroundListenRef.current);
                cleanupAudioGraph({ preserveMicAndKeepAlive: willReconnect });
                setSessionPhase("idle");
                if (willReconnect) {
                  clearReconnectTimer();
                  reconnectTimerRef.current = window.setTimeout(() => {
                    if (!userStoppedRef.current && phaseRef.current === "idle") {
                      void startSession();
                    }
                  }, 1200);
                }
              }
            }
          } catch {
            // Ignore invalid JSON payloads
          }
        };

        ws.onerror = () => {
          if (phaseRef.current !== "idle") {
            setErrorMessage(
              "WebSocket कनेक्शन में त्रुटि हुई। कृपया फिर से प्रयास करें।"
            );
            setSessionPhase("error");
            cleanupAudioGraph();
          }
        };

        ws.onclose = () => {
          wsRef.current = null;
          if (phaseRef.current !== "error" && phaseRef.current !== "idle") {
            cooldownUntilRef.current = Date.now() + 1500;
            const willReconnect =
              !userStoppedRef.current &&
              (directStartOnOpenRef.current || backgroundListenRef.current);
            cleanupAudioGraph({ preserveMicAndKeepAlive: willReconnect });
            setSessionPhase("idle");
            if (willReconnect) {
              clearReconnectTimer();
              reconnectTimerRef.current = window.setTimeout(() => {
                if (!userStoppedRef.current && phaseRef.current === "idle") {
                  void startSession();
                }
              }, 1200);
            }
          }
        };
      } catch (err) {
        cleanupAudioGraph();
        setSessionPhase("error");
        setErrorMessage(
          err instanceof Error ? err.message : "ऑडियो सेशन शुरू नहीं हो सका।"
        );
      }
    },
    [
      appendTranscriptDelta,
      cleanupAudioGraph,
      clearReconnectTimer,
      echoCancellation,
      ensureBackgroundKeepAlive,
      ensurePersistentOutputPipeline,
      finalizeStreamingTurns,
      flushBgSpeechChunks,
      flushSuspendedBuffers,
      notifyInBackground,
      scheduleAudioBuffer,
      setSessionPhase,
      stopPlaybackQueue,
      syncSpeakerRouting,
      vibe,
      voice,
    ]
  );

  // Silence Keep-Alive: if Maya & user are both silent for 12s while live in foreground, nudge Maya to speak
  useEffect(() => {
    if (phase !== "listening" || isMuted || needsAudioUnlock) return;

    const timer = window.setInterval(() => {
      if (
        document.visibilityState === "hidden" ||
        phaseRef.current !== "listening" ||
        isMutedRef.current ||
        needsAudioUnlockRef.current
      ) {
        return;
      }
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      if (Date.now() - lastActivityAtRef.current >= SILENCE_NUDGE_MS) {
        lastActivityAtRef.current = Date.now();
        wsRef.current.send(JSON.stringify({ type: "nudge" }));
      }
    }, 2000);

    return () => window.clearInterval(timer);
  }, [phase, isMuted, needsAudioUnlock]);

  // Passive "माया" Wake-Word & Background Voice-Activation Monitor
  useEffect(() => {
    if (!autoStartOnSpeak || phase !== "idle" || isTestingMic) {
      setIsWakeWordListening(false);
      speechRecRunningRef.current = false;
      return;
    }

    let cancelled = false;
    let armTimer = 0;
    let recRestartTimer = 0;
    let recognition: SpeechRecognitionInstance | null = null;
    let wakeTriggered = false;

    const triggerWakeStart = (followUpCommand?: string) => {
      if (cancelled || wakeTriggered || phaseRef.current !== "idle") return;
      wakeTriggered = true;
      speechRecRunningRef.current = false;
      setIsWakeWordListening(false);
      if (processorRef.current) {
        processorRef.current.onaudioprocess = null;
      }
      if (recognition) {
        try {
          recognition.onresult = null;
          recognition.onend = null;
          recognition.onerror = null;
          recognition.stop();
        } catch {
          // Ignore
        }
        recognition = null;
      }
      playWakeChime();
      onWakeActivatedRef.current?.();
      notifyInBackground(
        "माया ऑन हो गई है",
        followUpCommand || "माया आपकी बात सुन रही है — सीधे बोलें।"
      );
      const capturedPreRoll = [...preRollChunksRef.current];
      void startSession(
        followUpCommand ? undefined : capturedPreRoll,
        undefined,
        followUpCommand
      );
    };

    const startSpeechWakeDetector = () => {
      if (cancelled || wakeTriggered || phaseRef.current !== "idle") return;
      if (wakeWordModeRef.current !== "wake-word") return;
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        speechRecRunningRef.current = false;
        setIsWakeWordListening(false);
        return;
      }

      try {
        const rec = new Ctor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 3;
        rec.lang = getSpeechRecLang(languageRef.current);

        rec.onresult = (ev) => {
          if (cancelled || wakeTriggered || phaseRef.current !== "idle") return;
          const results = ev.results;
          if (!results) return;
          const startIdx = Math.max(0, ev.resultIndex ?? 0);
          for (let i = startIdx; i < results.length; i++) {
            const res = results[i];
            if (!res) continue;
            for (let alt = 0; alt < res.length; alt++) {
              const txt = res[alt]?.transcript ?? "";
              if (txt && MAYA_WAKE_REGEX.test(txt)) {
                const followUp = res.isFinal
                  ? extractCommandAfterWakeWord(txt)
                  : "";
                triggerWakeStart(followUp);
                return;
              }
            }
          }
        };

        rec.onerror = (ev) => {
          speechRecRunningRef.current = false;
          setIsWakeWordListening(false);
          if (
            ev.error === "not-allowed" ||
            ev.error === "service-not-allowed" ||
            ev.error === "audio-capture"
          ) {
            return;
          }
        };

        rec.onend = () => {
          speechRecRunningRef.current = false;
          setIsWakeWordListening(false);
          if (
            !cancelled &&
            !wakeTriggered &&
            autoStartRef.current &&
            phaseRef.current === "idle" &&
            wakeWordModeRef.current === "wake-word" &&
            document.visibilityState === "visible"
          ) {
            window.clearTimeout(recRestartTimer);
            recRestartTimer = window.setTimeout(() => {
              startSpeechWakeDetector();
            }, 600);
          }
        };

        recognition = rec;
        rec.start();
        speechRecRunningRef.current = true;
        setIsWakeWordListening(true);
      } catch {
        speechRecRunningRef.current = false;
        setIsWakeWordListening(false);
      }
    };

    const armPassiveListener = async () => {
      if (autoLaunchingRef.current) {
        await new Promise<void>((resolve) => {
          armTimer = window.setTimeout(resolve, 350);
        });
      }
      if (cancelled || !autoStartRef.current || phaseRef.current !== "idle") return;

      const waitMs = Math.max(0, cooldownUntilRef.current - Date.now());
      if (waitMs > 0) {
        setStatusNotice("माया वेक-वर्ड सुनने के लिए तैयार हो रही है...");
        await new Promise<void>((resolve) => {
          armTimer = window.setTimeout(resolve, waitMs);
        });
      }
      if (cancelled || !autoStartRef.current || phaseRef.current !== "idle") return;

      try {
        const canReusePassiveMic = Boolean(
          micStreamRef.current?.getAudioTracks().some(
            (t) => t.readyState === "live" && t.enabled
          ) &&
            inputCtxRef.current &&
            inputCtxRef.current.state !== "closed"
        );

        let stream: MediaStream;
        let inputCtx: AudioContext;
        let inputAnalyser: AnalyserNode;

        if (canReusePassiveMic && micStreamRef.current && inputCtxRef.current) {
          stream = micStreamRef.current;
          inputCtx = inputCtxRef.current;
          if (inputCtx.state !== "running") {
            await inputCtx.resume().catch(() => {});
          }
          if (!inputSourceRef.current || !inputAnalyserRef.current) {
            const source = inputCtx.createMediaStreamSource(stream);
            inputSourceRef.current = source;
            const analyser = inputCtx.createAnalyser();
            analyser.fftSize = 256;
            inputAnalyserRef.current = analyser;
            source.connect(analyser);
          }
          inputAnalyser = inputAnalyserRef.current!;
        } else {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
              ...(selectedMicIdRef.current
                ? { deviceId: { ideal: selectedMicIdRef.current } }
                : {}),
            },
          });
          if (cancelled || phaseRef.current !== "idle") {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          try {
            window.localStorage.setItem("maya_mic_granted", "1");
          } catch {
            // Ignore
          }
          micStreamRef.current = stream;

          inputCtx = createAudioContext(16000);
          inputCtxRef.current = inputCtx;
          if (inputCtx.state !== "running") {
            await inputCtx.resume().catch(() => {});
          }

          const source = inputCtx.createMediaStreamSource(stream);
          inputSourceRef.current = source;
          const analyser = inputCtx.createAnalyser();
          analyser.fftSize = 256;
          inputAnalyserRef.current = analyser;
          source.connect(analyser);
          inputAnalyser = analyser;
        }

        const processor = inputCtx.createScriptProcessor(2048, 1, 1);
        const silentGain = silentGainRef.current ?? inputCtx.createGain();
        silentGain.gain.value = 0;
        silentGainRef.current = silentGain;

        inputAnalyser.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(inputCtx.destination);
        processorRef.current = processor;

        preRollChunksRef.current = [];
        consecutiveSpeechFramesRef.current = 0;
        setIsVoiceTriggerArmed(true);
        if (backgroundListenRef.current) {
          ensureBackgroundKeepAlive();
        }

        startSpeechWakeDetector();

        setStatusNotice(
          wakeWordModeRef.current === "wake-word"
            ? "“माया” बोलें — ऐप के बाहर होने पर भी सुनकर तुरंत ऑन हो जाएगी।"
            : "वॉइस फ़िल्टर चालू है — सीधे बोलें, माया अपने आप ऑन हो जाएगी।"
        );

        processor.onaudioprocess = (event) => {
          if (cancelled || wakeTriggered || phaseRef.current !== "idle") return;
          const rawChannel = event.inputBuffer.getChannelData(0);
          const rms = computeRms(rawChannel);

          const resampled = downsampleFloat32(rawChannel, inputCtx.sampleRate, 16000);
          const base64Pcm = float32ToPcm16Base64(resampled);

          const buffer = preRollChunksRef.current;
          buffer.push(base64Pcm);
          if (buffer.length > 7) {
            buffer.shift();
          }

          // When Wake-Word SpeechRecognition is actively running in foreground,
          // let it enforce "माया" cleanly. When outside the app (hidden) or unsupported,
          // use the active background mic RMS so calling out outside the app still wakes Maya!
          const useRmsFallback =
            wakeWordModeRef.current === "any-speech" ||
            !speechRecRunningRef.current ||
            document.visibilityState === "hidden";

          if (!useRmsFallback) return;

          const threshold = SENSITIVITY_THRESHOLDS[sensitivityRef.current];
          if (rms >= threshold) {
            consecutiveSpeechFramesRef.current += 1;
          } else {
            consecutiveSpeechFramesRef.current = Math.max(
              0,
              consecutiveSpeechFramesRef.current - 1
            );
          }

          const requiredFrames =
            wakeWordModeRef.current === "wake-word" ? 3 : 2;
          if (
            consecutiveSpeechFramesRef.current >= requiredFrames ||
            rms >= threshold * 1.55
          ) {
            triggerWakeStart();
          }
        };
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error && err.name === "NotAllowedError"
              ? "“माया” बोलकर ऑन करने के लिए माइक अनुमति ज़रूरी है।"
              : "माइक वेक-वर्ड फ़िल्टर चालू नहीं हो सका।"
          );
          cleanupAudioGraph();
        }
      }
    };

    const onVisibilityRestartSpeechRec = () => {
      if (
        document.visibilityState === "visible" &&
        !cancelled &&
        !wakeTriggered &&
        phaseRef.current === "idle" &&
        wakeWordModeRef.current === "wake-word" &&
        !speechRecRunningRef.current
      ) {
        startSpeechWakeDetector();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityRestartSpeechRec);
    void armPassiveListener();

    return () => {
      cancelled = true;
      window.clearTimeout(armTimer);
      window.clearTimeout(recRestartTimer);
      document.removeEventListener("visibilitychange", onVisibilityRestartSpeechRec);
      speechRecRunningRef.current = false;
      setIsWakeWordListening(false);
      if (recognition) {
        try {
          recognition.onresult = null;
          recognition.onend = null;
          recognition.onerror = null;
          recognition.stop();
        } catch {
          // Ignore
        }
        recognition = null;
      }
      if (phaseRef.current === "idle") {
        cleanupAudioGraph();
        if (!autoStartRef.current) {
          setStatusNotice(null);
        }
      }
    };
  }, [
    autoStartOnSpeak,
    wakeWordMode,
    language,
    phase,
    isTestingMic,
    echoCancellation,
    cleanupAudioGraph,
    ensureBackgroundKeepAlive,
    notifyInBackground,
    startSession,
  ]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const updateLiveVibe = useCallback((nextVibe: MayaVibe) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "updateVibe", vibe: nextVibe }));
    }
  }, []);

  const updateLiveLanguage = useCallback((nextLanguage: MayaLanguage) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: "updateLanguage", language: nextLanguage })
      );
    }
  }, []);

  const updateAppAccess = useCallback((enabled: boolean) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "updateAppAccess", enabled }));
    }
  }, []);

  const updateContactsSummary = useCallback((summary: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: "updateContacts", contactsSummary: summary })
      );
    }
  }, []);

  const sendVideoFrame = useCallback((base64Jpeg: string) => {
    if (!base64Jpeg) return;
    if (
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN &&
      (phaseRef.current === "listening" || phaseRef.current === "speaking")
    ) {
      wsRef.current.send(JSON.stringify({ type: "video", data: base64Jpeg }));
    }
  }, []);

  const clearTranscript = useCallback(() => {
    activeUserTurnIdRef.current = null;
    activeMayaTurnIdRef.current = null;
    setTranscript([]);
  }, []);

  const sendTextMessage = useCallback(
    async (rawText: string, optionalImageBase64?: string | null) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;

      finalizeStreamingTurns();
      const userMsg: TranscriptMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        speaker: "user",
        text: trimmed,
        timestamp: Date.now(),
        mode: "text",
        isStreaming: false,
      };
      setTranscript((prev) => [...prev, userMsg]);
      lastActivityAtRef.current = Date.now();

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        if (optionalImageBase64) {
          wsRef.current.send(
            JSON.stringify({ type: "video", data: optionalImageBase64 })
          );
        }
        wsRef.current.send(JSON.stringify({ type: "text", text: trimmed }));
        return;
      }

      setIsSendingText(true);
      setErrorMessage(null);
      try {
        const historyPayload = transcriptRef.current.slice(-16).map((item) => ({
          role: item.speaker,
          text: item.text,
        }));
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            vibe: vibeRef.current,
            language: languageRef.current,
            allowApps: allowAppLaunchRef.current,
            contactsSummary: contactsSummaryRef.current,
            ...(optionalImageBase64 ? { image: optionalImageBase64 } : {}),
            history: historyPayload,
          }),
        });
      const rawTextBody = await res.text();
      let data: {
        reply?: string;
        error?: string;
        actions?: Array<{
          type?: string;
          appName?: string;
          query?: string;
          contactName?: string;
          phoneNumber?: string;
          recipient?: string;
          messageText?: string;
          platform?: "whatsapp" | "sms" | "email";
          subject?: string;
        }>;
      } = {};
      if (rawTextBody.trim()) {
        try {
          data = JSON.parse(rawTextBody) as typeof data;
        } catch {
          data = {
            error:
              res.status === 503
                ? "अभी AI मॉडल पर बहुत ज़्यादा ट्रैफ़िक (503) है। कृपया कुछ सेकंड बाद दोबारा प्रयास करें।"
                : "माया जवाब लिखने में असफल रही।",
          };
        }
      }
      if (!res.ok) {
        throw new Error(
          data.error ||
            (res.status === 503
              ? "अभी AI मॉडल पर बहुत ज़्यादा ट्रैफ़िक (503) है। कृपया कुछ सेकंड बाद दोबारा प्रयास करें।"
              : "माया जवाब लिखने में असफल रही।")
        );
      }

      if (Array.isArray(data.actions)) {
        for (const act of data.actions) {
          if (act.type === "createAiMedia") {
            const rawAct = act as {
              mediaType?: string;
              prompt?: string;
              aspectRatio?: string;
            };
            if (rawAct.prompt) {
              const mediaType = rawAct.mediaType === "video" ? "video" : "image";
              const aspectRatio =
                rawAct.aspectRatio === "16:9" || rawAct.aspectRatio === "9:16"
                  ? rawAct.aspectRatio
                  : mediaType === "video"
                  ? "16:9"
                  : "1:1";
              onCreateAiMediaRequestRef.current?.({
                mediaType,
                prompt: rawAct.prompt,
                aspectRatio,
              });
            }
          } else if (act.type === "deviceStandby") {
            const rawAct = act as { mode?: string; reason?: string };
            if (rawAct.mode === "wake") {
              onDeviceStandbyRequestRef.current?.("wake", rawAct.reason);
            } else {
              enterStandbyMode(rawAct.reason);
            }
          } else if (act.type === "openProxyStudio") {
            const rawProxy = act as { mode?: string; targetUrl?: string };
            const mode =
              rawProxy.mode === "freefire" || rawProxy.mode === "browser"
                ? rawProxy.mode
                : "create";
            onOpenProxyStudioRequestRef.current?.({
              mode,
              targetUrl: rawProxy.targetUrl,
            });
          } else if (allowAppLaunchRef.current) {
            if (act.type === "openApp" && act.appName) {
              onOpenAppRequestRef.current?.(act.appName, act.query);
            } else if (act.type === "callContact" && (act.contactName || act.phoneNumber)) {
              onCallContactRequestRef.current?.(act.contactName, act.phoneNumber);
            } else if (act.type === "composeMessage" && act.messageText) {
              onComposeMessageRequestRef.current?.({
                recipient: act.recipient || "संपर्क",
                messageText: act.messageText,
                platform:
                  act.platform === "sms" || act.platform === "email"
                    ? act.platform
                    : "whatsapp",
                phoneNumber: act.phoneNumber,
                subject: act.subject,
              });
            }
          }
        }
      }

      const replyText = (data.reply ?? "").trim();
      if (replyText) {
        setTranscript((prev) => [
          ...prev,
          {
            id: `maya-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            speaker: "maya",
            text: replyText,
            timestamp: Date.now(),
            mode: "text",
            isStreaming: false,
          },
        ]);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "संदेश भेजने में समस्या आई।"
      );
    } finally {
      setIsSendingText(false);
    }
  }, [finalizeStreamingTurns]);

  // Session duration timer
  useEffect(() => {
    if (phase !== "listening" && phase !== "speaking") return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Meter levels loop when session, mic test, or passive voice trigger is active
  useEffect(() => {
    const active =
      phase === "listening" ||
      phase === "speaking" ||
      isTestingMic ||
      isVoiceTriggerArmed;
    if (!active) {
      setInputLevel(0);
      setOutputLevel(0);
      return;
    }

    const inScratch = new Uint8Array(new ArrayBuffer(256));
    const outScratch = new Uint8Array(new ArrayBuffer(256));
    let rafId = 0;
    let frameCount = 0;

    const tick = () => {
      frameCount++;
      if (frameCount % 2 === 0) {
        const nextIn = isMutedRef.current
          ? 0
          : computeAnalyserLevel(inputAnalyserRef.current, inScratch);
        const nextOut = computeAnalyserLevel(outputAnalyserRef.current, outScratch);
        setInputLevel(nextIn);
        setOutputLevel(nextOut);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isTestingMic, isVoiceTriggerArmed]);

  // Direct ON on Launch + Return from Phone Home Screen / Background Recovery
  useEffect(() => {
    const hasSavedMicGrant = () => {
      try {
        return window.localStorage.getItem("maya_mic_granted") === "1";
      } catch {
        return false;
      }
    };

    const tryAutoLaunchIfPermitted = async (isInitialMount: boolean) => {
      if (!directStartOnOpenRef.current || userStoppedRef.current) return;
      if (phaseRef.current !== "idle") return;

      autoLaunchingRef.current = true;
      try {
        if (navigator.permissions?.query) {
          const perm = await navigator.permissions.query({
            name: "microphone" as PermissionName,
          });
          if (perm.state === "granted") {
            void startSession();
            return;
          }
          if (perm.state === "prompt" && isInitialMount) {
            setStatusNotice(
              "होम स्क्रीन वॉइस तैयार है — एक बार बात शुरू करें दबाकर माइक अनुमति दें, फिर हर बार खोलते ही सीधे ऑन होगा।"
            );
          }
        } else if (hasSavedMicGrant()) {
          void startSession();
          return;
        } else if (isInitialMount) {
          setStatusNotice(
            "होम स्क्रीन वॉइस तैयार है — एक बार बात शुरू करें दबाएं, फिर हर बार होम स्क्रीन से सीधे ऑन होगा।"
          );
        }
      } catch {
        if (hasSavedMicGrant()) {
          void startSession();
          return;
        }
        if (isInitialMount) {
          setStatusNotice(
            "होम स्क्रीन वॉइस तैयार है — आवाज़ शुरू करने के लिए बात शुरू करें दबाएं।"
          );
        }
      } finally {
        autoLaunchingRef.current = false;
      }
    };

    if (!initialLaunchHandledRef.current) {
      initialLaunchHandledRef.current = true;
      void tryAutoLaunchIfPermitted(true);
    }

    const handleVisibilityOrReturn = () => {
      if (document.visibilityState === "visible") {
        void unlockAudio();
        if (
          backgroundListenRef.current &&
          (phaseRef.current === "listening" ||
            phaseRef.current === "speaking" ||
            isVoiceTriggerArmed)
        ) {
          ensureBackgroundKeepAlive();
        }
        void tryAutoLaunchIfPermitted(false);
      } else if (
        document.visibilityState === "hidden" &&
        backgroundListenRef.current &&
        (phaseRef.current === "listening" ||
          phaseRef.current === "speaking" ||
          isVoiceTriggerArmed)
      ) {
        ensureBackgroundKeepAlive();
        void inputCtxRef.current?.resume().catch(() => {});
        void outputCtxRef.current?.resume().catch(() => {});
        if (speakerAudioRef.current?.paused && speakerAudioRef.current.srcObject) {
          void speakerAudioRef.current.play().catch(() => {});
        }
        syncSpeakerRouting();
      }
    };

    const handleWindowBlur = () => {
      if (
        backgroundListenRef.current &&
        (phaseRef.current === "listening" ||
          phaseRef.current === "speaking" ||
          isVoiceTriggerArmed)
      ) {
        ensureBackgroundKeepAlive();
        void inputCtxRef.current?.resume().catch(() => {});
        void outputCtxRef.current?.resume().catch(() => {});
        if (speakerAudioRef.current?.paused && speakerAudioRef.current.srcObject) {
          void speakerAudioRef.current.play().catch(() => {});
        }
      }
    };

    const handleGestureUnlock = () => {
      void unlockAudio();
      if (
        backgroundListenRef.current &&
        (phaseRef.current === "listening" ||
          phaseRef.current === "speaking" ||
          isVoiceTriggerArmed)
      ) {
        ensureBackgroundKeepAlive();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityOrReturn);
    window.addEventListener("pageshow", handleVisibilityOrReturn);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("pointerdown", handleGestureUnlock, { passive: true });
    window.addEventListener("touchstart", handleGestureUnlock, { passive: true });
    window.addEventListener("touchend", handleGestureUnlock, { passive: true });
    window.addEventListener("click", handleGestureUnlock, { passive: true });
    window.addEventListener("keydown", handleGestureUnlock, { passive: true });

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrReturn);
      window.removeEventListener("pageshow", handleVisibilityOrReturn);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("pointerdown", handleGestureUnlock);
      window.removeEventListener("touchstart", handleGestureUnlock);
      window.removeEventListener("touchend", handleGestureUnlock);
      window.removeEventListener("click", handleGestureUnlock);
      window.removeEventListener("keydown", handleGestureUnlock);
    };
  }, [
    ensureBackgroundKeepAlive,
    isVoiceTriggerArmed,
    startSession,
    syncSpeakerRouting,
    unlockAudio,
  ]);

  // Refresh available microphone & speaker devices
  const refreshAudioDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const mics: AudioDeviceInfo[] = [];
      const speakers: AudioDeviceInfo[] = [];
      let micIdx = 1;
      let spkIdx = 1;
      for (const dev of devices) {
        if (dev.kind === "audioinput") {
          mics.push({
            deviceId: dev.deviceId,
            label: dev.label || `माइक्रोफ़ोन ${micIdx++}`,
          });
        } else if (dev.kind === "audiooutput") {
          speakers.push({
            deviceId: dev.deviceId,
            label: dev.label || `स्पीकर ${spkIdx++}`,
          });
        }
      }
      setMicDevices(mics);
      setSpeakerDevices(speakers);
    } catch {
      // Ignore enumerateDevices errors
    }
  }, []);

  useEffect(() => {
    void refreshAudioDevices();
    const md = navigator.mediaDevices;
    if (!md?.addEventListener) return;
    const onDeviceChange = () => {
      void refreshAudioDevices();
    };
    md.addEventListener("devicechange", onDeviceChange);
    return () => {
      md.removeEventListener("devicechange", onDeviceChange);
    };
  }, [refreshAudioDevices]);

  // Refresh device labels after mic permission is acquired
  useEffect(() => {
    if (phase === "listening" || isTestingMic || isVoiceTriggerArmed) {
      void refreshAudioDevices();
    }
  }, [phase, isTestingMic, isVoiceTriggerArmed, refreshAudioDevices]);

  // Live speaker volume & output device (setSinkId) updates
  useEffect(() => {
    if (speakerGainRef.current && outputCtxRef.current) {
      speakerGainRef.current.gain.setTargetAtTime(
        speakerVolume,
        outputCtxRef.current.currentTime,
        0.04
      );
    }
  }, [speakerVolume]);

  useEffect(() => {
    const speakerEl = speakerAudioRef.current as
      | (HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> })
      | null;
    if (speakerEl && typeof speakerEl.setSinkId === "function" && selectedSpeakerId) {
      void speakerEl.setSinkId(selectedSpeakerId).catch(() => {});
    }
  }, [selectedSpeakerId]);

  // Sync Background Keep-Alive, Heartbeat & MediaSession API for Background + Screen Lock
  useEffect(() => {
    const active =
      phase === "listening" || phase === "speaking" || isVoiceTriggerArmed;
    if (!active || !backgroundListen) {
      stopBackgroundKeepAlive();
      return;
    }

    ensureBackgroundKeepAlive();

    const heartbeat = window.setInterval(() => {
      if (!backgroundListenRef.current) return;
      if (inputCtxRef.current && inputCtxRef.current.state === "suspended") {
        void inputCtxRef.current.resume().catch(() => {});
      }
      if (outputCtxRef.current && outputCtxRef.current.state === "suspended") {
        void outputCtxRef.current.resume().catch(() => {});
      }
      if (speakerAudioRef.current && speakerAudioRef.current.paused) {
        void speakerAudioRef.current.play().catch(() => {});
      }
      ensureBackgroundKeepAlive();
    }, 1500);

    if ("mediaSession" in navigator) {
      try {
        const armedOnly = phase === "idle" && isVoiceTriggerArmed;
        navigator.mediaSession.metadata = new MediaMetadata({
          title: armedOnly
            ? "माया सुन रही है — बोलें 'माया'"
            : isMuted
            ? "माया (माइक म्यूट)"
            : "माया बैकग्राउंड और लॉक स्क्रीन पर सुन रही है",
          artist: "माया वॉइस असिस्टेंट",
          album: "बैकग्राउंड व वेक-वर्ड मोड",
        });
        navigator.mediaSession.playbackState =
          armedOnly || !isMuted ? "playing" : "paused";
        navigator.mediaSession.setActionHandler("play", () => {
          if (phaseRef.current === "idle") {
            playWakeChime();
            void startSession();
            return;
          }
          setIsMuted(false);
          void unlockAudio();
          ensureBackgroundKeepAlive();
        });
        navigator.mediaSession.setActionHandler("pause", () => {
          setIsMuted(true);
        });
        navigator.mediaSession.setActionHandler("stop", () => {
          stopSession();
        });
      } catch {
        // Ignore MediaSession errors on unsupported browsers
      }
    }

    return () => {
      window.clearInterval(heartbeat);
      if ("mediaSession" in navigator) {
        try {
          navigator.mediaSession.setActionHandler("play", null);
          navigator.mediaSession.setActionHandler("pause", null);
          navigator.mediaSession.setActionHandler("stop", null);
        } catch {
          // Ignore
        }
      }
    };
  }, [
    backgroundListen,
    ensureBackgroundKeepAlive,
    isMuted,
    isVoiceTriggerArmed,
    phase,
    startSession,
    stopBackgroundKeepAlive,
    stopSession,
    unlockAudio,
  ]);

  // Screen WakeLock only when user enables keepScreenAwake and NOT in Standby ("मोबाइल बंद")
  useEffect(() => {
    const shouldKeepAwake =
      keepScreenAwake &&
      !isStandbyActive &&
      (phase === "listening" || phase === "speaking" || isVoiceTriggerArmed);
    if (!shouldKeepAwake) return;

    type WakeSentinel = { release: () => Promise<void> };
    const navWithWakeLock = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<WakeSentinel> };
    };
    if (!navWithWakeLock.wakeLock) return;

    let sentinel: WakeSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        if (document.visibilityState === "visible" && !cancelled) {
          sentinel = await navWithWakeLock.wakeLock!.request("screen");
        }
      } catch {
        // Ignore wake lock rejection
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible" && !sentinel) {
        void acquire();
      }
    };

    void acquire();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      if (sentinel) {
        sentinel.release().catch(() => {});
        sentinel = null;
      }
    };
  }, [keepScreenAwake, isStandbyActive, phase, isVoiceTriggerArmed]);

  useEffect(() => {
    return () => {
      stopSession({ releaseMic: true });
    };
  }, [stopSession]);

  return {
    phase,
    isMuted,
    isTestingMic,
    isVoiceTriggerArmed,
    isWakeWordListening,
    needsAudioUnlock,
    isBackgroundActive,
    isSendingText,
    errorMessage,
    statusNotice,
    elapsedSeconds,
    inputLevel,
    outputLevel,
    transcript,
    micDevices,
    speakerDevices,
    inputAnalyserRef,
    outputAnalyserRef,
    startSession: (voiceOverride?: MayaVoice) =>
      startSession(undefined, voiceOverride),
    stopSession,
    enterStandbyMode,
    toggleMute,
    unlockAudio,
    stopPlaybackQueue,
    startMicTest,
    stopMicTest,
    refreshAudioDevices,
    updateLiveVibe,
    updateLiveLanguage,
    updateAppAccess,
    updateContactsSummary,
    sendVideoFrame,
    sendTextMessage,
    clearTranscript,
    clearError: () => setErrorMessage(null),
  };
}
