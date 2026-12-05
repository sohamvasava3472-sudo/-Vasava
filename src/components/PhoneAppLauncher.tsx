import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  HelpCircle,
  MessageSquare,
  Mic,
  Phone,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { getContrastTextColor } from "./StudioSettingsPanel";
import {
  buildComposeMessageLinks,
  normalizeAppUri,
  sanitizePhoneNumber,
  type PhoneAppEntry,
  type PhoneContact,
} from "../lib/phoneApps";

interface VoiceCommandCategory {
  id: string;
  title: string;
  subtitle: string;
  commands: string[];
}

const COMMON_VOICE_COMMANDS: VoiceCommandCategory[] = [
  {
    id: "wake",
    title: "वेक-वर्ड और नियंत्रण",
    subtitle: "बाहर से सीधे माही को जगाएं",
    commands: [
      "माही, बात करो",
      "माही यूट्यूब खोलो",
      "रोकें / शांत हो जाओ",
    ],
  },
  {
    id: "apps",
    title: "फ़ोन ऐप्स और सर्च",
    subtitle: "ऐप या सर्च सीधे खोलें",
    commands: [
      "YouTube पर अरिजीत सिंह के गाने चलाओ",
      "Google Maps पर नजदीकी पेट्रोल पंप दिखाओ",
      "Instagram / Spotify / Camera खोलो",
    ],
  },
  {
    id: "calls",
    title: "कॉन्टैक्ट और नंबर कॉल",
    subtitle: "नाम या नंबर बोलकर कॉल मिलाएं",
    commands: [
      "मम्मी को कॉल लगाओ",
      "राहुल को फ़ोन करो",
      "9876543210 पर कॉल मिलाओ",
    ],
  },
  {
    id: "messages",
    title: "मैसेज टाइप और भेजना",
    subtitle: "WhatsApp, SMS या ईमेल तैयार करें",
    commands: [
      "राहुल को WhatsApp पर मैसेज टाइप करो कि मैं 10 मिनट में आ रहा हूँ",
      "बॉस को SMS लिखो कि आज थोड़ा लेट होगा",
      "दोस्त को ईमेल ड्राफ़्ट करो",
    ],
  },
];

interface PhoneAppLauncherProps {
  allowAppLaunch: boolean;
  onToggleAllow: () => void;
  apps: PhoneAppEntry[];
  onAddCustomApp: (app: PhoneAppEntry) => void;
  onRemoveCustomApp: (id: string) => void;
  onManualLaunch: (app: PhoneAppEntry) => void;
  contacts: PhoneContact[];
  onAddContact: (contact: PhoneContact) => void;
  onRemoveContact: (id: string) => void;
  onCallContact: (contact: PhoneContact) => void;
  onQuickMessageContact: (contact: PhoneContact, platform: "whatsapp" | "sms") => void;
  accentColor?: string;
}

export function PhoneAppLauncher({
  allowAppLaunch,
  onToggleAllow,
  apps,
  onAddCustomApp,
  onRemoveCustomApp,
  onManualLaunch,
  contacts,
  onAddContact,
  onRemoveContact,
  onCallContact,
  onQuickMessageContact,
  accentColor = "#FF5A36",
}: PhoneAppLauncherProps) {
  const [customName, setCustomName] = useState("");
  const [customUriInput, setCustomUriInput] = useState("");
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactRelation, setContactRelation] = useState("");
  const [contactNotice, setContactNotice] = useState<string | null>(null);
  const [isCommandHelpOpen, setIsCommandHelpOpen] = useState(false);
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null);

  const accentTextColor = getContrastTextColor(accentColor);

  useEffect(() => {
    if (!isCommandHelpOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setIsCommandHelpOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCommandHelpOpen]);

  const handleCopyCommand = (cmd: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(cmd)
        .then(() => {
          setCopiedCommand(cmd);
          window.setTimeout(() => setCopiedCommand(null), 1500);
        })
        .catch(() => {});
    }
  };

  const handleSubmitApp = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    if (!trimmedName) {
      setFormNotice("पहले ऐप या वेबसाइट का नाम लिखें।");
      return;
    }

    const resolvedUri = normalizeAppUri(customUriInput, trimmedName);
    const slug = trimmedName.toLowerCase().replace(/[^a-z0-9]/g, "");
    const newEntry: PhoneAppEntry = {
      id: `custom-${Date.now()}`,
      name: trimmedName,
      aliases: [trimmedName.toLowerCase(), slug].filter(Boolean),
      uri: resolvedUri,
      webFallbackUrl: `https://www.google.com/search?q=${encodeURIComponent(
        trimmedName
      )}`,
      isCustom: true,
    };

    onAddCustomApp(newEntry);
    setCustomName("");
    setCustomUriInput("");
    setFormNotice(`"${trimmedName}" (${resolvedUri}) वॉइस और टैप से खोलने के लिए सेव हो गया।`);
  };

  const handleSubmitContact = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = contactName.trim();
    const cleanPhone = sanitizePhoneNumber(contactPhone);
    if (!trimmedName || !cleanPhone) {
      setContactNotice("कृपया नाम और सही फ़ोन नंबर दोनों लिखें।");
      return;
    }

    const entry: PhoneContact = {
      id: `contact-${Date.now()}`,
      name: trimmedName,
      phone: cleanPhone,
      relation: contactRelation.trim() || undefined,
    };

    onAddContact(entry);
    setContactName("");
    setContactPhone("");
    setContactRelation("");
    setContactNotice(
      `"${trimmedName}" (${cleanPhone}) सेव हो गया — अब आप बोलकर कॉल या मैसेज टाइप करवा सकते हैं।`
    );
  };

  return (
    <section id="phone-apps" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#A3A19B]">
            <Smartphone className="h-3.5 w-3.5" style={{ color: accentColor }} />
            <span>ऑटो-ओपन, कॉलिंग और मैसेज टाइपिंग</span>
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F3F0]">
            फ़ोन ऐप्स, कॉन्टैक्ट्स और ऑटो मैसेजिंग
          </h2>
          <p className="text-sm text-[#A3A19B]">
            माही से बोलें या लिखें — “YouTube खोलो”, “मम्मी को कॉल लगाओ”, या “राहुल को व्हाट्सऐप पर मैसेज टाइप करो कि मैं आ रहा हूँ”।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsCommandHelpOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold border border-white/15 bg-white/5 text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
          >
            <HelpCircle className="h-4 w-4" style={{ color: accentColor }} />
            <span>कमांड मदद (Command Help)</span>
          </button>

          <button
            type="button"
            onClick={onToggleAllow}
            aria-pressed={allowAppLaunch}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
              allowAppLaunch
                ? "bg-[#22C55E]/15 border-[#22C55E]/45 text-[#86EFAC] hover:bg-[#22C55E]/22"
                : "bg-white/5 border-white/15 text-[#F4F3F0] hover:bg-white/10"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>
              {allowAppLaunch ? "ऑटो ऐप्स व कॉल: चालू" : "ऑटो ऐप्स व कॉल की अनुमति दें"}
            </span>
          </button>
        </div>
      </div>

      {/* Common Voice Commands Section */}
      <div className="bg-[#141419] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Mic className="h-4 w-4" style={{ color: accentColor }} />
            <div>
              <h3 className="text-sm font-semibold text-[#F4F3F0]">
                माही के मुख्य वॉइस कमांड (Common Voice Commands)
              </h3>
              <p className="text-xs text-[#A3A19B]">
                नीचे दिए किसी भी वाक्य को बोलें या कॉपी करके चैट में भेजें — माही तुरंत काम शुरू कर देगी।
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCommandHelpOpen(true)}
            className="text-xs font-semibold hover:underline cursor-pointer whitespace-nowrap shrink-0"
            style={{ color: accentColor }}
          >
            कॉल और मैसेज कैसे ट्रिगर करें?
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {COMMON_VOICE_COMMANDS.map((group) => (
            <div
              key={group.id}
              className="rounded-lg border border-white/10 bg-[#0C0C0F] p-3.5 space-y-2.5"
            >
              <div>
                <div className="text-xs font-semibold text-[#F4F3F0]">
                  {group.title}
                </div>
                <div className="text-[11px] text-[#A3A19B]">{group.subtitle}</div>
              </div>
              <ul className="space-y-1.5">
                {group.commands.map((cmd) => {
                  const isCopied = copiedCommand === cmd;
                  return (
                    <li key={cmd}>
                      <button
                        type="button"
                        onClick={() => handleCopyCommand(cmd)}
                        title="कमांड कॉपी करें"
                        className="w-full flex items-start justify-between gap-2 rounded-md border border-white/8 bg-[#141419] px-2.5 py-2 text-left text-xs text-[#D6D3CB] hover:border-white/25 hover:text-[#F4F3F0] transition-colors cursor-pointer"
                      >
                        <span className="leading-snug">“{cmd}”</span>
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-[#22C55E] shrink-0 mt-0.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#6E6C66] shrink-0 mt-0.5" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Contacts Directory for Voice & Text Calling + Messaging */}
      <div className="bg-[#141419] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4" style={{ color: accentColor }} />
            <h3 className="text-sm font-semibold text-[#F4F3F0]">
              कॉन्टैक्ट बुक (नाम से कॉल और मैसेज टाइप करने के लिए)
            </h3>
          </div>
          <span className="text-xs text-[#A3A19B]">
            सीधे नंबर बोलकर भी कॉल लग जाती है (जैसे “9876543210 पर कॉल करो”)
          </span>
        </div>

        <form onSubmit={handleSubmitContact} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="contact-name"
              className="block text-xs font-medium text-[#A3A19B]"
            >
              नाम (जैसे Rahul, मम्मी, बॉस)
            </label>
            <input
              id="contact-name"
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="जैसे राहुल शर्मा"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0C0C0F] border border-white/12 text-sm text-[#F4F3F0] placeholder:text-[#6E6C66] focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="contact-phone"
              className="block text-xs font-medium text-[#A3A19B]"
            >
              फ़ोन / व्हाट्सऐप नंबर
            </label>
            <input
              id="contact-phone"
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+919876543210"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0C0C0F] border border-white/12 text-sm text-[#F4F3F0] placeholder:text-[#6E6C66] focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label
              htmlFor="contact-relation"
              className="block text-xs font-medium text-[#A3A19B]"
            >
              उपनाम (वैकल्पिक)
            </label>
            <input
              id="contact-relation"
              type="text"
              value={contactRelation}
              onChange={(e) => setContactRelation(e.target.value)}
              placeholder="दोस्त / घर"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0C0C0F] border border-white/12 text-sm text-[#F4F3F0] placeholder:text-[#6E6C66] focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: accentColor, color: "#0C0C0F" }}
            >
              <UserPlus className="h-4 w-4" />
              <span>सेव करें</span>
            </button>
          </div>
        </form>

        {contactNotice && <p className="text-xs text-[#A3A19B]">{contactNotice}</p>}

        {contacts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {contacts.map((c) => {
              const waHref = buildComposeMessageLinks({
                platform: "whatsapp",
                messageText: "नमस्ते",
                phoneNumber: c.phone,
              }).uri;
              return (
                <div
                  key={c.id}
                  className="rounded-lg border border-white/10 bg-[#0C0C0F] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#F4F3F0] truncate">
                      {c.name}
                      {c.relation ? (
                        <span className="text-xs font-normal text-[#A3A19B] ml-1.5">
                          ({c.relation})
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[#A3A19B] truncate mt-0.5">
                      {c.phone}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={`tel:${c.phone}`}
                      onClick={() => onCallContact(c)}
                      title={`${c.name} को कॉल करें`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#86EFAC] hover:bg-[#22C55E]/25 text-xs font-medium whitespace-nowrap"
                    >
                      <Phone className="h-3 w-3" />
                      <span>कॉल</span>
                    </a>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.preventDefault();
                        onQuickMessageContact(c, "whatsapp");
                      }}
                      title={`${c.name} को WhatsApp मैसेज लिखें`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/12 bg-white/5 hover:bg-white/10 text-[#F4F3F0] text-xs font-medium whitespace-nowrap"
                    >
                      <MessageSquare className="h-3 w-3" />
                      <span>WA</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onRemoveContact(c.id)}
                      aria-label={`${c.name} हटाएं`}
                      className="p-1.5 text-[#A3A19B] hover:text-[#EF4444] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Any Custom Phone App */}
      <form
        onSubmit={handleSubmitApp}
        className="bg-[#141419] border border-white/10 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#F4F3F0]">
            अपने फ़ोन का कोई भी ऐप या वेबसाइट जोड़ें
          </h3>
          <span className="text-xs text-[#A3A19B]">
            URI स्कीम (जैसे hotstar://), Android पैकेज ID या वेब लिंक जोड़ सकते हैं
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 space-y-1.5">
            <label
              htmlFor="custom-app-name"
              className="block text-xs font-medium text-[#A3A19B]"
            >
              ऐप का नाम (जो आप माही से बोलेंगे)
            </label>
            <input
              id="custom-app-name"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="जैसे Swiggy, Hotstar, Camera"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0C0C0F] border border-white/12 text-sm text-[#F4F3F0] placeholder:text-[#6E6C66] focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="md:col-span-6 space-y-1.5">
            <label
              htmlFor="custom-app-uri"
              className="block text-xs font-medium text-[#A3A19B]"
            >
              डीप लिंक / पैकेज ID (वैकल्पिक)
            </label>
            <input
              id="custom-app-uri"
              type="text"
              value={customUriInput}
              onChange={(e) => setCustomUriInput(e.target.value)}
              placeholder="जैसे swiggy:// या com.in.swiggy.android"
              className="w-full px-3.5 py-2 rounded-lg bg-[#0C0C0F] border border-white/12 text-sm text-[#F4F3F0] placeholder:text-[#6E6C66] focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              style={{ backgroundColor: accentColor, color: "#0C0C0F" }}
            >
              <Plus className="h-4 w-4" />
              <span>ऐप जोड़ें</span>
            </button>
          </div>
        </div>

        {formNotice && (
          <p className="text-xs text-[#A3A19B]">{formNotice}</p>
        )}
      </form>

      {/* Supported & Custom Phone Apps Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {apps.map((app) => {
          const isHttp = /^https?:\/\//i.test(app.uri);
          return (
            <div
              key={app.id}
              className={`relative rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-colors ${
                allowAppLaunch
                  ? "bg-[#141419] border-white/10 hover:border-white/30"
                  : "bg-[#141419]/60 border-white/8 opacity-75"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#F4F3F0] truncate">
                    {app.name}
                  </div>
                  <div className="text-[11px] font-mono text-[#A3A19B] truncate mt-0.5">
                    {app.uri}
                  </div>
                </div>

                {app.isCustom && (
                  <button
                    type="button"
                    onClick={() => onRemoveCustomApp(app.id)}
                    aria-label={`${app.name} हटाएं`}
                    className="text-[#A3A19B] hover:text-[#EF4444] transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {allowAppLaunch ? (
                <a
                  href={app.uri}
                  target={isHttp ? "_blank" : undefined}
                  rel={isHttp ? "noopener noreferrer" : undefined}
                  onClick={() => onManualLaunch(app)}
                  className="inline-flex items-center justify-between gap-1.5 text-[11px] font-medium hover:opacity-85 transition-opacity"
                  style={{ color: accentColor }}
                >
                  <span>ऐप खोलें</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              ) : (
                <span className="text-[11px] text-[#6E6C66]">
                  खोलने के लिए अनुमति चालू करें
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Command Help Modal */}
      {isCommandHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="कमांड मदद — माही वॉइस कमांड गाइड"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsCommandHelpOpen(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6 overflow-y-auto"
        >
          <div className="relative w-full max-w-2xl rounded-2xl border border-white/15 bg-[#141419] p-5 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-start gap-2.5">
                <HelpCircle
                  className="h-5 w-5 shrink-0 mt-0.5"
                  style={{ color: accentColor }}
                />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#F4F3F0]">
                    कमांड मदद (Command Help)
                  </h3>
                  <p className="text-xs text-[#A3A19B] mt-0.5">
                    माही से कॉल लगवाने, मैसेज टाइप कराने और ऐप्स खुलवाने के आसान तरीके।
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCommandHelpOpen(false)}
                aria-label="कमांड मदद बंद करें"
                className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-white/12 bg-white/5 text-[#F4F3F0] hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!allowAppLaunch && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3.5 text-xs text-[#FDE68A]">
                <span>
                  अभी “ऑटो ऐप्स व कॉल” अनुमति बंद है। वॉइस से कॉल व ऐप्स खोलने के लिए इसे चालू करें।
                </span>
                <button
                  type="button"
                  onClick={onToggleAllow}
                  className="px-3 py-1.5 rounded-md font-semibold whitespace-nowrap cursor-pointer"
                  style={{ backgroundColor: accentColor, color: accentTextColor }}
                >
                  अनुमति चालू करें
                </button>
              </div>
            )}

            <div className="space-y-4">
              {/* 1. Calling Contacts */}
              <div className="rounded-xl border border-white/10 bg-[#0C0C0F] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
                  <Phone className="h-4 w-4" style={{ color: accentColor }} />
                  <span>1. कॉन्टैक्ट्स या नंबर पर कॉल कैसे करें</span>
                </div>
                <p className="text-xs text-[#B8B5AE] leading-relaxed">
                  • पहले नीचे दिए <strong className="text-[#F4F3F0]">कॉन्टैक्ट बुक</strong> में व्यक्ति का नाम (जैसे Rahul, मम्मी, बॉस) और फ़ोन नंबर सेव करें, या सीधे 10 अंकों का नंबर बोलें।
                </p>
                <p className="text-xs text-[#B8B5AE] leading-relaxed">
                  • बोलें या लिखें:{" "}
                  <span className="text-[#F4F3F0] font-medium">
                    “मम्मी को कॉल लगाओ”
                  </span>{" "}
                  या{" "}
                  <span className="text-[#F4F3F0] font-medium">
                    “9876543210 पर फ़ोन मिलाओ”
                  </span>
                  । माही तुरंत आपके फ़ोन का डायलर (<code className="font-mono">tel:</code>) खोल देगी।
                </p>
              </div>

              {/* 2. Sending & Typing Messages */}
              <div className="rounded-xl border border-white/10 bg-[#0C0C0F] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
                  <MessageSquare className="h-4 w-4" style={{ color: accentColor }} />
                  <span>2. WhatsApp, SMS या ईमेल मैसेज कैसे टाइप कराएं</span>
                </div>
                <p className="text-xs text-[#B8B5AE] leading-relaxed">
                  • एक ही वाक्य में प्राप्तकर्ता का नाम, प्लेटफॉर्म (WhatsApp / SMS / ईमेल) और जो लिखना है वह बताएं।
                </p>
                <p className="text-xs text-[#B8B5AE] leading-relaxed">
                  • उदाहरण:{" "}
                  <span className="text-[#F4F3F0] font-medium">
                    “राहुल को WhatsApp पर मैसेज टाइप करो कि मैं 10 मिनट में पहुँच रहा हूँ”
                  </span>
                  । माही पूरा मैसेज तैयार कर क्लिपबोर्ड पर कॉपी करेगी और सीधे ऐप में भरकर खोलेगी।
                </p>
              </div>

              {/* 3. Opening Apps & Outside Wake Word */}
              <div className="rounded-xl border border-white/10 bg-[#0C0C0F] p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3F0]">
                  <Smartphone className="h-4 w-4" style={{ color: accentColor }} />
                  <span>3. ऐप्स खोलना और ऐप के बाहर से कमांड देना</span>
                </div>
                <p className="text-xs text-[#B8B5AE] leading-relaxed">
                  • YouTube, Maps, Spotify, Instagram जैसे ऐप्स सीधे{" "}
                  <span className="text-[#F4F3F0] font-medium">“YouTube खोलो”</span>{" "}
                  कहकर खुल जाते हैं; नए ऐप्स नीचे फ़ॉर्म से जोड़ सकते हैं।
                </p>
                <p className="text-xs text-[#B8B5AE] leading-relaxed">
                  • ऐप के बाहर से शुरू करने के लिए{" "}
                  <span className="text-[#F4F3F0] font-medium">
                    “माही, राहुल को कॉल लगाओ”
                  </span>{" "}
                  बोलें — “माही” सुनते ही असिस्टेंट ऑन होकर कमांड चला देगी।
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setIsCommandHelpOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: accentColor, color: accentTextColor }}
              >
                समझ गया
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
