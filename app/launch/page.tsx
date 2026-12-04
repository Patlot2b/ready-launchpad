"use client";

import "./launch.css";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, Check, Compass, ImagePlus, Menu, MoreHorizontal, Plus, Sun, Wallet } from "lucide-react";

export default function LaunchPage() {
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [twitter, setTwitter] = useState("");
  const [telegram, setTelegram] = useState("");
  const [firstBuy, setFirstBuy] = useState("0.001");
  const [preview, setPreview] = useState("");
  const [cid, setCid] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [walletLabel] = useState("Connect wallet");

  async function selectImage(file?: File) {
    setError("");
    setCid("");
    if (!file) { setPreview(""); return; }
    if (file.size > 4 * 1024 * 1024) { setError("Ukuran gambar maksimal 4 MB."); return; }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setError("Gunakan PNG, JPG, atau WEBP."); return; }
    const local = URL.createObjectURL(file);
    setPreview(local);
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/upload/image", { method: "POST", body });
      const result = await response.json() as { cid?: string; url?: string; error?: string };
      if (!response.ok || !result.cid || !result.url) throw new Error(result.error || "Upload gambar gagal.");
      URL.revokeObjectURL(local);
      setCid(result.cid);
      setPreview(result.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload gambar gagal.");
    } finally { setUploading(false); }
  }

  return (
    <main className="launch-page">
      <header className="launch-header">
        <Link href="/" className="launch-brand"><span className="launch-brand-mark">A</span><span>READY<span className="launch-brand-muted">PAD</span></span></Link>
        <div className="launch-header-actions">
          <span className="launch-language">EN</span>
          <button className="launch-icon-button" aria-label="Toggle appearance" type="button"><Sun size={21}/></button>
          <button className="launch-connect" type="button"><Wallet size={17}/>{walletLabel}</button>
        </div>
      </header>

      <div className="launch-form-wrap">
        <Link href="/" className="launch-back"><ArrowLeft size={16}/> Back to Explore</Link>
        <div className="launch-page-heading">
          <span className="launch-eyebrow">GIWA SEPOLIA · TOKEN CREATOR</span>
          <h1>Create your token</h1>
          <p>Set up your token details and introduce your project to the GIWA community.</p>
        </div>

        <form className="launch-form" onSubmit={(event) => event.preventDefault()}>
          <div className="launch-field-grid">
            <label className="launch-field"><span>Token name</span><input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. My Awesome Project" maxLength={64}/></label>
            <label className="launch-field"><span>Token symbol</span><input value={symbol} onChange={e=>setSymbol(e.target.value.toUpperCase())} placeholder="e.g. MAP" maxLength={12}/></label>
          </div>
          <label className="launch-field"><span>Description</span><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="What is this token about? Keep it short; it is stored on-chain." rows={4} maxLength={500}/><small>{description.length}/500 characters</small></label>

          <div className="launch-field">
            <span className="launch-field-label">Image</span>
            <div className="launch-image-row">
              <div className="launch-image-preview">{preview ? <img src={preview} alt="Token image preview"/> : <ImagePlus size={29}/>}</div>
              <label className="launch-file-picker"><span>Choose file</span><input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={e=>void selectImage(e.currentTarget.files?.[0])}/></label>
            </div>
            <p className="launch-help">The image is compressed to fit Ammora&apos;s 2 KB on-chain metadata limit.</p>
            {uploading && <p className="launch-upload-status">Uploading image to IPFS…</p>}
            {cid && <p className="launch-upload-status"><Check size={14}/> Uploaded to IPFS · {cid.slice(0,18)}…</p>}
            {error && <p className="launch-error" role="alert">{error}</p>}
          </div>

          <label className="launch-field"><span>Website</span><input value={website} onChange={e=>setWebsite(e.target.value)} placeholder="https://"/></label>
          <label className="launch-field"><span>X / Twitter</span><input value={twitter} onChange={e=>setTwitter(e.target.value)} placeholder="https://x.com/..."/></label>
          <label className="launch-field"><span>Telegram</span><input value={telegram} onChange={e=>setTelegram(e.target.value)} placeholder="https://t.me/..."/></label>
          <label className="launch-field"><span>First buy in ETH (optional)</span><input value={firstBuy} onChange={e=>setFirstBuy(e.target.value)} inputMode="decimal" placeholder="0.001"/><p className="launch-help">Bought in the same transaction as the launch, so no bot can buy before you.</p></label>

          <div className="launch-safety-note"><span>i</span><p>Launch is currently in preview mode. Your details can be prepared, but no wallet transaction will be submitted until deployment and Ammora Config checks are complete.</p></div>
          <button className="launch-submit" type="button" disabled>Launch token · Coming soon</button>
        </form>
      </div>

      <nav className="launch-bottom-nav" aria-label="Primary navigation">
        <Link href="/"><Compass size={22}/><span>Explore</span></Link>
        <Link href="/#trending"><span className="launch-swap-icon">↕</span><span>Swap</span></Link>
        <Link href="/launch" className="active"><span className="launch-plus"><Plus size={27}/></span><span>Launch</span></Link>
        <Link href="/#portfolio"><BriefcaseBusiness size={22}/><span>Portfolio</span></Link>
        <Link href="/#more"><MoreHorizontal size={23}/><span>More</span></Link>
      </nav>
    </main>
  );
}
