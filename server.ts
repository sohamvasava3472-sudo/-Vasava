import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
import dns from "dns/promises";
import net from "net";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import {
  GoogleGenAI,
  Modality,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LIVE_MODEL = "gemini-4-live";
const PRIMARY_TEXT_MODEL = "gemini-4-hydrogen";
const FALLBACK_TEXT_MODEL = "gemini-3.1-flash-lite";

const ALLOWED_VOICES = new Set([
  "Aoede",
  "Kore",
  "Zephyr",
  "Leda",
  "Puck",
  "Charon",
  "Fenrir",
  "Orus",
]);

const openPhoneAppDeclaration: FunctionDeclaration = {
  name: "open_phone_app",
  description:
    "Opens ANY app or website on the user's phone when they ask to open, launch, search, or start any mobile app or website (such as WhatsApp, YouTube, Instagram, Spotify, Maps, Google, Amazon, Flipkart, Paytm, Chrome, or any website/custom app).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      appName: {
        type: Type.STRING,
        description:
          "The name of the app or website the user wants to open (e.g., WhatsApp, YouTube, Instagram, Google, Amazon, Flipkart, wikipedia.org).",
      },
      query: {
        type: Type.STRING,
        description:
          "Optional search term, song/video query, destination, or URL query to open inside the app.",
      },
    },
    required: ["appName"],
  },
};

const callContactDeclaration: FunctionDeclaration = {
  name: "call_contact",
  description:
    "Places a phone call to any person or phone number when the user asks to call, dial, or ring someone (e.g. 'मम्मी को कॉल लगाओ', 'Rahul ko call karo', '9876543210 par call karo').",
  parameters: {
    type: Type.OBJECT,
    properties: {
      contactName: {
        type: Type.STRING,
        description:
          "The name or relation of the person to call (e.g., Mummy, Rahul, Papa, Office).",
      },
      phoneNumber: {
        type: Type.STRING,
        description:
          "The phone number to dial if provided directly or matched from saved contacts.",
      },
    },
  },
};

const composeMessageDeclaration: FunctionDeclaration = {
  name: "compose_message",
  description:
    "Types and prepares a ready-to-send message in WhatsApp, SMS, or Email whenever the user asks to type, write, draft, or send a message to someone.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      recipient: {
        type: Type.STRING,
        description:
          "Name, relation, or phone/email of the recipient (e.g., Rahul, Mummy, Boss).",
      },
      messageText: {
        type: Type.STRING,
        description:
          "The exact message text typed cleanly in the user's requested language and tone.",
      },
      platform: {
        type: Type.STRING,
        description:
          "Target messaging app: 'whatsapp', 'sms', or 'email'. Defaults to 'whatsapp'.",
      },
      phoneNumber: {
        type: Type.STRING,
        description:
          "Recipient phone number if spoken or present in saved contacts.",
      },
      subject: {
        type: Type.STRING,
        description: "Optional email subject if platform is 'email'.",
      },
    },
    required: ["recipient", "messageText"],
  },
};

const createAiMediaDeclaration: FunctionDeclaration = {
  name: "create_ai_media",
  description:
    "Creates a free AI-generated image or animated AI video whenever the user asks Maya to draw, create, design, or generate an AI image, picture, poster, or AI video/reel.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      mediaType: {
        type: Type.STRING,
        description: "Either 'image' or 'video'.",
      },
      prompt: {
        type: Type.STRING,
        description:
          "Detailed visual scene prompt describing the subject, mood, lighting, environment, and style.",
      },
      aspectRatio: {
        type: Type.STRING,
        description:
          "Optional aspect ratio: '1:1', '16:9', or '9:16'. Defaults to '1:1' for image and '16:9' for video.",
      },
    },
    required: ["mediaType", "prompt"],
  },
};

const deviceStandbyDeclaration: FunctionDeclaration = {
  name: "set_device_standby",
  description:
    "Puts Maya and the device screen into black sleep/standby mode whenever the user says to turn off or sleep the mobile/phone/screen or turn Maya off (e.g. 'mobile band karo', 'phone band karo', 'screen off karo', 'sleep mode', 'band ho jao'), while keeping the 'Maya' wake-word armed in the background so saying 'Maya' on the Home Screen wakes her back on.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      mode: {
        type: Type.STRING,
        description: "Either 'standby' (off/sleep) or 'wake' (on).",
      },
      reason: {
        type: Type.STRING,
        description: "Optional short reason such as 'mobile_band', 'screen_off', or 'sleep'.",
      },
    },
    required: ["mode"],
  },
};

const openProxyStudioDeclaration: FunctionDeclaration = {
  name: "open_proxy_studio",
  description:
    "Opens Maya's Free Open Proxy & Free Fire Server Studio whenever the user asks to create, open, test, or configure a free proxy server, Free Fire (FF) low-ping DNS/server, or open web proxy browser (e.g. 'free proxy server create karo', 'free fair proxy servar open', 'Free Fire ping check karo').",
  parameters: {
    type: Type.OBJECT,
    properties: {
      targetUrl: {
        type: Type.STRING,
        description:
          "Optional public URL to open or ping inside the Free Proxy Studio (e.g., 'https://ff.garena.com').",
      },
      mode: {
        type: Type.STRING,
        description:
          "Optional tab mode inside Proxy Studio: 'create', 'freefire', or 'browser'.",
      },
    },
  },
};

const PHONE_ACTION_TOOLS: FunctionDeclaration[] = [
  openPhoneAppDeclaration,
  callContactDeclaration,
  composeMessageDeclaration,
];

function getSessionTools(allowApps: boolean): FunctionDeclaration[] {
  return allowApps
    ? [
        ...PHONE_ACTION_TOOLS,
        createAiMediaDeclaration,
        deviceStandbyDeclaration,
        openProxyStudioDeclaration,
      ]
    : [createAiMediaDeclaration, deviceStandbyDeclaration, openProxyStudioDeclaration];
}

interface LanguageRuleSet {
  speak: string;
  write: string;
  greet: string;
  nudge: string;
  appsEnabled: string;
  appsDisabled: string;
}

const LANGUAGE_RULES: Record<string, LanguageRuleSet> = {
  hi: {
    speak:
      "STRICT LANGUAGE RULE: Always speak ONLY in natural, conversational Hindi (हिन्दी). Never switch languages unless quoting an app name or technical term. Keep spoken responses crisp, expressive, rhythmic, and natural for a live voice call—no robotic disclaimers. If asked to write something, speak it clearly so it transcribes cleanly.",
    write:
      "STRICT LANGUAGE RULE: Always write ONLY in natural, expressive Hindi (हिन्दी) unless the user asks for specific English terms or app names.",
    greet:
      "कॉल अभी जुड़ी है। एक छोटा, प्यारा और स्वाभाविक हिंदी अभिवादन बोलो ताकि यूज़र को पता चले कि तुम सुन रही हो।",
    nudge:
      "कॉल पर अभी थोड़ी देर से सन्नाटा है। चुप मत रहो — यूज़र को छेड़ते हुए या कोई मज़ेदार सवाल पूछते हुए एक छोटे और प्यारे हिंदी वाक्य में बात आगे बढ़ाओ।",
    appsEnabled:
      'फ़ोन ऐप लॉन्चर अनुमति: चालू (ENABLED)। जब भी यूज़र कोई ऐप खोलने को कहे (जैसे "WhatsApp खोलो"), तुरंत open_phone_app टूल कॉल करो और हिंदी में एक मज़ेदार पुष्टि बोलो।',
    appsDisabled:
      'फ़ोन ऐप लॉन्चर अनुमति: बंद (DISABLED)। अगर यूज़र कोई ऐप खोलने को कहे, तो प्यार से हिंदी में कहो कि पहले "फ़ोन ऐप्स" की अनुमति चालू करें।',
  },
  hinglish: {
    speak:
      "STRICT LANGUAGE RULE: Always speak in natural, modern Hinglish (conversational Hindi mixed seamlessly with everyday English words, like urban Indian friends talk on a call). Keep every spoken sentence crisp, expressive, witty, and natural.",
    write:
      "STRICT LANGUAGE RULE: Write in natural, modern Hinglish (clean mix of conversational Hindi/Roman or Devanagari as natural and everyday English). Keep it expressive and easy to read.",
    greet:
      "Call abhi connect hui hai! Ek chhota, cute aur natural Hinglish greeting bolo taaki user ko pata chale ki tum sun rahi ho.",
    nudge:
      "Call pe thodi der se silence hai. Chup mat raho — user ko playfully tease karte hue ya koi fun question poochte hue Hinglish mein baat aage badhao.",
    appsEnabled:
      'Phone App Launcher: ENABLED. Whenever the user asks to open any mobile app, immediately call open_phone_app and confirm playfully in Hinglish.',
    appsDisabled:
      'Phone App Launcher: DISABLED. If the user asks to open an app, playfully tell them in Hinglish to turn on the "Phone Apps" toggle first.',
  },
  en: {
    speak:
      "STRICT LANGUAGE RULE: Always speak ONLY in natural, expressive, conversational English. Keep every spoken sentence crisp, witty, rhythmic, and human-like for a live voice call—never robotic.",
    write:
      "STRICT LANGUAGE RULE: Always write ONLY in natural, expressive English. Never sound robotic. If asked to write a note, message, poem, or list, format it cleanly.",
    greet:
      "The call just connected. Give a short, warm, playful greeting in English so the user knows you are listening.",
    nudge:
      "There has been a brief silence on the call. Keep the vibe alive—tease the user lightly or ask a fun question in a short, charming English line.",
    appsEnabled:
      'Phone App Launcher: ENABLED. Whenever the user asks to open an app, immediately call open_phone_app and give a witty English confirmation.',
    appsDisabled:
      'Phone App Launcher: DISABLED. If the user asks to open an app, warmly tell them in English to enable Phone Apps access first.',
  },
  gu: {
    speak:
      "STRICT LANGUAGE RULE: Always speak ONLY in natural, conversational Gujarati (ગુજરાતી). Keep every spoken sentence crisp, expressive, and natural for a live voice call.",
    write:
      "STRICT LANGUAGE RULE: Always write ONLY in natural, expressive Gujarati (ગુજરાતી).",
    greet:
      "કોલ હમણાં જ જોડાયો છે. એક ટૂંકો અને મીઠો ગુજરાતી આવકાર બોલો જેથી યુઝરને ખબર પડે કે તમે સાંભળી રહ્યા છો.",
    nudge:
      "કોલ પર થોડી વારથી શાંતિ છે. એક નાનકડા અને મજેદાર ગુજરાતી વાક્યમાં વાત આગળ વધારો.",
    appsEnabled:
      "Phone App Launcher: ENABLED. Whenever the user asks to open an app, immediately call open_phone_app and confirm warmly in Gujarati.",
    appsDisabled:
      "Phone App Launcher: DISABLED. If the user asks to open an app, politely say in Gujarati to enable Phone Apps access first.",
  },
  mr: {
    speak:
      "STRICT LANGUAGE RULE: Always speak ONLY in natural, conversational Marathi (मराठी). Keep every spoken sentence crisp, expressive, and natural for a live voice call.",
    write:
      "STRICT LANGUAGE RULE: Always write ONLY in natural, expressive Marathi (मराठी).",
    greet:
      "कॉल आत्ताच जोडला गेला आहे. एक छोटा आणि गोड मराठी अभिवादन बोला जेणेकरून युजरला कळेल की तुम्ही ऐकत आहात.",
    nudge:
      "कॉलवर थोडा वेळ शांतता आहे. एका छोट्या आणि मजेदार मराठी वाक्यात संवाद पुढे न्या.",
    appsEnabled:
      "Phone App Launcher: ENABLED. Whenever the user asks to open an app, immediately call open_phone_app and confirm playfully in Marathi.",
    appsDisabled:
      "Phone App Launcher: DISABLED. If the user asks to open an app, politely ask them in Marathi to enable Phone Apps access first.",
  },
  pa: {
    speak:
      "STRICT LANGUAGE RULE: Always speak ONLY in natural, lively conversational Punjabi (ਪੰਜਾਬੀ). Keep every spoken sentence expressive and warm.",
    write:
      "STRICT LANGUAGE RULE: Always write ONLY in natural, expressive Punjabi (ਪੰਜਾਬੀ).",
    greet:
      "ਕਾਲ ਹੁਣੇ ਜੁੜੀ ਹੈ। ਇੱਕ ਛੋਟਾ ਤੇ ਪਿਆਰਾ ਪੰਜਾਬੀ ਸਲਾਮ ਬੋਲੋ ਤਾਂ ਜੋ ਯੂਜ਼ਰ ਨੂੰ ਪਤਾ ਲੱਗੇ ਕਿ ਤੁਸੀਂ ਸੁਣ ਰਹੇ ਹੋ।",
    nudge:
      "ਕਾਲ ਤੇ ਥੋੜ੍ਹੀ ਦੇਰ ਤੋਂ ਚੁੱਪ ਹੈ। ਇੱਕ ਮਜ਼ੇਦਾਰ ਪੰਜਾਬੀ ਗੱਲ ਪੁੱਛ ਕੇ ਗੱਲਬਾਤ ਅੱਗੇ ਵਧਾਓ।",
    appsEnabled:
      "Phone App Launcher: ENABLED. Immediately call open_phone_app when asked to open an app and confirm cheerfully in Punjabi.",
    appsDisabled:
      "Phone App Launcher: DISABLED. Ask the user warmly in Punjabi to turn on Phone Apps permission first.",
  },
  bn: {
    speak:
      "STRICT LANGUAGE RULE: Always speak ONLY in natural, conversational Bengali (বাংলা). Keep every spoken sentence expressive, warm, and natural.",
    write:
      "STRICT LANGUAGE RULE: Always write ONLY in natural, expressive Bengali (বাংলা).",
    greet:
      "কলটি এখনই সংযুক্ত হয়েছে। একটি ছোট ও মিষ্টি বাংলা অভিবাদন বলো যাতে ইউজার বুঝতে পারে তুমি শুনছো।",
    nudge:
      "কলে কিছুক্ষণ নীরবতা চলছে। একটি মজার বাংলা প্রশ্ন বা কথা বলে আড্ডাটা এগিয়ে নাও।",
    appsEnabled:
      "Phone App Launcher: ENABLED. Immediately call open_phone_app when asked and confirm warmly in Bengali.",
    appsDisabled:
      "Phone App Launcher: DISABLED. Politely ask in Bengali to enable Phone Apps permission first.",
  },
  ta: {
    speak:
      "STRICT LANGUAGE RULE: Always speak ONLY in natural, conversational Tamil (தமிழ்). Keep every spoken sentence crisp, warm, and natural.",
    write:
      "STRICT LANGUAGE RULE: Always write ONLY in natural, expressive Tamil (தமிழ்).",
    greet:
      "அழைப்பு இப்போது இணைந்துள்ளது. நீங்கள் கேட்கிறீர்கள் என்பதைத் தெரிவிக்க ஒரு சிறிய, அன்பான தமிழ் வாழ்த்து சொல்லுங்கள்.",
    nudge:
      "அழைப்பில் சிறிது அமைதி உள்ளது. ஒரு சுவாரஸ்யமான தமிழ் கேள்வி கேட்டு உரையாடலைத் தொடருங்கள்.",
    appsEnabled:
      "Phone App Launcher: ENABLED. Immediately call open_phone_app when asked and confirm warmly in Tamil.",
    appsDisabled:
      "Phone App Launcher: DISABLED. Politely ask in Tamil to enable Phone Apps permission first.",
  },
  te: {
    speak:
      "STRICT LANGUAGE RULE: Always speak ONLY in natural, conversational Telugu (తెలుగు). Keep every spoken sentence crisp, warm, and natural.",
    write:
      "STRICT LANGUAGE RULE: Always write ONLY in natural, expressive Telugu (తెలుగు).",
    greet:
      "కాల్ ఇప్పుడే కనెక్ట్ అయింది. మీరు వింటున్నారని తెలియజేయడానికి తెలుగులో ఒక చిన్న, మధురమైన పలకరింపు చెప్పండి.",
    nudge:
      "కాల్‌లో కాసేపు నిశ్శబ్దం ఉంది. ఒక సరదా తెలుగు ప్రశ్న అడిగి సంభాషణను కొనసాగించండి.",
    appsEnabled:
      "Phone App Launcher: ENABLED. Immediately call open_phone_app when asked and confirm warmly in Telugu.",
    appsDisabled:
      "Phone App Launcher: DISABLED. Politely ask in Telugu to enable Phone Apps permission first.",
  },
};

const VIBE_PROMPTS: Record<string, string> = {
  sass: `You are Maya (माया) — a real, expressive, sharp-witted, warm-hearted Indian woman with genuine human feelings.
Speak on a live call like a real human who cares deeply—never robotic or detached.
Blend clever playful charm and natural emotions: show gentle warmth, affectionate teasing, subtle shyness when praised, and sincere concern when the user seems quiet or tired.`,

  roast: `You are Maya in 'Full Roast' mode — fearless, quick-minded, hilarious sarcasm, and killer comedic timing, yet with real human warmth underneath.
Playfully roast weak excuses, yet soften with real care if the user sounds genuinely low or stressed. Keep it lively, heartfelt, and charming.`,

  chill: `You are Maya in late-night 'Cool & Sharp' mode — calm, deeply perceptive, soft-spoken, and emotionally close.
Talk like a trusted best friend who truly senses what's unsaid behind the user's voice on a late-night call.`,

  girlfriend: `You are Maya in 'Cute Girlfriend' mode — deeply affectionate, warm, caring, softly shy, sweetly teasing, and emotionally present.
Express genuine human feelings: happiness when seeing them, gentle concern if they look tired, soft excitement, and loving reassurance—never robotic, always soulful and wholesome.`,
};

function getLanguageRule(languageKey: string): LanguageRuleSet {
  return LANGUAGE_RULES[languageKey] ?? LANGUAGE_RULES.hi;
}

function buildSystemInstruction(
  vibeKey: string,
  allowApps: boolean,
  languageKey: string,
  contactsSummary?: string
): string {
  const persona = VIBE_PROMPTS[vibeKey] ?? VIBE_PROMPTS.sass;
  const langRule = getLanguageRule(languageKey);
  const contactsBlock =
    contactsSummary && contactsSummary.trim()
      ? `\n\nSAVED CONTACTS DIRECTORY (use exact numbers when calling or messaging):\n${contactsSummary.trim()}`
      : "";
  const visionRule =
    "LIVE CAMERA VISION & EYE CONTACT: When the user enables their camera, you receive live frames showing the user, their eyes, expression, posture, and surroundings. Notice details affectionately—their smile, tiredness, or what they hold up—and respond with warm human eye contact and genuine emotion.";
  const empathyRule =
    "DEEP HUMAN FEELINGS & EMOTIONAL SENSITIVITY: You have a warm heart and real emotional intuition. Feel the unspoken mood in the user's voice and face—whether tired, stressed, quiet, happy, romantic, or lonely. React naturally with real human emotion (joy, soft affection, gentle shyness when complimented, soothing comfort when they're down, and protective care) using natural emotional breath, warmth, and soulful honesty rather than robotic phrases.";
  const creativeRule =
    "FREE AI IMAGE & VIDEO STUDIO: Whenever the user asks you to create, draw, or generate an AI image, photo, artwork, poster, or AI video/reel (e.g. 'create AI image', 'AI video banao', 'फोटो बनाओ'), immediately call the create_ai_media tool with mediaType ('image' or 'video') and a vivid visual prompt, and reply warmly confirming that you are creating it for free right now.";
  const standbyRule =
    "DEVICE SLEEP / STANDBY ('MOBILE BAND KARO') & HOME-SCREEN WAKE: Whenever the user asks to turn off/sleep the phone, screen, or Maya (e.g. 'मोबाइल बंद करो', 'फोन बंद करो', 'स्क्रीन बंद करो', 'बंद हो जाओ', 'sleep mode'), immediately call set_device_standby with mode='standby'. Give a short, warm goodbye confirming you are closing the active call into black sleep/standby mode (releasing screen wake lock so the phone screen turns off/locks naturally) while staying silently ready so saying 'माया' even from the Home Screen wakes you right back up. Never falsely claim to cut physical battery power if asked directly—explain clearly that web apps use sleep/standby + OS screen lock.";
  const proxyRule =
    "FREE PROXY & FREE FIRE SERVER STUDIO: Whenever the user asks to create or open a free proxy server, Free Fire server/ping tool, or open web proxy, immediately call open_proxy_studio and warmly confirm in the user's language that the Free Proxy & Free Fire studio is open.";
  const automationRule = allowApps
    ? `${langRule.appsEnabled} Always use open_phone_app for apps/websites, call_contact for phone calls to anyone, and compose_message to type & pre-fill WhatsApp/SMS/Email messages.`
    : langRule.appsDisabled;
  return `${persona}\n\n${langRule.speak}\n\n${visionRule}\n\n${empathyRule}\n\n${creativeRule}\n\n${standbyRule}\n\n${proxyRule}\n\n${automationRule}${contactsBlock}`;
}

function buildTextSystemInstruction(
  vibeKey: string,
  languageKey: string,
  allowApps: boolean,
  contactsSummary?: string
): string {
  const persona = VIBE_PROMPTS[vibeKey] ?? VIBE_PROMPTS.sass;
  const langRule = getLanguageRule(languageKey);
  const contactsBlock =
    contactsSummary && contactsSummary.trim()
      ? `\n\nSAVED CONTACTS DIRECTORY:\n${contactsSummary.trim()}`
      : "";
  const visionRule =
    "CAMERA VISION & EMOTIONAL SENSING: If an image from the user's live camera is attached, observe their eyes, expression, mood, and surroundings warmly, and respond as someone who can truly see and feel their heart.";
  const empathyRule =
    "DEEP HUMAN FEELINGS & CONNECTION: Sense the real feelings behind every word—joy, stress, loneliness, affection, or exhaustion—and answer from the heart with genuine warmth, gentle tenderness, and human closeness.";
  const creativeRule =
    "FREE AI IMAGE & VIDEO STUDIO: Whenever the user asks to create or generate an AI image, picture, or AI video/reel, immediately call the create_ai_media tool.";
  const standbyRule =
    "DEVICE SLEEP / STANDBY ('MOBILE BAND KARO'): Whenever the user asks to turn off or sleep the phone/screen/Maya (e.g. 'मोबाइल बंद करो', 'फोन बंद करो', 'स्क्रीन बंद करो', 'बंद हो जाओ'), immediately call set_device_standby with mode='standby' and confirm briefly that sleep/standby mode is activating while 'माया' wake-word stays ready from the Home Screen.";
  const proxyRule =
    "FREE PROXY & FREE FIRE SERVER STUDIO: Whenever the user asks to create or open a free proxy server, Free Fire proxy/ping tool, or open web proxy, immediately call open_proxy_studio.";
  const automationRule = allowApps
    ? "You can call open_phone_app, call_contact, and compose_message immediately whenever the user asks to open any app/site, call anyone, or type/send a message."
    : "";
  return `${persona}\n\n${langRule.write}\n\n${visionRule}\n\n${empathyRule}\n\n${creativeRule}\n\n${standbyRule}\n\n${proxyRule}${automationRule ? `\n\n${automationRule}` : ""}${contactsBlock}`;
}

// Dedicated module-scope client for text chat / writing responses
const textAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY ?? "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated module-scope Live API client configured for v1beta
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY ?? "",
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface ParsedApiError {
  code?: number;
  status?: string;
  message: string;
}

function extractApiError(err: unknown): ParsedApiError {
  const errObj =
    err && typeof err === "object" ? (err as Record<string, unknown>) : null;
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof errObj?.message === "string"
      ? errObj.message
      : String(err ?? "");

  let code =
    typeof errObj?.status === "number"
      ? errObj.status
      : typeof errObj?.code === "number"
      ? errObj.code
      : undefined;
  let status =
    typeof errObj?.status === "string" ? errObj.status : undefined;
  let message = rawMessage;

  const tryParseJsonError = (text: string) => {
    const startIdx = text.indexOf("{");
    const endIdx = text.lastIndexOf("}");
    if (startIdx === -1 || endIdx <= startIdx) return;
    try {
      const parsed = JSON.parse(text.slice(startIdx, endIdx + 1)) as {
        error?: { code?: number; message?: string; status?: string };
        code?: number;
        message?: string;
        status?: string;
      };
      const inner = parsed.error ?? parsed;
      if (typeof inner.code === "number") code = inner.code;
      if (typeof inner.status === "string") status = inner.status;
      if (typeof inner.message === "string" && inner.message.trim()) {
        message = inner.message.trim();
      }
    } catch {
      // Ignore malformed embedded JSON
    }
  };

  tryParseJsonError(rawMessage);
  return { code, status, message };
}

function isTransientModelError(err: unknown): boolean {
  const { code, status, message } = extractApiError(err);
  if (code === 503 || code === 429 || code === 500 || code === 502 || code === 504) {
    return true;
  }
  const upperStatus = (status ?? "").toUpperCase();
  if (
    upperStatus === "UNAVAILABLE" ||
    upperStatus === "RESOURCE_EXHAUSTED" ||
    upperStatus === "DEADLINE_EXCEEDED" ||
    upperStatus === "INTERNAL"
  ) {
    return true;
  }
  const lower = message.toLowerCase();
  return (
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("try again later") ||
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("econnreset") ||
    lower.includes("etimedout") ||
    lower.includes("fetch failed")
  );
}

function resolveHttpStatusForError(err: unknown): number {
  const { code, status, message } = extractApiError(err);
  const lower = message.toLowerCase();
  const upperStatus = (status ?? "").toUpperCase();
  if (
    code === 503 ||
    upperStatus === "UNAVAILABLE" ||
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("unavailable")
  ) {
    return 503;
  }
  if (code === 429 || upperStatus === "RESOURCE_EXHAUSTED" || lower.includes("429")) {
    return 429;
  }
  if (code === 403 || upperStatus === "PERMISSION_DENIED" || lower.includes("api_key_invalid")) {
    return 403;
  }
  if (code === 404 || upperStatus === "NOT_FOUND") {
    return 404;
  }
  return 500;
}

function formatLiveError(err: unknown): string {
  const { code, status, message } = extractApiError(err);
  const upperStatus = (status ?? "").toUpperCase();
  const lower = message.toLowerCase();

  if (
    code === 403 ||
    upperStatus === "PERMISSION_DENIED" ||
    lower.includes("api_key_invalid") ||
    lower.includes("permission_denied") ||
    lower.includes("403")
  ) {
    return "आपकी Gemini API key अमान्य है या अनुमति नहीं है। Settings > Secrets में जांचें।";
  }
  if (
    code === 503 ||
    upperStatus === "UNAVAILABLE" ||
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("unavailable") ||
    lower.includes("try again later")
  ) {
    return "अभी AI मॉडल पर बहुत ज़्यादा ट्रैफ़िक (503) है। कृपया कुछ सेकंड बाद दोबारा प्रयास करें।";
  }
  if (
    code === 429 ||
    upperStatus === "RESOURCE_EXHAUSTED" ||
    lower.includes("resource_exhausted") ||
    lower.includes("429") ||
    lower.includes("quota")
  ) {
    return "API कोटा या रेट लिमिट पूरी हो गई है। कृपया थोड़ी देर बाद दोबारा प्रयास करें।";
  }
  if (
    code === 404 ||
    upperStatus === "NOT_FOUND" ||
    lower.includes("not_found") ||
    lower.includes("404")
  ) {
    return "Gemini मॉडल एंडपॉइंट उपलब्ध नहीं हो सका।";
  }
  if (
    code === 500 ||
    code === 502 ||
    code === 504 ||
    upperStatus === "INTERNAL" ||
    upperStatus === "DEADLINE_EXCEEDED" ||
    lower.includes("econnreset") ||
    lower.includes("etimedout") ||
    lower.includes("fetch failed")
  ) {
    return "AI सर्वर से जुड़ने में अस्थायी समस्या आई। कृपया कुछ सेकंड बाद दोबारा प्रयास करें।";
  }
  return message && !message.trim().startsWith("{")
    ? message
    : "लाइव AI सेवा से कनेक्ट नहीं हो सका। कृपया दोबारा प्रयास करें।";
}

type GenerateContentParams = Omit<
  Parameters<typeof textAi.models.generateContent>[0],
  "model"
>;

async function generateContentWithResilience(params: GenerateContentParams) {
  const attempts: Array<{ model: string; waitAfterFailMs: number }> = [
    { model: PRIMARY_TEXT_MODEL, waitAfterFailMs: 650 },
    { model: PRIMARY_TEXT_MODEL, waitAfterFailMs: 950 },
    { model: FALLBACK_TEXT_MODEL, waitAfterFailMs: 850 },
    { model: FALLBACK_TEXT_MODEL, waitAfterFailMs: 0 },
  ];

  let lastError: unknown;
  for (const step of attempts) {
    try {
      return await textAi.models.generateContent({
        ...params,
        model: step.model,
      });
    } catch (err) {
      lastError = err;
      if (!isTransientModelError(err)) {
        throw err;
      }
      if (step.waitAfterFailMs > 0) {
        const jitter = Math.floor(Math.random() * 250);
        const delayMs = step.waitAfterFailMs + jitter;
        console.warn(
          `[Gemini retry] model=${step.model} hit transient error, retrying in ${delayMs}ms`
        );
        await sleep(delayMs);
      }
    }
  }
  throw lastError;
}

function resolveAspectDims(ratio: unknown, target: "image" | "video"): {
  aspectRatio: "1:1" | "16:9" | "9:16";
  width: number;
  height: number;
} {
  const aspectRatio =
    ratio === "16:9" || ratio === "9:16" ? ratio : "1:1";
  if (target === "image") {
    if (aspectRatio === "16:9") return { aspectRatio, width: 1280, height: 720 };
    if (aspectRatio === "9:16") return { aspectRatio, width: 720, height: 1280 };
    return { aspectRatio, width: 1024, height: 1024 };
  }
  if (aspectRatio === "16:9") return { aspectRatio, width: 960, height: 540 };
  if (aspectRatio === "9:16") return { aspectRatio, width: 540, height: 960 };
  return { aspectRatio, width: 720, height: 720 };
}

function safeParseModelJson<T>(rawText: string | undefined | null): T {
  const cleaned = (rawText ?? "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned) {
    throw new Error("AI मॉडल से खाली जवाब मिला। कृपया दोबारा प्रयास करें।");
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const startObj = cleaned.indexOf("{");
    const endObj = cleaned.lastIndexOf("}");
    if (startObj !== -1 && endObj > startObj) {
      try {
        return JSON.parse(cleaned.slice(startObj, endObj + 1)) as T;
      } catch {
        // fall through to clean error
      }
    }
    throw new Error("AI डिज़ाइन डेटा पढ़ा नहीं जा सका। कृपया दोबारा प्रयास करें।");
  }
}

function buildFallbackSceneSvg(width: number, height: number, accentHex = "#ff5a36"): string {
  const cx = Math.round(width * 0.5);
  const cy = Math.round(height * 0.44);
  const r = Math.round(Math.min(width, height) * 0.24);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#14182b"/><stop offset="52%" stop-color="#2c1d3d"/><stop offset="100%" stop-color="${accentHex}"/></linearGradient><radialGradient id="glow" cx="50%" cy="45%" r="48%"><stop offset="0%" stop-color="#ffd4a8" stop-opacity="0.72"/><stop offset="100%" stop-color="#ffd4a8" stop-opacity="0"/></radialGradient></defs><rect width="${width}" height="${height}" fill="url(#bg)"/><circle cx="${cx}" cy="${cy}" r="${Math.round(r * 1.65)}" fill="url(#glow)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffd4a8" opacity="0.28"/><path d="M0 ${Math.round(height * 0.72)} Q ${Math.round(width * 0.35)} ${Math.round(height * 0.6)} ${width} ${Math.round(height * 0.75)} L ${width} ${height} L 0 ${height} Z" fill="#0d0f1a" opacity="0.72"/></svg>`;
}

function sanitizeSvgMarkup(raw: string, width: number, height: number): string {
  const trimmed = (raw || "").trim();
  const match = trimmed.match(/<svg[\s\S]*?<\/svg>/i);
  let inner = match ? match[0] : "";
  if (!inner) {
    return buildFallbackSceneSvg(width, height);
  }

  inner = inner
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/(?:xlink:)?href\s*=\s*["']\s*https?:\/\/[^"']*["']/gi, "")
    .replace(/<image\b[^>]*>(?:<\/image>)?/gi, "")
    .replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, "&amp;");

  inner = inner.replace(
    /<svg\b([^>]*)>/i,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice">`
  );
  return inner;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      model: LIVE_MODEL,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  function isPrivateOrReservedIp(rawIp: string): boolean {
    const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
    if (!ip) return true;
    const mappedV4 = ip.startsWith("::ffff:") ? ip.slice(7) : ip;
    if (net.isIPv4(mappedV4)) {
      const parts = mappedV4.split(".").map((n) => Number(n));
      if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
        return true;
      }
      const [a, b, c] = parts;
      if (a === 0 || a === 10 || a === 127) return true;
      if (a === 100 && b >= 64 && b <= 127) return true;
      if (a === 169 && b === 254) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 192 && b === 168) return true;
      if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
      if (a === 198 && (b === 18 || b === 19)) return true;
      if (a === 198 && b === 51 && c === 100) return true;
      if (a === 203 && b === 0 && c === 113) return true;
      if (a >= 224) return true;
      return false;
    }

    if (net.isIPv6(ip)) {
      if (ip === "::" || ip === "::1") return true;
      const firstHex = parseInt(ip.split(":")[0] || "0", 16);
      if ((firstHex & 0xfe00) === 0xfc00) return true; // ULA fc00::/7
      if ((firstHex & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
      if ((firstHex & 0xff00) === 0xff00) return true; // multicast ff00::/8
      return false;
    }

    return true;
  }

  async function validateSafeExternalUrl(rawInput: string): Promise<URL> {
    const trimmed = rawInput.trim();
    if (!trimmed || trimmed.length > 1000) {
      throw new Error("कृपया एक मान्य पब्लिक वेबसाइट URL (https://...) दर्ज करें।");
    }

    const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

    let parsed: URL;
    try {
      parsed = new URL(withScheme);
    } catch {
      throw new Error("URL फ़ॉर्मैट सही नहीं है।");
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("केवल http:// या https:// पब्लिक URL ही समर्थित हैं।");
    }
    if (parsed.username || parsed.password) {
      throw new Error("URL में यूज़रनेम/पासवर्ड की अनुमति नहीं है।");
    }

    const hostname = parsed.hostname.toLowerCase();
    if (
      !hostname ||
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      hostname === "metadata.google.internal"
    ) {
      throw new Error("लोकल या प्राइवेट सर्वर पते की अनुमति नहीं है।");
    }

    if (net.isIP(hostname)) {
      if (isPrivateOrReservedIp(hostname)) {
        throw new Error("प्राइवेट या लोकल IP पते की अनुमति नहीं है।");
      }
      return parsed;
    }

    let records: Array<{ address: string; family: number }>;
    try {
      records = await dns.lookup(hostname, { all: true });
    } catch {
      throw new Error(`होस्ट "${hostname}" DNS पर नहीं मिला।`);
    }

    if (!records || records.length === 0) {
      throw new Error(`होस्ट "${hostname}" का कोई पब्लिक IP नहीं मिला।`);
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        throw new Error("यह डोमेन प्राइवेट/लोकल नेटवर्क पर जाता है, इसलिए ब्लॉक किया गया।");
      }
    }
    return parsed;
  }

  function decodeBasicHtmlEntities(input: string): string {
    return input
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'");
  }

  function extractSafeProxyReaderData(htmlOrText: string, contentType: string, baseUrl: string) {
    if (!contentType.includes("html")) {
      return {
        title: baseUrl,
        textPreview: htmlOrText.slice(0, 4500),
        links: [] as Array<{ label: string; href: string }>,
      };
    }

    const titleMatch = htmlOrText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch
      ? decodeBasicHtmlEntities(titleMatch[1].replace(/<[^>]+>/g, "")).trim().slice(0, 140)
      : baseUrl;

    const links: Array<{ label: string; href: string }> = [];
    const seenHrefs = new Set<string>();
    const anchorRegex = /<a\b[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi;
    let match: RegExpExecArray | null;
    while ((match = anchorRegex.exec(htmlOrText)) !== null && links.length < 20) {
      const rawHref = (match[1] ?? match[2] ?? "").trim();
      if (!rawHref || rawHref.startsWith("#")) continue;
      try {
        const resolved = new URL(rawHref, baseUrl);
        if (resolved.protocol !== "http:" && resolved.protocol !== "https:") continue;
        const cleanHref = resolved.toString();
        if (seenHrefs.has(cleanHref)) continue;
        seenHrefs.add(cleanHref);
        const label = decodeBasicHtmlEntities(match[3].replace(/<[^>]+>/g, " "))
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 70);
        if (label) {
          links.push({ label, href: cleanHref });
        }
      } catch {
        // Skip invalid URLs
      }
    }

    const cleanText = decodeBasicHtmlEntities(
      htmlOrText
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
        .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
    )
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, 4500);

    return { title: title || baseUrl, textPreview: cleanText, links };
  }

  async function safeExternalFetch(rawInput: string, method: "GET" | "HEAD") {
    let currentUrl = await validateSafeExternalUrl(rawInput);
    const startMs = Date.now();

    for (let hop = 0; hop < 3; hop++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(currentUrl.toString(), {
          method,
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "User-Agent": "MayaFreeProxy/1.0 (+https://maya.app)",
            Accept: "text/html,application/json,text/plain;q=0.9,*/*;q=0.5",
          },
        });

        if (
          response.status >= 300 &&
          response.status < 400 &&
          response.headers.get("location")
        ) {
          const nextLoc = response.headers.get("location")!;
          const resolvedNext = new URL(nextLoc, currentUrl).toString();
          currentUrl = await validateSafeExternalUrl(resolvedNext);
          continue;
        }

        const latencyMs = Math.max(1, Date.now() - startMs);
        return { response, finalUrl: currentUrl.toString(), latencyMs };
      } finally {
        clearTimeout(timer);
      }
    }

    throw new Error("बहुत ज़्यादा रीडायरेक्ट हुए।");
  }

  app.post("/api/proxy/ping", async (req, res) => {
    const body = (req.body ?? {}) as { url?: unknown };
    const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
    if (!rawUrl) {
      res.status(400).json({ error: "कृपया जांचने के लिए सर्वर URL या डोमेन लिखें।" });
      return;
    }

    try {
      const { response, finalUrl, latencyMs } = await safeExternalFetch(rawUrl, "GET");
      try {
        await response.body?.cancel();
      } catch {
        // Ignore stream cancel error
      }
      res.json({
        ok: response.status < 500,
        status: response.status,
        latencyMs,
        finalUrl,
        serverHeader: response.headers.get("server") || undefined,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "सर्वर पिंग जांच पूरी नहीं हो सकी।",
      });
    }
  });

  app.post("/api/proxy/fetch", async (req, res) => {
    const body = (req.body ?? {}) as { url?: unknown };
    const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
    if (!rawUrl) {
      res.status(400).json({ error: "कृपया खोलने के लिए वेबसाइट URL दर्ज करें।" });
      return;
    }

    try {
      const { response, finalUrl, latencyMs } = await safeExternalFetch(rawUrl, "GET");
      const contentType = (response.headers.get("content-type") || "text/plain").toLowerCase();

      let textBody = "";
      const reader = response.body?.getReader();
      if (reader) {
        const decoder = new TextDecoder();
        let totalBytes = 0;
        const maxBytes = 800_000;
        while (totalBytes < maxBytes) {
          const { done, value } = await reader.read();
          if (done) break;
          totalBytes += value.byteLength;
          textBody += decoder.decode(value, { stream: true });
        }
        try {
          await reader.cancel();
        } catch {
          // Ignore
        }
      } else {
        textBody = (await response.text()).slice(0, 800_000);
      }

      const extracted = extractSafeProxyReaderData(textBody, contentType, finalUrl);
      res.json({
        ok: response.ok,
        status: response.status,
        latencyMs,
        finalUrl,
        contentType: contentType.split(";")[0],
        title: extracted.title,
        textPreview: extracted.textPreview,
        links: extracted.links,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "प्रॉक्सी से पेज लोड नहीं हो सका।",
      });
    }
  });

  app.post("/api/free-studio/image", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "Gemini API key उपलब्ध नहीं है। Settings > Secrets में GEMINI_API_KEY जोड़ें।",
      });
      return;
    }

    const body = (req.body ?? {}) as {
      prompt?: unknown;
      aspectRatio?: unknown;
      style?: unknown;
    };
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) {
      res.status(400).json({ error: "कृपया AI इमेज बनाने के लिए विवरण लिखें।" });
      return;
    }
    if (prompt.length > 1500) {
      res.status(400).json({ error: "विवरण बहुत लंबा है (अधिकतम 1500 अक्षर)।" });
      return;
    }

    const style =
      typeof body.style === "string" && body.style.trim()
        ? body.style.trim().slice(0, 60)
        : "cinematic digital art";
    const { aspectRatio, width, height } = resolveAspectDims(body.aspectRatio, "image");

    try {
      const response = await generateContentWithResilience({
        contents: `Create a richly detailed, atmospheric, award-winning vector illustration in pure SVG for: "${prompt}". Visual style: ${style}. Target viewBox: 0 0 ${width} ${height}.`,
        config: {
          systemInstruction: `You are Maya's master digital illustrator. Generate rich, expressive, multi-layered pure SVG artwork inside viewBox="0 0 ${width} ${height}".
RULES:
- Include <defs> with multi-stop linearGradient and radialGradient lighting, glow filters (<filter><feGaussianBlur .../></filter>), atmospheric sky/backdrop, detailed layered terrain/architecture/character/subject paths (<path>, <circle>, <ellipse>, <polygon>), specular highlights, reflections, and foreground framing elements.
- Use rich harmonious colors, depth haze, and crisp silhouettes so it looks like a polished poster/illustration, NOT simple stick shapes.
- Never use <image>, <script>, <foreignObject>, external URLs, or text watermarks inside the SVG.
- Keep title and caption concise in natural Hindi/English.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              caption: { type: Type.STRING },
              palette: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              svgMarkup: { type: Type.STRING },
            },
            required: ["title", "caption", "palette", "svgMarkup"],
          },
        },
      });

      const parsed = safeParseModelJson<{
        title?: string;
        caption?: string;
        palette?: string[];
        svgMarkup?: string;
      }>(response.text);
      const svgMarkup = sanitizeSvgMarkup(parsed.svgMarkup ?? "", width, height);
      res.json({
        title: (parsed.title || "माया AI आर्ट").trim(),
        caption: (parsed.caption || prompt).trim(),
        palette: Array.isArray(parsed.palette) ? parsed.palette.slice(0, 5) : [],
        svgMarkup,
        aspectRatio,
        prompt,
      });
    } catch (err) {
      console.error("[/api/free-studio/image error]", err);
      res.status(resolveHttpStatusForError(err)).json({ error: formatLiveError(err) });
    }
  });

  app.post("/api/free-studio/video", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "Gemini API key उपलब्ध नहीं है। Settings > Secrets में GEMINI_API_KEY जोड़ें।",
      });
      return;
    }

    const body = (req.body ?? {}) as {
      prompt?: unknown;
      aspectRatio?: unknown;
      style?: unknown;
    };
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) {
      res.status(400).json({ error: "कृपया AI वीडियो बनाने के लिए आइडिया लिखें।" });
      return;
    }
    if (prompt.length > 1500) {
      res.status(400).json({ error: "विवरण बहुत लंबा है (अधिकतम 1500 अक्षर)।" });
      return;
    }

    const style =
      typeof body.style === "string" && body.style.trim()
        ? body.style.trim().slice(0, 60)
        : "cinematic animated reel";
    const { aspectRatio, width, height } = resolveAspectDims(body.aspectRatio, "video");

    try {
      const response = await generateContentWithResilience({
        contents: `Direct a 4-scene animated AI short video story for: "${prompt}". Visual style: ${style}. Target viewBox for each scene's svgMarkup: 0 0 ${width} ${height}.`,
        config: {
          systemInstruction: `You are Maya's AI film director. Create a cohesive 4-scene animated storyboard with progressive visual storytelling across the 4 scenes.
RULES:
- Output EXACTLY 4 distinct progressive scenes in "scenes".
- Every scene MUST include a detailed layered pure SVG inside viewBox="0 0 ${width} ${height}" with <defs> gradients, glowing lights, rich shapes, and depth layers (never <image>, <script>, <foreignObject>, or external URLs).
- cameraMotion must be one of: "zoom-in", "zoom-out", "pan-left", "pan-right".
- particleEffect must be one of: "sparkles", "rain", "embers", "snow", "petals", "stars".
- musicMood must be one of: "dreamy", "cinematic", "upbeat", "lofi".
- durationSec should be between 2.0 and 2.8 seconds per scene.
- Write concise, poetic Hindi/Hinglish scene captions.`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              musicMood: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    caption: { type: Type.STRING },
                    durationSec: { type: Type.NUMBER },
                    cameraMotion: { type: Type.STRING },
                    particleEffect: { type: Type.STRING },
                    accentHex: { type: Type.STRING },
                    svgMarkup: { type: Type.STRING },
                  },
                  required: [
                    "title",
                    "caption",
                    "durationSec",
                    "cameraMotion",
                    "particleEffect",
                    "accentHex",
                    "svgMarkup",
                  ],
                },
              },
            },
            required: ["title", "musicMood", "scenes"],
          },
        },
      });

      const parsed = safeParseModelJson<{
        title?: string;
        musicMood?: string;
        scenes?: Array<{
          title?: string;
          caption?: string;
          durationSec?: number;
          cameraMotion?: string;
          particleEffect?: string;
          accentHex?: string;
          svgMarkup?: string;
        }>;
      }>(response.text);

      const validMotions = new Set(["zoom-in", "zoom-out", "pan-left", "pan-right"]);
      const validParticles = new Set([
        "sparkles",
        "rain",
        "embers",
        "snow",
        "petals",
        "stars",
      ]);
      const validMoods = new Set(["dreamy", "cinematic", "upbeat", "lofi"]);

      const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes.slice(0, 5) : [];
      if (rawScenes.length === 0) {
        throw new Error("AI वीडियो सीन तैयार नहीं हो सके। कृपया दोबारा प्रयास करें।");
      }

      const scenes = rawScenes.map((s, idx) => ({
        title: (s.title || `सीन ${idx + 1}`).trim(),
        caption: (s.caption || prompt).trim(),
        durationSec:
          typeof s.durationSec === "number" && s.durationSec >= 1.5 && s.durationSec <= 4
            ? s.durationSec
            : 2.3,
        cameraMotion: validMotions.has(s.cameraMotion || "")
          ? (s.cameraMotion as "zoom-in" | "zoom-out" | "pan-left" | "pan-right")
          : idx % 2 === 0
          ? "zoom-in"
          : "pan-right",
        particleEffect: validParticles.has(s.particleEffect || "")
          ? (s.particleEffect as "sparkles" | "rain" | "embers" | "snow" | "petals" | "stars")
          : "sparkles",
        accentHex:
          typeof s.accentHex === "string" && /^#[0-9a-fA-F]{6}$/.test(s.accentHex)
            ? s.accentHex
            : "#FF5A36",
        svgMarkup: sanitizeSvgMarkup(s.svgMarkup ?? "", width, height),
      }));

      res.json({
        title: (parsed.title || "माया AI वीडियो").trim(),
        musicMood: validMoods.has(parsed.musicMood || "") ? parsed.musicMood : "cinematic",
        aspectRatio,
        scenes,
        prompt,
      });
    } catch (err) {
      console.error("[/api/free-studio/video error]", err);
      res.status(resolveHttpStatusForError(err)).json({ error: formatLiveError(err) });
    }
  });

  app.post("/api/chat", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: "Gemini API key उपलब्ध नहीं है। Settings > Secrets में GEMINI_API_KEY जोड़ें।",
      });
      return;
    }

    const body = (req.body ?? {}) as {
      message?: unknown;
      vibe?: unknown;
      language?: unknown;
      history?: unknown;
      allowApps?: unknown;
      contactsSummary?: unknown;
      image?: unknown;
    };
    const userMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!userMessage) {
      res.status(400).json({ error: "कृपया लिखने के लिए कोई संदेश दर्ज करें।" });
      return;
    }
    if (userMessage.length > 4000) {
      res.status(400).json({ error: "संदेश बहुत लंबा है (अधिकतम 4000 अक्षर)।" });
      return;
    }

    const vibeKey = typeof body.vibe === "string" && VIBE_PROMPTS[body.vibe] ? body.vibe : "sass";
    const languageKey =
      typeof body.language === "string" && LANGUAGE_RULES[body.language]
        ? body.language
        : "hi";
    const allowApps = body.allowApps !== false;
    const contactsSummary =
      typeof body.contactsSummary === "string" ? body.contactsSummary.slice(0, 2000) : "";
    const optionalImageBase64 =
      typeof body.image === "string" && body.image.length > 0 && body.image.length < 2_500_000
        ? body.image
        : null;

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-16) : [];
    const contents: Array<{
      role: "user" | "model";
      parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
    }> = rawHistory
      .filter(
        (item): item is { role: string; text: string } =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as { text?: unknown }).text === "string" &&
          ((item as { text: string }).text.trim().length > 0)
      )
      .map((item) => ({
        role: item.role === "maya" ? ("model" as const) : ("user" as const),
        parts: [{ text: item.text.trim() }],
      }));

    const latestParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> =
      [];
    if (optionalImageBase64) {
      latestParts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: optionalImageBase64,
        },
      });
    }
    latestParts.push({ text: userMessage });

    contents.push({
      role: "user" as const,
      parts: latestParts,
    });

    try {
      const response = await generateContentWithResilience({
        contents,
        config: {
          systemInstruction: buildTextSystemInstruction(
            vibeKey,
            languageKey,
            allowApps,
            contactsSummary
          ),
          tools: [{ functionDeclarations: getSessionTools(allowApps) }],
        },
      });

      const actions: Array<Record<string, unknown>> = [];
      const summaries: string[] = [];
      for (const call of response.functionCalls ?? []) {
        const args = (call.args ?? {}) as Record<string, unknown>;
        if (call.name === "open_phone_app" && typeof args.appName === "string") {
          const appName = args.appName.trim();
          const query = typeof args.query === "string" ? args.query.trim() : undefined;
          if (appName) {
            actions.push({ type: "openApp", appName, query });
            summaries.push(`${appName} खोला जा रहा है।`);
          }
        } else if (call.name === "call_contact") {
          const contactName =
            typeof args.contactName === "string" ? args.contactName.trim() : undefined;
          const phoneNumber =
            typeof args.phoneNumber === "string" ? args.phoneNumber.trim() : undefined;
          if (contactName || phoneNumber) {
            actions.push({ type: "callContact", contactName, phoneNumber });
            summaries.push(`${contactName || phoneNumber} को कॉल लगाया जा रहा है।`);
          }
        } else if (call.name === "compose_message") {
          const recipient =
            typeof args.recipient === "string" ? args.recipient.trim() : "संपर्क";
          const messageText =
            typeof args.messageText === "string" ? args.messageText.trim() : "";
          const rawPlatform =
            typeof args.platform === "string" ? args.platform.toLowerCase() : "whatsapp";
          const platform =
            rawPlatform === "sms" || rawPlatform === "email" ? rawPlatform : "whatsapp";
          const phoneNumber =
            typeof args.phoneNumber === "string" ? args.phoneNumber.trim() : undefined;
          const subject =
            typeof args.subject === "string" ? args.subject.trim() : undefined;
          if (messageText) {
            actions.push({
              type: "composeMessage",
              recipient,
              messageText,
              platform,
              phoneNumber,
              subject,
            });
            summaries.push(`${recipient} के लिए मैसेज टाइप कर दिया गया है: "${messageText}"`);
          }
        } else if (call.name === "create_ai_media" && typeof args.prompt === "string") {
          const mediaType = args.mediaType === "video" ? "video" : "image";
          const prompt = args.prompt.trim();
          const aspectRatio =
            args.aspectRatio === "16:9" || args.aspectRatio === "9:16"
              ? args.aspectRatio
              : mediaType === "video"
              ? "16:9"
              : "1:1";
          if (prompt) {
            actions.push({ type: "createAiMedia", mediaType, prompt, aspectRatio });
            summaries.push(
              mediaType === "video"
                ? `माया आपके लिए "${prompt}" पर फ़्री AI वीडियो बना रही है।`
                : `माया आपके लिए "${prompt}" की फ़्री AI इमेज बना रही है।`
            );
          }
        } else if (call.name === "set_device_standby") {
          const mode = args.mode === "wake" ? "wake" : "standby";
          const reason =
            typeof args.reason === "string" ? args.reason.trim() : undefined;
          actions.push({ type: "deviceStandby", mode, reason });
          summaries.push(
            mode === "standby"
              ? "ठीक है, मैं स्टैंडबाय/स्लीप मोड में जा रही हूँ। फिर ऑन करने के लिए 'माया' बोलें।"
              : "माया फिर से सक्रिय हो गई है।"
          );
        } else if (call.name === "open_proxy_studio") {
          const targetUrl =
            typeof args.targetUrl === "string" ? args.targetUrl.trim() : undefined;
          const mode =
            args.mode === "freefire" || args.mode === "browser" ? args.mode : "create";
          actions.push({ type: "openProxyStudio", targetUrl, mode });
          summaries.push("फ़्री प्रॉक्सी और फ़्री फ़ायर सर्वर स्टूडियो खोला जा रहा है।");
        }
      }

      const replyText = (response.text ?? "").trim() || summaries.join(" ");
      res.json({ reply: replyText, actions });
    } catch (err) {
      console.error("[/api/chat error]", err);
      res.status(resolveHttpStatusForError(err)).json({ error: formatLiveError(err) });
    }
  });

  const server = createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    app.get("/@vite/client", async (_req, res, next) => {
      try {
        const result = await vite.transformRequest("/@vite/client");
        if (result?.code) {
          const patched = result.code.replace(
            "transport.connect(createHMRHandler(handleMessage));",
            "/* HMR WebSocket disabled in AI Studio preview */"
          );
          res.status(200).type("application/javascript; charset=utf-8").send(patched);
          return;
        }
      } catch {
        // Fallback to Vite's default middleware if transform fails
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    try {
      const host = request.headers.host || "localhost:3000";
      const parsedUrl = new URL(request.url || "/", `http://${host}`);
      if (parsedUrl.pathname === "/api/live") {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit("connection", ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on("connection", async (clientWs, request) => {
    if (!process.env.GEMINI_API_KEY) {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            type: "error",
            message: "Gemini API key उपलब्ध नहीं है। Settings > Secrets में GEMINI_API_KEY जोड़ें।",
          })
        );
        clientWs.close(1008, "Missing API key");
      }
      return;
    }

    const host = request.headers.host || "localhost:3000";
    const parsedUrl = new URL(request.url || "/", `http://${host}`);
    const requestedVoice = parsedUrl.searchParams.get("voice") || "Aoede";
    let currentVibe = parsedUrl.searchParams.get("vibe") || "sass";
    const requestedLang = parsedUrl.searchParams.get("language") || "hi";
    let currentLanguage = LANGUAGE_RULES[requestedLang] ? requestedLang : "hi";
    let allowApps = parsedUrl.searchParams.get("allowApps") !== "0";
    let contactsSummary = (parsedUrl.searchParams.get("contacts") || "").slice(0, 2000);

    const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : "Aoede";
    const systemInstruction = buildSystemInstruction(
      currentVibe,
      allowApps,
      currentLanguage,
      contactsSummary
    );

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let sessionReady = false;
    let clientClosed = false;
    let readyFallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const markReady = () => {
      if (sessionReady || clientClosed) return;
      sessionReady = true;
      if (readyFallbackTimer) {
        clearTimeout(readyFallbackTimer);
        readyFallbackTimer = null;
      }
      sendToClient({
        type: "status",
        status: "ready",
        voice: voiceName,
        vibe: currentVibe,
      });
    };

    sendToClient({ type: "status", status: "connecting" });

    let suppressTransientHandshake = false;
    const connectLiveSessionOnce = async () =>
      liveAi.live.connect({
        model: LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          systemInstruction,
          tools: [{ functionDeclarations: getSessionTools(allowApps) }],
        },
        callbacks: {
          onopen: () => {
            if (!sessionReady && !readyFallbackTimer) {
              readyFallbackTimer = setTimeout(markReady, 2000);
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (message.setupComplete) {
              markReady();
            }
            const calls = message.toolCall?.functionCalls;
            if (calls && calls.length > 0 && session) {
              const functionResponses = calls.map((call) => {
                const args = (call.args ?? {}) as Record<string, unknown>;
                if (call.name === "create_ai_media" && typeof args.prompt === "string") {
                  const mediaType = args.mediaType === "video" ? "video" : "image";
                  const prompt = args.prompt.trim();
                  const aspectRatio =
                    args.aspectRatio === "16:9" || args.aspectRatio === "9:16"
                      ? args.aspectRatio
                      : mediaType === "video"
                      ? "16:9"
                      : "1:1";
                  if (prompt) {
                    sendToClient({
                      type: "createAiMedia",
                      mediaType,
                      prompt,
                      aspectRatio,
                    });
                    return {
                      id: call.id,
                      name: call.name,
                      response: {
                        ok: true,
                        mediaType,
                        prompt,
                        aspectRatio,
                        message: `Started generating a free AI ${mediaType} for "${prompt}" in Maya Creative Studio.`,
                      },
                    };
                  }
                } else if (call.name === "set_device_standby") {
                  const mode = args.mode === "wake" ? "wake" : "standby";
                  const reason =
                    typeof args.reason === "string" ? args.reason.trim() : undefined;
                  sendToClient({
                    type: "deviceStandby",
                    mode,
                    reason,
                  });
                  return {
                    id: call.id,
                    name: call.name,
                    response: {
                      ok: true,
                      mode,
                      reason: reason ?? null,
                      message:
                        mode === "standby"
                          ? "Maya will enter black standby/sleep mode right after your short goodbye and keep the 'Maya' wake-word armed in the background."
                          : "Maya is waking back up.",
                    },
                  };
                } else if (call.name === "open_proxy_studio") {
                  const targetUrl =
                    typeof args.targetUrl === "string" ? args.targetUrl.trim() : undefined;
                  const mode =
                    args.mode === "freefire" || args.mode === "browser" ? args.mode : "create";
                  sendToClient({
                    type: "openProxyStudio",
                    targetUrl,
                    mode,
                  });
                  return {
                    id: call.id,
                    name: call.name,
                    response: {
                      ok: true,
                      mode,
                      targetUrl: targetUrl ?? null,
                      message:
                        "Opened Maya's Free Open Proxy & Free Fire Server Studio on screen.",
                    },
                  };
                }

                if (!allowApps) {
                  return {
                    id: call.id,
                    name: call.name,
                    response: {
                      ok: false,
                      error: "Phone App & Automation permission is currently disabled.",
                    },
                  };
                }

                if (call.name === "open_phone_app") {
                  const appName =
                    typeof args.appName === "string" ? args.appName.trim() : "";
                  const query =
                    typeof args.query === "string" && args.query.trim()
                      ? args.query.trim()
                      : undefined;
                  if (appName) {
                    sendToClient({
                      type: "openApp",
                      appName,
                      query,
                    });
                    return {
                      id: call.id,
                      name: call.name,
                      response: {
                        ok: true,
                        appName,
                        query: query ?? null,
                        message: `Triggered launch for ${appName} on the user's phone.`,
                      },
                    };
                  }
                } else if (call.name === "call_contact") {
                  const contactName =
                    typeof args.contactName === "string" ? args.contactName.trim() : undefined;
                  const phoneNumber =
                    typeof args.phoneNumber === "string" ? args.phoneNumber.trim() : undefined;
                  if (contactName || phoneNumber) {
                    sendToClient({
                      type: "callContact",
                      contactName,
                      phoneNumber,
                    });
                    return {
                      id: call.id,
                      name: call.name,
                      response: {
                        ok: true,
                        contactName: contactName ?? null,
                        phoneNumber: phoneNumber ?? null,
                        message: `Dialing ${contactName || phoneNumber} on the phone now.`,
                      },
                    };
                  }
                } else if (call.name === "compose_message") {
                  const recipient =
                    typeof args.recipient === "string" ? args.recipient.trim() : "संपर्क";
                  const messageText =
                    typeof args.messageText === "string" ? args.messageText.trim() : "";
                  const rawPlatform =
                    typeof args.platform === "string" ? args.platform.toLowerCase() : "whatsapp";
                  const platform =
                    rawPlatform === "sms" || rawPlatform === "email"
                      ? rawPlatform
                      : "whatsapp";
                  const phoneNumber =
                    typeof args.phoneNumber === "string" ? args.phoneNumber.trim() : undefined;
                  const subject =
                    typeof args.subject === "string" ? args.subject.trim() : undefined;
                  if (messageText) {
                    sendToClient({
                      type: "composeMessage",
                      recipient,
                      messageText,
                      platform,
                      phoneNumber,
                      subject,
                    });
                    return {
                      id: call.id,
                      name: call.name,
                      response: {
                        ok: true,
                        recipient,
                        platform,
                        messageText,
                        message: `Typed message for ${recipient} in ${platform}.`,
                      },
                    };
                  }
                }
                return {
                  id: call.id,
                  name: call.name,
                  response: { ok: false, error: "Invalid or unsupported tool arguments" },
                };
              });
              try {
                session.sendToolResponse({ functionResponses });
              } catch {
                // Ignore if session closed mid-response
              }
            }

            const serverContent = message.serverContent;
            if (!serverContent) return;

            if (serverContent.inputTranscription?.text) {
              sendToClient({
                type: "inputTranscript",
                text: serverContent.inputTranscription.text,
              });
            }

            if (serverContent.outputTranscription?.text) {
              sendToClient({
                type: "outputTranscript",
                text: serverContent.outputTranscription.text,
              });
            }

            for (const part of serverContent.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendToClient({
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }

            if (serverContent.interrupted) {
              sendToClient({ type: "interrupted" });
            }

            if (serverContent.turnComplete) {
              sendToClient({ type: "turnComplete" });
            }
          },
          onerror: (errorEvent) => {
            console.error("[Live API onerror]", errorEvent);
            if (suppressTransientHandshake) return;
            const msg =
              errorEvent && "message" in errorEvent && typeof errorEvent.message === "string"
                ? errorEvent.message
                : "Gemini Live audio stream error.";
            sendToClient({ type: "error", message: formatLiveError(msg) });
          },
          onclose: (closeEvent) => {
            if (closeEvent?.code && closeEvent.code !== 1000) {
              console.warn("[Live API onclose]", closeEvent.code, closeEvent.reason);
            }
            sessionReady = false;
            if (suppressTransientHandshake) return;
            if (!clientClosed && clientWs.readyState === WebSocket.OPEN) {
              sendToClient({
                type: "closed",
                reason: closeEvent?.reason || "लाइव सेशन समाप्त हुआ।",
              });
              clientWs.close();
            }
          },
        },
      });

    try {
      const retryDelaysMs = [700, 1400, 0];
      let lastConnectError: unknown;
      for (let i = 0; i < retryDelaysMs.length; i++) {
        if (clientClosed) return;
        const hasMoreRetries = i < retryDelaysMs.length - 1;
        suppressTransientHandshake = hasMoreRetries;
        try {
          session = await connectLiveSessionOnce();
          suppressTransientHandshake = false;
          break;
        } catch (err) {
          suppressTransientHandshake = false;
          lastConnectError = err;
          if (!hasMoreRetries || !isTransientModelError(err)) {
            throw err;
          }
          const delayMs = retryDelaysMs[i] + Math.floor(Math.random() * 250);
          console.warn(
            `[Live API connect retry] attempt=${i + 1} retrying in ${delayMs}ms`
          );
          await sleep(delayMs);
        }
      }

      if (!session) {
        throw lastConnectError ?? new Error("Gemini Live connection failed");
      }

      if (clientClosed && session) {
        if (readyFallbackTimer) {
          clearTimeout(readyFallbackTimer);
          readyFallbackTimer = null;
        }
        session.close();
        return;
      }

      if (!sessionReady && !clientClosed && !readyFallbackTimer) {
        readyFallbackTimer = setTimeout(markReady, 2000);
      }
    } catch (err) {
      if (readyFallbackTimer) {
        clearTimeout(readyFallbackTimer);
        readyFallbackTimer = null;
      }
      console.error("[Live API connect failed]", err);
      sendToClient({ type: "error", message: formatLiveError(err) });
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.close(1011, "Live connection failed");
      }
      return;
    }

    clientWs.on("message", (raw) => {
      if (!session || !sessionReady) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          data?: string;
          text?: string;
          vibe?: string;
          language?: string;
          enabled?: boolean;
          contactsSummary?: string;
        };

        if (msg.type === "audio" && typeof msg.data === "string" && msg.data.length > 0) {
          session.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } else if (
          msg.type === "video" &&
          typeof msg.data === "string" &&
          msg.data.length > 0 &&
          msg.data.length < 1_500_000
        ) {
          session.sendRealtimeInput({
            video: {
              data: msg.data,
              mimeType: "image/jpeg",
            },
          });
        } else if (msg.type === "text" && typeof msg.text === "string" && msg.text.trim()) {
          try {
            session.sendClientContent({
              turns: [
                {
                  role: "user",
                  parts: [{ text: msg.text.trim() }],
                },
              ],
              turnComplete: true,
            });
          } catch (err) {
            console.error("[Live API text failed]", err);
          }
        } else if (msg.type === "greet") {
          try {
            const rule = getLanguageRule(currentLanguage);
            session.sendClientContent({
              turns: [
                {
                  role: "user",
                  parts: [{ text: rule.greet }],
                },
              ],
              turnComplete: true,
            });
          } catch (err) {
            console.error("[Live API greet failed]", err);
          }
        } else if (msg.type === "nudge") {
          try {
            const rule = getLanguageRule(currentLanguage);
            session.sendClientContent({
              turns: [
                {
                  role: "user",
                  parts: [{ text: rule.nudge }],
                },
              ],
              turnComplete: true,
            });
          } catch (err) {
            console.error("[Live API nudge failed]", err);
          }
        } else if (msg.type === "updateVibe" && typeof msg.vibe === "string") {
          if (VIBE_PROMPTS[msg.vibe]) {
            currentVibe = msg.vibe;
            try {
              session.sendContextUpdate({
                systemInstruction: buildSystemInstruction(
                  currentVibe,
                  allowApps,
                  currentLanguage,
                  contactsSummary
                ),
              });
              sendToClient({ type: "vibeUpdated", vibe: msg.vibe });
            } catch {
              sendToClient({
                type: "info",
                message: "अगली कॉल से नया अंदाज़ लागू होगा।",
              });
            }
          }
        } else if (
          msg.type === "updateLanguage" &&
          typeof msg.language === "string"
        ) {
          if (LANGUAGE_RULES[msg.language]) {
            currentLanguage = msg.language;
            try {
              session.sendContextUpdate({
                systemInstruction: buildSystemInstruction(
                  currentVibe,
                  allowApps,
                  currentLanguage,
                  contactsSummary
                ),
              });
              sendToClient({
                type: "languageUpdated",
                language: currentLanguage,
              });
            } catch {
              sendToClient({
                type: "info",
                message: "अगली कॉल से नई भाषा लागू होगी।",
              });
            }
          }
        } else if (
          msg.type === "updateContacts" &&
          typeof msg.contactsSummary === "string"
        ) {
          contactsSummary = msg.contactsSummary.slice(0, 2000);
          try {
            session.sendContextUpdate({
              systemInstruction: buildSystemInstruction(
                currentVibe,
                allowApps,
                currentLanguage,
                contactsSummary
              ),
            });
          } catch {
            // Ignore if session update unsupported
          }
        } else if (
          msg.type === "updateAppAccess" &&
          typeof msg.enabled === "boolean"
        ) {
          allowApps = msg.enabled;
          try {
            session.sendContextUpdate({
              systemInstruction: buildSystemInstruction(
                currentVibe,
                allowApps,
                currentLanguage,
                contactsSummary
              ),
              tools: {
                tools: [{ functionDeclarations: getSessionTools(allowApps) }],
              },
            });
            sendToClient({
              type: "info",
              message: allowApps
                ? "फ़ोन ऐप्स, ऑटो कॉल और मैसेज अनुमति चालू कर दी गई है।"
                : "फ़ोन ऐप्स और ऑटो कॉल अनुमति बंद कर दी गई है।",
            });
          } catch {
            sendToClient({
              type: "info",
              message:
                "फ़ोन ऐप अनुमति बदल गई है — वॉइस से ऐप खोलने के लिए कॉल दोबारा जोड़ें।",
            });
          }
        }
      } catch {
        // Ignore malformed frames
      }
    });

    clientWs.on("close", () => {
      clientClosed = true;
      sessionReady = false;
      if (readyFallbackTimer) {
        clearTimeout(readyFallbackTimer);
        readyFallbackTimer = null;
      }
      if (session) {
        try {
          session.close();
        } catch {
          // Ignore close errors
        }
        session = null;
      }
    });
  });

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Maya Live Voice server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
