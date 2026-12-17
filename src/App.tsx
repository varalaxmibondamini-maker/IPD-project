import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Onboarding from './pages/Onboarding';
import Home from './pages/Home';
import Scan from './pages/Scan';
import Carpool from './pages/Carpool';
import Rewards from './pages/Rewards';
import Leaderboard from './pages/Leaderboard';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import { Skeleton } from './components/UI';

function Guard({ children, admin }: { children: ReactNode; admin?: boolean }) {
  const { user, profile, loading, isAdmin } = useApp();
  const location = useLocation();
  if (loading) return <div className="max-w-5xl mx-auto p-6 space-y-4"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-48 w-full" /><Skeleton className="h-32 w-full" /></div>;
  if (!user) return <Navigate to="/" replace state={{ from: location }} />;
  if (!profile?.onboarded && location.pathname !== '/app/onboarding') return <Navigate to="/app/onboarding" replace />;
  if (profile?.onboarded && location.pathname === '/app/onboarding') return <Navigate to="/app/home" replace />;
  if (admin && !isAdmin) return <Navigate to="/app/home" replace />;
  return <>{children}</>;
}

function Root() {
  const { user } = useApp();
  return <Routes>
    <Route path="/" element={user ? <Navigate to="/app/home" replace /> : <Landing />} />
    <Route path="/app/onboarding" element={<Guard><Onboarding /></Guard>} />
    <Route element={<Guard><Layout /></Guard>}>
      <Route path="/app/home" element={<Home />} />
      <Route path="/app/scan/*" element={<Scan />} />
      <Route path="/app/carpool" element={<Carpool />} />
      <Route path="/app/rewards" element={<Rewards />} />
      <Route path="/app/leaderboard" element={<Leaderboard />} />
      <Route path="/app/profile" element={<Profile />} />
      <Route path="/app/admin" element={<Guard admin><Admin /></Guard>} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}

export default function App() {
  return <BrowserRouter><AppProvider><Root /></AppProvider></BrowserRouter>;
}
