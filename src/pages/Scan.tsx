import { useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { binInfo, keywordHints, type BinType } from '../config/app';
import { constants } from '../config/constants';
import { addAction } from '../lib/repository';
import { compressImage, sha256Hex, validateImage } from '../lib/image';
import { uploadProof } from '../lib/upload';
import { getFirebase } from '../lib/firebase';
import { IconCamera, IconCheck, IconInfo } from '../components/Icons';
import { scanPath } from '../lib/routing';

type Classified = { item: string; bin: BinType; reason: string; available: boolean };

export default function Scan() {
  const navigate = useNavigate();
  const { user, profile, notify } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const proofRef = useRef<HTMLInputElement>(null);
  const [original, setOriginal] = useState<{ file: File; dataUrl: string; hash: string } | null>(null);
  const [classified, setClassified] = useState<Classified | null>(null);
  const [bin, setBin] = useState<BinType | null>(null);
  const [processing, setProcessing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [earned, setEarned] = useState(0);

  const pickOriginal = async (file: File) => {
    setError(''); setProcessing(true);
    try {
      await validateImage(file);
      const bytes = await file.arrayBuffer();
      const hash = await sha256Hex(bytes);
      const { dataUrl } = await compressImage(file, 'Green Campus • captured');
      setOriginal({ file, dataUrl, hash });
      setBin(null); setClassified(null);
      navigate(scanPath('review'));
      await classify(dataUrl);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not read that photo.'); }
    finally { setProcessing(false); }
  };

  const classify = async (dataUrl: string) => {
    setClassified(null); setProcessing(true);
    try {
      const res = await fetch('/api/classify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: dataUrl }) });
      if (!res.ok) throw new Error('AI unavailable');
      const data = await res.json() as { available: boolean; item?: string; bin?: BinType; reason?: string };
      if (!data.available) setClassified({ item: '', bin: 'dry', reason: '', available: false });
      else { setClassified({ item: data.item || 'Waste item', bin: data.bin!, reason: data.reason || '', available: true }); setBin(data.bin!); }
    } catch { setClassified({ item: '', bin: 'dry', reason: '', available: false }); }
    finally { setProcessing(false); }
  };

  const chooseManual = (b: BinType) => { setBin(b); setClassified((c) => ({ ...(c || { item: 'Waste item', reason: '', available: false }), bin: b })); };
  const suggestion = (name: string) => keywordHints.find((h) => h.words.some((w) => name.toLowerCase().includes(w)));

  const finish = async (file: File) => {
    if (!bin || !user || !profile || !original) return;
    setError(''); setUploading(true);
    try {
      const { dataUrl } = await compressImage(file, `Green Campus • ${new Date().toLocaleString()}`);
      const url = await uploadProof(user.uid, dataUrl);
      const co2 = bin === 'wet' ? constants.wetWaste.kgPerScan : 0;
      const result = await addAction(getFirebase().db, {
        userId: user.uid, userName: profile.name, actionType: 'waste_scan', co2Saved: co2,
        proofPhotoUrl: url, photoHash: original.hash, bin, detail: classified?.item || 'Waste item',
      });
      setEarned(result.points);
      setOriginal((o) => o ? { ...o, dataUrl } : o);
      navigate(scanPath('done'));
      notify('Scan verified! +' + result.points + ' points');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not save your scan.';
      setError(msg.toLowerCase().includes('already') || msg.toLowerCase().includes('exist') ? 'This photo was already used.' : 'Photo upload is busy. Please try again.');
    } finally { setUploading(false); }
  };

  const reset = () => { setStep1(); navigate(scanPath('capture')); };
  const setStep1 = () => { setOriginal(null); setClassified(null); setBin(null); setEarned(0); setError(''); };

  const progress = (step: number) => (<>
    <div className="flex items-center justify-between mb-1"><h1 className="text-2xl font-extrabold">Scan an item</h1><span className="text-sm text-muted">Step {step} of 4</span></div>
    <div className="flex gap-1.5 mb-6" aria-label="Progress">{['Capture', 'Check bin', 'Drop & prove', 'Done'].map((t, i) => <div key={t} className="flex-1"><div className="h-2 rounded-full" style={{ background: i < step ? 'var(--primary)' : 'var(--border)' }} /><div className={`text-[10px] mt-1 ${i < step ? 'font-semibold' : 'text-muted'}`}>{t}</div></div>)}</div>
  </>);

  return <div className="max-w-xl mx-auto">
    <Routes>
      <Route index element={<Navigate to={scanPath('capture')} replace />} />
      <Route path="capture" element={<>
        {progress(1)}
        <section className="card text-center">
          <h2 className="font-bold text-lg mb-1">Take a clear photo of the item</h2>
          <p className="text-sm text-muted mb-5">JPG, PNG or WebP up to 5 MB. We resize it on your device before uploading.</p>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" aria-label="Choose or capture a photo" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickOriginal(f); }} />
          <div className="border-2 border-dashed rounded-2xl p-10" style={{ borderColor: 'var(--border)' }}>
            <IconCamera size={44} className="mx-auto mb-3" style={{ color: 'var(--primary)' }} />
            <button className="btn btn-primary" disabled={processing} onClick={() => fileRef.current?.click()}>{processing ? 'Processing…' : 'Open camera / choose photo'}</button>
          </div>
          {processing && <p className="text-sm text-muted mt-4">Preparing your photo…</p>}
          {error && <p role="alert" className="text-sm text-red-700 mt-4">{error}</p>}
        </section>
      </>} />
      <Route path="review" element={<>
        {progress(2)}
        {!original ? <Navigate to={scanPath('capture')} replace /> : <section className="card">
          <img src={original.dataUrl} alt="The scanned waste item" className="w-full h-44 object-cover rounded-xl mb-4" />
          {processing ? <div className="space-y-3"><div className="skeleton h-6 w-2/3" /><div className="skeleton h-20 w-full" /><p className="text-sm text-muted">Checking the bin…</p></div> : <>
            {classified?.available ? <div className="rounded-2xl p-4 mb-4" style={{ background: binInfo[classified.bin].bg, color: binInfo[classified.bin].text }}>
              <div className="text-xs font-semibold uppercase tracking-wide">AI result · estimate</div>
              <h2 className="text-xl font-extrabold mt-1">{classified.item}</h2>
              <p className="font-bold mt-2">Put it in: {binInfo[classified.bin].label}</p><p className="text-sm opacity-90">{classified.reason}</p>
            </div> : <div className="rounded-2xl p-4 mb-4" style={{ background: 'var(--bg)' }}><h2 className="font-bold text-lg">AI is not available</h2><p className="text-sm text-muted">Please pick the bin yourself using the buttons below.</p></div>}
            <p className="font-semibold mb-2">Choose or change the bin {classified?.available && <button className="text-sm font-semibold" style={{ color: 'var(--primary)' }} onClick={() => chooseManual(bin === 'wet' ? 'dry' : 'wet')}>Wrong bin? Change it</button>}</p>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(binInfo) as BinType[]).map((b) => <button key={b} onClick={() => chooseManual(b)} aria-pressed={bin === b} className={`min-h-20 rounded-xl p-3 font-bold text-left border-2 ${bin === b ? '' : 'border-transparent'}`} style={{ background: binInfo[b].bg, color: binInfo[b].text, borderColor: bin === b ? binInfo[b].text : 'transparent' }}>{binInfo[b].label}<span className="block text-xs font-normal mt-1">{binInfo[b].reason}</span></button>)}
            </div>
            {suggestion(classified?.item || '') && <button className="mt-3 text-sm font-medium" style={{ color: 'var(--primary)' }} onClick={() => chooseManual(suggestion(classified?.item || '')!.bin)}>💡 {suggestion(classified?.item || '')!.label}</button>}
            <button className="btn btn-primary w-full mt-5" disabled={!bin} onClick={() => navigate(scanPath('proof'))}>Continue</button>
            <button className="btn btn-ghost w-full mt-2" onClick={() => navigate(scanPath('capture'))}>Back</button>
          </>}
        </section>}
      </>} />
      <Route path="proof" element={<>
        {progress(3)}
        {!original || !bin ? <Navigate to={scanPath('capture')} replace /> : <section className="card">
          <h2 className="font-bold text-lg mb-1">Put it in the {binInfo[bin].label.toLowerCase()} bin</h2>
          <p className="text-sm text-muted mb-4">Take a second photo of the item in the bin. We stamp the date and time onto it as proof. Points are added only after the upload succeeds.</p>
          {uploading ? <div className="text-center py-10"><div className="skeleton h-40 mx-auto mb-4" /><p className="text-sm text-muted">Uploading proof and verifying…</p></div> : <>
            <input ref={proofRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" aria-label="Photo of item in the bin" onChange={(e) => { const f = e.target.files?.[0]; if (f) finish(f); }} />
            <div className="border-2 border-dashed rounded-2xl p-8 text-center" style={{ borderColor: 'var(--border)' }}><IconCamera size={38} className="mx-auto mb-3" style={{ color: 'var(--primary)' }} /><button className="btn btn-primary" onClick={() => proofRef.current?.click()}>Take proof photo</button></div>
            {error && <p role="alert" className="text-sm text-red-700 mt-4">{error}</p>}
            <button className="btn btn-ghost w-full mt-3" onClick={() => navigate(scanPath('review'))}>Back</button>
          </>}
        </section>}
      </>} />
      <Route path="done" element={<>
        {progress(4)}
        <section className="card text-center pop">
          <div className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-white" style={{ background: 'var(--primary)' }}><IconCheck size={40} /></div>
          <h2 className="text-2xl font-extrabold mb-1">Nicely sorted! 🎉</h2>
          <p className="text-4xl font-extrabold mb-2" style={{ color: 'var(--primary)' }}>+{earned} points</p>
          <p className="text-sm text-muted mb-5">{bin === 'wet' ? `${constants.wetWaste.kgPerScan} kg CO2e potential methane avoided if composted.` : 'Dry, recyclable and e-waste scans have no published CO2 figure, so they count 0 kg.'}</p>
          {original && <img src={original.dataUrl} alt="Timestamped proof of the item in the bin" className="w-full h-40 object-cover rounded-xl mb-5" />}
          <div className="flex gap-2"><button className="btn btn-outline flex-1" onClick={reset}>Scan another</button><button className="btn btn-primary flex-1" onClick={() => navigate('/app/home')}>Go Home</button></div>
          <p className="text-xs text-muted mt-4 flex items-center gap-1 justify-center"><IconInfo size={14} /> Impact figures are estimates.</p>
        </section>
      </>} />
    </Routes>
  </div>;
}
