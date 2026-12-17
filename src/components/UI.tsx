import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { IconCheck, IconInfo } from './Icons';

export function Toast({ message, tone, onClose }: { message: string; tone: 'ok' | 'err'; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3600); return () => clearTimeout(t); }, [onClose]);
  return createPortal(
    <div role="status" aria-live="polite" className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] max-w-[92vw] fadeup">
      <div className={`flex items-center gap-2 rounded-xl px-4 py-3 shadow-lg text-sm font-semibold ${tone === 'ok' ? 'bg-green-700 text-white' : 'bg-red-700 text-white'}`}>
        {tone === 'ok' ? <IconCheck size={18} /> : <IconInfo size={18} />}{message}
      </div>
    </div>, document.body);
}

export function Modal({ open, title, children, onClose, confirmLabel, onConfirm, danger }: {
  open: boolean; title: string; children: ReactNode; onClose: () => void; confirmLabel?: string; onConfirm?: () => void; danger?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/50" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="surface rounded-2xl p-6 w-full max-w-md shadow-xl fadeup outline-none">
        <h2 className="text-lg font-bold mb-2">{title}</h2>
        <div className="text-sm text-muted mb-5">{children}</div>
        <div className="flex gap-2 justify-end">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          {confirmLabel && <button className={`btn ${danger ? 'bg-red-600 text-white' : 'btn-primary'}`} onClick={() => { onConfirm?.(); onClose(); }}>{confirmLabel}</button>}
        </div>
      </div>
    </div>, document.body);
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return <div className="text-center py-10 px-4">
    <div className="w-16 h-16 rounded-2xl mx-auto mb-3 flex items-center justify-center" style={{ background: 'var(--border)', color: 'var(--primary)' }}>{icon}</div>
    <h3 className="font-bold mb-1">{title}</h3>
    <p className="text-sm text-muted max-w-xs mx-auto mb-4">{text}</p>
    {action}
  </div>;
}

export function CountUp({ value, decimals = 0, suffix = '' }: { value: number; decimals?: number; suffix?: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }
    let raf = 0; const start = performance.now(); const from = shown;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 700);
      setShown(from + (value - from) * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{shown.toFixed(decimals)}{suffix}</>;
}

export function Segmented({ tabs, active, onChange }: { tabs: string[]; active: string; onChange: (t: string) => void }) {
  return <div role="tablist" className="flex gap-1 border-b mb-5 overflow-x-auto" style={{ borderColor: 'var(--border)' }}>
    {tabs.map((t) => <button key={t} role="tab" aria-selected={active === t} onClick={() => onChange(t)}
      className={`px-4 py-3 text-sm font-semibold whitespace-nowrap min-h-11 ${active === t ? 'tab-active' : 'text-muted'}`}>{t}</button>)}
  </div>;
}

export function useToast() {
  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'err' } | null>(null);
  return { toast, setToast, notify: (message: string, tone: 'ok' | 'err' = 'ok') => setToast({ message, tone }) };
}
