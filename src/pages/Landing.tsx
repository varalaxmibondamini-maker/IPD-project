import { useApp } from '../context/AppContext';
import { config } from '../config/app';
import { IconCamera, IconCar, IconGift, IconLeaf } from '../components/Icons';

const benefits = [
  { icon: IconCamera, color: '#dcfce7', title: 'Scan & segregate', text: 'Not sure which bin? Scan an item and get a clear answer.' },
  { icon: IconCar, color: '#dbeafe', title: 'Carpool together', text: 'Find classmates heading your way and share the ride.' },
  { icon: IconGift, color: '#fef3c7', title: 'Earn campus perks', text: 'Verified green actions earn points you can redeem.' },
];

export default function Landing() {
  const { signIn, authError, configured } = useApp();
  return (
    <div className="min-h-screen">
      <header className="max-w-5xl mx-auto px-5 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2 font-extrabold text-xl" style={{ color: 'var(--primary)' }}><IconLeaf size={28} /> {config.appName}</div>
      </header>
      <main className="max-w-5xl mx-auto px-5 pt-10 md:pt-20 pb-20">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-flex items-center gap-2 text-sm font-semibold px-3 py-1 rounded-full" style={{ background: '#dcfce7', color: '#166534' }}>🌍 A greener campus, together</span>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight mt-5 mb-4">Small actions.<br /><span style={{ color: 'var(--primary)' }}>Honest impact.</span></h1>
            <p className="text-lg text-muted mb-7 max-w-md">{config.tagline}</p>
            <button className="btn btn-primary text-base px-7 py-3 shadow-md" onClick={() => signIn()}>Sign in with Google →</button>
            {authError && <p role="alert" className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 max-w-md">{authError}</p>}
            {!configured && <p className="mt-4 text-sm text-muted max-w-md">Demo preview: add your Firebase environment values to <code>.env.local</code> to enable sign-in.</p>}
            <p className="text-xs text-muted mt-4">All impact numbers are estimates, not measured emissions.</p>
          </div>
          <div className="grid gap-4">
            {benefits.map(({ icon: Icon, color, title, text }) => <div key={title} className="card flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: color }}><Icon size={24} style={{ color: '#166534' }} /></div>
              <div><h2 className="font-bold mb-0.5">{title}</h2><p className="text-sm text-muted">{text}</p></div>
            </div>)}
          </div>
        </div>
      </main>
    </div>
  );
}
