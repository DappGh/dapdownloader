"use client";

import { useState } from "react";
import { AmbientGrid } from "@/components/AmbientGrid";

type DownloadMode = "auto" | "audio";
type VideoQuality = "max" | "1080" | "720" | "480";

interface DownloadItem {
  url: string;
  label: string;
  type: "video" | "audio" | "image";
  filename?: string;
}

interface DownloadResponse {
  status: "success" | "error";
  platform?: string;
  title?: string;
  author?: string;
  thumbnail?: string;
  items?: DownloadItem[];
  message?: string;
}

const PLATFORMS = [
  { name: "TikTok", note: "HD & MP3 tanpa watermark" },
  { name: "Instagram", note: "Reels, Post, Carousel" },
  { name: "YouTube", note: "Video & Shorts" },
  { name: "X / Twitter", note: "Video & GIF" },
  { name: "Facebook", note: "Reels & Watch" },
  { name: "Reddit", note: "Video dengan audio" },
];

const STEPS = [
  {
    num: "01",
    title: "Salin link",
    desc: "Buka postingan atau video di aplikasi sosmed, lalu salin tautannya.",
  },
  {
    num: "02",
    title: "Tempel & pilih format",
    desc: "Masukkan link di atas, pilih Video atau Audio MP3 sesuai kebutuhan.",
  },
  {
    num: "03",
    title: "Simpan ke perangkat",
    desc: "Klik tombol Download dan file langsung tersimpan tanpa watermark.",
  },
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [mode, setMode] = useState<DownloadMode>("auto");
  const [quality, setQuality] = useState<VideoQuality>("1080");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DownloadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setUrl(text);
    } catch {
      setError("Gagal membaca clipboard. Tempel manual saja.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) {
      setError("Tempel link sosmed dulu.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), mode, quality }),
      });
      const data: DownloadResponse = await res.json();

      if (!res.ok || data.status === "error") {
        setError(data.message || "Gagal memproses link.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Koneksi gagal. Periksa internet lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-neutral-100 flex flex-col relative">
      <AmbientGrid />
      <header className="relative z-10 border-b border-neutral-900 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <span className="font-mono text-sm font-semibold tracking-tight text-white">
            dapdownloader
          </span>
          <span className="text-xs text-neutral-500 font-mono">
            v1.0 · Gratis
          </span>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-6 py-12 sm:py-16">
        <div className="max-w-3xl mx-auto space-y-14">
          {/* Hero & Input */}
          <section className="space-y-6">
            <div className="space-y-2.5 max-w-xl">
              <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                Download video &amp; audio dari seluruh sosial media.
              </h1>
              <p className="text-sm sm:text-base text-neutral-400">
                Cukup tempel link. Tanpa watermark, tanpa login, langsung simpan
                ke HP atau laptop.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-4 space-y-3"
            >
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1 flex items-center bg-neutral-950 border border-neutral-800 focus-within:border-neutral-500 rounded-lg px-3.5 transition-colors">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.tiktok.com/@.../video/..."
                    className="w-full bg-transparent py-2.5 text-sm font-mono text-neutral-100 placeholder:text-neutral-600 focus:outline-none min-w-0"
                  />
                  {url ? (
                    <button
                      type="button"
                      onClick={() => {
                        setUrl("");
                        setResult(null);
                        setError(null);
                      }}
                      className="ml-2 shrink-0 text-xs text-neutral-400 hover:text-neutral-200 bg-neutral-900 px-2.5 py-1 rounded cursor-pointer"
                    >
                      Hapus
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePaste}
                      className="ml-2 shrink-0 text-xs text-neutral-300 hover:text-white bg-neutral-900 px-2.5 py-1 rounded cursor-pointer"
                    >
                      Tempel
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="bg-white hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-950 font-medium px-6 py-2.5 rounded-lg text-sm transition-colors cursor-pointer shrink-0"
                >
                  {loading ? "Memproses..." : "Download"}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs text-neutral-400 pt-1">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMode("auto")}
                    className={`cursor-pointer transition-colors ${
                      mode === "auto"
                        ? "text-white font-medium"
                        : "text-neutral-500 hover:text-neutral-300"
                    }`}
                  >
                    Video
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("audio")}
                    className={`cursor-pointer transition-colors ${
                      mode === "audio"
                        ? "text-white font-medium"
                        : "text-neutral-500 hover:text-neutral-300"
                    }`}
                  >
                    Audio (MP3)
                  </button>
                </div>

                {mode === "auto" && (
                  <div className="flex items-center gap-2">
                    <span className="text-neutral-500">Kualitas:</span>
                    <select
                      value={quality}
                      onChange={(e) => setQuality(e.target.value as VideoQuality)}
                      className="bg-neutral-950 border border-neutral-800 rounded px-2 py-1 text-neutral-300 font-mono focus:outline-none cursor-pointer"
                    >
                      <option value="max">Max</option>
                      <option value="1080">1080p</option>
                      <option value="720">720p</option>
                      <option value="480">480p</option>
                    </select>
                  </div>
                )}
              </div>
            </form>

            {error && <p className="text-sm text-red-400">{error}</p>}

            {result && result.items && (
              <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4 space-y-4">
                <div className="flex items-start gap-3.5">
                  {result.thumbnail && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={result.thumbnail}
                      alt={result.title || "Thumbnail"}
                      className="w-16 h-16 object-cover rounded-md border border-neutral-800 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-neutral-400 font-mono">
                      <span>{result.platform}</span>
                      {result.author && <span>· @{result.author}</span>}
                    </div>
                    {result.title && (
                      <p className="text-sm text-neutral-100 line-clamp-2">
                        {result.title}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {result.items.map((item, idx) => (
                    <a
                      key={idx}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={item.filename || true}
                      className="bg-white hover:bg-neutral-200 text-neutral-950 text-xs font-medium py-2 px-4 rounded-lg transition-colors"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Supported Platforms */}
          <section className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500">
              Platform yang didukung
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PLATFORMS.map((p) => (
                <div
                  key={p.name}
                  className="border border-neutral-800/80 bg-neutral-900/30 rounded-lg px-3.5 py-2.5"
                >
                  <div className="text-sm font-medium text-neutral-200">
                    {p.name}
                  </div>
                  <div className="text-xs text-neutral-500">{p.note}</div>
                </div>
              ))}
            </div>
          </section>

          {/* How it works */}
          <section className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-wider text-neutral-500">
              Cara pakai
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {STEPS.map((s) => (
                <div
                  key={s.num}
                  className="border border-neutral-800/80 rounded-lg p-4 space-y-1.5"
                >
                  <span className="font-mono text-xs text-neutral-500">
                    {s.num}
                  </span>
                  <h3 className="text-sm font-medium text-neutral-200">
                    {s.title}
                  </h3>
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="relative z-10 border-t border-neutral-900 py-5 px-6 text-center text-xs text-neutral-600">
        dapdownloader · Gunakan dengan bijak sesuai hak cipta masing-masing
        platform.
      </footer>
    </div>
  );
}
