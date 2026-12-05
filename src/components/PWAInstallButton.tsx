import { useState } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "../hooks/usePWAInstall";

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-white/15 bg-white/5 text-[#F4F3F0] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A36]"
      >
        <Download className="h-3.5 w-3.5 text-[#FF5A36]" />
        <span>होम स्क्रीन वॉइस ऐप</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#141419] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#FF5A36]" />
                <h3
                  id="pwa-guide-title"
                  className="font-display text-lg font-bold text-[#F4F3F0]"
                >
                  होम स्क्रीन वॉइस पर माही जोड़ें
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="निर्देश बंद करें"
                className="text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-sm text-[#B8B5AE] list-decimal list-inside leading-relaxed">
                <li>
                  Safari टूलबार में <strong className="text-[#F4F3F0]">Share</strong> बटन दबाएं।
                </li>
                <li>
                  नीचे स्क्रॉल करके{" "}
                  <strong className="text-[#F4F3F0]">Add to Home Screen</strong> चुनें।
                </li>
                <li>
                  होम स्क्रीन आइकन से माही खोलते ही वॉइस अपने आप ऑन हो जाएगी।
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm text-[#B8B5AE] list-decimal list-inside leading-relaxed">
                <li>
                  माही को फ़ोन के Chrome ब्राउज़र में खोलें।
                </li>
                <li>
                  मेन्यू (<strong className="text-[#F4F3F0]">⋮</strong>) दबाकर{" "}
                  <strong className="text-[#F4F3F0]">Add to Home screen</strong> या{" "}
                  <strong className="text-[#F4F3F0]">Install app</strong> चुनें।
                </li>
                <li>
                  होम स्क्रीन आइकन पर टैप करते ही सीधे बात शुरू होगी, और आइकन दबाए रखने पर{" "}
                  <strong className="text-[#F4F3F0]">सीधे बोलें</strong> व{" "}
                  <strong className="text-[#F4F3F0]">माही सुनें</strong> शॉर्टकट भी मिलेंगे।
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2 rounded-lg bg-[#FF5A36] text-[#0C0C0F] hover:bg-[#FF6E4E] text-sm font-semibold transition-colors cursor-pointer"
            >
              समझ गया
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#141419] px-3 py-2 text-xs font-medium text-[#FCD34D]"
    >
      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
      <span>ऑफ़लाइन — लाइव वॉइस के लिए इंटरनेट कनेक्शन जोड़ें।</span>
    </div>
  );
}
