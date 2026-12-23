import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CameraOff,
  Check,
  Copy,
  ExternalLink,
  Film,
  Headphones,
  ImagePlus,
  MessageSquare,
  Mic,
  MicOff,
  Moon,
  Pencil,
  Phone,
  PhoneOff,
  PictureInPicture2,
  Power,
  Radio,
  RotateCcw,
  Server,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  SwitchCamera,
  Trash2,
  Volume2,
  Waves,
  X,
} from "lucide-react";
import mahiPortraitImg from "./assets/images/mahi_portrait_1796442894445.jpg";
import mahiGirlfriendLookImg from "./assets/images/mahi_girlfriend_look_1796443420009.jpg";
import { AcousticStageCanvas } from "./components/AcousticStageCanvas";
import { ConversationTranscript } from "./components/ConversationTranscript";
import {
  FilmStagePlayer,
  FILM_CATALOG,
  type FilmId,
} from "./components/FilmStagePlayer";
import {
  FreeAiStudio,
  type ExternalAiMediaRequest,
  type ExternalPhotoEditRequest,
} from "./components/FreeAiStudio";
import {
  FreeProxyStudio,
  type ExternalProxyRequest,
} from "./components/FreeProxyStudio";
import { Maya3DStage } from "./components/Maya3DStage";
import { PhoneAppLauncher } from "./components/PhoneAppLauncher";
import {
  OfflineIndicator,
  PWAInstallButton,
} from "./components/PWAInstallButton";
import {
  ALL_VOICE_OPTIONS,
  LANGUAGE_OPTIONS,
  StudioSettingsContent,
  StudioSettingsModal,
  getContrastTextColor,
} from "./components/StudioSettingsPanel";
import { useCameraVision } from "./hooks/useCameraVision";
import { useFloatingMiniWindow } from "./hooks/useFloatingMiniWindow";
import { usePWAInstall } from "./hooks/usePWAInstall";
import {
  SENSITIVITY_THRESHOLDS,
  useMayaLiveSession,
  type ComposeMessageRequest,
  type CreateAiMediaRequest,
  type MayaLanguage,
  type MayaVibe,
  type MayaVoice,
  type OpenProxyStudioRequest,
  type SessionPhase,
  type VoiceTriggerSensitivity,
  type WakeWordMode,
} from "./hooks/useMayaLiveSession";
import {
  DEFAULT_PHONE_APPS,
  buildComposeMessageLinks,
  resolveContactMatch,
  resolvePhoneApp,
  triggerAppDeepLink,
  type ComposedMessageAction,
  type PhoneAppEntry,
  type PhoneContact,
  type ResolvedAppLaunch,
} from "./lib/phoneApps";
import type {
  JarvisAnimationPreset,
  Stage3DMode,
} from "./three/createJarvisHologram";

type GirlModelId = "real" | "roses" | "studio" | "girlfriend" | "custom";

interface GirlModelOption {
  id: GirlModelId;
  label: string;
  src: string;
  alt: string;
}

const GIRL_MODELS: GirlModelOption[] = [
  {
    id: "real",
    label: "रियल ह्यूमन",
    src: "/assets/aistudio/IMG_27dda3ea-a10b-40c1-9b22-770f2198957c_8385980d.jpg",
    alt: "आसमानी कुर्ती, झुमके और बिंदी में माया की रियल ह्यूमन छवि",
  },
  {
    id: "roses",
    label: "गुलाब एनीमे",
    src: "/assets/aistudio/IMG_d340ea4a-c6ca-431e-b2ad-cd2f423fe5dc_5f886af6.jpg",
    alt: "क्रीम कोट में लाल गुलाब लिए माया का एनीमे चित्र",
  },
  {
    id: "studio",
    label: "स्टूडियो गर्ल",
    src: mahiPortraitImg,
    alt: "स्टूडियो हेडफ़ोन पहने माया का पोर्ट्रेट",
  },
  {
    id: "girlfriend",
    label: "क्यूट गर्लफ्रेंड",
    src: mahiGirlfriendLookImg,
    alt: "स्वेटर में मुस्कुराती हुई माया का प्यारा पोर्ट्रेट",
  },
];

interface VibeOption {
  id: MayaVibe;
  label: string;
  summary: string;
}

const VIBE_OPTIONS: VibeOption[] = [
  {
    id: "sass",
    label: "चुलबुला अंदाज़",
    summary: "तेज़ वन-लाइनर्स, हल्की छेड़छाड़ और प्यारा आत्मविश्वास।",
  },
  {
    id: "roast",
    label: "फुल रोस्ट",
    summary: "मज़ेदार तंज़ और ज़बरदस्त कॉमिक टाइमिंग — फिर भी पूरी मदद।",
  },
  {
    id: "chill",
    label: "कूल और शार्प",
    summary: "सुकून भरी बातचीत, स्मार्ट ह्यूमर और लेट-नाइट कॉल वाला मूड।",
  },
  {
    id: "girlfriend",
    label: "क्यूट गर्लफ्रेंड",
    summary: "प्यारी बातें, मीठी छेड़छाड़, अपनापन और दिल जीतने वाला अंदाज़।",
  },
];

const VOICE_OPTIONS = ALL_VOICE_OPTIONS;

interface ConversationSpark {
  id: string;
  category: string;
  prompt: string;
  angle: string;
}

const CONVERSATION_SPARKS: ConversationSpark[] = [
  {
    id: "excuse",
    category: "डेली रोस्ट",
    prompt: "माया, आज सुबह चार बार अलार्म बंद करने का मेरा बहाना कैसा लगा?",
    angle: "माया की मज़ेदार टाइमिंग और चुलबुले वन-लाइनर्स आज़माएं।",
  },
  {
    id: "debate",
    category: "मज़ेदार बहस",
    prompt: "चलो बताओ, पिज़्ज़ा पर पाइनएप्पल डालना सही है या अपराध?",
    angle: "तेज़ बातचीत शुरू होती है — आप बीच में कभी भी बोल सकते हैं।",
  },
  {
    id: "pep-talk",
    category: "हौसला अफ़ज़ाई",
    prompt: "मेरी अगली बड़ी मीटिंग से पहले मुझे एकदम सच्चा मोटिवेशन दो।",
    angle: "हल्के मज़ाक के साथ असली आत्मविश्वास बढ़ाने वाला अंदाज़।",
  },
  {
    id: "cute-checkin",
    category: "प्यारी गपशप",
    prompt: "सुनो माया, आज दिन बहुत थकाने वाला था — मेरा मूड अच्छा करो ना।",
    angle: "क्यूट गर्लफ्रेंड अंदाज़ में मीठी बातें और अपनापन सुनें।",
  },
];

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getPhaseLabel(
  phase: SessionPhase,
  isMuted: boolean,
  isTestingMic: boolean,
  isVoiceTriggerArmed: boolean,
  isWakeWordListening: boolean
): string {
  if (isTestingMic) return "माइक जांच चालू";
  if (phase === "idle" && isVoiceTriggerArmed) {
    return isWakeWordListening ? "“माया” बोलने का इंतज़ार" : "वॉइस फ़िल्टर चालू";
  }
  switch (phase) {
    case "connecting":
      return "कॉल जुड़ रही है";
    case "listening":
      return isMuted ? "माइक म्यूट है" : "आपकी आवाज़ सुन रही है";
    case "speaking":
      return "माया बोल रही है";
    case "error":
      return "कनेक्शन में समस्या";
    default:
      return "बातचीत के लिए तैयार";
  }
}

interface PendingAppLaunch extends ResolvedAppLaunch {
  query?: string;
}

const STORAGE_ALLOW_APPS_KEY = "maya_allow_phone_apps";
const STORAGE_CUSTOM_APPS_KEY = "maya_custom_phone_apps";
const STORAGE_CONTACTS_KEY = "maya_phone_contacts";
const STORAGE_DIRECT_START_KEY = "maya_direct_start_on_open";
const STORAGE_AUTO_SPEAK_KEY = "maya_auto_start_on_speak";
const STORAGE_WAKE_MODE_KEY = "maya_wake_word_mode";
const STORAGE_BACKGROUND_LISTEN_KEY = "maya_background_listen";
const STORAGE_BG_NOTIFY_KEY = "maya_bg_notifications";
const STORAGE_VOICE_KEY = "maya_voice";
const STORAGE_LANGUAGE_KEY = "maya_language";
const STORAGE_ACCENT_COLOR_KEY = "maya_accent_color";
const STORAGE_STAGE3D_MODE_KEY = "maya_stage_3d_mode_v2";
const STORAGE_ANIM_PRESET_KEY = "maya_3d_anim_preset";
const STORAGE_ANIM_SPEED_KEY = "maya_3d_anim_speed";
const STORAGE_KEEP_AWAKE_KEY = "maya_keep_screen_awake";
const STORAGE_MIC_ID_KEY = "maya_mic_device_id";
const STORAGE_CAMERA_ID_KEY = "maya_camera_device_id";
const STORAGE_AUTO_CAMERA_KEY = "maya_auto_camera_on_call";
const STORAGE_SPEAKER_ID_KEY = "maya_speaker_device_id";
const STORAGE_SPEAKER_VOL_KEY = "maya_speaker_volume";
const STORAGE_MODEL_LOOK_KEY = "maya_model_look";
const STORAGE_CUSTOM_MODEL_IMAGE_KEY = "maya_custom_model_image";

async function compressImageFileToDataUrl(file: File): Promise<string> {
  const loadFromSrc = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image load failed"));
      el.src = src;
    });

  let objectUrl: string | null = null;
  try {
    let img: HTMLImageElement;
    try {
      objectUrl = URL.createObjectURL(file);
      img = await loadFromSrc(objectUrl);
    } catch {
      const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          typeof reader.result === "string"
            ? resolve(reader.result)
            : reject(new Error("Read failed"));
        reader.onerror = () => reject(new Error("Read failed"));
        reader.readAsDataURL(file);
      });
      img = await loadFromSrc(rawDataUrl);
    }

    const maxSide = 1024;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxSide) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || maxSide) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export default function App() {
  const [voice, setVoice] = useState<MayaVoice>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_VOICE_KEY);
      if (saved && ALL_VOICE_OPTIONS.some((v) => v.id === saved)) {
        return saved as MayaVoice;
      }
    } catch {
      // Ignore
    }
    return "Aoede";
  });
  const [language, setLanguage] = useState<MayaLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_LANGUAGE_KEY);
      if (saved && LANGUAGE_OPTIONS.some((l) => l.id === saved)) {
        return saved as MayaLanguage;
      }
    } catch {
      // Ignore
    }
    return "hi";
  });
  const [accentColor, setAccentColor] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ACCENT_COLOR_KEY);
      if (saved && /^#[0-9a-fA-F]{6}$/.test(saved)) return saved;
    } catch {
      // Ignore
    }
    return "#FF5A36";
  });
  const [stage3dMode, setStage3dMode] = useState<Stage3DMode>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_STAGE3D_MODE_KEY);
      if (saved === "jarvis" || saved === "hybrid" || saved === "girl") {
        return saved;
      }
    } catch {
      // Ignore
    }
    return "hybrid";
  });
  const [animationPreset, setAnimationPreset] = useState<JarvisAnimationPreset>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ANIM_PRESET_KEY);
      if (
        saved === "jarvis-orbit" ||
        saved === "pulse-wave" ||
        saved === "vortex-spin" ||
        saved === "levitate-calm"
      ) {
        return saved;
      }
    } catch {
      // Ignore
    }
    return "jarvis-orbit";
  });
  const [animationSpeed, setAnimationSpeed] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_ANIM_SPEED_KEY));
      if (saved >= 0.5 && saved <= 2) return saved;
    } catch {
      // Ignore
    }
    return 1;
  });
  const [vibe, setVibe] = useState<MayaVibe>("sass");
  const [echoCancellation, setEchoCancellation] = useState(true);
  const [autoStartOnSpeak, setAutoStartOnSpeak] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "wake") return true;
      const saved = window.localStorage.getItem(STORAGE_AUTO_SPEAK_KEY);
      if (saved === "0") return false;
      return true;
    } catch {
      return true;
    }
  });
  const [wakeWordMode, setWakeWordMode] = useState<WakeWordMode>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "wake") return "wake-word";
      const saved = window.localStorage.getItem(STORAGE_WAKE_MODE_KEY);
      if (saved === "any-speech" || saved === "wake-word") return saved;
    } catch {
      // Ignore
    }
    return "wake-word";
  });
  const [backgroundListen, setBackgroundListen] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_BACKGROUND_LISTEN_KEY);
      if (saved === "0") return false;
      return true;
    } catch {
      return true;
    }
  });
  const [keepScreenAwake, setKeepScreenAwake] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEEP_AWAKE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [selectedMicId, setSelectedMicId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_MIC_ID_KEY) || "default";
    } catch {
      return "default";
    }
  });
  const [selectedCameraId, setSelectedCameraId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_CAMERA_ID_KEY) || "default";
    } catch {
      return "default";
    }
  });
  const [autoCameraOnCall, setAutoCameraOnCall] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_AUTO_CAMERA_KEY);
      if (saved === "0") return false;
      return true;
    } catch {
      return true;
    }
  });
  const [selectedSpeakerId, setSelectedSpeakerId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_SPEAKER_ID_KEY) || "default";
    } catch {
      return "default";
    }
  });
  const [speakerVolume, setSpeakerVolume] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(STORAGE_SPEAKER_VOL_KEY));
      if (!Number.isNaN(saved) && saved >= 0.2 && saved <= 1.5) return saved;
    } catch {
      // Ignore
    }
    return 1;
  });
  const [directStartOnOpen, setDirectStartOnOpen] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "wake" || params.get("autostart") === "0") {
        return false;
      }
      if (params.get("autostart") === "1" || params.get("mode") === "voice") {
        return true;
      }
      const saved = window.localStorage.getItem(STORAGE_DIRECT_START_KEY);
      if (saved === "0") return false;
      return true;
    } catch {
      return true;
    }
  });
  const { isInstalled: isHomeScreenStandalone } = usePWAInstall();
  const [sensitivity, setSensitivity] = useState<VoiceTriggerSensitivity>("balanced");
  const [allowAppLaunch, setAllowAppLaunch] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ALLOW_APPS_KEY);
      if (saved === "0") return false;
      return true;
    } catch {
      return true;
    }
  });
  const [backgroundNotifications, setBackgroundNotifications] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_BG_NOTIFY_KEY);
      if (saved === "1" && typeof Notification !== "undefined" && Notification.permission === "granted") {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  });
  const [customApps, setCustomApps] = useState<PhoneAppEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_CUSTOM_APPS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as PhoneAppEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [contacts, setContacts] = useState<PhoneContact[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_CONTACTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as PhoneContact[]) : [];
    } catch {
      return [];
    }
  });
  const [pendingLaunch, setPendingLaunch] = useState<PendingAppLaunch | null>(null);
  const [pendingComposedMessage, setPendingComposedMessage] =
    useState<ComposedMessageAction | null>(null);
  const [copiedComposedId, setCopiedComposedId] = useState<string | null>(null);
  const [activeSparkId, setActiveSparkId] = useState<string>(CONVERSATION_SPARKS[0].id);
  const [customModelImage, setCustomModelImage] = useState<string | null>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_CUSTOM_MODEL_IMAGE_KEY);
      return saved && saved.startsWith("data:image/") ? saved : null;
    } catch {
      return null;
    }
  });
  const [modelLook, setModelLook] = useState<GirlModelId>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_MODEL_LOOK_KEY);
      if (
        saved === "real" ||
        saved === "roses" ||
        saved === "studio" ||
        saved === "girlfriend" ||
        saved === "custom"
      ) {
        return saved;
      }
    } catch {
      // Ignore
    }
    return "real";
  });
  const [customImageError, setCustomImageError] = useState<string | null>(null);
  const customImageInputRef = useRef<HTMLInputElement | null>(null);
  const [stageView, setStageView] = useState<
    "3d" | "camera" | "creative" | "proxy" | "2d" | "film"
  >("3d");
  const [pendingAiMediaRequest, setPendingAiMediaRequest] =
    useState<ExternalAiMediaRequest | null>(null);
  const [pendingEditPhotoRequest, setPendingEditPhotoRequest] =
    useState<ExternalPhotoEditRequest | null>(null);
  const [pendingProxyRequest, setPendingProxyRequest] =
    useState<ExternalProxyRequest | null>(null);
  const [activeFilm, setActiveFilm] = useState<FilmId>("maya-film");
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [serverHasKey, setServerHasKey] = useState<boolean | null>(null);
  const [isStandbyScreen, setIsStandbyScreen] = useState(false);
  const stopCameraRef = useRef<() => void>(() => {});

  const allPhoneApps = useMemo(
    () => [...customApps, ...DEFAULT_PHONE_APPS],
    [customApps]
  );

  const contactsSummary = useMemo(
    () =>
      contacts
        .map((c) => `${c.name}${c.relation ? ` (${c.relation})` : ""}: ${c.phone}`)
        .join("\n"),
    [contacts]
  );

  const handleOpenAppRequest = useCallback(
    (appName: string, query?: string) => {
      if (!allowAppLaunch) return;
      const launch = resolvePhoneApp(appName, allPhoneApps, query);
      setPendingLaunch({ ...launch, query });
      triggerAppDeepLink(launch.uri);
    },
    [allowAppLaunch, allPhoneApps]
  );

  const handleCallContactRequest = useCallback(
    (contactName?: string, phoneNumber?: string) => {
      if (!allowAppLaunch) return;
      const resolved = resolveContactMatch(contacts, contactName, phoneNumber);
      const uri = resolved.phone ? `tel:${resolved.phone}` : "tel:";
      setPendingLaunch({
        appName: `कॉल: ${resolved.displayName}`,
        uri,
        isMatchedFromCatalog: Boolean(resolved.contact),
        query: resolved.phone || undefined,
      });
      triggerAppDeepLink(uri);
    },
    [allowAppLaunch, contacts]
  );

  const handleComposeMessageRequest = useCallback(
    (payload: ComposeMessageRequest) => {
      if (!allowAppLaunch) return;
      const resolved = resolveContactMatch(
        contacts,
        payload.recipient,
        payload.phoneNumber
      );
      const links = buildComposeMessageLinks({
        platform: payload.platform,
        messageText: payload.messageText,
        phoneNumber: resolved.phone || payload.phoneNumber,
        email: resolved.contact?.email,
        subject: payload.subject,
      });

      let copied = false;
      if (navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(payload.messageText).catch(() => {});
        copied = true;
      }

      const id = `msg-${Date.now()}`;
      setPendingComposedMessage({
        id,
        recipient: resolved.displayName || payload.recipient,
        phoneNumber: resolved.phone || payload.phoneNumber,
        email: resolved.contact?.email,
        messageText: payload.messageText,
        platform: payload.platform,
        subject: payload.subject,
        uri: links.uri,
        fallbackUrl: links.fallbackUrl,
        copiedToClipboard: copied,
        timestamp: Date.now(),
      });
      setPendingLaunch({
        appName: `${
          payload.platform === "sms"
            ? "SMS"
            : payload.platform === "email"
            ? "ईमेल"
            : "WhatsApp"
        } मैसेज: ${resolved.displayName || payload.recipient}`,
        uri: links.uri,
        fallbackUrl: links.fallbackUrl,
        isMatchedFromCatalog: true,
        query: payload.messageText,
      });
      triggerAppDeepLink(links.uri);
    },
    [allowAppLaunch, contacts]
  );

  const handleCreateAiMediaRequest = useCallback(
    (payload: CreateAiMediaRequest) => {
      setStageView("creative");
      setPendingAiMediaRequest({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mediaType: payload.mediaType,
        prompt: payload.prompt,
        aspectRatio: payload.aspectRatio,
      });
    },
    []
  );

  const handleDeviceStandbyRequest = useCallback(
    (mode: "standby" | "wake") => {
      if (mode === "standby") {
        stopCameraRef.current();
        setIsStandbyScreen(true);
        try {
          const win = window as unknown as {
            AndroidBridge?: { lockScreen?: () => void; sleepDevice?: () => void };
            MayaNative?: { lockScreen?: () => void; sleepDevice?: () => void };
          };
          win.AndroidBridge?.lockScreen?.();
          win.AndroidBridge?.sleepDevice?.();
          win.MayaNative?.lockScreen?.();
          win.MayaNative?.sleepDevice?.();
        } catch {
          // Ignore if no native Android bridge is present
        }
      } else {
        setIsStandbyScreen(false);
      }
    },
    []
  );

  const handleWakeActivated = useCallback(() => {
    setIsStandbyScreen(false);
  }, []);

  const handleOpenProxyStudioRequest = useCallback(
    (payload: OpenProxyStudioRequest) => {
      setStageView("proxy");
      setPendingProxyRequest({
        id: `proxy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: payload.mode,
        targetUrl: payload.targetUrl,
      });
    },
    []
  );

  const {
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
    startSession,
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
    clearError,
  } = useMayaLiveSession({
    voice,
    vibe,
    language,
    echoCancellation,
    autoStartOnSpeak,
    wakeWordMode,
    backgroundListen,
    keepScreenAwake,
    backgroundNotifications,
    selectedMicId,
    selectedSpeakerId,
    speakerVolume,
    sensitivity,
    allowAppLaunch,
    directStartOnOpen,
    isStandbyActive: isStandbyScreen,
    contactsSummary,
    onOpenAppRequest: handleOpenAppRequest,
    onCallContactRequest: handleCallContactRequest,
    onComposeMessageRequest: handleComposeMessageRequest,
    onCreateAiMediaRequest: handleCreateAiMediaRequest,
    onDeviceStandbyRequest: handleDeviceStandbyRequest,
    onOpenProxyStudioRequest: handleOpenProxyStudioRequest,
    onWakeActivated: handleWakeActivated,
  });

  const handleCameraIdPersist = useCallback((id: string) => {
    setSelectedCameraId(id);
    try {
      window.localStorage.setItem(STORAGE_CAMERA_ID_KEY, id);
    } catch {
      // Ignore
    }
  }, []);

  const {
    isCameraOn,
    facingMode: cameraFacingMode,
    cameraDevices,
    cameraError,
    cameraPermission,
    presence,
    attachVideoElement,
    startCamera,
    stopCamera,
    toggleCamera,
    switchFacingMode: handleSwitchCameraFacing,
    captureSnapshotBase64,
    refreshCameraDevices,
    clearCameraError,
  } = useCameraVision({
    selectedCameraId,
    onChangeSelectedCameraId: handleCameraIdPersist,
    isLiveReady: phase === "listening" || phase === "speaking",
    onSendVideoFrame: sendVideoFrame,
  });
  stopCameraRef.current = stopCamera;

  const handleCameraDeviceChange = (id: string) => {
    handleCameraIdPersist(id);
    if (isCameraOn) {
      void startCamera(undefined, id);
    }
  };

  useEffect(() => {
    if (phase === "listening" || phase === "speaking") {
      updateContactsSummary(contactsSummary);
    }
  }, [contactsSummary, phase, updateContactsSummary]);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { hasApiKey?: boolean }) => {
        setServerHasKey(Boolean(data.hasApiKey));
      })
      .catch(() => {
        setServerHasKey(null);
      });
  }, []);

  const isLive = phase === "connecting" || phase === "listening" || phase === "speaking";
  const accentTextColor = getContrastTextColor(accentColor);

  const bgImageRef = useRef<HTMLImageElement | null>(null);
  const bgInputLevelRef = useRef(0);
  bgInputLevelRef.current = isMuted ? 0 : inputLevel;

  useEffect(() => {
    const img = bgImageRef.current;
    if (!img) return;

    const motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (motionQuery?.matches) {
      img.style.transform = "translate3d(0px, 0px, 0) scale(1.04)";
      img.style.opacity = "0.35";
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let smoothedLevel = 0;
    let driftPhase = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const targetLevel = Math.min(1, Math.max(0, bgInputLevelRef.current));
      const smoothingRate = targetLevel > smoothedLevel ? 8.5 : 2.8;
      const alpha = 1 - Math.exp(-smoothingRate * dt);
      smoothedLevel += (targetLevel - smoothedLevel) * alpha;

      driftPhase += dt * (0.55 + smoothedLevel * 1.4);

      const scrollOffset = Math.min(6, (window.scrollY || 0) * 0.006);
      const translateX = Math.sin(driftPhase) * (2.5 + smoothedLevel * 5.5);
      const translateY =
        Math.cos(driftPhase * 0.78) * (2 + smoothedLevel * 4.5) -
        smoothedLevel * 3.5 -
        scrollOffset;
      const scale =
        1.07 + Math.sin(driftPhase * 0.5) * 0.004 + smoothedLevel * 0.032;
      const opacity = 0.35 + smoothedLevel * 0.07;

      const el = bgImageRef.current;
      if (el) {
        el.style.transform = `translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handlePrimaryAction = () => {
    setIsStandbyScreen(false);
    if (isLive && needsAudioUnlock) {
      void unlockAudio();
      return;
    }
    if (isLive) {
      stopSession();
    } else {
      if (autoCameraOnCall && !isCameraOn) {
        void startCamera();
      }
      startSession();
    }
  };

  const latestMayaReplyText = useMemo(() => {
    const last = [...transcript].reverse().find((item) => item.speaker === "maya");
    return last?.text ?? "";
  }, [transcript]);

  const floatingMiniWindow = useFloatingMiniWindow({
    phase,
    isMuted,
    isVoiceTriggerArmed,
    isWakeWordListening,
    accentColor,
    latestReplyText: latestMayaReplyText,
    onToggleMute: toggleMute,
    onStartOrStop: handlePrimaryAction,
  });

  const handleToggleFloatingWindow = () => {
    if (floatingMiniWindow.isOpen) {
      floatingMiniWindow.closeMiniWindow();
    } else {
      void floatingMiniWindow.openMiniWindow();
    }
  };

  const handleVibeChange = (nextVibe: MayaVibe) => {
    setVibe(nextVibe);
    if (phase === "listening" || phase === "speaking") {
      updateLiveVibe(nextVibe);
    }
  };

  const handleVoiceChange = (nextVoice: MayaVoice) => {
    setVoice(nextVoice);
    try {
      window.localStorage.setItem(STORAGE_VOICE_KEY, nextVoice);
    } catch {
      // Ignore
    }
    if (phase === "listening" || phase === "speaking") {
      stopSession();
      window.setTimeout(() => {
        void startSession(nextVoice);
      }, 220);
    }
  };

  const handleLanguageChange = (nextLang: MayaLanguage) => {
    setLanguage(nextLang);
    try {
      window.localStorage.setItem(STORAGE_LANGUAGE_KEY, nextLang);
    } catch {
      // Ignore
    }
    if (phase === "listening" || phase === "speaking") {
      updateLiveLanguage(nextLang);
    }
  };

  const handleAccentColorChange = (hex: string) => {
    setAccentColor(hex);
    try {
      window.localStorage.setItem(STORAGE_ACCENT_COLOR_KEY, hex);
    } catch {
      // Ignore
    }
  };

  const handleStage3dModeChange = (mode: Stage3DMode) => {
    setStage3dMode(mode);
    setStageView("3d");
    try {
      window.localStorage.setItem(STORAGE_STAGE3D_MODE_KEY, mode);
    } catch {
      // Ignore
    }
  };

  const handleAnimationPresetChange = (preset: JarvisAnimationPreset) => {
    setAnimationPreset(preset);
    setStageView("3d");
    try {
      window.localStorage.setItem(STORAGE_ANIM_PRESET_KEY, preset);
    } catch {
      // Ignore
    }
  };

  const handleAnimationSpeedChange = (speed: number) => {
    setAnimationSpeed(speed);
    try {
      window.localStorage.setItem(STORAGE_ANIM_SPEED_KEY, String(speed));
    } catch {
      // Ignore
    }
  };

  const handleWakeWordModeChange = (mode: WakeWordMode) => {
    setWakeWordMode(mode);
    try {
      window.localStorage.setItem(STORAGE_WAKE_MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleDirectStartOnOpen = () => {
    setDirectStartOnOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          STORAGE_DIRECT_START_KEY,
          next ? "1" : "0"
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleToggleBackgroundListen = () => {
    setBackgroundListen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          STORAGE_BACKGROUND_LISTEN_KEY,
          next ? "1" : "0"
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleToggleKeepScreenAwake = () => {
    setKeepScreenAwake((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          STORAGE_KEEP_AWAKE_KEY,
          next ? "1" : "0"
        );
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleToggleAutoCameraOnCall = () => {
    setAutoCameraOnCall((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          STORAGE_AUTO_CAMERA_KEY,
          next ? "1" : "0"
        );
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleMicIdChange = (id: string) => {
    setSelectedMicId(id);
    try {
      window.localStorage.setItem(STORAGE_MIC_ID_KEY, id);
    } catch {
      // Ignore
    }
  };

  const handleSpeakerIdChange = (id: string) => {
    setSelectedSpeakerId(id);
    try {
      window.localStorage.setItem(STORAGE_SPEAKER_ID_KEY, id);
    } catch {
      // Ignore
    }
  };

  const handleSpeakerVolumeChange = (volume: number) => {
    setSpeakerVolume(volume);
    try {
      window.localStorage.setItem(STORAGE_SPEAKER_VOL_KEY, String(volume));
    } catch {
      // Ignore
    }
  };

  const handleToggleAppLaunch = () => {
    const nextEnabled = !allowAppLaunch;
    setAllowAppLaunch(nextEnabled);
    try {
      window.localStorage.setItem(STORAGE_ALLOW_APPS_KEY, nextEnabled ? "1" : "0");
    } catch {
      // Ignore storage errors
    }
    if (!nextEnabled) {
      setPendingLaunch(null);
      setPendingComposedMessage(null);
    }
    if (phase === "listening" || phase === "speaking") {
      updateAppAccess(nextEnabled);
    }
  };

  const handleToggleBackgroundNotifications = async () => {
    if (backgroundNotifications) {
      setBackgroundNotifications(false);
      try {
        window.localStorage.setItem(STORAGE_BG_NOTIFY_KEY, "0");
      } catch {
        // Ignore
      }
      return;
    }

    if (typeof Notification === "undefined") return;
    let perm = Notification.permission;
    if (perm === "default") {
      perm = await Notification.requestPermission().catch(() => "denied" as NotificationPermission);
    }
    if (perm === "granted") {
      setBackgroundNotifications(true);
      try {
        window.localStorage.setItem(STORAGE_BG_NOTIFY_KEY, "1");
      } catch {
        // Ignore
      }
    }
  };

  const handleAddContact = (entry: PhoneContact) => {
    setContacts((prev) => {
      const next = [entry, ...prev];
      try {
        window.localStorage.setItem(STORAGE_CONTACTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleRemoveContact = (id: string) => {
    setContacts((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        window.localStorage.setItem(STORAGE_CONTACTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleAddCustomApp = (entry: PhoneAppEntry) => {
    setCustomApps((prev) => {
      const next = [entry, ...prev];
      try {
        window.localStorage.setItem(STORAGE_CUSTOM_APPS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleRemoveCustomApp = (id: string) => {
    setCustomApps((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        window.localStorage.setItem(STORAGE_CUSTOM_APPS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const selectedVibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];
  const selectedLangMeta =
    LANGUAGE_OPTIONS.find((l) => l.id === language) ?? LANGUAGE_OPTIONS[0];
  const selectedSpark =
    CONVERSATION_SPARKS.find((s) => s.id === activeSparkId) ?? CONVERSATION_SPARKS[0];
  const girlModels = useMemo<GirlModelOption[]>(() => {
    if (!customModelImage) return GIRL_MODELS;
    return [
      ...GIRL_MODELS,
      {
        id: "custom",
        label: "आपकी फ़ोटो",
        src: customModelImage,
        alt: "माया के लिए जोड़ी गई आपकी फ़ोटो",
      },
    ];
  }, [customModelImage]);
  const activeModel =
    girlModels.find((m) => m.id === modelLook) ?? girlModels[0];

  const handleSelectModelLook = (nextLook: GirlModelId) => {
    setModelLook(nextLook);
    setPortraitFailed(false);
    try {
      window.localStorage.setItem(STORAGE_MODEL_LOOK_KEY, nextLook);
    } catch {
      // Ignore
    }
    setStageView(nextLook === "custom" ? "2d" : "3d");
  };

  const handleCustomImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setCustomImageError("कृपया केवल इमेज फ़ाइल (JPG/PNG/WEBP) चुनें।");
      return;
    }
    setCustomImageError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      window.localStorage.setItem(STORAGE_CUSTOM_MODEL_IMAGE_KEY, dataUrl);
      window.localStorage.setItem(STORAGE_MODEL_LOOK_KEY, "custom");
      setCustomModelImage(dataUrl);
      setModelLook("custom");
      setPortraitFailed(false);
      setStageView("2d");
    } catch {
      setCustomImageError("फ़ोटो जोड़ने में समस्या आई। कृपया कोई दूसरी फ़ोटो चुनें।");
    }
  };

  const handleRemoveCustomImage = () => {
    setCustomModelImage(null);
    setCustomImageError(null);
    try {
      window.localStorage.removeItem(STORAGE_CUSTOM_MODEL_IMAGE_KEY);
      if (modelLook === "custom") {
        window.localStorage.setItem(STORAGE_MODEL_LOOK_KEY, "real");
      }
    } catch {
      // Ignore
    }
    if (modelLook === "custom") {
      setModelLook("real");
      setPortraitFailed(false);
    }
  };

  const handleOpenPhotoEditor = () => {
    setStageView("creative");
    setPendingEditPhotoRequest({
      id: `edit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      src: activeModel.src,
      title: activeModel.label,
    });
  };

  const handleApplyEditedPhoto = useCallback((dataUrl: string) => {
    setCustomImageError(null);
    setCustomModelImage(dataUrl);
    setModelLook("custom");
    setPortraitFailed(false);
    try {
      window.localStorage.setItem(STORAGE_CUSTOM_MODEL_IMAGE_KEY, dataUrl);
      window.localStorage.setItem(STORAGE_MODEL_LOOK_KEY, "custom");
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, []);
  const phaseLabel = getPhaseLabel(
    phase,
    isMuted,
    isTestingMic,
    isVoiceTriggerArmed,
    isWakeWordListening
  );
  const triggerThresholdPct = Math.round(SENSITIVITY_THRESHOLDS[sensitivity] * 100);

  return (
    <div className="relative min-h-screen bg-[#0C0C0F] text-[#F4F3F0] flex flex-col">
      {/* Full-Viewport Attached Background Image Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <img
          ref={bgImageRef}
          src={activeModel.src}
          alt=""
          className="h-full w-full object-cover object-top opacity-35 scale-[1.07] will-change-transform"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0C0C0F]/70 via-[#0C0C0F]/75 to-[#0C0C0F]/95" />
      </div>

      {/* Three-Zone Top Bar Contract */}
      <header className="border-b border-white/10 bg-[#0C0C0F]/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#voice-stage"
            className="font-display text-xl font-bold tracking-tight text-[#F4F3F0] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] rounded-sm"
          >
            माया
          </a>

          <nav
            aria-label="मुख्य नेविगेशन"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A3A19B]"
          >
            <a
              href="#voice-stage"
              className="hover:text-[#F4F3F0] transition-colors whitespace-nowrap shrink-0"
            >
              वॉइस स्टेज
            </a>
            <a
              href="#transcript-view"
              className="hover:text-[#F4F3F0] transition-colors whitespace-nowrap shrink-0"
            >
              लिखित रिकॉर्ड
            </a>
            <a
              href="#studio-settings"
              className="hover:text-[#F4F3F0] transition-colors whitespace-nowrap shrink-0"
            >
              जार्विस व सेटिंग्स
            </a>
            <a
              href="#phone-apps"
              className="hover:text-[#F4F3F0] transition-colors whitespace-nowrap shrink-0"
            >
              फ़ोन ऐप्स
            </a>
            <a
              href="#audio-setup"
              className="hover:text-[#F4F3F0] transition-colors whitespace-nowrap shrink-0"
            >
              ऑडियो सेटिंग
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              aria-label="जार्विस, कलर और वॉइस सेटिंग्स खोलें"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/5 text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span className="hidden sm:inline">सेटिंग्स</span>
            </button>
            <PWAInstallButton />
            <button
              type="button"
              onClick={handlePrimaryAction}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C0C0F] ${
                isLive && !needsAudioUnlock
                  ? "bg-white/10 text-[#F4F3F0] hover:bg-white/15 focus-visible:ring-white/60"
                  : "hover:opacity-90"
              }`}
              style={
                !(isLive && !needsAudioUnlock)
                  ? { backgroundColor: accentColor, color: accentTextColor }
                  : undefined
              }
            >
              {isLive && needsAudioUnlock
                ? "आवाज़ चालू करें"
                : isLive
                ? "कॉल बंद करें"
                : "बात शुरू करें"}
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 md:py-10 space-y-12">
        {/* Primary Studio Workspace: Asymmetric 12-Col Split */}
        <section
          id="voice-stage"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Left 7 Columns: Dominant Live Voice Stage */}
          <div className="lg:col-span-7 bg-[#141419]/82 backdrop-blur-md border border-white/10 rounded-xl p-6 md:p-8 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2 text-xs text-[#A3A19B]">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      phase === "speaking"
                        ? "bg-[#FF5A36]"
                        : (phase === "listening" && !isMuted) ||
                          (phase === "idle" && isVoiceTriggerArmed)
                        ? "bg-[#22C55E]"
                        : phase === "connecting"
                        ? "bg-[#F59E0B]"
                        : phase === "error"
                        ? "bg-[#EF4444]"
                        : "bg-[#6E6C66]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-[#F4F3F0]">{phaseLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedLangMeta.label} वॉइस और लेखन</span>
                  {backgroundListen && (isLive || isVoiceTriggerArmed) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#86EFAC]">
                        {isBackgroundActive ? "बैकग्राउंड व लॉक स्क्रीन में सक्रिय" : "बैकग्राउंड मोड चालू"}
                      </span>
                    </>
                  )}
                  {isHomeScreenStandalone && directStartOnOpen && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#F4F3F0]">होम स्क्रीन वॉइस</span>
                    </>
                  )}
                  {isCameraOn && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#86EFAC]">
                        {isLive ? "माया कैमरे से देख रही है" : "कैमरा चालू"}
                      </span>
                    </>
                  )}
                </div>

                <h1
                  className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#F4F3F0] leading-[1.12]"
                  style={{ textWrap: "balance" }}
                >
                  सीधे बोलें या लिखें। माया जार्विस 3D में जवाब देगी।
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0C0C0F] rounded-lg border border-white/8">
                  <button
                    type="button"
                    onClick={() => setStageView("3d")}
                    className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      stageView === "3d"
                        ? "font-semibold"
                        : "text-[#A3A19B] hover:text-[#F4F3F0]"
                    }`}
                    style={
                      stageView === "3d"
                        ? { backgroundColor: accentColor, color: accentTextColor }
                        : undefined
                    }
                  >
                    3D जार्विस
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStageView("camera");
                      if (!isCameraOn) {
                        void startCamera();
                      }
                    }}
                    className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      stageView === "camera"
                        ? "font-semibold"
                        : "text-[#A3A19B] hover:text-[#F4F3F0]"
                    }`}
                    style={
                      stageView === "camera"
                        ? { backgroundColor: accentColor, color: accentTextColor }
                        : undefined
                    }
                  >
                    कैमरा
                  </button>
                  <button
                    type="button"
                    onClick={() => setStageView("creative")}
                    className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      stageView === "creative"
                        ? "font-semibold"
                        : "text-[#A3A19B] hover:text-[#F4F3F0]"
                    }`}
                    style={
                      stageView === "creative"
                        ? { backgroundColor: accentColor, color: accentTextColor }
                        : undefined
                    }
                  >
                    AI फ़ोटो/वीडियो
                  </button>
                  <button
                    type="button"
                    onClick={() => setStageView("proxy")}
                    className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      stageView === "proxy"
                        ? "font-semibold"
                        : "text-[#A3A19B] hover:text-[#F4F3F0]"
                    }`}
                    style={
                      stageView === "proxy"
                        ? { backgroundColor: accentColor, color: accentTextColor }
                        : undefined
                    }
                  >
                    प्रॉक्सी व FF
                  </button>
                  <button
                    type="button"
                    onClick={() => setStageView("film")}
                    className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      stageView === "film"
                        ? "font-semibold"
                        : "text-[#A3A19B] hover:text-[#F4F3F0]"
                    }`}
                    style={
                      stageView === "film"
                        ? { backgroundColor: accentColor, color: accentTextColor }
                        : undefined
                    }
                  >
                    फ़िल्में
                  </button>
                  <button
                    type="button"
                    onClick={() => setStageView("2d")}
                    className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      stageView === "2d"
                        ? "font-semibold"
                        : "text-[#A3A19B] hover:text-[#F4F3F0]"
                    }`}
                    style={
                      stageView === "2d"
                        ? { backgroundColor: accentColor, color: accentTextColor }
                        : undefined
                    }
                  >
                    इमेज मॉडल
                  </button>
                </div>

                <div className="text-right">
                  <div className="text-xs text-[#A3A19B]">कॉल समय</div>
                  <div className="font-mono tabular-nums text-xl font-medium text-[#F4F3F0] mt-0.5">
                    {formatDuration(elapsedSeconds)}
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Film / Full Human 3D Maya / Free AI Creative / Proxy / Jarvis Hologram Stage */}
            <div className="relative h-[380px] sm:h-[440px] w-full rounded-lg bg-[#0C0C0F] border border-white/8 overflow-hidden flex items-center justify-center">
              {stageView === "creative" ? (
                <FreeAiStudio
                  accentColor={accentColor}
                  accentTextColor={accentTextColor}
                  externalRequest={pendingAiMediaRequest}
                  activeModelSrc={activeModel.src}
                  externalEditPhoto={pendingEditPhotoRequest}
                  onApplyEditedPhoto={handleApplyEditedPhoto}
                />
              ) : stageView === "proxy" ? (
                <FreeProxyStudio
                  accentColor={accentColor}
                  accentTextColor={accentTextColor}
                  externalRequest={pendingProxyRequest}
                />
              ) : stageView === "film" ? (
                <FilmStagePlayer
                  activeFilm={activeFilm}
                  onSelectFilm={setActiveFilm}
                  phase={phase}
                  outputLevel={outputLevel}
                />
              ) : stageView === "camera" ? (
                isCameraOn ? (
                  <div className="relative h-full w-full bg-black">
                    <video
                      ref={attachVideoElement}
                      autoPlay
                      playsInline
                      muted
                      className={`h-full w-full object-cover ${
                        cameraFacingMode === "user" ? "-scale-x-100" : ""
                      }`}
                    />
                    <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 rounded-md bg-[#0C0C0F]/80 border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F4F3F0]">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isLive ? "bg-[#22C55E]" : "bg-[#F59E0B]"
                          }`}
                        />
                        <span>
                          {isLive
                            ? "माया लाइव आपको देख और महसूस कर रही है"
                            : "कैमरा चालू है — अब बात शुरू करें दबाएं"}
                        </span>
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleSwitchCameraFacing()}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#0C0C0F]/85 border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F4F3F0] hover:bg-[#141419] cursor-pointer whitespace-nowrap"
                        >
                          <SwitchCamera className="h-3.5 w-3.5" style={{ color: accentColor }} />
                          <span>
                            {cameraFacingMode === "user" ? "बैक कैमरा" : "फ़्रंट कैमरा"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="inline-flex items-center gap-1 rounded-md bg-[#EF4444]/85 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#EF4444] cursor-pointer whitespace-nowrap"
                        >
                          <CameraOff className="h-3.5 w-3.5" />
                          <span>बंद</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-4 px-6 text-center max-w-md">
                    <div
                      className="h-14 w-14 rounded-full border border-white/15 bg-white/5 flex items-center justify-center"
                    >
                      <Camera className="h-7 w-7" style={{ color: accentColor }} />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-[#F4F3F0]">
                        माया का लाइव कैमरा विज़न
                      </h3>
                      <p className="text-xs text-[#A3A19B] leading-relaxed">
                        कैमरा परमिशन दें ताकि माया आपको और आपके आसपास की गतिविधियों को लाइव देख सके और तुरंत प्रतिक्रिया दे सके।
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void startCamera()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                        style={{ backgroundColor: accentColor, color: accentTextColor }}
                      >
                        <Camera className="h-4 w-4" />
                        <span>कैमरा परमिशन दें व चालू करें</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSwitchCameraFacing()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-white/5 text-xs font-medium text-[#F4F3F0] hover:bg-white/10 cursor-pointer whitespace-nowrap"
                      >
                        <SwitchCamera className="h-3.5 w-3.5" />
                        <span>
                          {cameraFacingMode === "user" ? "फ़्रंट चुनें" : "बैक चुनें"}
                        </span>
                      </button>
                    </div>
                  </div>
                )
              ) : stageView === "3d" ? (
                <Maya3DStage
                  phase={phase}
                  vibe={vibe}
                  modelLook={modelLook === "custom" ? "real" : modelLook}
                  stage3dMode={stage3dMode}
                  animationPreset={animationPreset}
                  animationSpeed={animationSpeed}
                  accentColor={accentColor}
                  inputLevel={inputLevel}
                  outputLevel={outputLevel}
                  isMuted={isMuted}
                  isCameraOn={isCameraOn}
                  presence={presence}
                  latestReplyText={latestMayaReplyText}
                  fallbackPortraitSrc={activeModel.src}
                  fallbackPortraitAlt={activeModel.alt}
                  onChangeStage3dMode={handleStage3dModeChange}
                  onChangeAnimationPreset={handleAnimationPresetChange}
                  onRequestCamera={() => void startCamera()}
                  onOpenSettings={() => setSettingsModalOpen(true)}
                />
              ) : (
                <>
                  <AcousticStageCanvas
                    phase={phase}
                    isMuted={isMuted}
                    isTestingMic={isTestingMic || isVoiceTriggerArmed}
                    inputAnalyserRef={inputAnalyserRef}
                    outputAnalyserRef={outputAnalyserRef}
                  />

                  <div
                    className={`pointer-events-none absolute h-40 w-40 sm:h-44 sm:w-44 rounded-full overflow-hidden border-2 bg-[#F8F6F2] flex items-center justify-center transition-transform duration-100 ${
                      phase === "speaking"
                        ? "border-[#FF5A36] shadow-[0_0_28px_rgba(255,90,54,0.32)]"
                        : isLive && !isMuted
                        ? "border-white/50"
                        : "border-white/25"
                    }`}
                    style={{
                      transform: `scale(${
                        phase === "speaking" ? 1 + Math.min(0.1, outputLevel * 0.14) : 1
                      })`,
                    }}
                  >
                    {!portraitFailed ? (
                      <img
                        src={activeModel.src}
                        alt={activeModel.alt}
                        referrerPolicy="no-referrer"
                        onError={() => setPortraitFailed(true)}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <Headphones className="h-9 w-9 text-[#FF5A36]" />
                    )}
                  </div>
                </>
              )}

              {/* Live Corner Camera PiP Preview when Camera is active alongside 3D Jarvis / 2D / Film */}
              {isCameraOn && stageView !== "camera" && (
                <div
                  className="absolute bottom-3 right-3 z-20 w-32 sm:w-40 aspect-[4/3] rounded-xl overflow-hidden border-2 bg-black shadow-2xl"
                  style={{ borderColor: isLive ? "#22C55E" : accentColor }}
                >
                  <video
                    ref={attachVideoElement}
                    autoPlay
                    playsInline
                    muted
                    className={`h-full w-full object-cover ${
                      cameraFacingMode === "user" ? "-scale-x-100" : ""
                    }`}
                  />
                  <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => void handleSwitchCameraFacing()}
                      aria-label="फ़्रंट या बैक कैमरा बदलें"
                      title="फ़्रंट / बैक कैमरा पलटें"
                      className="h-6 w-6 rounded-md bg-black/65 text-white hover:bg-black/85 flex items-center justify-center cursor-pointer"
                    >
                      <SwitchCamera className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      aria-label="कैमरा बंद करें"
                      title="कैमरा बंद करें"
                      className="h-6 w-6 rounded-md bg-black/65 text-white hover:bg-[#EF4444] flex items-center justify-center cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStageView("camera")}
                    className="absolute bottom-1 inset-x-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white truncate text-center cursor-pointer hover:bg-black/85"
                  >
                    {isLive ? "माया देख रही है" : "कैमरा बड़ा करें"}
                  </button>
                </div>
              )}

              {/* Subtle center voice cue overlay (hidden in film, creative, and proxy studio views) */}
              {stageView !== "film" && stageView !== "creative" && stageView !== "proxy" && (
                <div className="pointer-events-none absolute inset-x-0 top-3.5 flex flex-col items-center gap-2 px-4 z-20">
                  <p className="text-xs text-[#A3A19B] text-center max-w-md bg-[#0C0C0F]/80 px-3 py-1 rounded-md">
                    {phase === "idle" &&
                      !isTestingMic &&
                      (isVoiceTriggerArmed
                        ? wakeWordMode === "wake-word"
                          ? "“माया” बोलें — ऐप के बाहर होने पर भी सुनकर तुरंत ऑन हो जाएगी।"
                          : "वॉइस फ़िल्टर चालू है — सीधे बोलें, माया अपने आप ऑन हो जाएगी।"
                        : stageView === "3d"
                        ? "3D में माया को घुमाकर देखें · बात करने के लिए बात शुरू करें दबाएं।"
                        : "बात शुरू करें दबाएं और सीधे बोलें या नीचे लिखें।")}
                    {phase === "connecting" && "माया से लाइव ऑडियो कॉल जुड़ रही है..."}
                    {phase === "listening" &&
                      (isMuted
                        ? "आपका माइक म्यूट है। बोलने के लिए अनम्यूट करें।"
                        : isCameraOn
                        ? presence.detected
                          ? "माया की आंखें आपको महसूस कर रही हैं — कुछ भी दिखाएं या दिल की बात कहें।"
                          : "माइक और कैमरा चालू है — कुछ भी दिखाएं या पूछें।"
                        : "माइक चालू है। कुछ भी पूछें, मज़ाक करें या बीच में बोलें।")}
                    {phase === "speaking" && "माया बोल रही है — आप कभी भी बीच में बोल सकते हैं।"}
                    {isTestingMic && "माइक जांच चालू है। आवाज़ का स्तर देखने के लिए बोलें।"}
                  </p>

                  {isLive && needsAudioUnlock && (
                    <button
                      type="button"
                      onClick={() => void unlockAudio()}
                      className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-lg cursor-pointer hover:opacity-95"
                      style={{ backgroundColor: accentColor, color: accentTextColor }}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>आवाज़ सुनने के लिए यहाँ टैप करें</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Real-Time Dual Audio Meters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#A3A19B]">
                  <span>
                    आपका माइक
                    {autoStartOnSpeak ? ` · ट्रिगर ${triggerThresholdPct}%` : ""}
                  </span>
                  <span className="font-mono tabular-nums">
                    {isMuted ? "म्यूट" : `${Math.round(inputLevel * 100)}%`}
                  </span>
                </div>
                <div className="relative h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                  <div
                    className="h-full bg-[#F4F3F0] transition-transform duration-75 origin-left"
                    style={{
                      transform: `scaleX(${isMuted ? 0 : Math.max(0.02, inputLevel)})`,
                    }}
                  />
                  {(autoStartOnSpeak || isTestingMic) && (
                    <span
                      aria-hidden="true"
                      title={`ऑटो-स्टार्ट ट्रिगर स्तर (${triggerThresholdPct}%)`}
                      className="absolute top-0 bottom-0 w-0.5 bg-[#FF5A36]"
                      style={{ left: `${triggerThresholdPct}%` }}
                    />
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#A3A19B]">
                  <span>माया की आवाज़</span>
                  <span className="font-mono tabular-nums">
                    {`${Math.round(outputLevel * 100)}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                  <div
                    className="h-full transition-transform duration-75 origin-left"
                    style={{
                      backgroundColor: accentColor,
                      transform: `scaleX(${Math.max(0.02, outputLevel)})`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Error or Status Notice */}
            {(errorMessage || cameraError || serverHasKey === false) && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-sm text-[#FCA5A5]"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#EF4444]" />
                  <span>
                    {cameraError ||
                      errorMessage ||
                      "सर्वर पर Gemini API key सेट नहीं है। Settings > Secrets में GEMINI_API_KEY जोड़ें।"}
                  </span>
                </div>
                {(errorMessage || cameraError) && (
                  <button
                    type="button"
                    onClick={() => {
                      clearError();
                      clearCameraError();
                    }}
                    className="text-xs font-medium text-[#F4F3F0] hover:underline shrink-0 cursor-pointer"
                  >
                    बंद करें
                  </button>
                )}
              </div>
            )}

            {!errorMessage && statusNotice && (
              <p className="text-xs text-[#A3A19B]">{statusNotice}</p>
            )}

            {needsAudioUnlock && isLive && (
              <button
                type="button"
                onClick={() => void unlockAudio()}
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#FF5A36]/50 bg-[#FF5A36]/15 px-4 py-3 text-sm text-[#F4F3F0] hover:bg-[#FF5A36]/25 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Volume2 className="h-4 w-4 text-[#FF5A36]" />
                  <span>माया की आवाज़ सुनने के लिए यहाँ टैप करें</span>
                </span>
                <span className="text-xs font-semibold text-[#FF5A36] whitespace-nowrap">
                  आवाज़ चालू करें
                </span>
              </button>
            )}

            {pendingLaunch && allowAppLaunch && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#FF5A36]/40 bg-[#FF5A36]/10 px-4 py-3 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Smartphone className="h-4 w-4 text-[#FF5A36] shrink-0" />
                  <div className="min-w-0">
                    <span className="font-semibold text-[#F4F3F0]">
                      {pendingLaunch.appName} खोल रहे हैं
                    </span>
                    {pendingLaunch.query && (
                      <span className="text-xs text-[#A3A19B] ml-2">
                        ({pendingLaunch.query})
                      </span>
                    )}
                    <div className="text-[11px] font-mono text-[#A3A19B] truncate">
                      {pendingLaunch.uri}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={pendingLaunch.uri}
                    target={
                      /^https?:\/\//i.test(pendingLaunch.uri) ? "_blank" : undefined
                    }
                    rel={
                      /^https?:\/\//i.test(pendingLaunch.uri)
                        ? "noopener noreferrer"
                        : undefined
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FF5A36] text-[#0C0C0F] hover:bg-[#FF6E4E] text-xs font-semibold whitespace-nowrap"
                  >
                    <span>ऐप खोलें</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  {pendingLaunch.fallbackUrl &&
                    pendingLaunch.fallbackUrl !== pendingLaunch.uri && (
                      <a
                        href={pendingLaunch.fallbackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 bg-white/5 text-xs font-medium text-[#F4F3F0] hover:bg-white/10 whitespace-nowrap"
                      >
                        वेब
                      </a>
                    )}
                  <button
                    type="button"
                    onClick={() => setPendingLaunch(null)}
                    aria-label="ऐप लॉन्च सूचना हटाएं"
                    className="p-1 text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {pendingComposedMessage && (
              <div className="rounded-lg border border-white/15 bg-[#0C0C0F] p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#A3A19B]">
                    <MessageSquare className="h-3.5 w-3.5" style={{ color: accentColor }} />
                    <span>
                      {pendingComposedMessage.platform === "sms"
                        ? "SMS मैसेज तैयार"
                        : pendingComposedMessage.platform === "email"
                        ? "ईमेल ड्राफ़्ट तैयार"
                        : "WhatsApp मैसेज तैयार"}{" "}
                      · <strong className="text-[#F4F3F0]">{pendingComposedMessage.recipient}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingComposedMessage(null)}
                    aria-label="मैसेज ड्राफ़्ट हटाएं"
                    className="p-0.5 text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-sm text-[#F4F3F0] leading-relaxed bg-[#141419] border border-white/8 rounded-md px-3 py-2">
                  {pendingComposedMessage.messageText}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard?.writeText) {
                        void navigator.clipboard
                          .writeText(pendingComposedMessage.messageText)
                          .then(() => {
                            setCopiedComposedId(pendingComposedMessage.id);
                            window.setTimeout(() => setCopiedComposedId(null), 1600);
                          })
                          .catch(() => {});
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/12 bg-white/5 hover:bg-white/10 text-xs font-medium text-[#F4F3F0] cursor-pointer whitespace-nowrap"
                  >
                    {copiedComposedId === pendingComposedMessage.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                        <span>कॉपी हो गया</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>मैसेज कॉपी करें</span>
                      </>
                    )}
                  </button>

                  <a
                    href={
                      buildComposeMessageLinks({
                        platform: "whatsapp",
                        messageText: pendingComposedMessage.messageText,
                        phoneNumber: pendingComposedMessage.phoneNumber,
                      }).uri
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap"
                    style={{ backgroundColor: accentColor, color: accentTextColor }}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>WhatsApp में भेजें</span>
                  </a>

                  <a
                    href={
                      buildComposeMessageLinks({
                        platform: "sms",
                        messageText: pendingComposedMessage.messageText,
                        phoneNumber: pendingComposedMessage.phoneNumber,
                      }).uri
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/12 bg-white/5 hover:bg-white/10 text-xs font-medium text-[#F4F3F0] whitespace-nowrap"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>SMS में भेजें</span>
                  </a>
                </div>
              </div>
            )}

            {/* Primary Voice Action Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-white/8">
              <button
                type="button"
                onClick={handlePrimaryAction}
                disabled={phase === "connecting"}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141419] ${
                  isLive && !needsAudioUnlock
                    ? "bg-[#EF4444] text-white hover:bg-[#DC2626] focus-visible:ring-[#EF4444]"
                    : "hover:opacity-90"
                }`}
                style={
                  !(isLive && !needsAudioUnlock)
                    ? { backgroundColor: accentColor, color: accentTextColor }
                    : undefined
                }
              >
                {phase === "connecting" ? (
                  <>
                    <Radio className="h-4 w-4 animate-pulse" />
                    <span>जोड़ रहे हैं...</span>
                  </>
                ) : isLive && needsAudioUnlock ? (
                  <>
                    <Volume2 className="h-4 w-4" />
                    <span>आवाज़ चालू करें</span>
                  </>
                ) : isLive ? (
                  <>
                    <PhoneOff className="h-4 w-4" />
                    <span>कॉल बंद करें</span>
                  </>
                ) : (
                  <>
                    <Radio className="h-4 w-4" />
                    <span>बात शुरू करें</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void toggleCamera()}
                aria-pressed={isCameraOn}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                  isCameraOn
                    ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC] hover:bg-[#22C55E]/22"
                    : "bg-white/5 border-white/10 text-[#F4F3F0] hover:bg-white/10"
                }`}
              >
                {isCameraOn ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}
                <span>{isCameraOn ? "कैमरा: चालू" : "कैमरा चालू करें"}</span>
              </button>

              {isCameraOn && (
                <button
                  type="button"
                  onClick={() => void handleSwitchCameraFacing()}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium border border-white/12 bg-white/5 text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SwitchCamera className="h-4 w-4" style={{ color: accentColor }} />
                  <span>{cameraFacingMode === "user" ? "बैक कैमरा" : "फ़्रंट कैमरा"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!autoStartOnSpeak && isTestingMic) {
                    stopMicTest();
                  }
                  setAutoStartOnSpeak((prev) => {
                    const next = !prev;
                    try {
                      window.localStorage.setItem(
                        STORAGE_AUTO_SPEAK_KEY,
                        next ? "1" : "0"
                      );
                    } catch {
                      // Ignore storage errors
                    }
                    return next;
                  });
                }}
                aria-pressed={autoStartOnSpeak}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                  autoStartOnSpeak
                    ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC] hover:bg-[#22C55E]/22"
                    : "bg-white/5 border-white/10 text-[#F4F3F0] hover:bg-white/10"
                }`}
              >
                <Mic className="h-4 w-4" />
                <span>
                  {autoStartOnSpeak
                    ? wakeWordMode === "wake-word"
                      ? "“माया” बोलकर ऑन: चालू"
                      : "बोलते ही ऑन: चालू"
                    : "“माया” बोलकर ऑन: बंद"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleBackgroundListen}
                aria-pressed={backgroundListen}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                  backgroundListen
                    ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC] hover:bg-[#22C55E]/22"
                    : "bg-white/5 border-white/10 text-[#F4F3F0] hover:bg-white/10"
                }`}
              >
                <Headphones className="h-4 w-4" />
                <span>
                  {backgroundListen ? "बैकग्राउंड व लॉक स्क्रीन: चालू" : "बैकग्राउंड व लॉक स्क्रीन: बंद"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleAppLaunch}
                aria-pressed={allowAppLaunch}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                  allowAppLaunch
                    ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC] hover:bg-[#22C55E]/22"
                    : "bg-white/5 border-white/10 text-[#F4F3F0] hover:bg-white/10"
                }`}
              >
                <Smartphone className="h-4 w-4" />
                <span>
                  {allowAppLaunch ? "ऑटो ऐप्स व कॉल: चालू" : "ऑटो ऐप्स व कॉल: बंद"}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setStageView((prev) => (prev === "creative" ? "3d" : "creative"))
                }
                aria-pressed={stageView === "creative"}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stageView === "creative"
                    ? "bg-white/12 text-[#F4F3F0]"
                    : "bg-white/5 border-white/10 text-[#F4F3F0] hover:bg-white/10"
                }`}
                style={stageView === "creative" ? { borderColor: accentColor } : undefined}
              >
                <Sparkles className="h-4 w-4" style={{ color: accentColor }} />
                <span>AI इमेज / वीडियो (फ़्री)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setStageView((prev) => (prev === "proxy" ? "3d" : "proxy"))
                }
                aria-pressed={stageView === "proxy"}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stageView === "proxy"
                    ? "bg-white/12 text-[#F4F3F0]"
                    : "bg-white/5 border-white/10 text-[#F4F3F0] hover:bg-white/10"
                }`}
                style={stageView === "proxy" ? { borderColor: accentColor } : undefined}
              >
                <Server className="h-4 w-4" style={{ color: accentColor }} />
                <span>फ़्री प्रॉक्सी / Free Fire</span>
              </button>

              {floatingMiniWindow.isSupported && (
                <button
                  type="button"
                  onClick={handleToggleFloatingWindow}
                  aria-pressed={floatingMiniWindow.isOpen}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    floatingMiniWindow.isOpen
                      ? "bg-white/12 text-[#F4F3F0]"
                      : "bg-white/5 border-white/10 text-[#F4F3F0] hover:bg-white/10"
                  }`}
                  style={
                    floatingMiniWindow.isOpen ? { borderColor: accentColor } : undefined
                  }
                >
                  <PictureInPicture2
                    className="h-4 w-4"
                    style={{ color: accentColor }}
                  />
                  <span>
                    {floatingMiniWindow.isOpen
                      ? "फ़्लोटिंग विंडो बंद"
                      : "बाहर फ़्लोटिंग विंडो"}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => enterStandbyMode("manual_button")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-white/10 bg-white/5 text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Moon className="h-4 w-4" style={{ color: accentColor }} />
                <span>स्लीप / बंद</span>
              </button>

              {isLive && (
                <button
                  type="button"
                  onClick={toggleMute}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                    isMuted
                      ? "bg-[#EF4444]/15 border-[#EF4444]/40 text-[#FCA5A5] hover:bg-[#EF4444]/25"
                      : "bg-white/5 border-white/10 text-[#F4F3F0] hover:bg-white/10"
                  }`}
                >
                  {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  <span>{isMuted ? "माइक अनम्यूट करें" : "माइक म्यूट करें"}</span>
                </button>
              )}

              {phase === "speaking" && (
                <button
                  type="button"
                  onClick={stopPlaybackQueue}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-white/10 bg-white/5 text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>रोकें</span>
                </button>
              )}
            </div>
          </div>

          {/* Right 5 Columns: Maya Persona & Live Voice Configuration */}
          <aside
            id="persona-controls"
            className="lg:col-span-5 bg-[#141419]/82 backdrop-blur-md border border-white/10 rounded-xl p-6 md:p-8 flex flex-col justify-between gap-6"
          >
            {/* Persona Header */}
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="relative h-20 w-20 rounded-xl overflow-hidden bg-[#F8F6F2] border border-white/10 shrink-0 flex items-center justify-center">
                  {!portraitFailed ? (
                    <img
                      src={activeModel.src}
                      alt={activeModel.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setPortraitFailed(true)}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <Headphones className="h-8 w-8 text-[#FF5A36]" />
                  )}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div className="text-xs text-[#A3A19B]">
                    गर्ल मॉडल · {activeModel.label}
                  </div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F3F0]">
                    माया से मिलें
                  </h2>
                  <p className="text-sm text-[#B8B5AE] leading-relaxed">
                    हाज़िरजवाब, आत्मविश्वासी और बिल्कुल अलग अंदाज़। तेज़ वन-लाइनर्स, प्यारी छेड़छाड़ और सिर्फ़ हिंदी में असली बातचीत।
                  </p>
                </div>
              </div>

              {/* Girl Model Look Switcher */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#0C0C0F] rounded-lg border border-white/8">
                  {girlModels.map((model) => {
                    const active = modelLook === model.id;
                    return (
                      <button
                        key={model.id}
                        type="button"
                        onClick={() => handleSelectModelLook(model.id)}
                        className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                          active
                            ? "bg-white/12 text-[#F4F3F0] font-semibold"
                            : "text-[#A3A19B] hover:text-[#F4F3F0]"
                        }`}
                      >
                        {model.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={customImageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleCustomImageUpload(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => customImageInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 text-xs font-medium text-[#F4F3F0] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus className="h-3.5 w-3.5" style={{ color: accentColor }} />
                    <span>{customModelImage ? "कस्टम फ़ोटो बदलें" : "फ़ोटो जोड़ें (गैलरी से)"}</span>
                  </button>

                  {customModelImage && (
                    <button
                      type="button"
                      onClick={handleRemoveCustomImage}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#0C0C0F] hover:bg-[#EF4444]/15 hover:border-[#EF4444]/40 text-xs text-[#A3A19B] hover:text-[#FCA5A5] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>हटाएं</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleOpenPhotoEditor}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 text-xs font-medium text-[#F4F3F0] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5" style={{ color: accentColor }} />
                    <span>फ़ोटो एडिट करें</span>
                  </button>
                </div>

                {customImageError && (
                  <p className="text-xs text-[#FCA5A5]">{customImageError}</p>
                )}
              </div>
            </div>

            {/* Attitude Dial */}
            <div className="space-y-3 pt-4 border-t border-white/8">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F4F3F0]">अंदाज़ चुनें</h3>
                <span className="text-xs text-[#A3A19B]">
                  {isLive ? "कॉल के बीच बदलें" : "कनेक्ट पर लागू"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0C0C0F] rounded-lg border border-white/8">
                {VIBE_OPTIONS.map((option) => {
                  const active = vibe === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleVibeChange(option.id)}
                      className={`px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                        active
                          ? "font-semibold"
                          : "text-[#A3A19B] hover:text-[#F4F3F0]"
                      }`}
                      style={
                        active
                          ? { backgroundColor: accentColor, color: accentTextColor }
                          : undefined
                      }
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[#A3A19B] leading-relaxed">
                {selectedVibeMeta.summary}
              </p>
            </div>

            {/* Voice Selection */}
            <div className="space-y-3 pt-4 border-t border-white/8">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F4F3F0]">
                  आवाज़ व भाषा ({selectedLangMeta.label})
                </h3>
                <button
                  type="button"
                  onClick={() => setSettingsModalOpen(true)}
                  className="text-xs font-medium hover:underline cursor-pointer whitespace-nowrap"
                  style={{ color: accentColor }}
                >
                  सभी सेटिंग्स बदलें
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {VOICE_OPTIONS.map((option) => {
                  const active = voice === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={phase === "connecting"}
                      onClick={() => handleVoiceChange(option.id)}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 ${
                        active
                          ? "bg-white/10 text-[#F4F3F0]"
                          : "border-white/10 bg-[#0C0C0F] text-[#A3A19B] hover:border-white/20 hover:text-[#F4F3F0]"
                      }`}
                      style={active ? { borderColor: accentColor } : undefined}
                    >
                      <div className="text-xs font-semibold text-[#F4F3F0] whitespace-nowrap truncate">
                        {option.label}
                      </div>
                      <div className="text-[10px] text-[#A3A19B] mt-0.5 whitespace-nowrap truncate">
                        {option.tone}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Spoken Cue Preview */}
            <div className="pt-4 border-t border-white/8 space-y-1.5">
              <div className="text-xs text-[#A3A19B]">बोलकर आज़माएं</div>
              <p className="text-sm font-medium text-[#F4F3F0] leading-snug">
                “{selectedSpark.prompt}”
              </p>
            </div>
          </aside>
        </section>

        {/* Live Conversation Transcript, Writing Composer & .TXT Download */}
        <ConversationTranscript
          messages={transcript}
          isLive={isLive}
          isSendingText={isSendingText}
          activeVibeLabel={selectedVibeMeta.label}
          activeVoiceLabel={
            VOICE_OPTIONS.find((v) => v.id === voice)?.label ?? voice
          }
          onSendText={(text) =>
            sendTextMessage(text, isCameraOn ? captureSnapshotBase64() : undefined)
          }
          onClear={clearTranscript}
        />

        {/* Jarvis 3D Hologram, Color Theme, Language, Voice & Speaker/Lock-Screen Settings */}
        <section
          id="studio-settings"
          className="bg-[#141419]/82 backdrop-blur-md border border-white/10 rounded-xl p-6 md:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F3F0]">
                जार्विस 3D, कलर थीम, भाषा और स्पीकर सेटिंग्स
              </h2>
              <p className="text-sm text-[#A3A19B]">
                ऐप का रंग बदलें, हवा में दिखने वाला जार्विस 3D होलोग्राम व एनीमेशन चुनें, आवाज़ और भाषा सेट करें, और माइक-स्पीकर व लॉक स्क्रीन सुनना नियंत्रित करें।
              </p>
            </div>
          </div>

          <StudioSettingsContent
            accentColor={accentColor}
            onChangeAccentColor={handleAccentColorChange}
            stage3dMode={stage3dMode}
            onChangeStage3dMode={handleStage3dModeChange}
            animationPreset={animationPreset}
            onChangeAnimationPreset={handleAnimationPresetChange}
            animationSpeed={animationSpeed}
            onChangeAnimationSpeed={handleAnimationSpeedChange}
            onPreview3DStage={() => {
              setStageView("3d");
              document
                .getElementById("voice-stage")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
            voice={voice}
            onChangeVoice={handleVoiceChange}
            language={language}
            onChangeLanguage={handleLanguageChange}
            micDevices={micDevices}
            speakerDevices={speakerDevices}
            selectedMicId={selectedMicId}
            onChangeMicId={handleMicIdChange}
            selectedSpeakerId={selectedSpeakerId}
            onChangeSpeakerId={handleSpeakerIdChange}
            speakerVolume={speakerVolume}
            onChangeSpeakerVolume={handleSpeakerVolumeChange}
            onRefreshDevices={() => {
              void refreshAudioDevices();
              void refreshCameraDevices();
            }}
            backgroundListen={backgroundListen}
            onToggleBackgroundListen={handleToggleBackgroundListen}
            keepScreenAwake={keepScreenAwake}
            onToggleKeepScreenAwake={handleToggleKeepScreenAwake}
            backgroundNotifications={backgroundNotifications}
            onToggleBackgroundNotifications={() => void handleToggleBackgroundNotifications()}
            floatingWindowSupported={floatingMiniWindow.isSupported}
            floatingWindowOpen={floatingMiniWindow.isOpen}
            onToggleFloatingWindow={handleToggleFloatingWindow}
            wakeWordMode={wakeWordMode}
            onChangeWakeWordMode={handleWakeWordModeChange}
            isWakeWordListening={isWakeWordListening}
            directStartOnOpen={directStartOnOpen}
            onToggleDirectStartOnOpen={handleToggleDirectStartOnOpen}
            isHomeScreenStandalone={isHomeScreenStandalone}
            isCameraOn={isCameraOn}
            cameraFacingMode={cameraFacingMode}
            cameraDevices={cameraDevices}
            selectedCameraId={selectedCameraId}
            cameraPermission={cameraPermission}
            autoCameraOnCall={autoCameraOnCall}
            onChangeCameraId={handleCameraDeviceChange}
            onToggleCamera={() => void toggleCamera()}
            onSwitchCameraFacing={() => void handleSwitchCameraFacing()}
            onToggleAutoCameraOnCall={handleToggleAutoCameraOnCall}
            isLive={isLive}
            isBackgroundActive={isBackgroundActive}
          />
        </section>

        {/* Maya Film & Girls Film Showcase */}
        <section id="films" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F3F0]">
                माया फ़िल्म और गर्ल्स फ़िल्म
              </h2>
              <p className="text-sm text-[#A3A19B]">
                माया की आवाज़ के साथ चलने वाली एनीमेटेड शॉर्ट रील्स। मुख्य स्टेज पर चलाने के लिए किसी फ़िल्म पर क्लिक करें।
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(["maya-film", "girls-film"] as FilmId[]).map((filmId) => {
              const film = FILM_CATALOG[filmId];
              const isSelected = stageView === "film" && activeFilm === filmId;
              const coverScene = film.scenes[0];
              return (
                <button
                  key={filmId}
                  type="button"
                  onClick={() => {
                    setActiveFilm(filmId);
                    setStageView("film");
                    document
                      .getElementById("voice-stage")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`group text-left rounded-xl border overflow-hidden transition-colors cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                    isSelected
                      ? "bg-[#191920] border-[#FF5A36]/75"
                      : "bg-[#141419] border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-[#0C0C0F]">
                    <img
                      src={coverScene.src}
                      alt={`${film.label} प्रीव्यू`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0F]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F3F0]">
                        <Film className="h-3.5 w-3.5 text-[#FF5A36]" />
                        <span>{isSelected ? "अभी चल रही है" : "स्टेज पर चलाएं"}</span>
                      </span>
                      <span className="font-mono tabular-nums text-xs text-[#A3A19B]">
                        00:18
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-1.5">
                    <div className="text-xs text-[#A3A19B]">
                      {film.subtitle}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#F4F3F0]">
                      {film.label}
                    </h3>
                    <p className="text-sm text-[#B8B5AE] leading-relaxed">
                      {filmId === "maya-film"
                        ? "बारिश की शाम कैफ़े की झलक, लाल गुलाब और स्टूडियो की रात माया के साथ।"
                        : "छत की रोशनी, सहेलियों की गपशप और सुनहरी शाम के शहर का नज़ारा।"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Speak-Aloud Icebreakers Section */}
        <section id="conversation-sparks" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F3F0]">
                बातचीत के विषय
              </h2>
              <p className="text-sm text-[#A3A19B]">
                वॉइस और टेक्स्ट दोनों में हिंदी बातचीत। नीचे से कोई भी लाइन चुनें, बोलें या लिखकर भेजें।
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CONVERSATION_SPARKS.map((spark) => {
              const selected = spark.id === activeSparkId;
              return (
                <button
                  key={spark.id}
                  type="button"
                  onClick={() => setActiveSparkId(spark.id)}
                  className={`text-left rounded-xl border p-6 transition-colors cursor-pointer flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                    selected
                      ? "bg-[#191920] border-[#FF5A36]/70"
                      : "bg-[#141419] border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="text-xs text-[#A3A19B]">
                      {spark.category}
                      {selected ? " · सक्रिय" : ""}
                    </div>
                    <p className="font-display text-lg font-semibold text-[#F4F3F0] leading-snug">
                      “{spark.prompt}”
                    </p>
                  </div>
                  <p className="text-xs text-[#A3A19B] leading-relaxed">
                    {spark.angle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Phone App Launcher, Contacts Auto-Dial & Message Composer */}
        <PhoneAppLauncher
          allowAppLaunch={allowAppLaunch}
          onToggleAllow={handleToggleAppLaunch}
          apps={allPhoneApps}
          onAddCustomApp={handleAddCustomApp}
          onRemoveCustomApp={handleRemoveCustomApp}
          onManualLaunch={(app) =>
            setPendingLaunch({
              appName: app.name,
              uri: app.uri,
              fallbackUrl: app.webFallbackUrl,
              isMatchedFromCatalog: true,
            })
          }
          contacts={contacts}
          onAddContact={handleAddContact}
          onRemoveContact={handleRemoveContact}
          onCallContact={(c) => handleCallContactRequest(c.name, c.phone)}
          onQuickMessageContact={(c, platform) =>
            handleComposeMessageRequest({
              recipient: c.name,
              messageText: "नमस्ते, कैसे हो?",
              platform,
              phoneNumber: c.phone,
            })
          }
          accentColor={accentColor}
        />

        {/* Audio Hardware & Pipeline Section */}
        <section
          id="audio-setup"
          className="bg-[#141419]/82 backdrop-blur-md border border-white/10 rounded-xl p-6 md:p-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 divide-y md:divide-y-0 lg:divide-x divide-white/10">
            {/* Voice Activation Filter */}
            <div className="space-y-4 lg:pr-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
                <Mic className="h-4 w-4 text-[#FF5A36]" />
                <span>“माया” वेक-वर्ड व वॉइस फ़िल्टर</span>
              </div>
              <p className="text-sm text-[#A3A19B] leading-relaxed">
                ऐप से बाहर रहने पर भी “माया” बोलते ही या होम स्क्रीन से खोलते ही माया अपने आप ऑन हो जाए।
              </p>
              <div
                role="group"
                aria-label="वेक-वर्ड तरीका"
                className="grid grid-cols-2 gap-1 p-1 bg-[#0C0C0F] rounded-lg border border-white/8"
              >
                {(
                  [
                    { id: "wake-word", label: "“माया” बोलकर ऑन" },
                    { id: "any-speech", label: "कोई भी आवाज़" },
                  ] as const
                ).map((mode) => {
                  const active = wakeWordMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => handleWakeWordModeChange(mode.id)}
                      className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                        active
                          ? "bg-[#FF5A36] text-[#0C0C0F] font-semibold"
                          : "text-[#A3A19B] hover:text-[#F4F3F0]"
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
              <div
                role="group"
                aria-label="वॉइस ट्रिगर संवेदनशीलता"
                className="grid grid-cols-3 gap-1 p-1 bg-[#0C0C0F] rounded-lg border border-white/8"
              >
                {(
                  [
                    { id: "high", label: "तेज़" },
                    { id: "balanced", label: "संतुलित" },
                    { id: "strict", label: "शांत कमरा" },
                  ] as const
                ).map((preset) => {
                  const active = sensitivity === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSensitivity(preset.id)}
                      className={`px-2 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36] ${
                        active
                          ? "bg-[#FF5A36] text-[#0C0C0F] font-semibold"
                          : "text-[#A3A19B] hover:text-[#F4F3F0]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#A3A19B] font-mono tabular-nums">
                  ट्रिगर स्तर: {triggerThresholdPct}%
                </span>
                <button
                  type="button"
                  onClick={handleToggleDirectStartOnOpen}
                  aria-pressed={directStartOnOpen}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    directStartOnOpen
                      ? "bg-[#22C55E]/15 border-[#22C55E]/40 text-[#86EFAC]"
                      : "bg-white/5 border-white/10 text-[#A3A19B] hover:text-[#F4F3F0]"
                  }`}
                >
                  {directStartOnOpen ? "होम स्क्रीन से सीधे ऑन: चालू" : "होम स्क्रीन से सीधे ऑन: बंद"}
                </button>
              </div>
            </div>

            {/* Mic Pre-Flight Check */}
            <div className="space-y-4 pt-6 md:pt-0 lg:px-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
                <Volume2 className="h-4 w-4 text-[#FF5A36]" />
                <span>माइक जांच</span>
              </div>
              <p className="text-sm text-[#A3A19B] leading-relaxed">
                माया से लाइव कॉल जोड़ने से पहले अपने माइक की आवाज़ स्थानीय रूप से जांचें।
              </p>
              <button
                type="button"
                disabled={isLive}
                onClick={isTestingMic ? stopMicTest : startMicTest}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-white/15 bg-white/5 text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
              >
                {isTestingMic ? "माइक जांच रोकें" : "माइक जांचें"}
              </button>
            </div>

            {/* Echo Cancellation Toggle */}
            <div className="space-y-4 pt-6 md:pt-0 lg:px-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
                <SlidersHorizontal className="h-4 w-4 text-[#FF5A36]" />
                <span>इको गार्ड</span>
              </div>
              <p className="text-sm text-[#A3A19B] leading-relaxed">
                स्पीकर इस्तेमाल करते समय इसे चालू रखें ताकि माया की आवाज़ गूंजे नहीं।
              </p>
              <button
                type="button"
                disabled={isLive}
                onClick={() => setEchoCancellation((prev) => !prev)}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-white/15 bg-white/5 text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
              >
                {echoCancellation ? "इको कैंसलेशन: चालू" : "इको कैंसलेशन: बंद"}
              </button>
            </div>

            {/* Audio Stream Specs */}
            <div className="space-y-4 pt-6 md:pt-0 lg:pl-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
                <Waves className="h-4 w-4 text-[#FF5A36]" />
                <span>हिंदी वॉइस पाइपलाइन</span>
              </div>
              <p className="text-sm text-[#A3A19B] leading-relaxed">
                सीधी हिंदी वॉइस-टू-वॉइस स्ट्रीमिंग, बैकग्राउंड सुनने और लाइव ट्रांसक्रिप्ट लेखन के साथ।
              </p>
              <div className="text-xs text-[#A3A19B] font-mono tabular-nums space-y-1">
                <div>इनपुट: 16 kHz PCM · मोनो</div>
                <div>आउटपुट: 24 kHz PCM · गैपलेस</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-[#0C0C0F]/75 backdrop-blur-md mt-auto">
        <div className="max-w-[1280px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#A3A19B]">
          <span>माया हिंदी वॉइस असिस्टेंट</span>
          <span>रीयल-टाइम हिंदी वॉइस, बैकग्राउंड सुनना और लिखित चैट</span>
        </div>
      </footer>

      <StudioSettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        accentColor={accentColor}
        onChangeAccentColor={handleAccentColorChange}
        stage3dMode={stage3dMode}
        onChangeStage3dMode={handleStage3dModeChange}
        animationPreset={animationPreset}
        onChangeAnimationPreset={handleAnimationPresetChange}
        animationSpeed={animationSpeed}
        onChangeAnimationSpeed={handleAnimationSpeedChange}
        onPreview3DStage={() => {
          setStageView("3d");
          document
            .getElementById("voice-stage")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
        voice={voice}
        onChangeVoice={handleVoiceChange}
        language={language}
        onChangeLanguage={handleLanguageChange}
        micDevices={micDevices}
        speakerDevices={speakerDevices}
        selectedMicId={selectedMicId}
        onChangeMicId={handleMicIdChange}
        selectedSpeakerId={selectedSpeakerId}
        onChangeSpeakerId={handleSpeakerIdChange}
        speakerVolume={speakerVolume}
        onChangeSpeakerVolume={handleSpeakerVolumeChange}
        onRefreshDevices={() => {
          void refreshAudioDevices();
          void refreshCameraDevices();
        }}
        backgroundListen={backgroundListen}
        onToggleBackgroundListen={handleToggleBackgroundListen}
        keepScreenAwake={keepScreenAwake}
        onToggleKeepScreenAwake={handleToggleKeepScreenAwake}
        backgroundNotifications={backgroundNotifications}
        onToggleBackgroundNotifications={() => void handleToggleBackgroundNotifications()}
        floatingWindowSupported={floatingMiniWindow.isSupported}
        floatingWindowOpen={floatingMiniWindow.isOpen}
        onToggleFloatingWindow={handleToggleFloatingWindow}
        wakeWordMode={wakeWordMode}
        onChangeWakeWordMode={handleWakeWordModeChange}
        isWakeWordListening={isWakeWordListening}
        directStartOnOpen={directStartOnOpen}
        onToggleDirectStartOnOpen={handleToggleDirectStartOnOpen}
        isHomeScreenStandalone={isHomeScreenStandalone}
        isCameraOn={isCameraOn}
        cameraFacingMode={cameraFacingMode}
        cameraDevices={cameraDevices}
        selectedCameraId={selectedCameraId}
        cameraPermission={cameraPermission}
        autoCameraOnCall={autoCameraOnCall}
        onChangeCameraId={handleCameraDeviceChange}
        onToggleCamera={() => void toggleCamera()}
        onSwitchCameraFacing={() => void handleSwitchCameraFacing()}
        onToggleAutoCameraOnCall={handleToggleAutoCameraOnCall}
        isLive={isLive}
        isBackgroundActive={isBackgroundActive}
      />

      <OfflineIndicator />

      {isStandbyScreen && (
        <div
          role="dialog"
          aria-label="माया स्लीप व स्टैंडबाय स्क्रीन"
          onClick={() => {
            setIsStandbyScreen(false);
            void startSession();
          }}
          className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center px-6 text-center select-none cursor-pointer"
        >
          <div className="max-w-sm space-y-5 opacity-75 hover:opacity-100 transition-opacity">
            <div className="mx-auto h-14 w-14 rounded-full border border-white/15 bg-white/[0.03] flex items-center justify-center">
              <Moon className="h-6 w-6 text-[#A3A19B]" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs text-[#A3A19B]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isVoiceTriggerArmed ? "bg-[#22C55E] animate-pulse" : "bg-[#6E6C66]"
                  }`}
                />
                <span>
                  {isVoiceTriggerArmed
                    ? "स्टैंडबाय चालू · होम स्क्रीन पर भी 'माया' सुन रही है"
                    : "स्लीप / बंद मोड"}
                </span>
              </div>
              <h2 className="font-display text-xl font-semibold text-[#E5E4DF]">
                माया स्लीप मोड में है
              </h2>
              <p className="text-xs text-[#8C8982] leading-relaxed">
                कॉल व स्क्रीन ऊर्जा सेव मोड में बंद हैं और स्क्रीन लॉक होने के लिए मुक्त है। फिर ऑन करने के लिए सिर्फ़ <strong>“माया”</strong> बोलें या स्क्रीन पर टैप करें।
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsStandbyScreen(false);
                void startSession();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold border border-white/20 bg-white/10 text-[#F4F3F0] hover:bg-white/15 cursor-pointer"
            >
              <Power className="h-4 w-4" style={{ color: accentColor }} />
              <span>माया ऑन करें</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
