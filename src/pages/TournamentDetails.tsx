import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, addDoc, updateDoc, serverTimestamp, query, where, onSnapshot, orderBy, runTransaction, increment, deleteDoc } from 'firebase/firestore';
import { db, auth, storage } from '../lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useAuth } from '../components/AuthProvider';
import { Trophy, Calendar, Users, Shield, Info, ArrowLeft, Send, X, Zap, PlayCircle, Image as ImageIcon } from 'lucide-react';
import { cn, handleFirestoreError, OperationType } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { createAdminNotification } from '../lib/notifications';

import { TournamentDetailsSkeleton } from '../components/Skeletons';

interface Tournament {
  id: string;
  title: string;
  description: string;
  status: string;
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
  streamUrl?: string;
  entryFee?: number;
  maxTeams: number;
  registeredCount: number;
  startDate: any;
  rules: string;
  highlightNotice?: string;
  maps?: string[];
  gameMode?: string;
}

export default function TournamentDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAdmin, profile } = useAuth();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState(''); // comma separated
  const [isRegistered, setIsRegistered] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const [isRejected, setIsRejected] = useState(false);
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [approvedTeams, setApprovedTeams] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'info' | 'teams' | 'results'>('info')
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  const handleDeleteMatch = async (matchId: string) => {
    if (!window.confirm("Are you sure you want to delete this match?")) return;
    try {
      await deleteDoc(doc(db, 'tournaments', id!, 'matches', matchId));
      alert("Match deleted successfully!");
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tournaments/${id}/matches/${matchId}`, auth);
    }
  };

  const handleDeleteAllMatches = async () => {
    if (!id || matches.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete ALL ${matches.length} matches for this tournament? This action cannot be undone.`)) return;
    setDeletingAll(true);
    try {
      const deletePromises = matches.map(match => deleteDoc(doc(db, 'tournaments', id, 'matches', match.id)));
      await Promise.all(deletePromises);
      alert("All matches deleted successfully!");
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tournaments/${id}/matches`, auth);
    } finally {
      setDeletingAll(false);
    }
  };

  useEffect(() => {
    if (!id) return;
    const unsub = onSnapshot(doc(db, 'tournaments', id), (docSnap) => {
      if (docSnap.exists()) {
        setTournament({ id: docSnap.id, ...(docSnap.data() as object) } as Tournament);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `tournaments/${id}`, auth);
    });

    // Fetch approved teams
    const teamsQuery = query(
      collection(db, 'tournaments', id, 'registrations'),
      where('status', '==', 'approved')
    );
    const unsubTeams = onSnapshot(teamsQuery, (snap) => {
      setApprovedTeams(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `tournaments/${id}/registrations`, auth);
    });

    // Fetch tournament notices
    const noticesQuery = query(
      collection(db, 'tournaments', id, 'notices'),
      orderBy('createdAt', 'desc')
    );
    const unsubNotices = onSnapshot(noticesQuery, (snap) => {
      setNotices(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `tournaments/${id}/notices`, auth);
    });

    // Fetch matches
    const matchesQuery = query(
      collection(db, 'tournaments', id, 'matches'),
      orderBy('createdAt', 'desc')
    );
    const unsubMatches = onSnapshot(matchesQuery, (snap) => {
      const matchesData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      console.log('Matches data:', matchesData);
      setMatches(matchesData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `tournaments/${id}/matches`, auth);
    });

    if (user) {
      const q = query(
        collection(db, 'tournaments', id, 'registrations'),
        where('captainUid', '==', user.uid)
      );
      const unsubReg = onSnapshot(q, (snap) => {
        setIsRegistered(!snap.empty);
        if (!snap.empty) {
          const regData = snap.docs[0].data();
          setRegistrationId(snap.docs[0].id);
          setIsApproved(regData.status === 'approved');
          setIsRejected(regData.status === 'rejected');
          setRejectionReason(regData.rejectionReason || null);
        } else {
          setRegistrationId(null);
          setIsApproved(false);
          setIsRejected(false);
          setRejectionReason(null);
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, `tournaments/${id}/registrations`, auth);
      });
      return () => { unsub(); unsubTeams(); unsubNotices(); unsubMatches(); unsubReg(); };
    }

    return () => { unsub(); unsubTeams(); unsubNotices(); unsubMatches(); };
  }, [id, user]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id || !tournament) return;
    
    if (!profile?.gameId || !profile?.gameName) {
      alert("Please update your Free Fire Game ID and Game Name in profile first!");
      navigate('/profile');
      return;
    }

    setRegistering(true);
    try {
      const entryFee = tournament.entryFee || 0;
      
      if (entryFee > 0) {
        if ((profile.balance || 0) < entryFee) {
          alert(`Insufficient balance. You need ৳${entryFee} to join. Please deposit funds in your profile.`);
          setRegistering(false);
          return;
        }

        // Use runTransaction to deduct money, create registration, and increment registeredCount
        await runTransaction(db, async (transaction) => {
          const userRef = doc(db, 'users', user.uid);
          const userSnap = await transaction.get(userRef);
          if (!userSnap.exists()) throw new Error("User not found");
          
          if ((userSnap.data().balance || 0) < entryFee) {
            throw new Error("Insufficient balance");
          }

          // Deduct from wallet
          transaction.update(userRef, {
            balance: increment(-entryFee)
          });

          // Create registration doc
          const regRef = doc(collection(db, `tournaments/${id}/registrations`));
          transaction.set(regRef, {
            tournamentId: id,
            teamName,
            captainUid: user.uid,
            members: members.split(',').map(m => m.trim()),
            status: 'approved',
            registeredAt: serverTimestamp(),
          });

          // Increment tournament registration count
          const tourRef = doc(db, 'tournaments', id);
          transaction.update(tourRef, {
            registeredCount: increment(1)
          });
          
          // Log transaction for the match fee
          const txRef = doc(collection(db, 'transactions'));
          transaction.set(txRef, {
            userId: user.uid,
            amount: entryFee,
            type: 'match_fee',
            status: 'completed',
            adminNote: `Auto joined tournament ${tournament.title}`,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        });
        
        await createAdminNotification({
          title: "New Registration",
          message: `${profile?.gameName || user.displayName || 'Player'} registered for ${tournament.title}`,
          type: 'registration',
          link: '/admin'
        });

        alert(`Successfully joined! ৳${entryFee} was deducted from your wallet.`);
      } else {
        // Free tournament, wait for approval
        const path = `tournaments/${id}/registrations`;
        await addDoc(collection(db, path), {
          tournamentId: id,
          teamName,
          captainUid: user.uid,
          members: members.split(',').map(m => m.trim()),
          status: 'pending',
          registeredAt: serverTimestamp(),
        });
        alert("Registration submitted successfully! Wait for admin approval.");
      }

      setTeamName('');
      setMembers('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `tournaments/${id}/registrations`, auth);
    } finally {
      setRegistering(false);
    }
  };

  const handleTryAgain = async () => {
    if (!id || !registrationId) return;
    try {
      await deleteDoc(doc(db, 'tournaments', id, 'registrations', registrationId));
      setTeamName('');
      setMembers('');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tournaments/${id}/registrations/${registrationId}`, auth);
    }
  };

  if (loading) return <TournamentDetailsSkeleton />;
  if (!tournament) return <div className="p-20 text-center">Tournament not found</div>;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="mx-auto max-w-4xl px-4 py-12"
    >
      <button 
        onClick={() => navigate('/')}
        className="mb-8 flex items-center gap-2 text-white/40 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </button>

      <div className="relative overflow-hidden rounded-[3rem] bg-[#111] border border-white/5">
        <header className="relative min-h-[400px] flex flex-col justify-end p-8 lg:p-16">
          <div className="absolute inset-0 z-0">
            <img 
              src="https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=2071&auto=format&fit=crop" 
              alt="Tournament Banner" 
              className="h-full w-full object-cover opacity-40"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-[#111]/40 to-transparent" />
          </div>

          <div className="relative z-10">
            <div className="mb-6 flex items-center gap-4">
              <span className="rounded-full bg-[#FF4E00] px-6 py-1.5 text-xs font-black uppercase tracking-widest text-white shadow-xl shadow-[#FF4E00]/40">
                {tournament.status}
              </span>
              {tournament.streamUrl && (
                <a 
                  href={tournament.streamUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-1.5 text-red-500 hover:bg-red-500 hover:text-white transition-all backdrop-blur-md"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span className="text-[10px] font-black uppercase tracking-[0.3em]">
                    Watch Live
                  </span>
                </a>
              )}
            </div>
            <h1 className="text-4xl font-black uppercase italic tracking-tighter sm:text-6xl lg:text-7xl drop-shadow-2xl">
              {tournament.title}
            </h1>
            {tournament.highlightNotice && (
                <div className="mt-8 rounded-2xl bg-yellow-500/10 border border-yellow-500/30 p-4 text-yellow-500 flex items-center gap-3">
                    <Info className="h-5 w-5" />
                    <span className="font-bold">{tournament.highlightNotice}</span>
                </div>
            )}
            {notices.length > 0 && (
                <div className="mt-4 space-y-2">
                    {notices.map(notice => (
                        <div key={notice.id} className="rounded-xl bg-[#FF4E00]/5 border border-[#FF4E00]/20 p-4 text-white/80 text-sm flex items-start gap-3">
                            <Zap className="h-5 w-5 text-[#FF4E00] flex-shrink-0" />
                            <div>{notice.message}</div>
                        </div>
                    ))}
                </div>
            )}
          </div>
        </header>

        <div className="p-8 lg:p-16">
          <div className="mb-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col gap-2">
            <span className="text-[10px] uppercase tracking-widest text-white/40">Prize Pool</span>
            <div className="flex items-center gap-3 text-2xl font-bold">
              <Trophy className="h-6 w-6 text-[#FF4E00]" />
              {tournament.prizePool}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[10px] uppercase tracking-widest text-white/40">Entry Fee</span>
            <div className="flex items-center gap-3 text-2xl font-bold">
              <span className="text-[#FF4E00]">৳</span>
              {tournament.entryFee && tournament.entryFee > 0 ? tournament.entryFee : 'Free'}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[10px] uppercase tracking-widest text-white/40">Registered</span>
            <div className="flex items-center gap-3 text-2xl font-bold">
              <Users className="h-6 w-6 text-blue-400" />
              {tournament.registeredCount || 0} / {tournament.maxTeams}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[10px] uppercase tracking-widest text-white/40">Date & Time</span>
            <div className="flex items-center gap-3 text-lg font-bold leading-none">
              <Calendar className="h-5 w-5 text-blue-400" />
              {tournament.startDate ? format(tournament.startDate.toDate(), 'PPP p') : 'TBD'}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[10px] uppercase tracking-widest text-white/40">Maps</span>
            <div className="flex items-center gap-3 text-lg font-bold leading-none">
              <Shield className="h-5 w-5 text-[#FF4E00]" />
              {(tournament.maps && tournament.maps.length > 0) ? tournament.maps[0] : 'Bermuda'}
            </div>
            {tournament.maps && tournament.maps.slice(1).map((map, i) => (
              <div key={`map-${map}-${i}`} className="flex items-center gap-3 text-lg font-bold leading-none text-white/70">
                <span className="w-5" />
                {map}
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[10px] uppercase tracking-widest text-white/40">Format</span>
            <div className="flex items-center gap-3 text-2xl font-bold">
              <Shield className="h-6 w-6 text-green-400" />
              {tournament.gameMode || 'Squad'} 
              <span className="text-sm text-white/40 font-normal">
                {tournament.gameMode === 'Squad' ? '(4v4)' : tournament.gameMode === 'Duo' ? '(2v2)' : tournament.gameMode === 'Solo' ? '(1v1)' : '(4v4)'}
              </span>
            </div>
          </div>
        </div>

        <div className="mb-12 flex gap-8 border-b border-white/5 overflow-x-auto scrollbar-hide">
          {['info', 'teams', 'results'].map((tab) => (
            <button 
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={cn(
                "relative pb-4 text-sm font-bold uppercase tracking-widest transition-colors",
                activeTab === tab ? "text-white" : "text-white/40 hover:text-white"
              )}
            >
              {tab === 'info' ? 'Tournament Info' : tab === 'teams' ? `Participants (${approvedTeams.length})` : `Matches & Results (${matches.length})`}
              {activeTab === tab && (
                <motion.div 
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF4E00]"
                />
              )}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'info' ? (
          <>
            <section className="mb-12 space-y-4">
              <h3 className="flex items-center gap-2 text-xl font-bold">
                <Info className="h-5 w-5 text-[#FF4E00]" />
                Tournament Details
              </h3>
              <p className="text-white/60 leading-relaxed font-serif text-lg">
                {tournament.description}
              </p>

              {(tournament.firstPrize || tournament.secondPrize || tournament.thirdPrize || tournament.fourthPrize || tournament.fifthPrize || tournament.sixthPrize || tournament.seventhPrize || tournament.eighthPrize || tournament.ninthPrize || tournament.tenthPrize) && (
                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                  {tournament.firstPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-yellow-500/20 to-yellow-500/5 p-6 border border-yellow-500/20">
                      <span className="text-[10px] uppercase tracking-widest text-yellow-500">1st Prize</span>
                      <div className="text-2xl font-bold text-yellow-500">{tournament.firstPrize}</div>
                    </div>
                  )}
                  {tournament.secondPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-slate-400/20 to-slate-400/5 p-6 border border-slate-400/20">
                      <span className="text-[10px] uppercase tracking-widest text-slate-400">2nd Prize</span>
                      <div className="text-2xl font-bold text-slate-400">{tournament.secondPrize}</div>
                    </div>
                  )}
                  {tournament.thirdPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-[#CD7F32]/20 to-[#CD7F32]/5 p-6 border border-[#CD7F32]/20">
                      <span className="text-[10px] uppercase tracking-widest text-[#CD7F32]">3rd Prize</span>
                      <div className="text-2xl font-bold text-[#CD7F32]">{tournament.thirdPrize}</div>
                    </div>
                  )}
                  {tournament.fourthPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-indigo-500/5 p-6 border border-indigo-500/20">
                      <span className="text-[10px] uppercase tracking-widest text-indigo-500">4th Prize</span>
                      <div className="text-2xl font-bold text-indigo-500">{tournament.fourthPrize}</div>
                    </div>
                  )}
                  {tournament.fifthPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-purple-500/20 to-purple-500/5 p-6 border border-purple-500/20">
                      <span className="text-[10px] uppercase tracking-widest text-purple-500">5th Prize</span>
                      <div className="text-2xl font-bold text-purple-500">{tournament.fifthPrize}</div>
                    </div>
                  )}
                  {tournament.sixthPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-pink-500/20 to-pink-500/5 p-6 border border-pink-500/20">
                      <span className="text-[10px] uppercase tracking-widest text-pink-500">6th Prize</span>
                      <div className="text-2xl font-bold text-pink-500">{tournament.sixthPrize}</div>
                    </div>
                  )}
                  {tournament.seventhPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-teal-500/20 to-teal-500/5 p-6 border border-teal-500/20">
                      <span className="text-[10px] uppercase tracking-widest text-teal-500">7th Prize</span>
                      <div className="text-2xl font-bold text-teal-500">{tournament.seventhPrize}</div>
                    </div>
                  )}
                  {tournament.eighthPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-orange-500/20 to-orange-500/5 p-6 border border-orange-500/20">
                      <span className="text-[10px] uppercase tracking-widest text-orange-500">8th Prize</span>
                      <div className="text-2xl font-bold text-orange-500">{tournament.eighthPrize}</div>
                    </div>
                  )}
                  {tournament.ninthPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 p-6 border border-emerald-500/20">
                      <span className="text-[10px] uppercase tracking-widest text-emerald-500">9th Prize</span>
                      <div className="text-2xl font-bold text-emerald-500">{tournament.ninthPrize}</div>
                    </div>
                  )}
                  {tournament.tenthPrize && (
                    <div className="flex flex-col gap-2 rounded-2xl bg-gradient-to-br from-rose-500/20 to-rose-500/5 p-6 border border-rose-500/20">
                      <span className="text-[10px] uppercase tracking-widest text-rose-500">10th Prize</span>
                      <div className="text-2xl font-bold text-rose-500">{tournament.tenthPrize}</div>
                    </div>
                  )}
                </div>
              )}

              <div 
                onClick={() => setShowRulesModal(true)}
                className="group relative cursor-pointer overflow-hidden rounded-2xl bg-white/5 p-6 transition-all hover:bg-white/10"
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold uppercase">Rules & Regulations</h4>
                  <span className="text-[10px] uppercase tracking-widest text-[#FF4E00] opacity-0 transition-opacity group-hover:opacity-100">Click to expand</span>
                </div>
                <pre className="line-clamp-3 whitespace-pre-wrap font-sans text-sm text-white/40 leading-relaxed">
                  {tournament.rules || "Standard eSports rules apply. Cheating is strictly prohibited."}
                </pre>
              </div>
            </section>

            {/* Rules Modal */}
            {showRulesModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowRulesModal(false)}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm"
                />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="relative w-full max-w-2xl overflow-hidden rounded-[2rem] border border-white/10 bg-[#111] shadow-2xl"
                >
                  <div className="flex items-center justify-between border-b border-white/5 p-6">
                    <h3 className="text-xl font-bold uppercase tracking-tighter">Rules & Regulations</h3>
                    <button 
                      onClick={() => setShowRulesModal(false)}
                      className="rounded-full bg-white/5 p-2 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="max-h-[60vh] overflow-y-auto p-8 scrollbar-hide">
                    <pre className="whitespace-pre-wrap font-sans text-base text-white/60 leading-relaxed">
                      {tournament.rules || "Standard eSports rules apply. Cheating is strictly prohibited."}
                    </pre>
                  </div>
                  <div className="border-t border-white/5 p-6">
                    <button 
                      onClick={() => setShowRulesModal(false)}
                      className="w-full rounded-xl bg-white/5 py-4 font-bold uppercase tracking-widest transition-colors hover:bg-white/10"
                    >
                      Close Details
                    </button>
                  </div>
                </motion.div>
              </div>
            )}

            {tournament.status === 'open' && !isRegistered && (
              <section className="rounded-3xl bg-[#FF4E00] p-8 text-black">
                <h3 className="mb-6 text-2xl font-black uppercase italic">Register Your Team</h3>
                
                {(!profile?.gameId || !profile?.gameName) ? (
                  <div className="rounded-2xl bg-black/10 border border-black/10 p-6">
                    <p className="font-bold text-center mb-4">
                      ⚠️ Complete Your Profile to Register
                    </p>
                    <p className="text-sm text-center mb-6 opacity-70">
                      You must provide your Free Fire UID and Game Name in your profile before joining tournaments.
                    </p>
                    <button
                      onClick={() => navigate('/profile')}
                      className="w-full rounded-xl bg-black py-4 font-black uppercase tracking-widest text-[#FF4E00]"
                    >
                      Go to Profile
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <input
                        type="text"
                        required
                        placeholder="Team Name"
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        className="w-full rounded-xl bg-black/10 border border-black/10 px-4 py-3 placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-black/20"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Member Game Names (comma separated)"
                        value={members}
                        onChange={(e) => setMembers(e.target.value)}
                        className="w-full rounded-xl bg-black/10 border border-black/10 px-4 py-3 placeholder:text-black/40 focus:outline-none focus:ring-2 focus:ring-black/20"
                      />
                    </div>
                    <button
                      disabled={registering}
                      type="submit"
                      className="flex w-full items-center justify-center gap-3 rounded-xl bg-black py-4 font-black uppercase tracking-widest text-[#FF4E00] transition-transform active:scale-95 disabled:opacity-50"
                    >
                      {registering ? "Submitting..." : (
                        <>
                          Confirm Registration
                          <Send className="h-5 w-5" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </section>
            )}

            {tournament.status !== 'open' && !isRegistered && (
              <div className="rounded-3xl bg-white/5 border border-dashed border-white/10 p-12 text-center">
                <Info className="mx-auto mb-4 h-12 w-12 text-white/20" />
                <h3 className="text-xl font-bold uppercase text-white/40 mb-2">Registration Closed</h3>
                <p className="text-sm text-white/20 max-w-xs mx-auto">
                  This tournament is currently {tournament.status}. Admins will open registrations soon.
                </p>
              </div>
            )}

            {isRegistered && (
              <div className={cn(
                "rounded-3xl border p-8 text-center relative overflow-hidden",
                isApproved ? "bg-green-500/10 border-green-500/20 text-green-500" : 
                isRejected ? "bg-red-500/10 border-red-500/20 text-red-500" :
                "bg-yellow-500/5 border-yellow-500/10 text-yellow-500"
              )}>
                {isApproved && (
                  <div className="absolute -right-4 -top-4 font-black uppercase text-green-500/10 text-6xl tracking-tighter select-none">
                    APPROVED
                  </div>
                )}
                {isRejected && (
                  <div className="absolute -right-4 -top-4 font-black uppercase text-red-500/10 text-6xl tracking-tighter select-none">
                    REJECTED
                  </div>
                )}
                <h3 className="text-xl font-bold uppercase mb-2">
                  {isApproved ? "Registration Approved" : isRejected ? "Registration Rejected" : "Registration Pending"}
                </h3>
                <p className="text-sm opacity-80 mb-6">
                  {isApproved 
                    ? "Your team is approved for this tournament!" 
                    : isRejected
                    ? `Your registration was rejected by the admin.${rejectionReason ? ` Reason: ${rejectionReason}` : ' You can try submitting again.'}`
                    : "Your team has successfully registered. Wait for admin approval."}
                </p>

                {isRejected && (
                  <button
                    onClick={handleTryAgain}
                    className="rounded-xl bg-red-500 px-8 py-3 text-sm font-bold uppercase tracking-widest text-white transition-transform active:scale-95"
                  >
                    Try Again
                  </button>
                )}

                {isApproved && (
                  <div className="bg-white/5 rounded-2xl p-6 border border-white/5 text-left mt-6">
                    <div className="flex items-center gap-2 mb-4">
                      <Zap className="h-4 w-4 text-[#FF4E00] animate-pulse" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4E00]">Live Match Access</span>
                    </div>
                    {matches.length > 0 && matches.some(m => m.roomId || m.password) ? (
                      <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-1">
                            <p className="text-[10px] uppercase text-white/20">Room ID</p>
                            <p className="text-lg font-mono font-black text-white">{matches.find(m => m.roomId || m.password)?.roomId || '---'}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] uppercase text-white/20">Password</p>
                            <p className="text-lg font-mono font-black text-[#FF4E00]">{matches.find(m => m.roomId || m.password)?.password || '---'}</p>
                          </div>
                      </div>
                    ) : (
                      <p className="text-sm text-white/40 italic">Room ID and Password will appear here when posted by an admin.</p>
                    )}
                    <button 
                      onClick={() => setActiveTab('results')}
                      className="mt-6 w-full py-2 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all"
                    >
                      View All Match Details
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : activeTab === 'teams' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {approvedTeams.length === 0 ? (
              <div className="col-span-full py-20 text-center text-white/20 italic">
                No teams have been approved yet.
              </div>
            ) : (
              approvedTeams.map((team, idx) => (
                <motion.div 
                  key={team.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="flex items-center gap-4 rounded-2xl bg-white/5 p-4 border border-white/5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF4E00] text-lg font-black italic">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className="font-bold uppercase tracking-tight">{team.teamName}</h4>
                    <p className="text-[10px] text-white/40 leading-none mt-1">
                      {team.members.length} Members
                    </p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {matches.length === 0 ? (
              <div className="py-20 text-center text-white/20 italic">
                No match results recorded for this tournament.
              </div>
            ) : (
              <>
              {isAdmin && (
                <button
                  disabled={deletingAll}
                  onClick={handleDeleteAllMatches}
                  className="mb-4 rounded-lg bg-red-500/20 px-4 py-2 font-bold text-red-500 hover:bg-red-500 hover:text-white"
                >
                  {deletingAll ? 'Deleting...' : 'Delete All Matches'}
                </button>
              )}
              {matches.map((match, mIdx) => (
                <div key={match.id} className="overflow-hidden rounded-3xl border border-white/10 bg-white/5">
                  <div className="flex items-center justify-between bg-white/5 px-6 py-4">
                    <h4 className="text-sm font-black uppercase tracking-widest text-[#FF4E00]">{match.title}</h4>
                    <div className="flex items-center gap-4">
                      {(isApproved || isAdmin) && (match.roomId || match.password || isAdmin) && (
                        <div className="flex gap-3">
                          {isAdmin ? (
                              <div className="flex flex-col gap-2 p-2 bg-white/5 rounded-lg">
                                  <input 
                                    className="text-[10px] font-bold text-[#FF4E00] bg-transparent border-b border-[#FF4E00] outline-none"
                                    value={match.roomId || ''}
                                    onChange={async (e) => {
                                        await updateDoc(doc(db, 'tournaments', id!, 'matches', match.id), { roomId: e.target.value });
                                    }}
                                    placeholder="Room ID"
                                  />
                                  <input 
                                    className="text-[10px] font-bold text-white/60 bg-transparent border-b border-white/20 outline-none"
                                    value={match.password || ''}
                                    onChange={async (e) => {
                                        await updateDoc(doc(db, 'tournaments', id!, 'matches', match.id), { password: e.target.value });
                                    }}
                                    placeholder="Password"
                                  />
                              </div>
                          ) : (
                              <>
                              {match.roomId && (
                                <div className="rounded bg-[#FF4E00]/10 px-2 py-1 text-[10px] font-bold text-[#FF4E00]">
                                  ID: {match.roomId}
                                </div>
                              )}
                              {match.password && (
                                <div className="rounded bg-white/10 px-2 py-1 text-[10px] font-bold text-white/60">
                                  PASS: {match.password}
                                </div>
                              )}
                              </>
                          )}
                        </div>
                      )}
                      {isAdmin && (
                        <button 
                          onClick={() => handleDeleteMatch(match.id)}
                          className="rounded bg-red-500/10 px-2 py-1 text-[10px] font-bold text-red-500 hover:bg-red-500 hover:text-white"
                        >
                          Delete
                        </button>
                      )}

                      <span className="text-[10px] font-mono text-white/20">
                        {match.createdAt ? format(match.createdAt.toDate(), 'PPP p') : 'Recently Added'}
                      </span>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-white/5 text-[10px] uppercase tracking-widest text-white/20">
                            <th className="pb-4 font-normal">Rank</th>
                            <th className="pb-4 font-normal">Team</th>
                            <th className="pb-4 font-normal text-center">Kills</th>
                            <th className="pb-4 font-normal text-right">Points</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {match.results
                            .sort((a: any, b: any) => a.rank - b.rank)
                            .map((res: any, rIdx: number) => (
                            <tr key={`${res.teamName}-${rIdx}`} className="group">
                              <td className="py-4">
                                <span className={cn(
                                  "inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold",
                                  res.rank === 1 ? "bg-yellow-500/20 text-yellow-500" :
                                  res.rank === 2 ? "bg-gray-400/20 text-gray-400" :
                                  res.rank === 3 ? "bg-amber-600/20 text-amber-600" : "bg-white/5 text-white/40"
                                )}>
                                  #{res.rank}
                                </span>
                              </td>
                              <td className="py-4 font-bold uppercase tracking-tight">{res.teamName}</td>
                              <td className="py-4 text-center font-mono text-white/60">{res.kills}</td>
                              <td className="py-4 text-right font-black text-[#FF4E00]">{res.points}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ))}
              </>
            )}
          </div>
        )}
          </motion.div>
        </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
