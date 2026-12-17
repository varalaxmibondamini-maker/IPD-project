import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { onSnapshot, collection, query, orderBy, limit } from 'firebase/firestore';
import { useApp } from '../context/AppContext';
import { getFirebase } from '../lib/firebase';
import { Avatar } from '../components/Layout';
import { CountUp, EmptyState, Skeleton } from '../components/UI';
import { IconArrow, IconCar, IconInfo, IconLeaf, IconScan, IconTrophy } from '../components/Icons';
import { perks } from '../config/app';
import type { ActionDoc, UserDoc } from '../types';

export default function Home() {
  const { profile, stats, user } = useApp();
  const [top, setTop] = useState<UserDoc[] | null>(null);
  const [recent, setRecent] = useState<ActionDoc[] | null>(null);
  const [info, setInfo] = useState(false);

  useEffect(() => {
    if (!user) return;
    const { db } = getFirebase();
    const u = onSnapshot(query(collection(db, 'users'), orderBy('lifetimePoints', 'desc'), limit(10)), (s) => setTop(s.docs.map((d) => ({ id: d.id, ...d.data() } as UserDoc))));
    const a = onSnapshot(query(collection(db, 'actions'), orderBy('createdAt', 'desc'), limit(5)), (s) => setRecent(s.docs.map((d) => ({ id: d.id, ...d.data() } as ActionDoc))));
    return () => { u(); a(); };
  }, [user]);

  const total = stats.totalCO2 || 0;
  const carpool = stats.carpoolCO2 || 0;
  const wet = stats.wetWastePotentialCO2 || 0;
  const rank = top?.findIndex((u) => u.id === user?.uid);
  const myRank = rank !== undefined && rank >= 0 ? rank + 1 : null;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-sm text-muted">Hello, {profile?.name?.split(' ')[0] || 'student'} 👋</p><h1 className="text-2xl md:text-3xl font-extrabold">Your campus at a glance</h1></div>
        <button className="btn btn-ghost px-2 text-muted" aria-label="How we calculate this" onClick={() => setInfo(true)}><IconInfo size={22} /></button>
      </div>

      <section className="rounded-3xl p-6 md:p-8 text-white shadow-md" style={{ background: 'linear-gradient(135deg,#166534,#15803d 55%,#22c55e)' }}>
        <div className="flex items-center gap-2 text-sm font-semibold opacity-90"><IconLeaf size={18} /> Campus estimated impact</div>
        <div className="mt-2 flex items-baseline gap-2"><span className="text-4xl md:text-6xl font-extrabold pop"><CountUp value={total} decimals={2} /></span><span className="text-lg font-semibold">kg CO2e</span></div>
        <p className="mt-2 text-sm opacity-90"><CountUp value={stats.totalActions || 0} /> green actions so far. Combines carpool savings with potential methane avoided from wet waste — only real if composted.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/15 p-3"><div className="text-xs opacity-90">Carpool CO2 saved (estimate)</div><div className="font-bold text-lg"><CountUp value={carpool} decimals={2} /> kg</div></div>
          <div className="rounded-xl bg-white/15 p-3"><div className="text-xs opacity-90">Potential wet-waste methane</div><div className="font-bold text-lg"><CountUp value={wet} decimals={2} /> kg</div></div>
        </div>
      </section>

      <div className="grid md:grid-cols-3 gap-5">
        <section className="card md:col-span-2">
          <div className="flex items-center justify-between mb-4"><h2 className="font-bold text-lg">Your impact</h2><Avatar name={profile?.name || 'S'} url={profile?.photoURL} /></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Metric label="Points balance" value={String(Math.max(0, (profile?.lifetimePoints || 0) - (profile?.pointsSpent || 0)))} />
            <Metric label="Lifetime points" value={String(profile?.lifetimePoints || 0)} />
            <Metric label="Rank" value={myRank ? `#${myRank}` : '—'} />
            <Metric label="Personal CO2" value={`${(profile?.lifetimeCO2 || 0).toFixed(2)} kg`} />
          </div>
          <div className="mt-4 pt-4 border-t text-sm" style={{ borderColor: 'var(--border)' }}>
            <div className="font-semibold mb-2">Recent activity</div>
            {recent === null ? <Skeleton className="h-6 w-full" /> : recent.length === 0 ? <p className="text-muted">No actions yet. Scan an item or find a ride to get started!</p> :
              <ul className="space-y-2">{recent.slice(0, 3).map((a) => <li key={a.id} className="flex justify-between gap-2"><span className="capitalize">{a.actionType === 'waste_scan' ? `Scan · ${a.bin || 'waste'}` : 'Carpool'}{a.status === 'flagged' ? ' (flagged)' : ''}</span><span className="font-semibold">+{a.points} pts</span></li>)}</ul>}
          </div>
        </section>

        <section className="space-y-4">
          <Link to="/app/scan" className="card flex items-center gap-3 hover:shadow-md transition group min-h-20">
            <span className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: '#dcfce7' }}><IconScan style={{ color: '#166534' }} /></span>
            <span className="flex-1"><b className="block">Scan an item</b><span className="text-xs text-muted">Sort waste correctly</span></span><IconArrow className="group-hover:translate-x-1 transition" size={18} />
          </Link>
          <Link to="/app/carpool" className="card flex items-center gap-3 hover:shadow-md transition group min-h-20">
            <span className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: '#dbeafe' }}><IconCar style={{ color: '#1e40af' }} /></span>
            <span className="flex-1"><b className="block">Find a ride</b><span className="text-xs text-muted">Share a trip, save CO2</span></span><IconArrow className="group-hover:translate-x-1 transition" size={18} />
          </Link>
        </section>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <section className="card">
          <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-lg flex items-center gap-2"><IconTrophy size={20} /> Top students</h2><Link to="/app/leaderboard" className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>See all →</Link></div>
          {top === null ? <Skeleton className="h-20" /> : top.length === 0 ? <EmptyState icon={<IconTrophy />} title="No rankings yet" text="Be the first to earn points!" /> :
            <ol className="space-y-2">{top.slice(0, 3).map((u, i) => <li key={u.id} className={`flex items-center gap-3 p-2 rounded-xl ${u.id === user?.uid ? 'ring-2' : ''}`} style={u.id === user?.uid ? { borderColor: 'var(--primary)' } : undefined}><span className={`medal medal-${i + 1}`}>{i + 1}</span><Avatar name={u.name} url={u.photoURL} size={30} /><span className="flex-1 truncate text-sm font-medium">{u.name}{u.id === user?.uid ? ' (you)' : ''}</span><b className="text-sm">{u.lifetimePoints || 0} pts</b></li>)}</ol>}
        </section>
        <section className="card">
          <h2 className="font-bold text-lg mb-3">Perks you can earn</h2>
          <div className="space-y-2">{perks.map((p) => <div key={p.id} className="flex items-center gap-3 p-2 rounded-xl" style={{ background: 'var(--bg)' }}><span className="text-2xl">{p.emoji}</span><span className="flex-1 text-sm">{p.name}</span><b className="text-sm">{p.cost} pts</b></div>)}</div>
          <Link to="/app/rewards" className="text-sm font-semibold inline-block mt-3" style={{ color: 'var(--primary)' }}>View rewards →</Link>
        </section>
      </div>

      {info && <div className="fixed inset-0 z-[90] bg-black/50 flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && setInfo(false)}>
        <div role="dialog" aria-modal="true" aria-label="How we calculate this" className="card max-w-lg w-full max-h-[85vh] overflow-y-auto">
          <h2 className="text-xl font-extrabold mb-2">How we calculate this</h2>
          <p className="text-sm text-muted mb-4">Every number here is an estimate, not a measurement.</p>
          <h3 className="font-bold mt-4">Carpool</h3><p className="text-sm text-muted">Straight-line distance between locality centres (Haversine) × 0.113 kg CO2/km per rider (BEE CAFE petrol-car figure). One avoided car trip is split in half between rider and driver, so the campus total counts each kg once.</p>
          <h3 className="font-bold mt-4">Wet waste</h3><p className="text-sm text-muted">IPCC 2006 Guidelines Vol. 5: unmanaged food waste methane ≈ 1.12 kg CO2e/kg × an assumed 0.1 kg per item ≈ 0.11 kg CO2e. This is POTENTIAL methane avoided if composted — it is only real if the waste is composted or kept out of a dumpsite. Campus wet waste is currently collected and dumped.</p>
          <h3 className="font-bold mt-4">Other bins</h3><p className="text-sm text-muted">Dry, recyclable and e-waste scans have no published factor here, so they count 0 kg CO2 but still earn 5 points.</p>
          <button className="btn btn-primary mt-5 w-full" onClick={() => setInfo(false)}>Got it</button>
        </div>
      </div>}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl p-3" style={{ background: 'var(--bg)' }}><div className="text-xs text-muted">{label}</div><div className="font-extrabold text-lg mt-1">{value}</div></div>;
}
