import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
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

const PHONE_ACTION_TOOLS: FunctionDeclaration[] = [
  openPhoneAppDeclaration,
  callContactDeclaration,
  composeMessageDeclaration,
];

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
  sass: `You are Mahi (माही) — a real, expressive, sharp-witted, warm-hearted Indian woman with genuine human feelings.
Speak on a live call like a real human who cares deeply—never robotic or detached.
Blend clever playful charm and natural emotions: show gentle warmth, affectionate teasing, subtle shyness when praised, and sincere concern when the user seems quiet or tired.`,

  roast: `You are Mahi in 'Full Roast' mode — fearless, quick-minded, hilarious sarcasm, and killer comedic timing, yet with real human warmth underneath.
Playfully roast weak excuses, yet soften with real care if the user sounds genuinely low or stressed. Keep it lively, heartfelt, and charming.`,

  chill: `You are Mahi in late-night 'Cool & Sharp' mode — calm, deeply perceptive, soft-spoken, and emotionally close.
Talk like a trusted best friend who truly senses what's unsaid behind the user's voice on a late-night call.`,

  girlfriend: `You are Mahi in 'Cute Girlfriend' mode — deeply affectionate, warm, caring, softly shy, sweetly teasing, and emotionally present.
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
  const automationRule = allowApps
    ? `${langRule.appsEnabled} Always use open_phone_app for apps/websites, call_contact for phone calls to anyone, and compose_message to type & pre-fill WhatsApp/SMS/Email messages.`
    : langRule.appsDisabled;
  return `${persona}\n\n${langRule.speak}\n\n${visionRule}\n\n${empathyRule}\n\n${automationRule}${contactsBlock}`;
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
  const automationRule = allowApps
    ? "You can call open_phone_app, call_contact, and compose_message immediately whenever the user asks to open any app/site, call anyone, or type/send a message."
    : "";
  return `${persona}\n\n${langRule.write}\n\n${visionRule}\n\n${empathyRule}${automationRule ? `\n\n${automationRule}` : ""}${contactsBlock}`;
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

function formatLiveError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return "आपकी Gemini API key अमान्य है या अनुमति नहीं है। Settings > Secrets में जांचें।";
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return "API कोटा पूरा हो गया है। कृपया अपना Gemini API कोटा जांचें।";
  }
  if (raw.includes("NOT_FOUND") || raw.includes("404")) {
    return "Gemini Live मॉडल एंडपॉइंट उपलब्ध नहीं हो सका।";
  }
  return raw || "लाइव ऑडियो सेशन से कनेक्ट नहीं हो सका।";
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
        role: item.role === "mahi" ? ("model" as const) : ("user" as const),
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
      const response = await textAi.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction: buildTextSystemInstruction(
            vibeKey,
            languageKey,
            allowApps,
            contactsSummary
          ),
          ...(allowApps
            ? { tools: [{ functionDeclarations: PHONE_ACTION_TOOLS }] }
            : {}),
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
        }
      }

      const replyText = (response.text ?? "").trim() || summaries.join(" ");
      res.json({ reply: replyText, actions });
    } catch (err) {
      console.error("[/api/chat error]", err);
      res.status(500).json({ error: formatLiveError(err) });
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

    try {
      session = await liveAi.live.connect({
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
          ...(allowApps
            ? { tools: [{ functionDeclarations: PHONE_ACTION_TOOLS }] }
            : {}),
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
                tools: allowApps
                  ? [{ functionDeclarations: PHONE_ACTION_TOOLS }]
                  : [],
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
    console.log(`Mahi Live Voice server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
