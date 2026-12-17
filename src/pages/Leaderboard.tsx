import { useEffect, useState } from 'react';
import { getLeaderboard } from '../lib/repository';
import { getFirebase, isFirebaseConfigured } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/Layout';
import { EmptyState, Segmented, Skeleton } from '../components/UI';
import { IconTrophy } from '../components/Icons';
import { departments } from '../config/app';
import type { UserDoc } from '../types';

export default function Leaderboard() {
  const { user } = useApp();
  const [tab, setTab] = useState('Students');
  const [users, setUsers] = useState<UserDoc[] | null>(null);
  useEffect(() => {
    if (!isFirebaseConfigured()) { setUsers([]); return; }
    getLeaderboard(getFirebase().db).then(setUsers).catch(() => setUsers([]));
  }, []);
  const me = users?.find((u) => u.id === user?.uid);
  const top = (users || []).slice(0, 10);
  const showMe = me && !top.some((u) => u.id === me.id);
  const deptStats = departments.map((d) => {
    const members = users?.filter((u) => u.department === d.name) || [];
    return { name: d.name, points: members.reduce((s, u) => s + (u.lifetimePoints || 0), 0), co2: members.reduce((s, u) => s + (u.lifetimeCO2 || 0), 0), count: members.length };
  }).filter((d) => d.count > 0 || d.name === (me?.department || '')).sort((a, b) => b.points - a.points);

  return <div>
    <h1 className="text-2xl md:text-3xl font-extrabold mb-1">Leaderboard</h1>
    <p className="text-sm text-muted mb-5">Ranked by lifetime points earned. Spending points never lowers your rank.</p>
    <Segmented tabs={['Students', 'Departments']} active={tab} onChange={setTab} />
    {users === null ? <Skeleton className="h-64" /> : tab === 'Students' ? (
      users.length === 0 ? <EmptyState icon={<IconTrophy size={30} />} title="No students yet" text="Leaderboards appear once students start earning points." /> :
      <div className="card p-3 md:p-5">
        <ol className="space-y-1">{top.map((u, i) => <Row key={u.id} u={u} i={i} me={u.id === user?.uid} />)}</ol>
        {showMe && <><div className="text-center text-muted text-xs my-2">···</div><ol><Row u={me!} i={(users?.findIndex((x) => x.id === me!.id) ?? 0)} me /></ol></>}
      </div>
    ) : (
      <div className="card overflow-x-auto">
        {deptStats.length === 0 ? <EmptyState icon={<IconTrophy size={30} />} title="No departments yet" text="Department rankings appear after onboarding." /> :
          <table className="w-full text-sm min-w-[520px]"><thead><tr className="text-left text-muted border-b" style={{ borderColor: 'var(--border)' }}><th className="py-3">#</th><th>Department</th><th>Students</th><th>Points</th><th>CO2 (est.)</th></tr></thead>
            <tbody>{deptStats.map((d, i) => <tr key={d.name} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}><td className="py-3"><span className={`medal medal-${i + 1 || 3}`} style={i > 2 ? { background: 'transparent', color: 'var(--muted)' } : undefined}>{i + 1}</span></td><td className="font-medium">{d.name}</td><td>{d.count}</td><td className="font-bold">{d.points}</td><td>{d.co2.toFixed(2)} kg</td></tr>)}</tbody></table>}
      </div>
    )}
  </div>;
}

function Row({ u, i, me }: { u: UserDoc; i: number; me: boolean }) {
  return <li className={`flex items-center gap-3 p-2 md:p-3 rounded-xl ${me ? 'ring-2' : ''}`} style={me ? { borderColor: 'var(--primary)', background: 'rgba(21,128,61,.06)' } : undefined}>
    <span className={`medal medal-${i + 1 || 3}`} style={i > 2 ? { background: 'transparent', color: 'var(--muted)' } : undefined}>{i + 1}</span>
    <Avatar name={u.name} url={u.photoURL} size={36} />
    <div className="flex-1 min-w-0"><div className="font-semibold truncate text-sm">{u.name} {me && <span className="text-xs" style={{ color: 'var(--primary)' }}>(you)</span>}</div><div className="text-xs text-muted truncate">{u.department || 'Student'}</div></div>
    <b className="text-sm">{u.lifetimePoints || 0} pts</b>
  </li>;
}
