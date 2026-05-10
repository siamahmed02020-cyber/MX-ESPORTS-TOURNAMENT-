import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Trophy, Users, LayoutDashboard, User, ShieldCheck, Activity } from 'lucide-react';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { GamingLayout } from './components/GamingLayout';
import Dashboard from './pages/Dashboard';
import TournamentDetails from './pages/TournamentDetails';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import MatchHistory from './pages/MatchHistory';
import { Notifications } from './components/Notifications';
import { FloatingSupport } from './components/FloatingSupport';
import { cn } from './lib/utils';
import { motion } from 'motion/react';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function Navigation() {
  const { user, profile, isAdmin, login } = useAuth();
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Tournaments', icon: Trophy },
    { path: '/history', label: 'Match History', icon: LayoutDashboard },
    { path: '/profile', label: 'My Profile', icon: User },
  ];

  if (isAdmin) {
    navItems.push({ path: '/admin', label: 'Admin', icon: ShieldCheck });
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-[120] border-t border-white/10 bg-black/80 backdrop-blur-xl lg:left-0 lg:top-0 lg:bottom-0 lg:w-20 lg:border-r lg:border-t-0">
      <div className="flex h-16 items-center justify-around px-4 lg:h-full lg:flex-col lg:justify-start lg:gap-8 lg:py-8">
        <div className="hidden lg:mb-8 lg:block relative group">
          <Trophy className="h-8 w-8 text-[#FF4E00]" />
          <motion.div 
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute -inset-2 rounded-full bg-[#FF4E00]/20 blur-lg"
          />
        </div>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "group relative flex flex-col items-center gap-1 transition-colors hover:text-white",
                isActive ? "text-[#FF4E00]" : "text-white/40"
              )}
            >
              <item.icon className="h-6 w-6" />
              <span className="text-[10px] uppercase tracking-widest lg:hidden">{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute -top-2 h-1 w-full bg-[#FF4E00] lg:-left-4 lg:top-0 lg:h-full lg:w-1"
                />
              )}
            </Link>
          );
        })}
        <div className="flex items-center gap-4 lg:mt-auto lg:flex-col">
          {!user ? (
            <button
              onClick={login}
              className="flex items-center gap-2 rounded-full border border-white/20 bg-white/5 py-2 px-4 shadow-lg shadow-white/5 backdrop-blur-md hover:bg-white/10 lg:w-full lg:justify-center"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92v-2.31z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              <span className="text-[10px] uppercase font-black tracking-widest hidden sm:inline">Sign In</span>
            </button>
          ) : (
            <Link to="/profile">
              <img
                src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`}
                alt="Profile"
                className="h-8 w-8 rounded-full border border-white/20"
              />
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

function TopActions() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="fixed top-4 right-4 z-[130]">
      <Notifications />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <GamingLayout>
          <Navigation />
          <TopActions />
          <FloatingSupport />
          <div className="pb-20 lg:pl-20 lg:pb-0">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tournament/:id" element={<TournamentDetails />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/history" element={<MatchHistory />} />
            </Routes>
          </div>
        </GamingLayout>
      </Router>
    </AuthProvider>
  );
}
