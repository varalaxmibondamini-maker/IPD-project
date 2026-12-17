import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { flagAction, getRecentActions, getRedemptions, markUsed } from '../lib/repository';
import { getFirebase, isFirebaseConfigured } from '../lib/firebase';
import { EmptyState, Modal, Segmented, Skeleton, useToast } from '../components/UI';
import { IconFlag, IconSearch, IconShield } from '../components/Icons';
import type { ActionDoc, RedemptionDoc } from '../types';

export default function Admin() {
  const { user, notify } = useApp();
  const { toast } = useToast();
  const [tab, setTab] = useState('Submissions');
  const [actions, setActions] = useState<ActionDoc[] | null>(null);
  const [codes, setCodes] = useState<RedemptionDoc[] | null>(null);
  const [search, setSearch] = useState('');
  const [confirm, setConfirm] = useState<{ title: string; text: string; label: string; fn: () => Promise<void> } | null>(null);

  const load = async () => {
    if (!isFirebaseConfigured()) { setActions([]); setCodes([]); return; }
    try { setActions(await getRecentActions(getFirebase().db, 30)); } catch { setActions([]); }
    try { setCodes(await getRedemptions(getFirebase().db)); } catch { setCodes([]); }
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { if (tab === 'Reward codes') getRedemptions(getFirebase().db, search).then(setCodes).catch(() => setCodes([])); }, [search, tab]);

  const doFlag = async (id: string) => {
    try { await flagAction(getFirebase().db, id, user!.uid); notify('Action flagged and points reversed.'); load(); }
    catch { notify('Could not flag this action.', 'err'); }
  };
  const doUse = async (id: string) => {
    try { await markUsed(getFirebase().db, id); notify('Code marked as used.'); load(); }
    catch { notify('Could not update this code.', 'err'); }
  };
  const fmt = (v: unknown) => new Date((v as { toMillis?: () => number })?.toMillis?.() || (v as number) || Date.now()).toLocaleString();

  return <div>
    <div className="flex items-center gap-2 mb-1"><IconShield style={{ color: 'var(--primary)' }} /><h1 className="text-2xl md:text-3xl font-extrabold">Admin</h1></div>
    <p className="text-sm text-muted mb-5">Spot-check submissions and manage reward codes. Actions here affect campus totals.</p>
    <Segmented tabs={['Submissions', 'Reward codes']} active={tab} onChange={setTab} />

    {tab === 'Submissions' ? (actions === null ? <Skeleton className="h-80" /> : actions.length === 0 ? <EmptyState icon={<IconFlag size={30} />} title="No submissions" text="Recent actions will appear here for spot-checks." /> :
      <div className="card overflow-x-auto"><table className="w-full text-sm min-w-[680px]"><thead><tr className="text-left text-muted border-b" style={{ borderColor: 'var(--border)' }}><th className="py-2">Student</th><th>Action</th><th>Points</th><th>CO2</th><th>Time</th><th>Photo</th><th></th></tr></thead><tbody>
        {actions.map((a) => <tr key={a.id} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}><td className="py-3">{a.userName}</td><td className="capitalize">{a.actionType === 'waste_scan' ? `Scan · ${a.bin || '—'}` : 'Carpool'}</td><td className="font-semibold">{a.points}</td><td>{a.co2Saved} kg</td><td>{fmt(a.createdAt)}</td><td>{a.proofPhotoUrl ? <a className="font-semibold underline" style={{ color: 'var(--primary)' }} href={a.proofPhotoUrl} target="_blank" rel="noreferrer">View photo</a> : '—'}</td><td>{a.status === 'flagged' ? <span className="text-xs font-bold px-2 py-1 rounded bg-red-100 text-red-800">Flagged</span> : <button className="btn px-3 text-xs bg-red-600 text-white" onClick={() => setConfirm({ title: 'Flag this action?', text: 'This reverses its points and CO2 from the student and campus totals, once. It cannot be undone.', label: 'Flag', fn: () => doFlag(a.id) })}><IconFlag size={14} /> Flag</button>}</td></tr>)}
      </tbody></table></div>
    ) : <div>
      <div className="mb-4 relative"><label htmlFor="cs" className="sr-only">Search codes or student names</label><IconSearch size={18} className="absolute left-3 top-3 text-muted" /><input id="cs" placeholder="Search by code or student name" className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      {codes === null ? <Skeleton className="h-80" /> : codes.length === 0 ? <EmptyState icon={<IconSearch size={30} />} title="No codes found" text="Try a different search." /> :
        <div className="card overflow-x-auto"><table className="w-full text-sm min-w-[660px]"><thead><tr className="text-left text-muted border-b" style={{ borderColor: 'var(--border)' }}><th className="py-2">Code</th><th>Perk</th><th>Student</th><th>Cost</th><th>Time</th><th></th></tr></thead><tbody>
          {codes.map((r) => <tr key={r.id} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}><td className="py-3 font-mono font-bold">{r.code} {r.hidden && <span className="text-xs text-muted">(hidden by student)</span>}</td><td>{r.perkName}</td><td>{r.userName}</td><td>{r.pointsCost}</td><td>{fmt(r.createdAt)}</td><td>{r.status === 'used' ? <span className="text-xs font-bold px-2 py-1 rounded bg-gray-200 text-gray-700">Used</span> : <button className="btn btn-primary px-3 text-xs" onClick={() => setConfirm({ title: 'Mark as used?', text: 'This is irreversible. The student will see the code as used.', label: 'Mark as used', fn: () => doUse(r.id) })}>Mark as used</button>}</td></tr>)}
        </tbody></table></div>}
    </div>}
    {confirm && <Modal open title={confirm.title} onClose={() => setConfirm(null)} confirmLabel={confirm.label} danger onConfirm={() => { confirm.fn(); setConfirm(null); }}>{confirm.text}</Modal>}
    {toast && <span className="hidden">{toast.message}</span>}
  </div>;
}
