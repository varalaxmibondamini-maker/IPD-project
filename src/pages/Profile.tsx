import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { getUserActions } from '../lib/repository';
import { getFirebase, isFirebaseConfigured } from '../lib/firebase';
import { Avatar } from '../components/Layout';
import { EmptyState, Modal, Skeleton } from '../components/UI';
import { IconLeaf, IconLogout } from '../components/Icons';
import { departments, years } from '../config/app';
import type { ActionDoc } from '../types';

export default function Profile() {
  const { user, profile, editProfile, signOut, notify, isAdmin } = useApp();
  const [actions, setActions] = useState<ActionDoc[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(''), [dep, setDep] = useState(''), [yr, setYr] = useState(''), [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!user || !isFirebaseConfigured()) { setActions([]); return; }
    getUserActions(getFirebase().db, user.uid).then(setActions).catch(() => setActions([]));
  }, [user]);

  if (!profile) return <Skeleton className="h-96" />;
  const balance = Math.max(0, (profile.lifetimePoints || 0) - (profile.pointsSpent || 0));
  return <div>
    <h1 className="text-2xl md:text-3xl font-extrabold mb-5">Profile</h1>
    <section className="card flex flex-col sm:flex-row items-start gap-4 mb-5">
      <Avatar name={profile.name} url={profile.photoURL} size={64} />
      <div className="flex-1 min-w-0">
        <h2 className="text-xl font-extrabold">{profile.name} {isAdmin && <span className="text-xs font-bold px-2 py-1 rounded ml-2" style={{ background: '#ede9fe', color: '#5b21b6' }}>Admin</span>}</h2>
        <p className="text-sm text-muted break-all">{profile.email}</p>
        <p className="text-sm mt-2">{profile.department || '—'} · {profile.year || '—'}</p>
        <button className="text-sm font-semibold mt-2" style={{ color: 'var(--primary)' }} onClick={() => { setName(profile.name); setDep(profile.department); setYr(profile.year); setEditing(true); }}>Edit profile</button>
      </div>
    </section>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      {[['Lifetime points', String(profile.lifetimePoints || 0)], ['Spendable', String(balance)], ['Personal CO2', `${(profile.lifetimeCO2 || 0).toFixed(2)} kg`], ['Actions', String(actions?.length || 0)]].map(([l, v]) => <div key={l} className="card p-4"><div className="text-xs text-muted">{l}</div><div className="font-extrabold text-lg mt-1">{v}</div></div>)}
    </div>

    <h2 className="font-bold text-lg mb-3">Activity history</h2>
    {actions === null ? <Skeleton className="h-40" /> : actions.length === 0 ? <EmptyState icon={<IconLeaf size={30} />} title="No activity yet" text="Scan an item or join a carpool ride to see your history here." /> :
      <div className="card overflow-x-auto"><table className="w-full text-sm min-w-[480px]"><thead><tr className="text-left text-muted border-b" style={{ borderColor: 'var(--border)' }}><th className="py-2">Action</th><th>Points</th><th>CO2 (est.)</th><th>Date</th><th>Status</th></tr></thead><tbody>
        {actions.map((a) => <tr key={a.id} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}><td className="py-3 capitalize">{a.actionType === 'waste_scan' ? `Waste scan · ${a.bin || '—'}` : 'Carpool'}</td><td className="font-semibold">{a.points}</td><td>{a.co2Saved} kg</td><td>{new Date(typeof a.createdAt === 'number' ? a.createdAt : (a.createdAt as { toMillis?: () => number })?.toMillis?.() || Date.now()).toLocaleDateString()}</td><td><span className={`text-xs font-bold px-2 py-1 rounded ${a.status === 'flagged' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>{a.status}</span></td></tr>)}
      </tbody></table></div>}

    <button className="btn btn-outline w-full mt-8" onClick={() => setConfirm(true)}><IconLogout size={18} /> Sign out</button>
    <Modal open={confirm} title="Sign out?" onClose={() => setConfirm(false)} confirmLabel="Sign out" onConfirm={() => signOut()}>You can sign back in with Google at any time.</Modal>

    <Modal open={editing} title="Edit profile" onClose={() => setEditing(false)} confirmLabel="Save" onConfirm={async () => {
      try { await editProfile({ name, department: dep, year: yr }); notify('Profile updated.'); } catch { notify('Could not save profile.', 'err'); }
    }}>
      <div className="space-y-3 text-left"><div><label htmlFor="en">Name</label><input id="en" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label htmlFor="ed">Department</label><select id="ed" value={dep} onChange={(e) => setDep(e.target.value)}>{departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}</select></div>
        <div><label htmlFor="ey">Year</label><select id="ey" value={yr} onChange={(e) => setYr(e.target.value)}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></div></div>
    </Modal>
  </div>;
}
