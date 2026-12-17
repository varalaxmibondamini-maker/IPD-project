import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { departments, years } from '../config/app';
import { useApp } from '../context/AppContext';
import { IconLeaf } from '../components/Icons';

export default function Onboarding() {
  const { profile, finishOnboarding, notify } = useApp();
  const navigate = useNavigate();
  const [department, setDepartment] = useState(profile?.department || '');
  const [year, setYear] = useState(profile?.year || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    if (!department || !year) { setError('Please choose both your department and year.'); return; }
    setSaving(true);
    try { await finishOnboarding(department, year); notify('Welcome to Campus!'); navigate('/app/home', { replace: true }); }
    catch { setError('Could not save your profile. Please try again.'); }
    finally { setSaving(false); }
  };
  return (
    <div className="min-h-screen flex items-center justify-center p-5">
      <div className="card w-full max-w-md fadeup">
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ background: '#dcfce7', color: '#166534' }}><IconLeaf size={30} /></div>
        <h1 className="text-2xl font-extrabold mb-1">Welcome, {profile?.name?.split(' ')[0] || 'student'}!</h1>
        <p className="text-sm text-muted mb-6">Two quick questions so we can put you on the right team in the department leaderboard. Your individual activity stays yours.</p>
        <div className="mb-4"><label htmlFor="dep">Your department</label><select id="dep" value={department} onChange={(e) => { setDepartment(e.target.value); setError(''); }}>
          <option value="">Choose a department…</option>{departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
        </select></div>
        <div className="mb-4"><label htmlFor="yr">Your year</label><select id="yr" value={year} onChange={(e) => { setYear(e.target.value); setError(''); }}>
          <option value="">Choose your year…</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select></div>
        {error && <p role="alert" className="text-sm text-red-700 mb-3">{error}</p>}
        <button className="btn btn-primary w-full" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Continue to Campus'}</button>
      </div>
    </div>
  );
}
