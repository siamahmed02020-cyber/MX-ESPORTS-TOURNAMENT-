import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { cn, handleFirestoreError, OperationType } from '../lib/utils';
import { Trophy, Calendar, Users, ArrowRight, Headset, BellRing } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { format } from 'date-fns';

import { TournamentSkeleton } from '../components/Skeletons';

interface Tournament {
  id: string;
  title: string;
  description: string;
  bannerUrl?: string;
  status: 'upcoming' | 'open' | 'ongoing' | 'completed';
  prizePool: string;
  firstPrize?: string;
  secondPrize?: string;
  thirdPrize?: string;
  fourthPrize?: string;
  fifthPrize?: string;
  sixthPrize?: string;
  seventhPrize?: string;
  eighthPrize?: string;
  ninthPrize?: string;
  tenthPrize?: string;
  maxTeams: number;
  registeredCount: number;
  startDate: any;
  maps?: string[];
  gameMode?: string;
}

export default function Dashboard() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [appSettings, setAppSettings] = useState<any>(null);

  useEffect(() => {
    const q = query(collection(db, 'tournaments'), orderBy('startDate', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as object) } as Tournament));
      setTournaments(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tournaments', auth);
    });

    const unsubSettings = onSnapshot(collection(db, 'settings'), (snap) => {
      if (!snap.empty) {
        setAppSettings(snap.docs[0].data());
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'settings', auth);
    });

    return () => { unsubscribe(); unsubSettings(); };
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
      {appSettings?.notice && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 overflow-hidden rounded-2xl bg-[#FF4E00]/10 border border-[#FF4E00]/20 p-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF4E00]/20 text-[#FF4E00]">
              <BellRing className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-[#FF4E00]">Important Notice</h4>
              <p className="text-sm font-medium text-white/90 whitespace-pre-wrap">{appSettings.notice}</p>
            </div>
          </div>
        </motion.div>
      )}

      <header className="relative mb-12 flex flex-col justify-between gap-6 overflow-hidden rounded-[2.5rem] border border-white/5 bg-[#111] p-8 md:flex-row md:items-end lg:p-12">
        <div className="absolute inset-0 z-0 opacity-20">
          <img 
            src="https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop" 
            alt="Gaming background" 
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-[#111]/40 to-transparent" />
        </div>
        
        <div className="relative z-10">
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm font-semibold uppercase tracking-[0.2em] text-[#FF4E00]"
          >
            Battle Royale E-Sports
          </motion.p>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-4xl font-black uppercase tracking-tighter sm:text-6xl lg:text-7xl"
          >
            MX ESPORTS<br />TOURNAMENT
          </motion.h1>
        </div>
        
        <motion.div
           initial={{ opacity: 0, scale: 0.9 }}
           animate={{ opacity: 1, scale: 1 }}
           className="relative z-10 flex"
        >
          {(() => {
            const contactUrl = appSettings?.messengerUsername 
              ? `https://m.me/${appSettings.messengerUsername}`
              : appSettings?.whatsappNumber 
                ? `https://wa.me/${appSettings.whatsappNumber.replace('+', '')}`
                : appSettings?.telegramUsername
                  ? `https://t.me/${appSettings.telegramUsername}`
                  : null;

            const contactColor = appSettings?.messengerUsername ? "#0084FF" : 
                               appSettings?.whatsappNumber ? "#25D366" : 
                               appSettings?.telegramUsername ? "#24A1DE" : "#FF4E00";

            if (contactUrl) {
              return (
                <a 
                  href={contactUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-2xl bg-[#111] border border-white/5 p-4 pr-6 transition-all hover:border-white/20 group"
                  style={{ borderColor: `${contactColor}20` } as any}
                >
                  <div 
                    className="rounded-xl p-3 transition-all group-hover:text-white"
                    style={{ backgroundColor: `${contactColor}10`, color: contactColor } as any}
                  >
                    <Headset className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: contactColor }}>Support Hub</p>
                    <p className="text-sm font-bold text-white/60">Contact Admin</p>
                  </div>
                </a>
              );
            }

            return (
              <Link 
                to="/profile" 
                className="flex items-center gap-3 rounded-2xl bg-[#111] border border-white/5 p-4 pr-6 transition-all hover:border-[#FF4E00]/50 group"
              >
                <div className="rounded-xl bg-[#FF4E00]/10 p-3 text-[#FF4E00] group-hover:bg-[#FF4E00] group-hover:text-white transition-all">
                  <Headset className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#FF4E00]">Support Hub</p>
                  <p className="text-sm font-bold text-white/60">Contact Admin</p>
                </div>
              </Link>
            );
          })()}
        </motion.div>
      </header>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <TournamentSkeleton key={i} />
          ))
        ) : tournaments.length === 0 ? (
          <div className="col-span-full py-20 text-center text-white/40">
            No tournaments found. Check back later!
          </div>
        ) : (
          tournaments.map((tournament, idx) => (
            <motion.div
              key={tournament.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              className="group relative overflow-hidden rounded-3xl bg-[#111] border border-white/5 p-6 transition-all hover:border-[#FF4E00]/50"
            >
              <div className="mb-4 flex items-start justify-between">
                <span className={cn(
                  "rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider",
                  tournament.status === 'open' ? "bg-green-500/10 text-green-500" :
                  tournament.status === 'ongoing' ? "bg-[#FF4E00]/10 text-[#FF4E00]" :
                  "bg-white/10 text-white/40"
                )}>
                  {tournament.status}
                </span>
                <span className="text-sm font-mono text-white/40">
                  {format(tournament.startDate.toDate(), 'dd MMM')}
                </span>
              </div>

              <h2 className="mb-2 text-2xl font-bold uppercase italic tracking-tight group-hover:text-[#FF4E00]">
                {tournament.title}
              </h2>
              
              <div className="mb-8 space-y-3">
                <div className="flex items-center justify-between text-sm text-white/60">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-[#FF4E00]" />
                    <span>{tournament.prizePool}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-blue-400" />
                    <span>{tournament.gameMode || 'Squad'} • {(tournament.maps && tournament.maps.length > 0) ? tournament.maps[0] : 'Bermuda'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-white/60">
                  <Users className="h-4 w-4" />
                  <span>{tournament.registeredCount || 0} / {tournament.maxTeams} Teams</span>
                </div>
              </div>

              <Link
                to={`/tournament/${tournament.id}`}
                className={cn(
                  "inline-flex w-full items-center justify-between rounded-xl p-4 font-bold transition-all",
                  tournament.status === 'open' 
                    ? "bg-[#FF4E00] text-white shadow-lg shadow-[#FF4E00]/20" 
                    : "bg-white/5 text-white/40 hover:bg-white/10 hover:text-white"
                )}
              >
                {tournament.status === 'open' ? 'Join Tournament Now' : 'View Details'}
                <ArrowRight className="h-5 w-5" />
              </Link>

              {/* Decorative elements */}
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#FF4E00]/5 blur-3xl group-hover:bg-[#FF4E00]/20" />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
