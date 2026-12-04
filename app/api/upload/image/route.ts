import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

function hasValidImageSignature(type: string, bytes: Uint8Array) {
  if (type === "image/png") {
    return bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value);
  }
  if (type === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/webp") {
    return bytes.length >= 12
      && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

async function consumeUploadLimit(ip: string) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/+$/, "");
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!redisUrl || !redisToken) return { ok: false as const, unavailable: true };

  const ipHash = createHash("sha256").update(ip).digest("hex");
  const response = await fetch(`${redisUrl}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", `ready:image-upload:${ipHash}`],
      ["EXPIRE", `ready:image-upload:${ipHash}`, 3600],
    ]),
    cache: "no-store",
  });
  if (!response.ok) return { ok: false as const, unavailable: true };
  const result = await response.json() as Array<{ result?: number }>;
  const count = Number(result?.[0]?.result);
  if (!Number.isFinite(count)) return { ok: false as const, unavailable: true };
  return { ok: count <= 10, unavailable: false };
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Permintaan upload ditolak: origin tidak valid." }, { status: 403 });
  }

  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) {
    return NextResponse.json({ error: "Alamat klien tidak dapat diverifikasi." }, { status: 400 });
  }

  try {
    const limit = await consumeUploadLimit(ip);
    if (limit.unavailable) {
      return NextResponse.json({ error: "Upload belum diaktifkan. Konfigurasikan Upstash Redis dan PINATA_JWT di environment server." }, { status: 503 });
    }
    if (!limit.ok) {
      return NextResponse.json({ error: "Batas upload tercapai: maksimal 10 gambar per jam dari alamat jaringan ini." }, { status: 429 });
    }

    const jwt = process.env.PINATA_JWT;
    if (!jwt) {
      return NextResponse.json({ error: "PINATA_JWT belum dikonfigurasi di environment server." }, { status: 503 });
    }

    const form = await request.formData();
    const entry = form.get("file");
    if (!(entry instanceof File)) {
      return NextResponse.json({ error: "File gambar tidak ditemukan." }, { status: 400 });
    }
    if (entry.size <= 0 || entry.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Ukuran gambar harus antara 1 byte dan 4 MB." }, { status: 413 });
    }
    if (!ALLOWED_TYPES.has(entry.type)) {
      return NextResponse.json({ error: "Format gambar harus PNG, JPG, atau WEBP." }, { status: 415 });
    }

    const bytes = new Uint8Array(await entry.arrayBuffer());
    if (!hasValidImageSignature(entry.type, bytes)) {
      return NextResponse.json({ error: "Isi file tidak cocok dengan format gambar yang dipilih." }, { status: 415 });
    }

    const safeName = entry.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "token-image";
    const uploadForm = new FormData();
    uploadForm.append("network", "public");
    uploadForm.append("name", safeName);
    uploadForm.append("file", new Blob([bytes], { type: entry.type }), safeName);

    const pinataResponse = await fetch("https://uploads.pinata.cloud/v3/files", {
      method: "POST",
      headers: { Authorization: `Bearer ${jwt}` },
      body: uploadForm,
      cache: "no-store",
    });
    if (!pinataResponse.ok) {
      return NextResponse.json({ error: "Pinata gagal menerima gambar. Periksa PINATA_JWT dan kuota akun." }, { status: 502 });
    }

    const payload = await pinataResponse.json() as { data?: { cid?: string } };
    const cid = payload.data?.cid;
    if (!cid || !/^[a-zA-Z0-9]+$/.test(cid)) {
      return NextResponse.json({ error: "Pinata tidak mengembalikan CID yang valid." }, { status: 502 });
    }

    const gateway = (process.env.PINATA_GATEWAY_URL || "https://gateway.pinata.cloud")
      .replace(/\/+$/, "");
    if (!gateway.startsWith("https://")) {
      return NextResponse.json({ error: "PINATA_GATEWAY_URL harus menggunakan HTTPS." }, { status: 500 });
    }
    return NextResponse.json(
      { cid, url: `${gateway}/ipfs/${cid}` },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Upload gambar gagal diproses. Coba kembali beberapa saat lagi." }, { status: 500 });
  }
}
