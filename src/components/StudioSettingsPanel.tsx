import {
  Bell,
  Camera,
  CameraOff,
  Globe,
  Headphones,
  Lock,
  Mic,
  Palette,
  PictureInPicture2,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  SwitchCamera,
  Volume2,
  X,
} from "lucide-react";
import type {
  CameraDeviceInfo,
  CameraFacingMode,
} from "../hooks/useCameraVision";
import type {
  AudioDeviceInfo,
  MahiLanguage,
  MahiVoice,
  WakeWordMode,
} from "../hooks/useMahiLiveSession";
import type {
  JarvisAnimationPreset,
  Stage3DMode,
} from "../three/createJarvisHologram";

export interface AccentColorPreset {
  hex: string;
  label: string;
}

export const ACCENT_COLOR_PRESETS: AccentColorPreset[] = [
  { hex: "#22D3EE", label: "जार्विस सियान" },
  { hex: "#FF5A36", label: "सोलर कोरल" },
  { hex: "#3B82F6", label: "आर्क ब्लू" },
  { hex: "#22C55E", label: "एमराल्ड" },
  { hex: "#A855F7", label: "नियॉन वॉयलेट" },
  { hex: "#F59E0B", label: "गोल्डन एम्बर" },
  { hex: "#EC4899", label: "रोज़ पिंक" },
];

export interface LanguageOption {
  id: MahiLanguage;
  label: string;
  nativeLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: "hi", label: "हिंदी", nativeLabel: "शुद्ध देवनागरी हिंदी" },
  { id: "hinglish", label: "हिंग्लिश", nativeLabel: "Hindi + English मिक्स" },
  { id: "en", label: "English", nativeLabel: "अंग्रेज़ी" },
  { id: "gu", label: "ગુજરાતી", nativeLabel: "गुजराती" },
  { id: "mr", label: "मराठी", nativeLabel: "मराठी" },
  { id: "pa", label: "ਪੰਜਾਬੀ", nativeLabel: "पंजाबी" },
  { id: "bn", label: "বাংলা", nativeLabel: "बंगाली" },
  { id: "ta", label: "தமிழ்", nativeLabel: "तमिल" },
  { id: "te", label: "తెలుగు", nativeLabel: "तेलुगु" },
];

export interface VoiceOption {
  id: MahiVoice;
  label: string;
  tone: string;
}

export const ALL_VOICE_OPTIONS: VoiceOption[] = [
  { id: "Aoede", label: "माही मधुर", tone: "महिला · कोमल" },
  { id: "Kore", label: "माही चुलबुली", tone: "महिला · खिलखिलाती" },
  { id: "Zephyr", label: "माही रेशमी", tone: "महिला · शांत" },
  { id: "Leda", label: "माही क्यूट", tone: "महिला · प्यारी" },
  { id: "Puck", label: "पक्क", tone: "पुरुष · जोशीला" },
  { id: "Charon", label: "चारोन", tone: "पुरुष · गंभीर" },
  { id: "Fenrir", label: "फेनरिर", tone: "पुरुष · गहरी" },
  { id: "Orus", label: "ओरस", tone: "पुरुष · स्पष्ट" },
];

export function getContrastTextColor(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#0C0C0F";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return "#0C0C0F";
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56 ? "#0C0C0F" : "#FFFFFF";
}

interface StudioSettingsPanelProps {
  accentColor: string;
  onChangeAccentColor: (hex: string) => void;
  stage3dMode: Stage3DMode;
  onChangeStage3dMode: (mode: Stage3DMode) => void;
  animationPreset: JarvisAnimationPreset;
  onChangeAnimationPreset: (preset: JarvisAnimationPreset) => void;
  animationSpeed: number;
  onChangeAnimationSpeed: (speed: number) => void;
  onPreview3DStage: () => void;
  voice: MahiVoice;
  onChangeVoice: (voice: MahiVoice) => void;
  language: MahiLanguage;
  onChangeLanguage: (lang: MahiLanguage) => void;
  micDevices: AudioDeviceInfo[];
  speakerDevices: AudioDeviceInfo[];
  selectedMicId: string;
  onChangeMicId: (id: string) => void;
  selectedSpeakerId: string;
  onChangeSpeakerId: (id: string) => void;
  speakerVolume: number;
  onChangeSpeakerVolume: (volume: number) => void;
  onRefreshDevices: () => void;
  backgroundListen: boolean;
  onToggleBackgroundListen: () => void;
  keepScreenAwake: boolean;
  onToggleKeepScreenAwake: () => void;
  backgroundNotifications: boolean;
  onToggleBackgroundNotifications: () => void;
  floatingWindowSupported: boolean;
  floatingWindowOpen: boolean;
  onToggleFloatingWindow: () => void;
  wakeWordMode: WakeWordMode;
  onChangeWakeWordMode: (mode: WakeWordMode) => void;
  isWakeWordListening?: boolean;
  directStartOnOpen: boolean;
  onToggleDirectStartOnOpen: () => void;
  isHomeScreenStandalone?: boolean;
  isCameraOn: boolean;
  cameraFacingMode: CameraFacingMode;
  cameraDevices: CameraDeviceInfo[];
  selectedCameraId: string;
  cameraPermission: "granted" | "prompt" | "denied" | "unknown";
  autoCameraOnCall?: boolean;
  onChangeCameraId: (id: string) => void;
  onToggleCamera: () => void;
  onSwitchCameraFacing: () => void;
  onToggleAutoCameraOnCall?: () => void;
  isLive: boolean;
  isBackgroundActive: boolean;
}

export function StudioSettingsContent({
  accentColor,
  onChangeAccentColor,
  stage3dMode,
  onChangeStage3dMode,
  animationPreset,
  onChangeAnimationPreset,
  animationSpeed,
  onChangeAnimationSpeed,
  onPreview3DStage,
  voice,
  onChangeVoice,
  language,
  onChangeLanguage,
  micDevices,
  speakerDevices,
  selectedMicId,
  onChangeMicId,
  selectedSpeakerId,
  onChangeSpeakerId,
  speakerVolume,
  onChangeSpeakerVolume,
  onRefreshDevices,
  backgroundListen,
  onToggleBackgroundListen,
  keepScreenAwake,
  onToggleKeepScreenAwake,
  backgroundNotifications,
  onToggleBackgroundNotifications,
  floatingWindowSupported,
  floatingWindowOpen,
  onToggleFloatingWindow,
  wakeWordMode,
  onChangeWakeWordMode,
  isWakeWordListening = false,
  directStartOnOpen,
  onToggleDirectStartOnOpen,
  isHomeScreenStandalone = false,
  isCameraOn,
  cameraFacingMode,
  cameraDevices,
  selectedCameraId,
  cameraPermission,
  autoCameraOnCall = true,
  onChangeCameraId,
  onToggleCamera,
  onSwitchCameraFacing,
  onToggleAutoCameraOnCall,
  isLive,
  isBackgroundActive,
}: StudioSettingsPanelProps) {
  const activeTextColor = getContrastTextColor(accentColor);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Theme & Jarvis Color Picker */}
      <div className="rounded-xl border border-white/10 bg-[#0C0C0F] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
            <Palette className="h-4 w-4" style={{ color: accentColor }} />
            <span>कलर थीम और जार्विस ग्लो</span>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#A3A19B] cursor-pointer">
            <span>कस्टम कलर</span>
            <input
              type="color"
              value={accentColor}
              onChange={(e) => onChangeAccentColor(e.target.value)}
              aria-label="कस्टम थीम कलर चुनें"
              className="h-7 w-9 rounded border border-white/20 bg-transparent cursor-pointer"
            />
          </label>
        </div>

        <p className="text-xs text-[#A3A19B] leading-relaxed">
          यहाँ से ऐप बटन, मीटर और हवा में दिखने वाले जार्विस 3D होलोग्राम का रंग तुरंत बदलें।
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ACCENT_COLOR_PRESETS.map((preset) => {
            const active = accentColor.toLowerCase() === preset.hex.toLowerCase();
            return (
              <button
                key={preset.hex}
                type="button"
                onClick={() => onChangeAccentColor(preset.hex)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-white/10 text-[#F4F3F0]"
                    : "bg-[#141419] border-white/10 text-[#A3A19B] hover:border-white/25 hover:text-[#F4F3F0]"
                }`}
                style={active ? { borderColor: preset.hex } : undefined}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full shrink-0 border border-white/20"
                  style={{ backgroundColor: preset.hex }}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium whitespace-nowrap truncate">
                  {preset.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Jarvis 3D Hologram & Animation Studio */}
      <div className="rounded-xl border border-white/10 bg-[#0C0C0F] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
            <Sparkles className="h-4 w-4" style={{ color: accentColor }} />
            <span>हवा में जार्विस 3D और एनीमेशन</span>
          </div>
          <button
            type="button"
            onClick={onPreview3DStage}
            className="px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: accentColor, color: activeTextColor }}
          >
            3D स्टेज देखें
          </button>
        </div>

        {/* 3D Mode */}
        <div className="space-y-1.5">
          <div className="text-xs text-[#A3A19B]">3D दृश्य मोड</div>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#141419] rounded-lg border border-white/8">
            {(
              [
                { id: "hybrid", label: "रियल बॉडी + जार्विस" },
                { id: "girl", label: "रियल ह्यूमन बॉडी" },
                { id: "jarvis", label: "जार्विस होलोग्राम" },
              ] as const
            ).map((item) => {
              const active = stage3dMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeStage3dMode(item.id)}
                  className={`px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    active ? "font-semibold" : "text-[#A3A19B] hover:text-[#F4F3F0]"
                  }`}
                  style={
                    active
                      ? { backgroundColor: accentColor, color: activeTextColor }
                      : undefined
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Animation Presets */}
        <div className="space-y-1.5">
          <div className="text-xs text-[#A3A19B]">3D एनीमेशन स्टाइल</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              [
                { id: "jarvis-orbit", label: "जार्विस ऑर्बिट" },
                { id: "pulse-wave", label: "पल्स वेव" },
                { id: "vortex-spin", label: "भंवर स्पिन" },
                { id: "levitate-calm", label: "हवा में तैरना" },
              ] as const
            ).map((preset) => {
              const active = animationPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeAnimationPreset(preset.id)}
                  className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    active
                      ? "bg-white/12 text-[#F4F3F0] font-semibold"
                      : "bg-[#141419] border-white/10 text-[#A3A19B] hover:text-[#F4F3F0]"
                  }`}
                  style={active ? { borderColor: accentColor } : undefined}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Speed */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs text-[#A3A19B]">एनीमेशन गति</span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#141419] rounded-lg border border-white/8">
            {[
              { value: 0.6, label: "धीमा" },
              { value: 1, label: "सामान्य" },
              { value: 1.6, label: "तेज़" },
            ].map((spd) => {
              const active = Math.abs(animationSpeed - spd.value) < 0.05;
              return (
                <button
                  key={spd.label}
                  type="button"
                  onClick={() => onChangeAnimationSpeed(spd.value)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active ? "font-semibold" : "text-[#A3A19B] hover:text-[#F4F3F0]"
                  }`}
                  style={
                    active
                      ? { backgroundColor: accentColor, color: activeTextColor }
                      : undefined
                  }
                >
                  {spd.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Voice & Language */}
      <div className="rounded-xl border border-white/10 bg-[#0C0C0F] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
            <Globe className="h-4 w-4" style={{ color: accentColor }} />
            <span>माही की आवाज़ और भाषा</span>
          </div>
          <span className="text-[11px] text-[#A3A19B]">
            {isLive ? "चुनने पर तुरंत लागू" : "बोलने और लिखने पर लागू"}
          </span>
        </div>

        {/* Languages */}
        <div className="space-y-1.5">
          <div className="text-xs text-[#A3A19B]">वॉइस और टेक्स्ट भाषा</div>
          <div className="grid grid-cols-3 gap-1.5">
            {LANGUAGE_OPTIONS.map((lang) => {
              const active = language === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onChangeLanguage(lang.id)}
                  className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-white/10 text-[#F4F3F0]"
                      : "bg-[#141419] border-white/10 text-[#A3A19B] hover:border-white/25 hover:text-[#F4F3F0]"
                  }`}
                  style={active ? { borderColor: accentColor } : undefined}
                >
                  <div className="text-xs font-semibold text-[#F4F3F0] whitespace-nowrap truncate">
                    {lang.label}
                  </div>
                  <div className="text-[10px] text-[#A3A19B] whitespace-nowrap truncate">
                    {lang.nativeLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* All 8 Voices */}
        <div className="space-y-1.5 pt-1">
          <div className="text-xs text-[#A3A19B]">
            वॉइस मॉडल {isLive ? "(बदलने पर कॉल ऑटो री-कनेक्ट होगी)" : ""}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {ALL_VOICE_OPTIONS.map((option) => {
              const active = voice === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onChangeVoice(option.id)}
                  className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-white/10 text-[#F4F3F0]"
                      : "bg-[#141419] border-white/10 text-[#A3A19B] hover:border-white/25 hover:text-[#F4F3F0]"
                  }`}
                  style={active ? { borderColor: accentColor } : undefined}
                >
                  <div className="text-xs font-semibold text-[#F4F3F0] whitespace-nowrap truncate">
                    {option.label}
                  </div>
                  <div className="text-[10px] text-[#A3A19B] whitespace-nowrap truncate">
                    {option.tone}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Camera, Mic, Speaker, Background & Screen Lock */}
      <div className="rounded-xl border border-white/10 bg-[#0C0C0F] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
            <Volume2 className="h-4 w-4" style={{ color: accentColor }} />
            <span>कैमरा, माइक, स्पीकर, बैकग्राउंड और लॉक स्क्रीन</span>
          </div>
          <button
            type="button"
            onClick={onRefreshDevices}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/12 bg-white/5 hover:bg-white/10 text-[11px] font-medium text-[#F4F3F0] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="h-3 w-3" />
            <span>रीफ़्रेश</span>
          </button>
        </div>

        {/* Camera Permission, Toggle & Front/Back Switch */}
        <div className="rounded-lg border border-white/10 bg-[#141419] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F3F0]">
              <Camera className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>लाइव कैमरा विज़न (माही आपको और आसपास देखेगी)</span>
            </div>
            <span
              className={`text-[11px] font-medium ${
                cameraPermission === "granted"
                  ? "text-[#86EFAC]"
                  : cameraPermission === "denied"
                  ? "text-[#FCA5A5]"
                  : "text-[#A3A19B]"
              }`}
            >
              {cameraPermission === "granted"
                ? "कैमरा अनुमति: चालू"
                : cameraPermission === "denied"
                ? "कैमरा अनुमति: ब्लॉक"
                : "परमिशन तैयार"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onToggleCamera}
              aria-pressed={isCameraOn}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isCameraOn
                  ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC]"
                  : "bg-[#0C0C0F] border-white/15 text-[#F4F3F0] hover:border-white/30"
              }`}
            >
              {isCameraOn ? (
                <Camera className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <CameraOff className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{isCameraOn ? "कैमरा चालू है" : "कैमरा चालू करें"}</span>
            </button>

            <button
              type="button"
              onClick={onSwitchCameraFacing}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/12 bg-[#0C0C0F] hover:border-white/30 text-xs font-medium text-[#F4F3F0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <SwitchCamera className="h-3.5 w-3.5 shrink-0" style={{ color: accentColor }} />
              <span>
                {cameraFacingMode === "user"
                  ? "फ़्रंट कैमरा (मुझे देखें)"
                  : "बैक कैमरा (आसपास देखें)"}
              </span>
            </button>

            <select
              value={selectedCameraId}
              onChange={(e) => onChangeCameraId(e.target.value)}
              aria-label="कैमरा डिवाइस चुनें"
              className="w-full rounded-lg border border-white/12 bg-[#0C0C0F] px-2.5 py-2 text-xs text-[#F4F3F0] focus:outline-none focus:ring-2"
            >
              <option value="default">डिफ़ॉल्ट कैमरा</option>
              {cameraDevices.map((dev) => (
                <option key={dev.deviceId} value={dev.deviceId}>
                  {dev.label}
                </option>
              ))}
            </select>
          </div>

          {onToggleAutoCameraOnCall && (
            <button
              type="button"
              onClick={onToggleAutoCameraOnCall}
              aria-pressed={autoCameraOnCall}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                autoCameraOnCall
                  ? "bg-[#22C55E]/12 border-[#22C55E]/40 text-[#86EFAC]"
                  : "bg-[#0C0C0F] border-white/10 text-[#A3A19B] hover:text-[#F4F3F0]"
              }`}
            >
              <span>कॉल शुरू होते ही कैमरा अपने आप ऑन करें (माही देख सके)</span>
              <span className="font-semibold shrink-0">
                {autoCameraOnCall ? "चालू" : "बंद"}
              </span>
            </button>
          )}
        </div>

        {/* Mic & Speaker selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1.5 block">
            <span className="flex items-center gap-1.5 text-xs text-[#A3A19B]">
              <Mic className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>मेरी आवाज़ (माइक इनपुट)</span>
            </span>
            <select
              value={selectedMicId}
              onChange={(e) => onChangeMicId(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#141419] px-3 py-2 text-xs text-[#F4F3F0] focus:outline-none focus:ring-2"
            >
              <option value="default">सिस्टम डिफ़ॉल्ट माइक</option>
              {micDevices.map((dev) => (
                <option key={dev.deviceId} value={dev.deviceId}>
                  {dev.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 block">
            <span className="flex items-center gap-1.5 text-xs text-[#A3A19B]">
              <Headphones className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>स्पीकर आउटपुट डिवाइस</span>
            </span>
            <select
              value={selectedSpeakerId}
              onChange={(e) => onChangeSpeakerId(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#141419] px-3 py-2 text-xs text-[#F4F3F0] focus:outline-none focus:ring-2"
            >
              <option value="default">फ़ोन / सिस्टम स्पीकर (डिफ़ॉल्ट)</option>
              {speakerDevices.map((dev) => (
                <option key={dev.deviceId} value={dev.deviceId}>
                  {dev.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Speaker Volume */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#A3A19B]">स्पीकर आवाज़ स्तर (Volume Boost)</span>
            <span className="font-mono tabular-nums font-semibold text-[#F4F3F0]">
              {Math.round(speakerVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.2}
            max={1.5}
            step={0.05}
            value={speakerVolume}
            onChange={(e) => onChangeSpeakerVolume(Number(e.target.value))}
            aria-label="स्पीकर वॉल्यूम"
            className="w-full cursor-pointer"
            style={{ accentColor }}
          />
        </div>

        {/* Wake Word Mode ("Mahi") */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="text-[#A3A19B]">बाहर से ऑन करने का तरीका (Wake Trigger)</span>
            {isWakeWordListening && (
              <span className="text-[#86EFAC] font-medium whitespace-nowrap">
                “माही” डिटेक्टर सक्रिय
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#141419] rounded-lg border border-white/8">
            {(
              [
                { id: "wake-word", label: "“माही” बोलकर ऑन" },
                { id: "any-speech", label: "कोई भी आवाज़ पर ऑन" },
              ] as const
            ).map((mode) => {
              const active = wakeWordMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onChangeWakeWordMode(mode.id)}
                  className={`px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    active ? "font-semibold" : "text-[#A3A19B] hover:text-[#F4F3F0]"
                  }`}
                  style={
                    active
                      ? { backgroundColor: accentColor, color: activeTextColor }
                      : undefined
                  }
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Background Listen + Screen Lock Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onToggleBackgroundListen}
            aria-pressed={backgroundListen}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              backgroundListen
                ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC]"
                : "bg-[#141419] border-white/10 text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
          >
            <span className="flex items-center gap-2 text-left">
              <Headphones className="h-4 w-4 shrink-0" />
              <span>
                {backgroundListen
                  ? isBackgroundActive
                    ? "बैकग्राउंड व लॉक स्क्रीन सक्रिय"
                    : "बैकग्राउंड व लॉक स्क्रीन: चालू"
                  : "बैकग्राउंड व लॉक स्क्रीन: बंद"}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleKeepScreenAwake}
            aria-pressed={keepScreenAwake}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              keepScreenAwake
                ? "bg-white/10 border-white/30 text-[#F4F3F0]"
                : "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC]"
            }`}
          >
            <span className="flex items-center gap-2 text-left">
              <Lock className="h-4 w-4 shrink-0" />
              <span>
                {keepScreenAwake
                  ? "स्क्रीन ऑन रखें: चालू"
                  : "लॉक स्क्रीन ऑडियो मोड: तैयार"}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleBackgroundNotifications}
            aria-pressed={backgroundNotifications}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              backgroundNotifications
                ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC]"
                : "bg-[#141419] border-white/10 text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
          >
            <span className="flex items-center gap-2 text-left">
              <Bell className="h-4 w-4 shrink-0" />
              <span>
                {backgroundNotifications
                  ? "बाहर नोटिफिकेशन: चालू"
                  : "बाहर नोटिफिकेशन: बंद"}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleDirectStartOnOpen}
            aria-pressed={directStartOnOpen}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
              directStartOnOpen
                ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC]"
                : "bg-[#141419] border-white/10 text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
          >
            <span className="flex items-center gap-2 text-left">
              <Smartphone className="h-4 w-4 shrink-0" />
              <span>
                {directStartOnOpen
                  ? isHomeScreenStandalone
                    ? "होम स्क्रीन वॉइस ऑन: सक्रिय"
                    : "होम स्क्रीन से सीधे ऑन: चालू"
                  : "होम स्क्रीन से सीधे ऑन: बंद"}
              </span>
            </span>
          </button>

          {floatingWindowSupported && (
            <button
              type="button"
              onClick={onToggleFloatingWindow}
              aria-pressed={floatingWindowOpen}
              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                floatingWindowOpen
                  ? "bg-white/12 text-[#F4F3F0]"
                  : "bg-[#141419] border-white/10 text-[#F4F3F0] hover:border-white/25"
              }`}
              style={floatingWindowOpen ? { borderColor: accentColor } : undefined}
            >
              <span className="flex items-center gap-2 text-left">
                <PictureInPicture2 className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                <span>
                  {floatingWindowOpen
                    ? "फ़्लोटिंग मिनी विंडो बंद करें"
                    : "बाहर फ़्लोटिंग मिनी विंडो खोलें"}
                </span>
              </span>
            </button>
          )}
        </div>

        <p className="text-[11px] text-[#A3A19B] leading-relaxed">
          ऐप से बाहर रहने पर भी “माही” बोलकर सीधे ऑन करने के लिए “बैकग्राउंड व लॉक स्क्रीन” और “बाहर नोटिफिकेशन” चालू रखें — समर्थित ब्राउज़र में “फ़्लोटिंग मिनी विंडो” हर ऐप के ऊपर दिखती रहेगी।
        </p>
      </div>
    </div>
  );
}

interface StudioSettingsModalProps extends StudioSettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function StudioSettingsModal({
  isOpen,
  onClose,
  ...panelProps
}: StudioSettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="माही और जार्विस स्टूडियो सेटिंग्स"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl rounded-2xl border border-white/15 bg-[#141419] p-5 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal
              className="h-5 w-5"
              style={{ color: panelProps.accentColor }}
            />
            <div>
              <h2 className="font-display text-xl font-bold text-[#F4F3F0]">
                जार्विस, 3D एनीमेशन, वॉइस और स्पीकर सेटिंग्स
              </h2>
              <p className="text-xs text-[#A3A19B]">
                रंग बदलें, हवा में 3D जार्विस चुनें, आवाज़ और भाषा सेट करें, और लॉक-स्क्रीन ऑडियो नियंत्रित करें।
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="सेटिंग्स बंद करें"
            className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-white/12 bg-white/5 text-[#F4F3F0] hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <StudioSettingsContent
          {...panelProps}
          onPreview3DStage={() => {
            panelProps.onPreview3DStage();
            onClose();
          }}
        />
      </div>
    </div>
  );
}
