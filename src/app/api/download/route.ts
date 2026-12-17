import { NextRequest, NextResponse } from "next/server";

type DownloadMode = "auto" | "audio" | "mute";

interface DownloadItem {
  url: string;
  label: string;
  type: "video" | "audio" | "image";
  filename?: string;
}

interface DownloadResult {
  status: "success";
  platform: string;
  title?: string;
  author?: string;
  thumbnail?: string;
  items: DownloadItem[];
}

const COBALT_INSTANCES = [
  process.env.COBALT_API_URL,
  "https://api.cobalt.tools",
  "https://cobalt-api.kwiatekmiki.com",
  "https://cobalt.canine.tools",
].filter((u): u is string => Boolean(u));

function detectPlatform(url: string): string {
  const host = new URL(url).hostname.toLowerCase();
  if (host.includes("tiktok.com")) return "TikTok";
  if (host.includes("instagram.com")) return "Instagram";
  if (host.includes("youtube.com") || host.includes("youtu.be")) return "YouTube";
  if (host.includes("twitter.com") || host.includes("x.com")) return "X / Twitter";
  if (host.includes("facebook.com") || host.includes("fb.watch")) return "Facebook";
  if (host.includes("reddit.com")) return "Reddit";
  if (host.includes("threads.net")) return "Threads";
  if (host.includes("pinterest.com") || host.includes("pin.it")) return "Pinterest";
  return "Sosial Media";
}

async function tryCobalt(
  url: string,
  mode: DownloadMode,
  quality: string,
  platform: string
): Promise<DownloadResult | null> {
  const body = {
    url,
    downloadMode: mode,
    videoQuality: quality,
    filenameStyle: "basic",
  };

  for (const base of COBALT_INSTANCES) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(`${base.replace(/\/$/, "")}/`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          ...(process.env.COBALT_API_KEY
            ? { Authorization: `Api-Key ${process.env.COBALT_API_KEY}` }
            : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);
      if (!res.ok) continue;

      const data = await res.json();

      if (data.status === "tunnel" || data.status === "redirect") {
        return {
          status: "success",
          platform,
          items: [
            {
              url: data.url,
              label: mode === "audio" ? "Download Audio" : "Download Media",
              type: mode === "audio" ? "audio" : "video",
              filename: data.filename,
            },
          ],
        };
      }

      if (data.status === "picker" && Array.isArray(data.picker)) {
        const items: DownloadItem[] = data.picker.map(
          (item: { url: string; type?: string }, idx: number) => ({
            url: item.url,
            label:
              item.type === "photo"
                ? `Download Foto ${idx + 1}`
                : `Download Video ${idx + 1}`,
            type: item.type === "photo" ? "image" : "video",
          })
        );
        if (data.audio) {
          items.push({
            url: data.audio,
            label: "Download Audio",
            type: "audio",
          });
        }
        return { status: "success", platform, items };
      }
    } catch {
      continue;
    }
  }

  return null;
}

async function tryTikwm(url: string, mode: DownloadMode): Promise<DownloadResult | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(
      `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);

    if (!res.ok) return null;
    const json = await res.json();
    if (json.code !== 0 || !json.data) return null;

    const d = json.data;
    const items: DownloadItem[] = [];

    if (mode === "audio" && d.music) {
      items.push({
        url: d.music,
        label: "Download Audio (MP3)",
        type: "audio",
      });
    } else {
      if (d.hdplay) {
        items.push({
          url: d.hdplay,
          label: "Download Video HD (Tanpa Watermark)",
          type: "video",
        });
      }
      if (d.play && d.play !== d.hdplay) {
        items.push({
          url: d.play,
          label: "Download Video SD (Tanpa Watermark)",
          type: "video",
        });
      }
      if (d.music) {
        items.push({
          url: d.music,
          label: "Download Audio (MP3)",
          type: "audio",
        });
      }
    }

    if (items.length === 0) return null;

    return {
      status: "success",
      platform: "TikTok",
      title: d.title,
      author: d.author?.nickname,
      thumbnail: d.cover,
      items,
    };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { url, mode = "auto", quality = "1080" } = await req.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { status: "error", message: "Masukkan link sosmed terlebih dahulu." },
        { status: 400 }
      );
    }

    let parsed: URL;
    try {
      parsed = new URL(url.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch {
      return NextResponse.json(
        { status: "error", message: "Format URL tidak valid. Pastikan diawali https://" },
        { status: 400 }
      );
    }

    const cleanUrl = parsed.toString();
    const platform = detectPlatform(cleanUrl);

    // 1. Try Cobalt instances first (supports most platforms)
    const cobaltResult = await tryCobalt(cleanUrl, mode, quality, platform);
    if (cobaltResult) {
      return NextResponse.json(cobaltResult);
    }

    // 2. Fallback to TikWM for TikTok links
    if (platform === "TikTok") {
      const tikwmResult = await tryTikwm(cleanUrl, mode);
      if (tikwmResult) {
        return NextResponse.json(tikwmResult);
      }
    }

    return NextResponse.json(
      {
        status: "error",
        message:
          "Gagal mengambil media. Pastikan link publik (tidak private) atau coba beberapa saat lagi.",
      },
      { status: 502 }
    );
  } catch {
    return NextResponse.json(
      { status: "error", message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
