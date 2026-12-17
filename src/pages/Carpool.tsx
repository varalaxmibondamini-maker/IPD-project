import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { localities, type Locality } from '../config/app';
import { constants } from '../config/constants';
import { carpoolSplit, haversineKm } from '../lib/logic';
import { confirmTrip, createRide, getAllRides, joinRide } from '../lib/repository';
import { getFirebase, isFirebaseConfigured } from '../lib/firebase';
import { EmptyState, Modal, Segmented, Skeleton, useToast } from '../components/UI';
import { IconCar, IconCheck, IconClock, IconUsers } from '../components/Icons';
import type { RideDoc } from '../types';

type Tab = 'Find a ride' | 'Post a ride' | 'My rides';
const loc = (id: string): Locality | undefined => localities.find((l) => l.id === id);
const fmt = (t: number) => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function Carpool() {
  const { user, profile, notify } = useApp();
  const { toast, setToast } = useToast();
  const [tab, setTab] = useState<Tab>('Find a ride');
  const [rides, setRides] = useState<RideDoc[] | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; label: string; fn: () => Promise<void> } | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured()) { setRides([]); return; }
    getAllRides(getFirebase().db).then(setRides).catch(() => setRides([]));
  }, [tab]);

  const post = async (data: { fromId: string; toId: string; departAt: number; seats: number; meetingPlace: string; vehicleNumber: string }) => {
    if (!user || !profile) return;
    const a = loc(data.fromId)!, b = loc(data.toId)!;
    const km = haversineKm(a.lat, a.lng, b.lat, b.lng);
    const split = carpoolSplit(km, 0);
    await createRide(getFirebase().db, {
      driverId: user.uid, driverName: profile.name,
      fromId: data.fromId, toId: data.toId,
      meetingPlace: data.meetingPlace, vehicleNumber: data.vehicleNumber,
      departAt: data.departAt, seatsTotal: data.seats, seatsLeft: data.seats,
      distanceKm: Math.round(km * 10) / 10,
      co2PerRider: Math.round(split.perRider * 1000) / 1000,
    });
    notify('Ride posted!'); setTab('Find a ride');
  };
  const join = async (id: string) => {
    if (!user || !profile) return;
    try { await joinRide(getFirebase().db, id, user.uid, profile.name); notify('You joined the ride!'); getAllRides(getFirebase().db).then(setRides); }
    catch (e) { notify(e instanceof Error ? e.message : 'Could not join ride.', 'err'); }
  };
  const doConfirm = async (id: string) => {
    try { await confirmTrip(getFirebase().db, id, user!.uid); notify('Trip confirmed.'); getAllRides(getFirebase().db).then(setRides); }
    catch (e) { notify(e instanceof Error ? e.message : 'Could not confirm trip.', 'err'); }
  };

  const myDrives = (rides || []).filter((r) => r.driverId === user?.uid);
  const myJoined = (rides || []).filter((r) => r.riders.some((x) => x.uid === user?.uid));

  return <div>
    <h1 className="text-2xl md:text-3xl font-extrabold mb-1">Carpool</h1>
    <p className="text-sm text-muted mb-5">Share rides and split the estimated CO2 saving. Distances and savings are estimates.</p>
    <Segmented tabs={['Find a ride', 'Post a ride', 'My rides']} active={tab} onChange={(t) => setTab(t as Tab)} />

    {tab === 'Find a ride' && <FindRide rides={rides} onJoin={(id) => setConfirm({ id, label: 'Join this ride? You will be asked to confirm after the trip.', fn: () => join(id) })} />}
    {tab === 'Post a ride' && <PostRide onSubmit={post} />}
    {tab === 'My rides' && (rides === null ? <Skeleton className="h-64" /> : myDrives.length === 0 && myJoined.length === 0 ? <EmptyState icon={<IconCar size={30} />} title="No rides yet" text="Post a ride or join one to see it here." /> :
      <div className="space-y-6">
        <RideGroup title="Rides I drive" rides={myDrives} uid={user?.uid || ''} onConfirm={(r) => setConfirm({ id: r.id, label: 'Confirm this trip? Points are awarded after both driver and riders confirm.', fn: () => doConfirm(r.id) })} />
        <RideGroup title="Rides I joined" rides={myJoined} uid={user?.uid || ''} onConfirm={(r) => setConfirm({ id: r.id, label: 'Confirm this trip? Points are awarded after both driver and riders confirm.', fn: () => doConfirm(r.id) })} />
      </div>)}

    {confirm && <Modal open title="Please confirm" onClose={() => setConfirm(null)} confirmLabel="Confirm" onConfirm={() => { confirm.fn(); setConfirm(null); }}>{confirm.label}</Modal>}
    {toast && <><span className="hidden">{toast.message}</span><button className="hidden" onClick={() => setToast(null)} /></>}
  </div>;
}

function FindRide({ rides, onJoin }: { rides: RideDoc[] | null; onJoin: (id: string) => void }) {
  const [from, setFrom] = useState(''), [to, setTo] = useState(''), [time, setTime] = useState('');
  if (rides === null) return <Skeleton className="h-64" />;
  const now = Date.now();
  const filtered = rides.filter((r) => r.status === 'open' && r.seatsLeft > 0 && r.departAt > now &&
    (!from || r.fromId === from) && (!to || r.toId === to) && (!time || r.departAt <= new Date(time).getTime() + 3 * 3600 * 1000 && r.departAt >= new Date(time).getTime() - 3 * 3600 * 1000));
  return <div>
    <div className="card mb-4 grid sm:grid-cols-3 gap-3">
      <div><label htmlFor="ff">From area</label><select id="ff" value={from} onChange={(e) => setFrom(e.target.value)}><option value="">Anywhere</option>{localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
      <div><label htmlFor="ft">To area</label><select id="ft" value={to} onChange={(e) => setTo(e.target.value)}><option value="">Anywhere</option>{localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
      <div><label htmlFor="fa">Departure near</label><input id="fa" type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} /></div>
    </div>
    {filtered.length === 0 ? <EmptyState icon={<IconCar size={30} />} title="No open rides" text="Try changing your filters, or post a ride yourself." /> :
      <div className="grid md:grid-cols-2 gap-4">{filtered.map((r) => <div key={r.id} className="card">
        <div className="flex items-center gap-2 mb-2"><span className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: '#dbeafe', color: '#1e40af' }}><IconCar size={18} /></span><div className="flex-1 min-w-0"><b className="text-sm truncate">{r.driverName}</b><div className="text-xs text-muted truncate">{loc(r.fromId)?.name} → {loc(r.toId)?.name}</div></div></div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted mb-3">
          <span className="flex items-center gap-1"><IconClock size={14} /> {fmt(r.departAt)}</span>
          <span className="flex items-center gap-1"><IconUsers size={14} /> {r.seatsLeft} seats left</span>
          {r.meetingPlace && <span>📍 {r.meetingPlace}</span>}
          {r.vehicleNumber && <span>🚗 {r.vehicleNumber}</span>}
        </div>
        <div className="flex items-center justify-between"><span className="text-sm font-semibold" style={{ color: 'var(--primary)' }}>~{(r.co2PerRider * constants.carpool.riderShare).toFixed(2)} kg CO2e saved/rider</span><button className="btn btn-primary px-4" onClick={() => onJoin(r.id)}>Join</button></div>
      </div>)}</div>}
  </div>;
}

function PostRide({ onSubmit }: { onSubmit: (d: { fromId: string; toId: string; departAt: number; seats: number; meetingPlace: string; vehicleNumber: string }) => Promise<void> }) {
  const [from, setFrom] = useState(''), [to, setTo] = useState(''), [date, setDate] = useState(''), [seats, setSeats] = useState(3);
  const [meetingPlace, setMeetingPlace] = useState(''), [vehicleNumber, setVehicleNumber] = useState('');
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (!from || !to || from === to) { setError('Choose two different areas.'); return; }
    const place = meetingPlace.trim();
    if (!place) { setError('Add a meeting place.'); return; }
    const vehicle = vehicleNumber.trim().toUpperCase();
    if (!vehicle) { setError('Add your vehicle number.'); return; }
    if (vehicle.length > 15) { setError('Vehicle number is too long.'); return; }
    const t = new Date(date).getTime();
    if (!date || !Number.isFinite(t) || t <= Date.now()) { setError('Choose a future departure time.'); return; }
    if (seats < 1 || seats > 6) { setError('Choose 1 to 6 seats.'); return; }
    setBusy(true);
    try { await onSubmit({ fromId: from, toId: to, departAt: t, seats, meetingPlace: place, vehicleNumber: vehicle }); }
    catch { setError('Could not post your ride. Please try again.'); }
    finally { setBusy(false); }
  };
  return <form className="card max-w-xl" onSubmit={submit}>
    <div className="grid sm:grid-cols-2 gap-4">
      <div><label htmlFor="pf">From</label><select id="pf" value={from} onChange={(e) => setFrom(e.target.value)} required><option value="">Choose area…</option>{localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
      <div><label htmlFor="pt">To</label><select id="pt" value={to} onChange={(e) => setTo(e.target.value)} required><option value="">Choose area…</option>{localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></div>
      <div className="sm:col-span-2"><label htmlFor="pm">Meeting place</label><input id="pm" type="text" maxLength={80} placeholder="e.g. Main gate, near the canteen" value={meetingPlace} onChange={(e) => setMeetingPlace(e.target.value)} required /></div>
      <div className="sm:col-span-2"><label htmlFor="pv">Vehicle number</label><input id="pv" type="text" maxLength={15} placeholder="e.g. TS09AB1234" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} required /></div>
      <div><label htmlFor="pd">Departure date & time</label><input id="pd" type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
      <div><label htmlFor="ps">Seats available</label><input id="ps" type="number" min={1} max={6} value={seats} onChange={(e) => setSeats(Number(e.target.value))} required /></div>
    </div>
    {error && <p role="alert" className="text-sm text-red-700 mt-3">{error}</p>}
    <button className="btn btn-primary w-full mt-5" disabled={busy}>{busy ? 'Posting…' : 'Post ride'}</button>
  </form>;
}

function RideGroup({ title, rides, uid, onConfirm }: { title: string; rides: RideDoc[]; uid: string; onConfirm: (r: RideDoc) => void }) {
  return <div><h2 className="font-bold text-lg mb-3">{title}</h2>
    {rides.length === 0 ? <p className="text-sm text-muted mb-4">Nothing here yet.</p> : <div className="grid md:grid-cols-2 gap-4">{rides.map((r) => {
      const done = r.status === 'completed';
      const isDriver = r.driverId === uid;
      const canConfirm = !r.confirmations[uid] && (isDriver || r.riders.some((x) => x.uid === uid));
      return <div key={r.id} className="card">
        <div className="flex justify-between gap-2"><b className="text-sm">{loc(r.fromId)?.name} → {loc(r.toId)?.name}</b><span className={`text-xs font-bold px-2 py-1 rounded ${done ? 'bg-gray-200 text-gray-700' : 'bg-green-100 text-green-800'}`}>{done ? 'completed' : 'open'}</span></div>
        <p className="text-xs text-muted mt-1">{fmt(r.departAt)} · {r.seatsLeft}/{r.seatsTotal} seats left · ~{r.co2PerRider.toFixed(2)} kg</p>
        {(r.meetingPlace || r.vehicleNumber) && <p className="text-xs text-muted mt-1">{r.meetingPlace ? `📍 ${r.meetingPlace}` : ''}{r.meetingPlace && r.vehicleNumber ? ' · ' : ''}{r.vehicleNumber ? `🚗 ${r.vehicleNumber}` : ''}</p>}
        <p className="text-xs mt-2">Confirmed: {Object.keys(r.confirmations).length ? Object.keys(r.confirmations).map((id) => id === uid ? 'you' : id === r.driverId ? r.driverName : r.riders.find((x) => x.uid === id)?.name || 'rider').join(', ') : 'nobody yet'}</p>
        {isDriver && <p className="text-xs mt-1">Riders: {r.riders.map((x) => x.name).join(', ') || 'none yet'}</p>}
        {canConfirm && r.departAt < Date.now() && <button className="btn btn-primary mt-3 px-4" onClick={() => onConfirm(r)}><IconCheck size={16} /> Confirm trip</button>}
        {r.confirmations[uid] && <p className="text-xs font-semibold mt-3" style={{ color: 'var(--primary)' }}>✓ You confirmed</p>}
      </div>;
    })}</div>}
  </div>;
}
