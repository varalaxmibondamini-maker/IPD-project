import { useEffect, useState } from 'react';
import { onSnapshot, collection, query, orderBy, where } from 'firebase/firestore';
import { perks } from '../config/app';
import { useApp } from '../context/AppContext';
import { getFirebase, isFirebaseConfigured } from '../lib/firebase';
import { canRedeem, generateCode, isValidCode, spendable } from '../lib/logic';
import { hideCode, redeemReward } from '../lib/repository';
import { EmptyState, Modal, Skeleton, useToast } from '../components/UI';
import { IconCopy, IconGift, IconTrash } from '../components/Icons';
import type { RedemptionDoc } from '../types';

export default function Rewards() {
  const { user, profile, notify } = useApp();
  const { toast } = useToast();
  const [codes, setCodes] = useState<RedemptionDoc[] | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; text: string; label: string; danger?: boolean; fn: () => Promise<void> } | null>(null);
  const [lastCode, setLastCode] = useState('');

  useEffect(() => {
    if (!user || !isFirebaseConfigured()) { setCodes([]); return; }
    const { db } = getFirebase();
    const unsub = onSnapshot(query(collection(db, 'redemptions'), where('userId', '==', user.uid), orderBy('createdAt', 'desc')), (s) => {
      setCodes(s.docs.map((d) => ({ id: d.id, ...d.data() } as RedemptionDoc)).filter((r) => !r.hidden));
    });
    return () => unsub();
  }, [user]);

  const balance = spendable(profile?.lifetimePoints || 0, profile?.pointsSpent || 0);
  const redeem = (perkId: string, name: string, cost: number) => {
    if (!user || !profile) return;
    if (!canRedeem(profile.lifetimePoints || 0, profile.pointsSpent || 0, cost)) { notify('Not enough points.', 'err'); return; }
    setConfirm({ title: 'Redeem this perk?', text: `${cost} points will be spent. Your leaderboard rank uses lifetime points and will not change.`, label: 'Redeem', fn: async () => {
      try {
        let code = generateCode();
        while (!isValidCode(code)) code = generateCode();
        await redeemReward(getFirebase().db, { userId: user.uid, userName: profile.name, perkId, perkName: name, cost, code });
        setLastCode(code); notify('Perk redeemed! Show your code at the counter.');
      } catch { notify('Not enough points or the service is busy. Please try again.', 'err'); }
    } });
  };

  return <div>
    <h1 className="text-2xl md:text-3xl font-extrabold mb-1">Rewards</h1>
    <p className="text-sm text-muted mb-5">Sample perks for the pilot.</p>
    <section className="rounded-2xl p-5 mb-6 text-white flex items-center justify-between" style={{ background: 'linear-gradient(135deg,#166534,#22c55e)' }}>
      <div><div className="text-sm opacity-90">Spendable balance</div><div className="text-4xl font-extrabold pop">{balance}</div><div className="text-xs opacity-90 mt-1">points available to spend</div></div><IconGift size={54} className="opacity-60" />
    </section>

    {lastCode && <section className="card mb-6 text-center pop border-2" style={{ borderColor: 'var(--primary)' }}>
      <p className="text-sm font-semibold mb-2">Your new reward code</p>
      <button className="text-3xl md:text-4xl font-extrabold tracking-widest w-full py-3 rounded-xl" style={{ background: 'var(--bg)', color: 'var(--primary)' }} onClick={() => { navigator.clipboard?.writeText(lastCode); notify('Code copied!'); }} aria-label="Copy reward code">{lastCode} <IconCopy className="inline" size={22} /></button>
      <p className="text-xs text-muted mt-2">Tap to copy. Show this code at the campus counter.</p>
    </section>}

    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
      {perks.map((p) => <div key={p.id} className="card flex flex-col">
        <div className="text-4xl mb-3">{p.emoji}</div><h2 className="font-bold">{p.name}</h2><p className="text-sm text-muted flex-1 mt-1">{p.description}</p>
        <div className="flex items-center justify-between mt-4"><b style={{ color: 'var(--primary)' }}>{p.cost} pts</b><button className="btn btn-primary px-4" disabled={balance < p.cost} onClick={() => redeem(p.id, p.name, p.cost)}>{balance < p.cost ? 'Not enough points' : 'Redeem'}</button></div>
      </div>)}
    </div>

    <h2 className="font-bold text-lg mb-3">Your codes</h2>
    {codes === null ? <Skeleton className="h-40" /> : codes.length === 0 ? <EmptyState icon={<IconGift size={30} />} title="No codes yet" text="Redeem a perk above to get your first code." /> :
      <ul className="space-y-2">{codes.map((r) => <li key={r.id} className="card flex items-center gap-3 py-3">
        <div className="flex-1 min-w-0"><div className="font-semibold text-sm">{r.perkName}</div><button className="text-sm font-mono tracking-wider" style={{ textDecoration: r.status === 'used' ? 'line-through' : 'none', color: r.status === 'used' ? 'var(--muted)' : 'var(--primary)' }} onClick={() => { navigator.clipboard?.writeText(r.code); notify('Code copied!'); }} aria-label={`Copy code ${r.code}`}>{r.code}</button><div className="text-xs text-muted">{new Date(typeof r.createdAt === 'number' ? r.createdAt : (r.createdAt as { toMillis?: () => number })?.toMillis?.() || Date.now()).toLocaleDateString()}</div></div>
        {r.status === 'used' && <span className="text-xs font-bold px-2 py-1 rounded bg-gray-200 text-gray-700">Used</span>}
        {r.status === 'used' && !r.hidden && <button aria-label="Hide used code" title="Hide used code" className="btn btn-ghost px-2 text-muted" onClick={() => setConfirm({ title: 'Hide this code?', text: 'This only hides it from your list. The record stays with the campus.', label: 'Hide', danger: true, fn: async () => { try { await hideCode(getFirebase().db, r.id); notify('Code hidden.'); } catch { notify('Could not hide code.', 'err'); } } })}><IconTrash size={18} /></button>}
      </li>)}</ul>}
    <p className="text-center text-xs text-muted mt-6">Show the code at the campus counter to collect your perk.</p>
    {confirm && <Modal open title={confirm.title} onClose={() => setConfirm(null)} confirmLabel={confirm.label} danger={confirm.danger} onConfirm={() => { confirm.fn(); setConfirm(null); }}>{confirm.text}</Modal>}
    {toast && <span className="hidden">{toast.message}</span>}
  </div>;
}
