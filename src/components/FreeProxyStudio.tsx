import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Check,
  Copy,
  ExternalLink,
  Gamepad2,
  Globe,
  Loader2,
  Plus,
  Server,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { triggerAppDeepLink } from "../lib/phoneApps";

export type ProxyStudioSubTab = "create" | "freefire" | "browser";

export interface ExternalProxyRequest {
  id: string;
  mode?: ProxyStudioSubTab;
  targetUrl?: string;
}

interface SavedProxyServer {
  id: string;
  name: string;
  kind: "freefire" | "web" | "custom";
  region: string;
  dnsHostname: string;
  dnsIp: string;
  targetUrl: string;
  port: number;
  createdAt: number;
  lastLatencyMs?: number;
  lastStatus?: number;
}

interface ProxyFetchResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  finalUrl: string;
  contentType: string;
  title: string;
  textPreview: string;
  links: Array<{ label: string; href: string }>;
}

interface PingProbeResult {
  id: string;
  label: string;
  url: string;
  latencyMs?: number;
  status?: number;
  ok?: boolean;
  error?: string;
  loading?: boolean;
}

interface FreeProxyStudioProps {
  accentColor: string;
  accentTextColor: string;
  externalRequest?: ExternalProxyRequest | null;
}

const STORAGE_PROXY_SERVERS_KEY = "maya_free_proxy_servers_v1";

const DNS_PRESETS = [
  {
    id: "cloudflare",
    label: "Cloudflare Gaming DNS (1.1.1.1)",
    dnsIp: "1.1.1.1",
    dnsHostname: "1dot1dot1dot1.cloudflare-dns.com",
  },
  {
    id: "google",
    label: "Google Public DNS (8.8.8.8)",
    dnsIp: "8.8.8.8",
    dnsHostname: "dns.google",
  },
  {
    id: "adguard",
    label: "AdGuard Fast DNS (94.140.14.14)",
    dnsIp: "94.140.14.14",
    dnsHostname: "dns.adguard-dns.com",
  },
] as const;

const REGION_PRESETS = [
  "India · Mumbai (IND)",
  "Singapore · SG (Asia Low-Ping)",
  "Middle East · Bahrain",
  "Europe · Frankfurt",
] as const;

const DEFAULT_SERVERS: SavedProxyServer[] = [
  {
    id: "ff-india-open",
    name: "Free Fire India Low-Ping",
    kind: "freefire",
    region: "India · Mumbai (IND)",
    dnsHostname: "1dot1dot1dot1.cloudflare-dns.com",
    dnsIp: "1.1.1.1",
    targetUrl: "https://ff.garena.com",
    port: 8443,
    createdAt: 1700000000000,
  },
  {
    id: "maya-open-web",
    name: "Maya Open Web Proxy",
    kind: "web",
    region: "Singapore · SG (Asia Low-Ping)",
    dnsHostname: "dns.google",
    dnsIp: "8.8.8.8",
    targetUrl: "https://www.wikipedia.org",
    port: 8080,
    createdAt: 1700000000001,
  },
];

const QUICK_BROWSER_URLS = [
  { label: "Free Fire", url: "https://ff.garena.com" },
  { label: "Wikipedia", url: "https://en.wikipedia.org/wiki/Free_Fire_(video_game)" },
  { label: "Example", url: "https://example.com" },
] as const;

const FREE_FIRE_ENDPOINTS: Array<{ id: string; label: string; url: string }> = [
  { id: "garena", label: "Garena Free Fire Portal", url: "https://ff.garena.com" },
  { id: "cf-dns", label: "Cloudflare Low-Ping Node", url: "https://1.1.1.1" },
  { id: "google-dns", label: "Google DNS Node", url: "https://dns.google" },
  { id: "cf-edge", label: "Asia Edge Route", url: "https://www.cloudflare.com" },
];

async function safeJsonResponse<T>(res: Response): Promise<T & { error?: string }> {
  const txt = await res.text();
  if (!txt.trim()) return {} as T & { error?: string };
  try {
    return JSON.parse(txt) as T & { error?: string };
  } catch {
    return { error: "सर्वर से सही जवाब नहीं मिला।" } as T & { error?: string };
  }
}

export function FreeProxyStudio({
  accentColor,
  accentTextColor,
  externalRequest,
}: FreeProxyStudioProps) {
  const [subTab, setSubTab] = useState<ProxyStudioSubTab>("create");
  const [servers, setServers] = useState<SavedProxyServer[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_PROXY_SERVERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as SavedProxyServer[];
        }
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_SERVERS;
  });

  // Create form
  const [serverName, setServerName] = useState("Free Fire Pro Proxy");
  const [serverKind, setServerKind] = useState<"freefire" | "web" | "custom">("freefire");
  const [region, setRegion] = useState<string>(REGION_PRESETS[0]);
  const [dnsId, setDnsId] = useState<string>(DNS_PRESETS[0].id);
  const [targetUrl, setTargetUrl] = useState("https://ff.garena.com");
  const [port, setPort] = useState(8443);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [testingServerId, setTestingServerId] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Free Fire ping probes
  const [ffProbes, setFfProbes] = useState<PingProbeResult[]>(() =>
    FREE_FIRE_ENDPOINTS.map((ep) => ({ ...ep }))
  );
  const [isTestingAllFf, setIsTestingAllFf] = useState(false);

  // Open Web Proxy Browser
  const [browseUrl, setBrowseUrl] = useState("https://ff.garena.com");
  const [isFetchingProxy, setIsFetchingProxy] = useState(false);
  const [proxyError, setProxyError] = useState<string | null>(null);
  const [proxyResult, setProxyResult] = useState<ProxyFetchResult | null>(null);

  const persistServers = useCallback((next: SavedProxyServer[]) => {
    setServers(next);
    try {
      window.localStorage.setItem(STORAGE_PROXY_SERVERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }, []);

  const copyText = useCallback((id: string, text: string) => {
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedId(id);
        window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
      })
      .catch(() => {});
  }, []);

  const runOpenProxyFetch = useCallback(async (urlToLoad: string) => {
    const clean = urlToLoad.trim();
    if (!clean) {
      setProxyError("कृपया खोलने के लिए वेबसाइट URL लिखें।");
      return;
    }
    setBrowseUrl(clean);
    setSubTab("browser");
    setIsFetchingProxy(true);
    setProxyError(null);

    try {
      const res = await fetch("/api/proxy/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const data = await safeJsonResponse<ProxyFetchResult>(res);
      if (!res.ok || !data.finalUrl) {
        throw new Error(data.error || "प्रॉक्सी से पेज लोड नहीं हो सका।");
      }
      setProxyResult(data);
    } catch (err) {
      setProxyError(
        err instanceof Error ? err.message : "प्रॉक्सी अनुरोध पूरा नहीं हो सका।"
      );
    } finally {
      setIsFetchingProxy(false);
    }
  }, []);

  useEffect(() => {
    if (!externalRequest) return;
    if (externalRequest.mode) {
      setSubTab(externalRequest.mode);
    }
    if (externalRequest.targetUrl) {
      setTargetUrl(externalRequest.targetUrl);
      if (externalRequest.mode === "browser") {
        void runOpenProxyFetch(externalRequest.targetUrl);
      }
    }
  }, [externalRequest, runOpenProxyFetch]);

  const handleCreateServer = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const cleanName = serverName.trim() || "Free Open Proxy";
    const dnsMeta = DNS_PRESETS.find((d) => d.id === dnsId) ?? DNS_PRESETS[0];
    const cleanTarget = targetUrl.trim() || "https://ff.garena.com";
    const safePort = Number.isFinite(port) && port >= 80 && port <= 65535 ? port : 8443;

    const newEntry: SavedProxyServer = {
      id: `srv-${Date.now()}`,
      name: cleanName,
      kind: serverKind,
      region,
      dnsHostname: dnsMeta.dnsHostname,
      dnsIp: dnsMeta.dnsIp,
      targetUrl: cleanTarget,
      port: safePort,
      createdAt: Date.now(),
    };
    persistServers([newEntry, ...servers.slice(0, 11)]);
    void handleTestSavedServer(newEntry);
  };

  const handleTestSavedServer = async (srv: SavedProxyServer) => {
    setTestingServerId(srv.id);
    setServerError(null);
    try {
      const res = await fetch("/api/proxy/ping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: srv.targetUrl }),
      });
      const data = await safeJsonResponse<{
        ok?: boolean;
        status?: number;
        latencyMs?: number;
      }>(res);
      if (!res.ok) {
        throw new Error(data.error || "सर्वर पिंग जांच विफल रही।");
      }
      persistServers(
        servers.map((item) =>
          item.id === srv.id
            ? {
                ...item,
                lastLatencyMs: data.latencyMs,
                lastStatus: data.status,
              }
            : item
        )
      );
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "सर्वर पिंग जांच विफल रही।");
    } finally {
      setTestingServerId(null);
    }
  };

  const handleTestAllFreeFireNodes = async () => {
    setIsTestingAllFf(true);
    setFfProbes((prev) => prev.map((p) => ({ ...p, loading: true, error: undefined })));

    await Promise.all(
      FREE_FIRE_ENDPOINTS.map(async (ep) => {
        try {
          const res = await fetch("/api/proxy/ping", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: ep.url }),
          });
          const data = await safeJsonResponse<{
            ok?: boolean;
            status?: number;
            latencyMs?: number;
          }>(res);
          setFfProbes((prev) =>
            prev.map((item) =>
              item.id === ep.id
                ? {
                    ...item,
                    loading: false,
                    ok: res.ok && Boolean(data.ok),
                    latencyMs: data.latencyMs,
                    status: data.status,
                    error: !res.ok ? data.error || "Failed" : undefined,
                  }
                : item
            )
          );
        } catch {
          setFfProbes((prev) =>
            prev.map((item) =>
              item.id === ep.id
                ? { ...item, loading: false, ok: false, error: "Timeout" }
                : item
            )
          );
        }
      })
    );
    setIsTestingAllFf(false);
  };

  const liveProxyApiUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/proxy/fetch`
      : "/api/proxy/fetch";

  return (
    <div className="h-full w-full flex flex-col bg-[#0C0C0F] text-[#F4F3F0] p-3 sm:p-4 gap-2.5 overflow-y-auto">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#141419] border border-white/10">
          <button
            type="button"
            onClick={() => setSubTab("create")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              subTab === "create"
                ? "font-semibold"
                : "text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
            style={
              subTab === "create"
                ? { backgroundColor: accentColor, color: accentTextColor }
                : undefined
            }
          >
            <Server className="h-3.5 w-3.5" />
            <span>प्रॉक्सी सर्वर बनाएं</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("freefire")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              subTab === "freefire"
                ? "font-semibold"
                : "text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
            style={
              subTab === "freefire"
                ? { backgroundColor: accentColor, color: accentTextColor }
                : undefined
            }
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>फ़्री फ़ायर (Free Fire)</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("browser")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              subTab === "browser"
                ? "font-semibold"
                : "text-[#A3A19B] hover:text-[#F4F3F0]"
            }`}
            style={
              subTab === "browser"
                ? { backgroundColor: accentColor, color: accentTextColor }
                : undefined
            }
          >
            <Globe className="h-3.5 w-3.5" />
            <span>ओपन वेब प्रॉक्सी</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => copyText("api-endpoint", liveProxyApiUrl)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/12 bg-[#141419] hover:bg-white/10 text-[11px] font-mono text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer whitespace-nowrap"
          title={liveProxyApiUrl}
        >
          {copiedId === "api-endpoint" ? (
            <>
              <Check className="h-3 w-3 text-[#22C55E]" />
              <span className="text-[#86EFAC]">प्रॉक्सी URL कॉपी</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>लाइव प्रॉक्सी API कॉपी</span>
            </>
          )}
        </button>
      </div>

      {subTab === "create" ? (
        <div className="flex-1 min-h-0 flex flex-col gap-2.5">
          {/* Server Builder Form */}
          <form
            onSubmit={handleCreateServer}
            className="rounded-lg border border-white/10 bg-[#141419] p-3 grid grid-cols-1 sm:grid-cols-12 gap-2"
          >
            <input
              type="text"
              value={serverName}
              onChange={(e) => setServerName(e.target.value)}
              placeholder="सर्वर नाम (जैसे: Free Fire India Proxy)"
              className="sm:col-span-4 rounded-md bg-[#0C0C0F] border border-white/12 px-2.5 py-1.5 text-xs text-[#F4F3F0] focus:outline-none focus:border-white/30"
            />
            <select
              value={serverKind}
              onChange={(e) =>
                setServerKind(e.target.value as "freefire" | "web" | "custom")
              }
              aria-label="सर्वर प्रकार"
              className="sm:col-span-3 rounded-md bg-[#0C0C0F] border border-white/12 px-2 py-1.5 text-xs text-[#F4F3F0] focus:outline-none"
            >
              <option value="freefire">Free Fire लो-पिंग</option>
              <option value="web">ओपन वेब प्रॉक्सी</option>
              <option value="custom">कस्टम प्रॉक्सी</option>
            </select>
            <select
              value={dnsId}
              onChange={(e) => setDnsId(e.target.value)}
              aria-label="DNS चुनें"
              className="sm:col-span-3 rounded-md bg-[#0C0C0F] border border-white/12 px-2 py-1.5 text-xs text-[#F4F3F0] focus:outline-none"
            >
              {DNS_PRESETS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={80}
              max={65535}
              value={port}
              onChange={(e) => setPort(Number(e.target.value) || 8443)}
              aria-label="पोर्ट"
              className="sm:col-span-2 rounded-md bg-[#0C0C0F] border border-white/12 px-2 py-1.5 text-xs font-mono text-[#F4F3F0] focus:outline-none"
            />
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="रीजन चुनें"
              className="sm:col-span-4 rounded-md bg-[#0C0C0F] border border-white/12 px-2 py-1.5 text-xs text-[#F4F3F0] focus:outline-none"
            >
              {REGION_PRESETS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="टारगेट URL (https://ff.garena.com)"
              className="sm:col-span-5 rounded-md bg-[#0C0C0F] border border-white/12 px-2.5 py-1.5 text-xs font-mono text-[#F4F3F0] focus:outline-none"
            />
            <button
              type="submit"
              className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: accentColor, color: accentTextColor }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>फ़्री सर्वर बनाएं</span>
            </button>
          </form>

          {serverError && (
            <div className="rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-1.5 text-xs text-[#FCA5A5]">
              {serverError}
            </div>
          )}

          {/* Saved Active Free Proxy Servers */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
            {servers.map((srv) => (
              <div
                key={srv.id}
                className="rounded-lg border border-white/10 bg-[#141419] p-3 flex flex-wrap items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F3F0]">
                    <span>{srv.name}</span>
                    <span className="text-[10px] font-mono text-[#A3A19B]">
                      · {srv.region} · :{srv.port}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[#A3A19B] truncate max-w-[420px]">
                    DNS: {srv.dnsHostname} ({srv.dnsIp}) · {srv.targetUrl}
                  </div>
                  {typeof srv.lastLatencyMs === "number" && (
                    <div className="text-[11px] text-[#86EFAC] font-mono">
                      लाइव पिंग: {srv.lastLatencyMs} ms (HTTP {srv.lastStatus ?? 200})
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={testingServerId === srv.id}
                    onClick={() => void handleTestSavedServer(srv)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-[11px] text-[#F4F3F0] cursor-pointer"
                  >
                    {testingServerId === srv.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Activity className="h-3 w-3" style={{ color: accentColor }} />
                    )}
                    <span>पिंग जांच</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => copyText(srv.id, srv.dnsHostname)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-[11px] text-[#F4F3F0] cursor-pointer"
                  >
                    {copiedId === srv.id ? (
                      <Check className="h-3 w-3 text-[#22C55E]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>DNS कॉपी</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void runOpenProxyFetch(srv.targetUrl)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer"
                    style={{ backgroundColor: accentColor, color: accentTextColor }}
                  >
                    <Globe className="h-3 w-3" />
                    <span>खोलें</span>
                  </button>

                  {servers.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        persistServers(servers.filter((item) => item.id !== srv.id))
                      }
                      aria-label="सर्वर हटाएं"
                      className="p-1.5 rounded-md border border-white/10 text-[#A3A19B] hover:text-[#FCA5A5] hover:border-[#EF4444]/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : subTab === "freefire" ? (
        <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto">
          {/* Free Fire Launch Actions */}
          <div className="rounded-lg border border-white/10 bg-[#141419] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#F4F3F0]">
                  Free Fire और Low-Ping प्रॉक्सी लॉन्चर
                </h3>
                <p className="text-[11px] text-[#A3A19B]">
                  Android के Settings → Network & Internet → Private DNS में{" "}
                  <span className="font-mono text-[#F4F3F0]">
                    1dot1dot1dot1.cloudflare-dns.com
                  </span>{" "}
                  लगाने से गेम नेटवर्क तेज़ व स्थिर रहता है।
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  copyText("ff-dns", "1dot1dot1dot1.cloudflare-dns.com")
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 bg-[#0C0C0F] text-[11px] font-mono text-[#F4F3F0] hover:bg-white/10 cursor-pointer whitespace-nowrap"
              >
                {copiedId === "ff-dns" ? (
                  <>
                    <Check className="h-3 w-3 text-[#22C55E]" />
                    <span>कॉपी हो गया!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Private DNS कॉपी</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerAppDeepLink(
                    "intent://#Intent;package=com.dts.freefireth;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end"
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: accentColor, color: accentTextColor }}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <span>Free Fire खोलें</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerAppDeepLink(
                    "intent://#Intent;package=com.dts.freefiremax;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;end"
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-[#F4F3F0] cursor-pointer whitespace-nowrap"
              >
                <Gamepad2 className="h-3.5 w-3.5" style={{ color: accentColor }} />
                <span>Free Fire MAX खोलें</span>
              </button>

              <button
                type="button"
                onClick={() => void runOpenProxyFetch("https://ff.garena.com")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-[#F4F3F0] cursor-pointer whitespace-nowrap"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>प्रॉक्सी में Garena पोर्टल</span>
              </button>

              <a
                href="https://ff.garena.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-white/12 bg-[#0C0C0F] text-xs text-[#A3A19B] hover:text-[#F4F3F0] whitespace-nowrap"
              >
                <span>ff.garena.com</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Live Ping Nodes */}
          <div className="rounded-lg border border-white/10 bg-[#141419] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F4F3F0]">
                लाइव गेमिंग व DNS नोड पिंग टेस्ट
              </span>
              <button
                type="button"
                disabled={isTestingAllFf}
                onClick={() => void handleTestAllFreeFireNodes()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: accentColor, color: accentTextColor }}
              >
                {isTestingAllFf ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Activity className="h-3 w-3" />
                )}
                <span>सभी नोड्स टेस्ट करें</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ffProbes.map((node) => (
                <div
                  key={node.id}
                  className="rounded-md border border-white/10 bg-[#0C0C0F] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#F4F3F0] truncate">
                      {node.label}
                    </div>
                    <div className="text-[10px] font-mono text-[#A3A19B] truncate">
                      {node.url}
                    </div>
                  </div>
                  <div className="shrink-0 font-mono text-xs tabular-nums">
                    {node.loading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A3A19B]" />
                    ) : typeof node.latencyMs === "number" ? (
                      <span className="text-[#86EFAC]">{node.latencyMs} ms</span>
                    ) : node.error ? (
                      <span className="text-[#FCA5A5]">{node.error}</span>
                    ) : (
                      <span className="text-[#7C7972]">तैयार</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Open Web Proxy Browser Tab */
        <div className="flex-1 min-h-0 flex flex-col gap-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runOpenProxyFetch(browseUrl);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={browseUrl}
              onChange={(e) => setBrowseUrl(e.target.value)}
              placeholder="कोई पब्लिक वेबसाइट URL लिखें (जैसे: https://ff.garena.com)..."
              className="flex-1 min-w-0 rounded-lg bg-[#141419] border border-white/12 px-3 py-2 text-xs font-mono text-[#F4F3F0] placeholder-[#7C7972] focus:outline-none focus:border-white/30"
            />
            <button
              type="submit"
              disabled={isFetchingProxy}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
              style={{ backgroundColor: accentColor, color: accentTextColor }}
            >
              {isFetchingProxy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              <span>{isFetchingProxy ? "लोड हो रहा है..." : "फ़्री प्रॉक्सी से खोलें"}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_BROWSER_URLS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => void runOpenProxyFetch(preset.url)}
                className="px-2.5 py-1 rounded text-[11px] border border-white/10 bg-[#141419] text-[#A3A19B] hover:text-[#F4F3F0] cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {proxyError && (
            <div className="rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-1.5 text-xs text-[#FCA5A5]">
              {proxyError}
            </div>
          )}

          <div className="flex-1 min-h-[160px] rounded-lg border border-white/10 bg-[#090A0E] p-3 overflow-y-auto space-y-2.5">
            {proxyResult ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#F4F3F0] truncate">
                      {proxyResult.title}
                    </div>
                    <div className="text-[10px] font-mono text-[#A3A19B] truncate">
                      {proxyResult.finalUrl} · HTTP {proxyResult.status} · {proxyResult.latencyMs} ms
                    </div>
                  </div>
                  <a
                    href={proxyResult.finalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-white/15 bg-white/5 text-[11px] text-[#F4F3F0] hover:bg-white/10 whitespace-nowrap"
                  >
                    <span>ब्राउज़र में खोलें</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {proxyResult.textPreview && (
                  <p className="text-xs text-[#D6D3CD] whitespace-pre-line leading-relaxed">
                    {proxyResult.textPreview}
                  </p>
                )}

                {proxyResult.links.length > 0 && (
                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <div className="text-[11px] font-semibold text-[#A3A19B]">
                      पेज के अंदर लिंक (प्रॉक्सी से खोलने के लिए क्लिक करें):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {proxyResult.links.map((link) => (
                        <button
                          key={link.href}
                          type="button"
                          onClick={() => void runOpenProxyFetch(link.href)}
                          className="px-2 py-1 rounded border border-white/10 bg-[#141419] hover:bg-white/10 text-[11px] text-[#F4F3F0] truncate max-w-[210px] cursor-pointer"
                        >
                          {link.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center gap-1.5 px-4">
                <Globe className="h-5 w-5" style={{ color: accentColor }} />
                <p className="text-xs font-medium text-[#F4F3F0]">
                  माया का सुरक्षित ओपन वेब प्रॉक्सी ब्राउज़र तैयार है
                </p>
                <p className="text-[11px] text-[#A3A19B] max-w-sm">
                  ऊपर कोई भी पब्लिक वेबसाइट लिखें — सर्वर साइड से सुरक्षित रूप से लोड होकर यहाँ खुलेगी।
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
