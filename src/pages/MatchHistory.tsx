import React, { useEffect, useState } from 'react';
import { collectionGroup, query, onSnapshot, orderBy } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Zap, Trophy, Map as MapIcon, Clock, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn, handleFirestoreError, OperationType } from '../lib/utils';

interface Match {
  id: string;
  tournamentId: string;
  matchNumber: number;
  title: string;
  status: 'scheduled' | 'live' | 'finished';
  startTime: any;
  map: string;
  results?: {
    teamName: string;
    rank: number;
    kills: number;
    totalPoints: number;
  }[];
}

export default function MatchHistory() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'live' | 'finished'>('finished');

  useEffect(() => {
    // Using collectionGroup to find all matches across all tournaments
    const q = query(collectionGroup(db, 'matches'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setMatches(snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as object) } as Match)));
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'matches (collectionGroup)', auth);
    });
    return () => unsub();
  }, []);

  const filteredMatches = matches.filter(m => {
    if (activeFilter === 'all') return true;
    return m.status === activeFilter;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 lg:px-8">
      <header className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <motion.p 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#FF4E00]"
          >
            Archive & Results
          </motion.p>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 text-6xl font-black uppercase tracking-tighter"
          >
            Match History
          </motion.h1>
        </div>
        
        <div className="flex gap-2 rounded-2xl bg-white/5 p-1">
          {[
            { id: 'all', label: 'All Matches' },
            { id: 'live', label: 'Live' },
            { id: 'finished', label: 'History' }
          ].map((filter) => (
            <button
              key={filter.id}
              onClick={() => setActiveFilter(filter.id as any)}
              className={cn(
                "rounded-xl px-6 py-2 text-xs font-bold uppercase tracking-widest transition-all",
                activeFilter === filter.id ? "bg-[#FF4E00] text-white shadow-lg shadow-[#FF4E00]/20" : "text-white/40 hover:text-white"
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </header>

      <div className="space-y-6">
        <AnimatePresence mode="popLayout">
          {filteredMatches.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="py-20 text-center text-white/20"
            >
              No matches currently in this category.
            </motion.div>
          ) : (
            filteredMatches.map((match) => (
              <motion.div
                key={match.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="group relative overflow-hidden rounded-[2rem] bg-[#111] border border-white/5 transition-all hover:border-[#FF4E00]/30"
              >
                <div className="flex flex-col md:flex-row">
                  {/* Status Side */}
                  <div className={cn(
                    "flex flex-col items-center justify-center border-b border-white/5 p-8 md:w-48 md:border-b-0 md:border-r",
                    match.status === 'live' ? "bg-[#FF4E00]/5" : ""
                  )}>
                    {match.status === 'live' ? (
                      <div className="flex flex-col items-center gap-2">
                        <span className="relative flex h-3 w-3">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500"></span>
                        </span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4E00]">Live Now</span>
                      </div>
                    ) : (
                      <div className="text-center">
                        <Clock className="mx-auto mb-2 h-5 w-5 text-white/20" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">{match.status}</span>
                      </div>
                    )}
                    <div className="mt-4 text-center">
                      <div className="text-2xl font-black italic">M{match.matchNumber}</div>
                      <div className="text-[10px] uppercase text-white/40">{match.map || 'Bermuda'}</div>
                    </div>
                  </div>

                  {/* Content Side */}
                  <div className="flex-1 p-8">
                    <div className="mb-6 flex items-center justify-between">
                      <h3 className="text-xl font-bold uppercase tracking-tight">{match.title || `Match ${match.matchNumber}`}</h3>
                      <span className="text-xs font-mono text-white/40">
                        {match.startTime ? 
                          `${format(match.startTime.toDate(), 'HH:mm')} • ${format(match.startTime.toDate(), 'dd MMM')}` : 
                          (match.createdAt ? format(match.createdAt.toDate(), 'dd MMM') : 'Recently')}
                      </span>
                    </div>

                    {match.status === 'finished' && match.results ? (
                      <div className="space-y-2">
                        <div key="results-header" className="grid grid-cols-4 px-4 text-[10px] font-bold uppercase tracking-widest text-white/20">
                          <span className="col-span-2">Team</span>
                          <span className="text-center">Kills</span>
                          <span className="text-right">Points</span>
                        </div>
                        {match.results.sort((a,b) => (a.rank || 99) - (b.rank || 99)).slice(0, 3).map((res, i) => (
                          <div key={`${res.teamName}-${i}`} className="grid grid-cols-4 items-center rounded-xl bg-white/5 p-4 transition-colors hover:bg-white/10">
                            <div className="col-span-2 flex items-center gap-3">
                              <span className={cn(
                                "flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold",
                                i === 0 ? "bg-yellow-500 text-black" : 
                                i === 1 ? "bg-slate-300 text-black" : 
                                "bg-amber-700 text-white"
                              )}>
                                {res.rank}
                              </span>
                              <span className="font-bold uppercase tracking-tight">{res.teamName}</span>
                            </div>
                            <span className="text-center font-mono text-sm">{res.kills}</span>
                            <span className="text-right font-mono font-black text-[#FF4E00]">{res.points || res.totalPoints || 0}</span>
                          </div>
                        ))}
                        {match.results.length > 3 && (
                          <button className="flex w-full items-center justify-center gap-2 py-2 text-[10px] font-bold uppercase tracking-widest text-white/20 hover:text-[#FF4E00]">
                            View Full Standings <ChevronRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-white/10">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-white/20">
                          {match.status === 'live' ? 'Match currently in progress. Updates loading...' : 'Match has not started yet.'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
