export interface PhoneAppEntry {
  id: string;
  name: string;
  aliases: string[];
  uri: string;
  webFallbackUrl?: string;
  supportsQuery?: boolean;
  isCustom?: boolean;
}

export interface PhoneContact {
  id: string;
  name: string;
  phone: string;
  email?: string;
  relation?: string;
}

export type MessagePlatform = "whatsapp" | "sms" | "email";

export interface ComposedMessageAction {
  id: string;
  recipient: string;
  phoneNumber?: string;
  email?: string;
  messageText: string;
  platform: MessagePlatform;
  subject?: string;
  uri: string;
  fallbackUrl?: string;
  copiedToClipboard: boolean;
  timestamp: number;
}

export const DEFAULT_PHONE_APPS: PhoneAppEntry[] = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    aliases: ["whatsapp", "wa", "whats app", "व्हाट्सएप", "व्हाट्सऐप"],
    uri: "whatsapp://send",
    webFallbackUrl: "https://wa.me/",
  },
  {
    id: "youtube",
    name: "YouTube",
    aliases: ["youtube", "yt", "यूट्यूब"],
    uri: "youtube://",
    webFallbackUrl: "https://www.youtube.com/results?search_query=",
    supportsQuery: true,
  },
  {
    id: "instagram",
    name: "Instagram",
    aliases: ["instagram", "insta", "ig", "इंस्टाग्राम"],
    uri: "instagram://app",
    webFallbackUrl: "https://www.instagram.com/",
  },
  {
    id: "spotify",
    name: "Spotify",
    aliases: ["spotify", "स्पॉटिफाई"],
    uri: "spotify://",
    webFallbackUrl: "https://open.spotify.com/search/",
    supportsQuery: true,
  },
  {
    id: "maps",
    name: "Google Maps",
    aliases: ["maps", "google maps", "map", "navigation", "मैप्स", "रास्ता"],
    uri: "https://maps.google.com/?q=",
    webFallbackUrl: "https://maps.google.com/?q=",
    supportsQuery: true,
  },
  {
    id: "google",
    name: "Google Search",
    aliases: ["google", "chrome", "browser", "गूगल", "क्रोम", "ब्राउज़र", "सर्च"],
    uri: "https://www.google.com/search?q=",
    webFallbackUrl: "https://www.google.com/",
    supportsQuery: true,
  },
  {
    id: "phone",
    name: "Phone",
    aliases: ["phone", "dialer", "call", "फोन", "फ़ोन", "कॉल"],
    uri: "tel:",
  },
  {
    id: "messages",
    name: "Messages",
    aliases: ["messages", "sms", "text", "मैसेज", "एसएमएस"],
    uri: "sms:",
  },
  {
    id: "gmail",
    name: "Gmail",
    aliases: ["gmail", "mail", "email", "ईमेल", "जीमेल"],
    uri: "mailto:",
    webFallbackUrl: "https://mail.google.com/",
  },
  {
    id: "telegram",
    name: "Telegram",
    aliases: ["telegram", "tg", "टेलीग्राम"],
    uri: "tg://resolve",
    webFallbackUrl: "https://web.telegram.org/",
  },
  {
    id: "snapchat",
    name: "Snapchat",
    aliases: ["snapchat", "snap", "स्नैपचैट"],
    uri: "snapchat://",
    webFallbackUrl: "https://www.snapchat.com/",
  },
  {
    id: "netflix",
    name: "Netflix",
    aliases: ["netflix", "नेटफ्लिक्स"],
    uri: "netflix://",
    webFallbackUrl: "https://www.netflix.com/",
  },
  {
    id: "hotstar",
    name: "JioHotstar",
    aliases: ["hotstar", "jiocinema", "jiohotstar", "हॉटस्टार", "जियोसिनेमा"],
    uri: "hotstar://",
    webFallbackUrl: "https://www.hotstar.com/",
  },
  {
    id: "amazon",
    name: "Amazon",
    aliases: ["amazon", "अमेज़न", "अमेजन"],
    uri: "https://www.amazon.in/s?k=",
    webFallbackUrl: "https://www.amazon.in/",
    supportsQuery: true,
  },
  {
    id: "flipkart",
    name: "Flipkart",
    aliases: ["flipkart", "फ्लिपकार्ट"],
    uri: "https://www.flipkart.com/search?q=",
    webFallbackUrl: "https://www.flipkart.com/",
    supportsQuery: true,
  },
  {
    id: "x",
    name: "X (Twitter)",
    aliases: ["twitter", "x", "ट्विटर"],
    uri: "twitter://",
    webFallbackUrl: "https://x.com/",
  },
  {
    id: "facebook",
    name: "Facebook",
    aliases: ["facebook", "fb", "फेसबुक"],
    uri: "fb://",
    webFallbackUrl: "https://www.facebook.com/",
  },
  {
    id: "paytm",
    name: "Paytm",
    aliases: ["paytm", "पेटीएम"],
    uri: "paytmmp://",
    webFallbackUrl: "https://paytm.com/",
  },
  {
    id: "phonepe",
    name: "PhonePe",
    aliases: ["phonepe", "phone pe", "फोनपे"],
    uri: "phonepe://",
    webFallbackUrl: "https://www.phonepe.com/",
  },
  {
    id: "gpay",
    name: "Google Pay",
    aliases: ["gpay", "google pay", "tez", "जीपे"],
    uri: "tez://upi/pay",
  },
  {
    id: "uber",
    name: "Uber",
    aliases: ["uber", "उबर"],
    uri: "uber://",
    webFallbackUrl: "https://m.uber.com/",
  },
  {
    id: "zomato",
    name: "Zomato",
    aliases: ["zomato", "ज़ोमैटो", "जोमैटो"],
    uri: "zomato://",
    webFallbackUrl: "https://www.zomato.com/",
  },
  {
    id: "swiggy",
    name: "Swiggy",
    aliases: ["swiggy", "स्विगी"],
    uri: "swiggy://",
    webFallbackUrl: "https://www.swiggy.com/",
  },
  {
    id: "discord",
    name: "Discord",
    aliases: ["discord", "डिस्कॉर्ड"],
    uri: "discord://",
    webFallbackUrl: "https://discord.com/app",
  },
  {
    id: "freefire",
    name: "Free Fire",
    aliases: ["free fire", "free fair", "ff", "फ्री फायर", "फ्री फेयर", "garena"],
    uri: "intent://#Intent;package=com.dts.freefireth;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end",
    webFallbackUrl: "https://ff.garena.com/",
  },
  {
    id: "freefiremax",
    name: "Free Fire MAX",
    aliases: ["free fire max", "free fair max", "ff max", "फ्री फायर मैक्स"],
    uri: "intent://#Intent;package=com.dts.freefiremax;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end",
    webFallbackUrl: "https://ff.garena.com/",
  },
];

export function normalizeAppUri(rawInput: string, appName: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    const slug = appName.toLowerCase().replace(/[^a-z0-9]/g, "");
    return slug ? `${slug}://` : "https://www.google.com/";
  }

  // Already a scheme, web URL, tel/mailto/sms, or Android intent
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return trimmed;
  }

  // Android package ID like com.example.app -> Android Launcher Intent URI
  if (/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+){2,}$/.test(trimmed)) {
    return `intent://#Intent;package=${trimmed};action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end`;
  }

  // Domain without protocol
  if (trimmed.includes(".") && !trimmed.includes(" ")) {
    return `https://${trimmed}`;
  }

  // Plain scheme name like "paytmmp"
  const cleanScheme = trimmed.toLowerCase().replace(/[^a-z0-9+.-]/g, "");
  return `${cleanScheme}://`;
}

export interface ResolvedAppLaunch {
  appName: string;
  uri: string;
  fallbackUrl?: string;
  isMatchedFromCatalog: boolean;
}

export function resolvePhoneApp(
  requestedName: string,
  allApps: PhoneAppEntry[],
  query?: string
): ResolvedAppLaunch {
  const trimmedReq = requestedName.trim();
  const normalized = trimmedReq.toLowerCase();
  const cleanQuery = query?.trim() ?? "";

  // Direct URL or website domain requested
  if (/^https?:\/\//i.test(trimmedReq)) {
    return {
      appName: trimmedReq.replace(/^https?:\/\//i, ""),
      uri: trimmedReq,
      fallbackUrl: trimmedReq,
      isMatchedFromCatalog: false,
    };
  }
  if (/^[a-z0-9-]+(\.[a-z]{2,})+(\/.*)?$/i.test(trimmedReq) && !trimmedReq.includes(" ")) {
    const url = `https://${trimmedReq}`;
    return {
      appName: trimmedReq,
      uri: url,
      fallbackUrl: url,
      isMatchedFromCatalog: false,
    };
  }

  const matched =
    allApps.find((app) => app.name.toLowerCase() === normalized) ||
    allApps.find((app) =>
      app.aliases.some(
        (alias) =>
          alias.toLowerCase() === normalized ||
          normalized.includes(alias.toLowerCase()) ||
          alias.toLowerCase().includes(normalized)
      )
    );

  if (matched) {
    let targetUri = matched.uri;
    let fallbackUrl = matched.webFallbackUrl;

    if (cleanQuery) {
      if (matched.id === "maps") {
        targetUri = `https://maps.google.com/?q=${encodeURIComponent(cleanQuery)}`;
        fallbackUrl = targetUri;
      } else if (matched.id === "youtube") {
        targetUri = `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQuery)}`;
        fallbackUrl = targetUri;
      } else if (matched.id === "spotify") {
        targetUri = `spotify://search/${encodeURIComponent(cleanQuery)}`;
        fallbackUrl = `https://open.spotify.com/search/${encodeURIComponent(cleanQuery)}`;
      } else if (matched.id === "google") {
        targetUri = `https://www.google.com/search?q=${encodeURIComponent(cleanQuery)}`;
        fallbackUrl = targetUri;
      } else if (matched.id === "amazon") {
        targetUri = `https://www.amazon.in/s?k=${encodeURIComponent(cleanQuery)}`;
        fallbackUrl = targetUri;
      } else if (matched.id === "flipkart") {
        targetUri = `https://www.flipkart.com/search?q=${encodeURIComponent(cleanQuery)}`;
        fallbackUrl = targetUri;
      } else if (matched.id === "phone" && /^[+\d\s()-]+$/.test(cleanQuery)) {
        targetUri = `tel:${cleanQuery.replace(/\s+/g, "")}`;
      } else if (matched.id === "whatsapp" && /^[+\d\s()-]+$/.test(cleanQuery)) {
        targetUri = `https://wa.me/${cleanQuery.replace(/[^\d]/g, "")}`;
        fallbackUrl = `whatsapp://send?phone=${cleanQuery.replace(/[^+\d]/g, "")}`;
      } else if (matched.supportsQuery && matched.uri.endsWith("=")) {
        targetUri = `${matched.uri}${encodeURIComponent(cleanQuery)}`;
      }
    } else if (matched.id === "google") {
      targetUri = "https://www.google.com/";
    } else if (matched.id === "amazon" || matched.id === "flipkart") {
      targetUri = matched.webFallbackUrl ?? matched.uri;
    }

    return {
      appName: matched.name,
      uri: targetUri,
      fallbackUrl,
      isMatchedFromCatalog: true,
    };
  }

  // Dynamic fallback for any arbitrary app or website spoken by the user
  const searchQuery = cleanQuery ? `${trimmedReq} ${cleanQuery}` : trimmedReq;
  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
  const slug = normalized.replace(/[^a-z0-9]/g, "");
  return {
    appName: trimmedReq || "App",
    uri: slug ? `${slug}://` : searchUrl,
    fallbackUrl: searchUrl,
    isMatchedFromCatalog: false,
  };
}

export function sanitizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/[^\d]/g, "");
  if (!digits) return "";
  return hasPlus ? `+${digits}` : digits;
}

export function resolveContactMatch(
  contacts: PhoneContact[],
  nameQuery?: string,
  phoneQuery?: string
): { contact?: PhoneContact; phone: string; displayName: string } {
  const cleanPhone = phoneQuery ? sanitizePhoneNumber(phoneQuery) : "";
  const cleanName = (nameQuery ?? "").trim();

  if (cleanName) {
    const q = cleanName.toLowerCase();
    const matched =
      contacts.find((c) => c.name.toLowerCase() === q) ||
      contacts.find((c) => (c.relation ?? "").toLowerCase() === q) ||
      contacts.find(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          q.includes(c.name.toLowerCase()) ||
          (c.relation &&
            (c.relation.toLowerCase().includes(q) ||
              q.includes(c.relation.toLowerCase())))
      );
    if (matched) {
      return {
        contact: matched,
        phone: sanitizePhoneNumber(matched.phone) || cleanPhone,
        displayName: matched.name,
      };
    }
  }

  if (cleanPhone) {
    const byPhone = contacts.find(
      (c) => sanitizePhoneNumber(c.phone).endsWith(cleanPhone.slice(-8))
    );
    if (byPhone) {
      return {
        contact: byPhone,
        phone: sanitizePhoneNumber(byPhone.phone),
        displayName: byPhone.name,
      };
    }
  }

  return {
    phone: cleanPhone,
    displayName: cleanName || cleanPhone || "फ़ोन डायलर",
  };
}

export function buildComposeMessageLinks(params: {
  platform: MessagePlatform;
  messageText: string;
  phoneNumber?: string;
  email?: string;
  subject?: string;
}): { uri: string; fallbackUrl?: string } {
  const text = params.messageText.trim();
  const encodedText = encodeURIComponent(text);
  const cleanPhone = params.phoneNumber ? sanitizePhoneNumber(params.phoneNumber) : "";

  if (params.platform === "email") {
    const addr = encodeURIComponent((params.email ?? "").trim());
    const sub = encodeURIComponent((params.subject ?? "संदेश").trim());
    const uri = `mailto:${addr}?subject=${sub}&body=${encodedText}`;
    return { uri, fallbackUrl: uri };
  }

  if (params.platform === "sms") {
    const uri = cleanPhone
      ? `sms:${cleanPhone}?body=${encodedText}`
      : `sms:?body=${encodedText}`;
    return { uri, fallbackUrl: uri };
  }

  // WhatsApp: pre-fill message text directly in WhatsApp
  const waDigits = cleanPhone.replace(/[^\d]/g, "");
  const normalizedWaDigits =
    waDigits.length === 10 ? `91${waDigits}` : waDigits;

  if (normalizedWaDigits) {
    return {
      uri: `https://wa.me/${normalizedWaDigits}?text=${encodedText}`,
      fallbackUrl: `whatsapp://send?phone=${normalizedWaDigits}&text=${encodedText}`,
    };
  }

  return {
    uri: `whatsapp://send?text=${encodedText}`,
    fallbackUrl: `https://wa.me/?text=${encodedText}`,
  };
}

export function triggerAppDeepLink(uri: string): boolean {
  try {
    const isHttp = /^https?:\/\//i.test(uri);
    const link = document.createElement("a");
    link.href = uri;
    if (isHttp) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}
