import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Check, Copy, Download, FileText, Send, Trash2 } from "lucide-react";
import type { TranscriptMessage } from "../hooks/useMahiLiveSession";

interface ConversationTranscriptProps {
  messages: TranscriptMessage[];
  isLive: boolean;
  isSendingText: boolean;
  activeVibeLabel: string;
  activeVoiceLabel: string;
  onSendText: (text: string) => Promise<void> | void;
  onClear: () => void;
}

function formatClockTime(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleTimeString("hi-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  } catch {
    return "";
  }
}

function formatTranscriptForDownload(
  messages: TranscriptMessage[],
  activeVibeLabel: string,
  activeVoiceLabel: string
): string {
  const exportedAt = new Date().toLocaleString("hi-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const header = [
    "माही — बातचीत का लिखित रिकॉर्ड (Conversation Transcript)",
    `निर्यात समय: ${exportedAt}`,
    `अंदाज़: ${activeVibeLabel} | आवाज़: ${activeVoiceLabel}`,
    "==================================================",
    "",
  ].join("\n");

  const body = messages
    .map((msg) => {
      const speaker = msg.speaker === "user" ? "आप" : "माही";
      const mode = msg.mode === "voice" ? "बोलकर" : "लिखकर";
      const time = formatClockTime(msg.timestamp);
      return `[${time}] ${speaker} (${mode}):\n${msg.text.trim()}`;
    })
    .join("\n\n");

  return `${header}${body}\n`;
}

export function ConversationTranscript({
  messages,
  isLive,
  isSendingText,
  activeVibeLabel,
  activeVoiceLabel,
  onSendText,
  onClear,
}: ConversationTranscriptProps) {
  const [draft, setDraft] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const handleDownloadTxt = () => {
    if (messages.length === 0) return;
    const textContent = formatTranscriptForDownload(
      messages,
      activeVibeLabel,
      activeVoiceLabel
    );
    const blob = new Blob([textContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )}-${pad(now.getHours())}${pad(now.getMinutes())}`;

    const link = document.createElement("a");
    link.href = url;
    link.download = `mahi-transcript-${stamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyMessage = async (msg: TranscriptMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === msg.id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const submitDraft = async () => {
    const trimmed = draft.trim();
    if (!trimmed || isSendingText) return;
    setDraft("");
    await onSendText(trimmed);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitDraft();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitDraft();
    }
  };

  return (
    <section
      id="transcript-view"
      aria-label="बातचीत का लिखित रिकॉर्ड"
      className="bg-[#141419]/82 backdrop-blur-md border border-white/10 rounded-xl p-6 md:p-8 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#A3A19B]">
            <FileText className="h-3.5 w-3.5 text-[#FF5A36]" />
            <span>लाइव ट्रांसक्रिप्ट और लेखन</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {messages.length} संदेश
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F3F0]">
            बातचीत का लिखित रिकॉर्ड
          </h2>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-white/10 bg-white/5 text-[#A3A19B] hover:text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>साफ़ करें</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadTxt}
            disabled={messages.length === 0}
            aria-label="Download current session chat history as plain text file"
            title="बातचीत का इतिहास .txt फ़ाइल में डाउनलोड करें"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-white/15 bg-white/8 text-[#F4F3F0] hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
          >
            <Download className="h-3.5 w-3.5 text-[#FF5A36]" />
            <span>डाउनलोड (.txt)</span>
          </button>
        </div>
      </div>

      {/* Transcript Messages List */}
      <div
        ref={scrollContainerRef}
        className="max-h-[340px] min-h-[180px] overflow-y-auto rounded-lg bg-[#0C0C0F] border border-white/8 p-4 space-y-4"
      >
        {messages.length === 0 ? (
          <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center px-4 py-6 space-y-2">
            <p className="text-sm font-medium text-[#F4F3F0]">
              अभी इस सेशन में कोई बातचीत दर्ज नहीं हुई है।
            </p>
            <p className="text-xs text-[#A3A19B] max-w-lg leading-relaxed">
              माही से बोलकर बात करें या नीचे लिखकर भेजें — आपकी और माही की पूरी बातचीत यहाँ साथ-साथ लिखी जाएगी, जिसे आप .txt फ़ाइल में डाउनलोड कर सकते हैं।
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMahi = msg.speaker === "mahi";
            return (
              <article
                key={msg.id}
                className={`rounded-lg border px-4 py-3 space-y-1.5 ${
                  isMahi
                    ? "bg-[#141419] border-white/10"
                    : "bg-[#1A1716] border-[#FF5A36]/25"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#A3A19B]">
                    <span
                      className={`font-semibold ${
                        isMahi ? "text-[#FF5A36]" : "text-[#F4F3F0]"
                      }`}
                    >
                      {isMahi ? "माही" : "आप"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatClockTime(msg.timestamp)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.mode === "voice" ? "बोलकर" : "लिखकर"}</span>
                    {msg.isStreaming && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#FF5A36]">लिख रही है...</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyMessage(msg)}
                    aria-label="संदेश कॉपी करें"
                    title="संदेश कॉपी करें"
                    className="p-1 rounded text-[#A3A19B] hover:text-[#F4F3F0] transition-colors cursor-pointer"
                  >
                    {copiedId === msg.id ? (
                      <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <p className="text-sm text-[#F4F3F0] leading-relaxed whitespace-pre-wrap">
                  {msg.text}
                </p>
              </article>
            );
          })
        )}

        {isSendingText && (
          <div className="rounded-lg border border-white/10 bg-[#141419] px-4 py-3 text-xs text-[#A3A19B]">
            माही लिख रही है...
          </div>
        )}
      </div>

      {/* Write / Text Message Composer */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
          <label htmlFor="mahi-text-input" className="sr-only">
            माही को लिखकर संदेश भेजें
          </label>
          <textarea
            id="mahi-text-input"
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="माही को कुछ लिखकर बोलें या उससे नोट, मैसेज, कविता लिखवाएं..."
            className="flex-1 resize-none rounded-lg border border-white/10 bg-[#0C0C0F] px-4 py-2.5 text-sm text-[#F4F3F0] placeholder:text-[#6E6C66] focus:outline-none focus:border-[#FF5A36] transition-colors"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isSendingText}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:h-[46px] rounded-lg text-sm font-semibold bg-[#FF5A36] text-[#0C0C0F] hover:bg-[#FF6E4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
          >
            <Send className="h-4 w-4" />
            <span>{isSendingText ? "लिख रही है..." : "भेजें"}</span>
          </button>
        </div>

        <p className="text-xs text-[#A3A19B]">
          {isLive
            ? "लाइव कॉल सक्रिय है — आपका लिखा संदेश सीधे कॉल पर जाएगा और माही बोलकर व लिखकर जवाब देगी।"
            : "कॉल के बिना भी माही से लिखकर बात करें, या ऊपर बात शुरू करें दबाकर वॉइस कॉल जोड़ें।"}
        </p>
      </form>
    </section>
  );
}
