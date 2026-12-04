"use client";

import "./launch.css";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, Check, Compass, ImagePlus, MoreHorizontal, Plus, Sun, Wallet } from "lucide-react";

export default function LaunchPage() {
  const [name,setName]=useState("");
  const [symbol,setSymbol]=useState("");
  const [description,setDescription]=useState("");
  const [website,setWebsite]=useState("");
  const [twitter,setTwitter]=useState("");
  const [telegram,setTelegram]=useState("");
  const [firstBuy,setFirstBuy]=useState("0.001");
  const [preview,setPreview]=useState("");
  const [fileName,setFileName]=useState("");
  const [cid,setCid]=useState("");
  const [uploading,setUploading]=useState(false);
  const [error,setError]=useState("");

  async function selectImage(file?:File) {
    setError(""); setCid("");
    if(!file){setPreview("");setFileName("");return;}
    if(file.size>4*1024*1024){setError("Ukuran gambar maksimal 4 MB.");return;}
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)){setError("Gunakan PNG, JPG, atau WEBP.");return;}
    setFileName(file.name);
    const local=URL.createObjectURL(file); setPreview(local); setUploading(true);
    try {
      const body=new FormData(); body.append("file",file);
      const response=await fetch("/api/upload/image",{method:"POST",body});
      const result=await response.json() as {cid?:string;url?:string;error?:string};
      if(!response.ok||!result.cid||!result.url) throw new Error(result.error||"Upload gambar gagal.");
      URL.revokeObjectURL(local); setCid(result.cid); setPreview(result.url);
    } catch(e){setError(e instanceof Error?e.message:"Upload gambar gagal.");}
    finally{setUploading(false);}
  }

  return <main className="launch-page">
    <header className="launch-header">
      <Link href="/" className="launch-brand" aria-label="READY Launchpad home"><span className="launch-brand-mark">R</span><span>READY<span className="launch-brand-muted">PAD</span></span></Link>
      <div className="launch-header-actions">
        <span className="launch-language">EN</span>
        <button className="launch-icon-button" type="button" aria-label="Appearance"><Sun size={20}/></button>
        <button className="launch-connect" type="button"><Wallet size={17}/><span>Connect wallet</span></button>
      </div>
    </header>

    <div className="launch-form-wrap">
      <Link href="/" className="launch-back"><ArrowLeft size={16}/> Back to Explore</Link>
      <section className="launch-page-heading">
        <span className="launch-eyebrow">GIWA SEPOLIA · TOKEN CREATOR</span>
        <h1>Create your token</h1>
        <p>Fill in the details below to prepare your token launch on GIWA.</p>
      </section>

      <form className="launch-form" onSubmit={e=>e.preventDefault()}>
        <div className="launch-section-title"><span>01</span><div><strong>Token details</strong><small>Basic information about your token</small></div></div>
        <div className="launch-field-grid">
          <label className="launch-field"><span>Token name</span><input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. My Awesome Project" maxLength={64}/></label>
          <label className="launch-field"><span>Token symbol</span><input value={symbol} onChange={e=>setSymbol(e.target.value.toUpperCase())} placeholder="e.g. MAP" maxLength={12}/></label>
        </div>
        <label className="launch-field"><span>Description</span><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="What is this token about? Keep it short; it is stored on-chain." rows={3} maxLength={500}/><small className="launch-counter">{description.length}/500</small></label>

        <div className="launch-divider"/>
        <div className="launch-section-title"><span>02</span><div><strong>Token image</strong><small>Choose an image for your token</small></div></div>
        <div className="launch-image-row">
          <div className="launch-image-preview">{preview?<img src={preview} alt="Token image preview"/>:<ImagePlus size={28}/>}</div>
          <div className="launch-image-controls">
            <label className="launch-file-picker"><input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={e=>void selectImage(e.currentTarget.files?.[0])}/><span>Choose image</span></label>
            <p className="launch-file-name">{fileName||"PNG, JPG or WEBP · Max 4 MB"}</p>
          </div>
        </div>
        <p className="launch-help">The image is optimized to fit Ammora's 2 KB on-chain metadata limit.</p>
        {uploading&&<p className="launch-upload-status">Uploading image to IPFS…</p>}
        {cid&&<p className="launch-upload-status"><Check size={14}/> Uploaded to IPFS · {cid.slice(0,18)}…</p>}
        {error&&<p className="launch-error" role="alert">{error}</p>}

        <div className="launch-divider"/>
        <div className="launch-section-title"><span>03</span><div><strong>Social links</strong><small>Help the community find your project</small></div></div>
        <label className="launch-field"><span>Website</span><input value={website} onChange={e=>setWebsite(e.target.value)} placeholder="https://yourproject.com"/></label>
        <label className="launch-field"><span>X / Twitter</span><input value={twitter} onChange={e=>setTwitter(e.target.value)} placeholder="https://x.com/yourproject"/></label>
        <label className="launch-field"><span>Telegram</span><input value={telegram} onChange={e=>setTelegram(e.target.value)} placeholder="https://t.me/yourproject"/></label>

        <div className="launch-divider"/>
        <div className="launch-section-title"><span>04</span><div><strong>First buy</strong><small>Optional initial purchase amount</small></div></div>
        <label className="launch-field"><span>First buy in ETH <em>Optional</em></span><input value={firstBuy} onChange={e=>setFirstBuy(e.target.value)} inputMode="decimal" placeholder="0.001"/><p className="launch-help">You can leave this empty if you do not want to make an initial purchase.</p></label>

        <div className="launch-safety-note"><span>i</span><p>Preview mode: your information can be prepared, but launching and wallet transactions remain disabled until the GIWA deployment checks are complete.</p></div>
        <button className="launch-submit" type="button" disabled>Launch token <span>Coming soon</span></button>
      </form>
    </div>

    <nav className="launch-bottom-nav" aria-label="Primary navigation">
      <Link href="/"><Compass/><span>Explore</span></Link>
      <Link href="/#trending"><span className="launch-swap-icon">↕</span><span>Swap</span></Link>
      <Link href="/launch" className="active"><span className="launch-plus"><Plus/></span><span>Launch</span></Link>
      <Link href="/#portfolio"><BriefcaseBusiness/><span>Portfolio</span></Link>
      <Link href="/#more"><MoreHorizontal/><span>More</span></Link>
    </nav>
  </main>;
}
