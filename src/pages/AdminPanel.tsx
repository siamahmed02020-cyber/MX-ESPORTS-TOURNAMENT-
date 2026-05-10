import React, { useState, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';
import { 
  collection, addDoc, getDocs, updateDoc, doc, serverTimestamp, 
  query, orderBy, onSnapshot, Timestamp, collectionGroup, increment,
  where, deleteDoc, runTransaction
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import {Plus, Check, X, Shield, List, Trophy, Zap, AlertCircle, Trash2, Edit2, Save} from 'lucide-react';
import {format} from 'date-fns';
import {cn, handleFirestoreError, OperationType} from '../lib/utils';
import {TournamentActions} from '../components/TournamentActions';
import { createNotification } from '../lib/notifications';
import {motion, AnimatePresence} from 'motion/react';

export default function AdminPanel() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [pendingRegistrations, setPendingRegistrations] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'tournaments' | 'create' | 'registrations' | 'matches' | 'finance' | 'settings' | 'notices' | 'alerts'>('tournaments');
  const [appSettings, setAppSettings] = useState<any>({ 
    bkashNumber: '', 
    nagadNumber: '', 
    rocketNumber: '', 
    upayNumber: '',
    notice: '',
    whatsappNumber: '',
    telegramUsername: '',
    messengerUsername: ''
  });
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const [selectedTournamentId, setSelectedTournamentId] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [highlightNotice, setHighlightNotice] = useState('');
  const [approvedTeams, setApprovedTeams] = useState<any[]>([]);
  const [matchResults, setMatchResults] = useState<any[]>([{ id: Math.random().toString(36).substr(2, 9), teamName: '', rank: 1, kills: 0, points: 0 }]);
  const [matchTitle, setMatchTitle] = useState('');
  const [matchMap, setMatchMap] = useState('');
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [existingMatches, setExistingMatches] = useState<any[]>([]);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);

  // Tournament Create Form State
  const [title, setTitle] = useState('');
  const [prize, setPrize] = useState('');
  const [firstPrize, setFirstPrize] = useState('');
  const [secondPrize, setSecondPrize] = useState('');
  const [thirdPrize, setThirdPrize] = useState('');
  const [fourthPrize, setFourthPrize] = useState('');
  const [fifthPrize, setFifthPrize] = useState('');
  const [sixthPrize, setSixthPrize] = useState('');
  const [seventhPrize, setSeventhPrize] = useState('');
  const [eighthPrize, setEighthPrize] = useState('');
  const [ninthPrize, setNinthPrize] = useState('');
  const [tenthPrize, setTenthPrize] = useState('');
  const [entryFee, setEntryFee] = useState(0);
  const [streamUrl, setStreamUrl] = useState('');
  const [maxTeams, setMaxTeams] = useState(12);
  const [startDate, setStartDate] = useState('');
  const [maps, setMaps] = useState('Bermuda, Purgatory, Kalahari');
  const [gameMode, setGameMode] = useState('Squad');

  useEffect(() => {
    switch (gameMode) {
      case 'Solo': setMaxTeams(48); break;
      case 'Duo': setMaxTeams(24); break;
      case 'Squad': setMaxTeams(12); break;
    }
  }, [gameMode]);

  useEffect(() => {
    if (!isAdmin) return;

    const unsubT = onSnapshot(query(collection(db, 'tournaments'), orderBy('startDate', 'asc')), (snap) => {
      setTournaments(snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as object) })));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'tournaments', auth);
    });

    const unsubR = onSnapshot(query(collectionGroup(db, 'registrations'), orderBy('registeredAt', 'desc')), (snap) => {
      setPendingRegistrations(snap.docs.map(doc => ({ 
        id: doc.id, 
        path: doc.ref.path,
        ...(doc.data() as object) 
      })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'registrations (collectionGroup)', auth);
    });

    const unsubTX = onSnapshot(query(collection(db, 'transactions'), orderBy('createdAt', 'desc')), (snap) => {
      setTransactions(snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as object) })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'transactions', auth);
    });

    const unsubSub = onSnapshot(query(collection(db, 'submissions'), orderBy('createdAt', 'desc')), (snap) => {
      setSubmissions(snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as object) })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'submissions', auth);
    });

    const unsubAlerts = onSnapshot(query(collection(db, 'notifications'), where('userId', '==', 'ADMIN'), orderBy('createdAt', 'desc')), (snap) => {
      setAlerts(snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as object) })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications', auth);
    });

    const unsubS = onSnapshot(collection(db, 'settings'), (snap) => {
      if (!snap.empty) {
        setSettingsId(snap.docs[0].id);
        setAppSettings(snap.docs[0].data());
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'settings', auth);
    });

    return () => { unsubT(); unsubR(); unsubTX(); unsubSub(); unsubAlerts(); unsubS(); };
  }, [isAdmin]);

  const updateAppSettings = async () => {
    try {
      if (settingsId) {
        await updateDoc(doc(db, 'settings', settingsId), appSettings);
      } else {
        await addDoc(collection(db, 'settings'), appSettings);
      }
      alert("Settings updated!");
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings', auth);
    }
  };

  const handleTransactionStatus = async (tx: any, status: 'completed' | 'rejected') => {
    try {
      const adminNote = status === 'rejected' ? prompt("Enter rejection reason (optional):") : null;

      await runTransaction(db, async (transaction) => {
        const txRef = doc(db, 'transactions', tx.id);
        const userRef = doc(db, 'users', tx.userId);
        
        const userSnap = await transaction.get(userRef);
        const userExists = userSnap.exists();

        transaction.update(txRef, { 
          status, 
          adminNote: adminNote || null,
          updatedAt: serverTimestamp() 
        });

        if (status === 'completed') {
          if (!userExists) throw new Error(`User not found: ${tx.userId}. Cannot complete transaction.`);
          const currentBalance = userSnap.data().balance || 0;
          const amount = tx.type === 'deposit' ? tx.amount : -tx.amount;
          
          if (tx.type === 'withdrawal' && currentBalance < tx.amount) {
            throw new Error("Insufficient user balance to complete withdrawal");
          }

          transaction.update(userRef, {
            balance: currentBalance + amount
          });
        }
      });

      await createNotification({
        userId: tx.userId,
        title: `Transaction ${status === 'completed' ? 'Completed' : 'Rejected'}`,
        message: `Your ${tx.type} of ৳${tx.amount} has been ${status}.${adminNote ? ` Note: ${adminNote}` : ''}`,
        type: 'system',
        link: `/profile`
      });

      alert(`Transaction ${status} successfully.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `transactions/${tx.id}`, auth);
    }
  };

  // Fetch approved teams AND existing matches when tournament is selected
  useEffect(() => {
    if (!selectedTournamentId) {
      setApprovedTeams([]);
      setExistingMatches([]);
      return;
    }
    
    // Approved Teams
    const qTeams = query(
      collection(db, 'tournaments', selectedTournamentId, 'registrations'),
      where('status', '==', 'approved')
    );
    const unsubTeams = onSnapshot(qTeams, (snap) => {
      setApprovedTeams(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `tournaments/${selectedTournamentId}/registrations`, auth);
    });

    // Matches
    const qMatches = query(
      collection(db, 'tournaments', selectedTournamentId, 'matches'),
      orderBy('createdAt', 'desc')
    );
    const unsubMatches = onSnapshot(qMatches, (snap) => {
      setExistingMatches(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `tournaments/${selectedTournamentId}/matches`, auth);
    });

    return () => { unsubTeams(); unsubMatches(); };
  }, [selectedTournamentId]);

  const createTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'tournaments'), {
        title,
        description: "Official MX SPORTS TOURNAMENT. Join now to win big!",
        rules: "1. No hacks/scripts\n2. Respect officials\n3. Screenshot results",
        status: 'upcoming',
        prizePool: prize,
        firstPrize,
        secondPrize,
        thirdPrize,
        fourthPrize,
        fifthPrize,
        sixthPrize,
        seventhPrize,
        eighthPrize,
        ninthPrize,
        tenthPrize,
        entryFee: Number(entryFee),
        streamUrl,
        maxTeams: Number(maxTeams),
        registeredCount: 0,
        maps: maps.split(',').map(m => m.trim()),
        gameMode,
        startDate: Timestamp.fromDate(new Date(startDate)),
        createdAt: serverTimestamp(),
      });
      setTitle(''); setPrize(''); setFirstPrize(''); setSecondPrize(''); setThirdPrize(''); setFourthPrize(''); setFifthPrize(''); setSixthPrize(''); setSeventhPrize(''); setEighthPrize(''); setNinthPrize(''); setTenthPrize(''); setEntryFee(0); setStreamUrl(''); setStartDate(''); setMaps('Bermuda, Purgatory, Kalahari'); setGameMode('Squad');
      alert("Tournament created!");
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'tournaments', auth);
    }
  };

  const addMatchResult = async () => {
    if (!selectedTournamentId) {
      alert("Please select a tournament.");
      return;
    }
    if (!matchTitle && !roomId && !roomPassword) {
      alert("Please provide at least a match title, or Room ID/Password.");
      return;
    }
    try {
      const matchData = {
        title: matchTitle,
        map: matchMap || null,
        roomId: roomId || null,
        password: roomPassword || null,
        results: matchResults,
        updatedAt: serverTimestamp()
      };

      if (editingMatchId) {
        await updateDoc(doc(db, 'tournaments', selectedTournamentId, 'matches', editingMatchId), matchData);
        setEditingMatchId(null);
        alert("Match results updated!");
      } else {
        await addDoc(collection(db, 'tournaments', selectedTournamentId, 'matches'), {
          ...matchData,
          createdAt: serverTimestamp()
        });
        alert("Match results saved!");
      }

      // Automatically distribute prizes to winners
      const tournament = tournaments.find(t => t.id === selectedTournamentId);
      if (tournament) {
        for (const result of matchResults) {
          const prizeStr = result.rank === 1 ? tournament.firstPrize : 
                           result.rank === 2 ? tournament.secondPrize :
                           result.rank === 3 ? tournament.thirdPrize :
                           result.rank === 4 ? tournament.fourthPrize :
                           result.rank === 5 ? tournament.fifthPrize :
                           result.rank === 6 ? tournament.sixthPrize :
                           result.rank === 7 ? tournament.seventhPrize :
                           result.rank === 8 ? tournament.eighthPrize :
                           result.rank === 9 ? tournament.ninthPrize :
                           result.rank === 10 ? tournament.tenthPrize : null;
          
          if (prizeStr) {
            const team = approvedTeams.find(t => t.teamName === result.teamName);
            if (team && team.captainUid) {
              const amount = parseFloat(prizeStr.replace(/,/g, '').replace(/[^0-9.]/g, ''));
              if (!isNaN(amount) && amount > 0) {
                try {
                  await runTransaction(db, async (transaction) => {
                    const userRef = doc(db, 'users', team.captainUid);
                    const userDoc = await transaction.get(userRef);
                    if (userDoc.exists()) {
                        transaction.update(userRef, {
                            balance: increment(amount)
                        });
                        const txRef = doc(collection(db, 'transactions'));
                        transaction.set(txRef, {
                            userId: team.captainUid,
                            amount,
                            type: 'prize',
                            status: 'completed',
                            createdAt: serverTimestamp(),
                            description: `Prize for ${result.rank}th place in ${tournament.title}`
                        });
                    }
                  });
                  createNotification({
                    userId: team.captainUid,
                    title: "Prize Money Received!",
                    message: `Congratulations! You won ${prizeStr} for placing ${result.rank} in ${tournament.title}!`,
                    type: 'system',
                    link: '/profile'
                  }).catch(err => console.error("Notification failed", err));
                } catch (err) {
                  console.error("Failed to distribute prize", err);
                }
              }
            }
          }
        }
      }

      // Notify captains
      const t = tournaments.find(t => t.id === selectedTournamentId);
      for (const team of approvedTeams) {
        if (team.captainUid) {
          createNotification({
            userId: team.captainUid,
            title: editingMatchId ? `Match Updated: ${matchTitle}` : `New Match: ${matchTitle}`,
            message: `Check out the latest details for ${t?.title || 'the tournament'}!`,
            type: 'match',
            link: `/tournament/${selectedTournamentId}`
          }).catch(err => console.error("Failed to notify", err));
        }
      }

      setMatchTitle('');
      setMatchMap('');
      setRoomId('');
      setRoomPassword('');
      setMatchResults([{ id: Math.random().toString(36).substr(2, 9), teamName: '', rank: 1, kills: 0, points: 0 }]);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `tournaments/${selectedTournamentId}/matches`, auth);
    }
  };

  const editMatch = (match: any) => {
    setEditingMatchId(match.id);
    setMatchTitle(match.title);
    setMatchMap(match.map || '');
    setRoomId(match.roomId || '');
    setRoomPassword(match.password || '');
    // Ensure results have IDs for stable keys
    setMatchResults((match.results || []).map((r: any) => ({
      ...r,
      id: r.id || Math.random().toString(36).substr(2, 9)
    })));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addResultRow = () => {
    setMatchResults([...matchResults, { 
      id: Math.random().toString(36).substr(2, 9), 
      teamName: '', 
      rank: matchResults.length + 1, 
      kills: 0, 
      points: 0 
    }]);
  };

  const removeResultRow = (id: string) => {
    setMatchResults(prev => prev.filter(res => res.id !== id));
  };

  const updateResultRow = (id: string, field: string, value: any) => {
    setMatchResults(prev => prev.map(res => 
      res.id === id ? { ...res, [field]: value } : res
    ));
  };

  const deleteTournament = async (id: string) => {
    if (!confirm("Are you sure you want to delete this tournament? This action cannot be undone.")) return;
    try {
      await deleteDoc(doc(db, 'tournaments', id));
      alert("Tournament deleted successfully");
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `tournaments/${id}`, auth);
    }
  };

  const deleteMatch = async (id: string) => {
    if (!confirm("Are you sure you want to delete this match result?")) return;
    try {
      const matchRef = doc(db, 'tournaments', selectedTournamentId, 'matches', id);
      await deleteDoc(matchRef);
      alert("Match deleted");
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `tournaments/${selectedTournamentId}/matches/${id}`, auth);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'tournaments', id), { status });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tournaments/${id}`, auth);
    }
  };

  const handleRegStatus = async (reg: any, status: 'approved' | 'rejected') => {
    try {
      const reason = status === 'rejected' ? prompt("Enter rejection reason (optional):") : null;
      const regRef = doc(db, reg.path);
      await updateDoc(regRef, { 
        status,
        rejectionReason: reason || null
      });
      
      if (status === 'approved') {
        const tournamentRef = doc(db, 'tournaments', reg.tournamentId);
        await updateDoc(tournamentRef, {
          registeredCount: increment(1)
        });
      }

      await createNotification({
        userId: reg.captainUid,
        title: `Registration ${status === 'approved' ? 'Approved' : 'Rejected'}`,
        message: `Your registration for team ${reg.teamName} has been ${status}.${reason ? ` Reason: ${reason}` : ''}`,
        type: 'registration',
        link: `/tournament/${reg.tournamentId}`
      });

      alert(`Registration ${status}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, reg.path, auth);
    }
  };

  if (!isAdmin) return <div className="p-20 text-center text-white/40 font-bold uppercase tracking-widest">Unauthorized. Admin access only.</div>;
  if (loading) return (
    <div className="mx-auto max-w-6xl px-4 py-12 space-y-12 animate-pulse">
      <div className="mb-12 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-white/5" />
          <div className="h-10 w-80 rounded-2xl bg-white/5" />
        </div>
      </div>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="h-[500px] rounded-[2.5rem] bg-white/5" />
        <div className="lg:col-span-2 space-y-6">
          <div key="header-skeleton" className="h-12 w-full rounded-2xl bg-white/5" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={`item-skeleton-${i}`} className="h-24 w-full rounded-3xl bg-white/5" />
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-6xl px-4 py-12 pb-24 lg:pb-12"
    >
      <div className="relative mb-6 overflow-hidden rounded-2xl border border-white/5 bg-[#111] p-6 lg:mb-12 lg:rounded-[2.5rem] lg:p-12">
        <div className="absolute inset-0 z-0 opacity-20">
          <img 
            src="https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop" 
            alt="Admin background" 
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-[#111]/40 to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="flex items-center gap-4 lg:gap-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FF4E00] text-white shadow-2xl shadow-[#FF4E00]/40 lg:h-16 lg:w-16 lg:rounded-[1.5rem]">
              <Shield className="h-6 w-6 lg:h-8 lg:w-8" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#FF4E00] lg:mb-1 lg:text-xs">Command Nucleus</p>
              <h1 className="text-2xl font-black uppercase italic tracking-tighter sm:text-5xl lg:text-6xl">
                System Admin
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-mono text-white/20 lg:text-xs">
            <div className="flex items-center gap-2">
              <div className="h-1 w-1 rounded-full bg-green-500 animate-pulse lg:h-1.5 lg:w-1.5" />
              <span>LOG: STABLE</span>
            </div>
            <span>v1.2.0-PRO</span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-1 lg:gap-8">
        <div className="lg:col-span-1 min-w-0 w-full overflow-hidden">
          <div className="sticky top-0 z-20 mb-6 flex gap-4 overflow-x-auto border-b border-white/5 bg-black/50 py-2 backdrop-blur-md lg:static lg:mb-8 lg:gap-8 lg:bg-transparent lg:py-0 lg:backdrop-none no-scrollbar">
            <button 
              onClick={() => setActiveTab('tournaments')}
              className={cn(
                "whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors lg:pb-4 lg:text-sm", 
                activeTab === 'tournaments' ? "border-b-2 border-[#FF4E00] text-white" : "text-white/40 hover:text-white"
              )}
            >
              Tournaments ({tournaments.length})
            </button>
            <button 
              onClick={() => setActiveTab('create')}
              className={cn(
                "whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors lg:pb-4 lg:text-sm", 
                activeTab === 'create' ? "border-b-2 border-[#FF4E00] text-white" : "text-white/40 hover:text-white"
              )}
            >
              New 
            </button>
            <button 
              onClick={() => setActiveTab('registrations')}
              className={cn(
                "whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors lg:pb-4 lg:text-sm", 
                activeTab === 'registrations' ? "border-b-2 border-[#FF4E00] text-white" : "text-white/40 hover:text-white"
              )}
            >
              Requests ({pendingRegistrations.filter(r => r.status === 'pending').length})
            </button>
            <button 
              onClick={() => setActiveTab('matches')}
              className={cn(
                "whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors lg:pb-4 lg:text-sm", 
                activeTab === 'matches' ? "border-b-2 border-[#FF4E00] text-white" : "text-white/40 hover:text-white"
              )}
            >
              Match Entry
            </button>
            <button 
              onClick={() => setActiveTab('finance')}
              className={cn(
                "whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors lg:pb-4 lg:text-sm", 
                activeTab === 'finance' ? "border-b-2 border-[#FF4E00] text-white" : "text-white/40 hover:text-white"
              )}
            >
              Finance ({transactions.filter(t => t.status === 'pending').length})
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              className={cn(
                "whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors lg:pb-4 lg:text-sm", 
                activeTab === 'settings' ? "border-b-2 border-[#FF4E00] text-white" : "text-white/40 hover:text-white"
              )}
            >
              Settings
            </button>
            <button 
              onClick={() => setActiveTab('notices')}
              className={cn(
                "whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors lg:pb-4 lg:text-sm", 
                activeTab === 'notices' ? "border-b-2 border-[#FF4E00] text-white" : "text-white/40 hover:text-white"
              )}
            >
              Notices
            </button>
            <button 
              onClick={() => setActiveTab('alerts')}
              className={cn(
                "whitespace-nowrap pb-2 text-[10px] font-bold uppercase tracking-widest transition-colors lg:pb-4 lg:text-sm", 
                activeTab === 'alerts' ? "border-b-2 border-[#FF4E00] text-white" : "text-white/40 hover:text-white"
              )}
            >
              Alerts
            </button>
          </div>

          <div className="min-h-[400px] space-y-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                {activeTab === 'tournaments' ? (
                  <div className="space-y-4">
                    {tournaments.map(t => (
                      <div key={t.id} className="group flex items-center justify-between rounded-2xl bg-[#111] border border-white/5 p-5 transition-all hover:border-white/20">
                        <div>
                          <h4 className="font-bold uppercase tracking-tight group-hover:text-[#FF4E00]">{t.title}</h4>
                          <div className="flex items-center gap-2 text-[10px] text-white/40">
                            <span>{t.id}</span>
                            <span>•</span>
                            <span>{t.registeredCount}/{t.maxTeams} Teams</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <TournamentActions tournament={t} updateStatus={updateStatus} deleteTournament={deleteTournament} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : activeTab === 'create' ? (
                  <div className="max-w-xl space-y-8 pb-10">
                    <div className="rounded-3xl border border-white/10 bg-[#111] p-6 shadow-2xl shadow-black">
                      <h3 className="mb-6 flex items-center gap-2 font-bold uppercase tracking-widest text-white/60">
                        <Plus className="h-4 w-4" />
                        New Tournament
                      </h3>
                      <form onSubmit={(e) => { createTournament(e); setActiveTab('tournaments'); }} className="space-y-4">
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase tracking-widest text-white/40">Title</label>
                          <input 
                            required
                            placeholder="e.g. Pro League S1" 
                            value={title} onChange={e => setTitle(e.target.value)}
                            className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase tracking-widest text-white/40">Live Broadcast Link (Optional)</label>
                          <input 
                            placeholder="e.g. YouTube/Facebook Live URL" 
                            value={streamUrl} onChange={e => setStreamUrl(e.target.value)}
                            className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">Prize Pool</label>
                            <input 
                              required
                              placeholder="e.g. ₹50,000" 
                              value={prize} onChange={e => setPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">1st Prize</label>
                            <input 
                              placeholder="e.g. ₹25,000" 
                              value={firstPrize} onChange={e => setFirstPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">2nd Prize</label>
                            <input 
                              placeholder="e.g. ₹15,000" 
                              value={secondPrize} onChange={e => setSecondPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">3rd Prize</label>
                            <input 
                              placeholder="e.g. ₹10,000" 
                              value={thirdPrize} onChange={e => setThirdPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">4th Prize</label>
                            <input 
                              placeholder="e.g. ₹5,000" 
                              value={fourthPrize} onChange={e => setFourthPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">5th Prize</label>
                            <input 
                              placeholder="e.g. ₹2,000" 
                              value={fifthPrize} onChange={e => setFifthPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">6th Prize</label>
                            <input 
                              placeholder="e.g. ₹1,000" 
                              value={sixthPrize} onChange={e => setSixthPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">7th Prize</label>
                            <input 
                              placeholder="e.g. ₹800" 
                              value={seventhPrize} onChange={e => setSeventhPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">8th Prize</label>
                            <input 
                              placeholder="e.g. ₹600" 
                              value={eighthPrize} onChange={e => setEighthPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">9th Prize</label>
                            <input 
                              placeholder="e.g. ₹400" 
                              value={ninthPrize} onChange={e => setNinthPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">10th Prize</label>
                            <input 
                              placeholder="e.g. ₹200" 
                              value={tenthPrize} onChange={e => setTenthPrize(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">Entry Fee (BDT)</label>
                            <input 
                              required
                              type="number"
                              min="0"
                              placeholder="e.g. 50" 
                              value={entryFee} onChange={e => setEntryFee(Number(e.target.value))}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">Max Teams</label>
                            <input 
                              required
                              type="number" 
                              value={maxTeams} onChange={e => setMaxTeams(Number(e.target.value))}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">Start Date</label>
                            <input 
                              required
                              type="datetime-local" 
                              value={startDate} onChange={e => setStartDate(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase tracking-widest text-white/40">Maps (comma separated)</label>
                          <textarea 
                            value={maps}
                            onChange={e => setMaps(e.target.value)}
                            placeholder="e.g. Bermuda, Purgatory, Solara"
                            className="w-full h-24 rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] uppercase tracking-widest text-white/40">Game Mode</label>
                          <select 
                            value={gameMode}
                            onChange={e => setGameMode(e.target.value)}
                            className="w-full rounded-xl bg-white/5 border border-white/10 p-3 outline-none focus:border-[#FF4E00]/50"
                          >
                            <option value="Solo">Solo</option>
                            <option value="Duo">Duo</option>
                            <option value="Squad">Squad</option>
                          </select>
                        </div>
                        <button className="w-full rounded-xl bg-[#FF4E00] py-4 font-black uppercase tracking-widest text-white shadow-lg shadow-[#FF4E00]/20 transition-transform active:scale-95">
                          Launch Tournament
                        </button>
                        <p className="text-[10px] text-center text-white/20 uppercase tracking-tight">
                          * Created as "Upcoming" by default. Change status to "Open" to allow registrations.
                        </p>
                      </form>
                    </div>
                  </div>
                ) : activeTab === 'registrations' ? (
                  <div className="space-y-4">
                    {pendingRegistrations.filter(r => r.status === 'pending').length === 0 ? (
                      <div className="py-12 text-center text-white/20 italic">No pending team requests.</div>
                    ) : (
                      pendingRegistrations.filter(r => r.status === 'pending').map(reg => {
                        const tournament = tournaments.find(t => t.id === reg.tournamentId);
                        return (
                          <div key={reg.id} className="rounded-2xl bg-[#111] border border-white/5 p-6">
                            <div className="mb-4 flex items-start justify-between">
                              <div>
                                <h4 className="text-lg font-black uppercase text-[#FF4E00]">{reg.teamName}</h4>
                                <p className="text-xs text-white/40">Tournament: {tournament?.title || reg.tournamentId}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] uppercase text-white/40">Timestamp</p>
                                <p className="text-xs font-mono">{reg.registeredAt ? format(reg.registeredAt.toDate(), 'HH:mm dd/MM') : 'N/A'}</p>
                              </div>
                            </div>
                            <div className="mb-4 rounded-xl bg-white/5 p-3 text-xs">
                              <p className="mb-1 uppercase text-white/20">Members</p>
                              <p className="font-mono break-words">{reg.members.join(', ')}</p>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={() => handleRegStatus(reg, 'approved')}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-500/10 py-3 text-xs font-bold uppercase text-green-500 hover:bg-green-500 hover:text-white transition-all"
                              >
                                <Check className="h-4 w-4" /> Approve
                              </button>
                              <button 
                                onClick={() => handleRegStatus(reg, 'rejected')}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500/10 py-3 text-xs font-bold uppercase text-red-500 hover:bg-red-500 hover:text-white transition-all"
                              >
                                <X className="h-4 w-4" /> Reject
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                ) : activeTab === 'matches' ? (
                  <div className="rounded-3xl bg-[#111] border border-white/10 p-4 lg:p-8">
                    <h3 className="mb-8 flex items-center justify-between gap-3 text-xl lg:text-2xl font-black uppercase italic tracking-tighter">
                      <span className="flex items-center gap-3">
                        <Trophy className="h-6 w-6 text-[#FF4E00]" />
                        {editingMatchId ? "Edit Match Results" : "Enter Match Results"}
                      </span>
                      {editingMatchId && (
                        <button 
                          onClick={() => {
                            setEditingMatchId(null);
                            setMatchTitle('');
                            setMatchMap('');
                            setRoomId('');
                            setRoomPassword('');
                            setMatchResults([{ teamName: '', rank: 1, kills: 0, points: 0 }]);
                          }}
                          className="text-xs font-bold uppercase tracking-widest text-red-500 hover:underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </h3>

                    <div className="mb-8 grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Select Tournament</label>
                        <select 
                          value={selectedTournamentId}
                          onChange={(e) => {
                            setSelectedTournamentId(e.target.value);
                            setEditingMatchId(null);
                          }}
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#FF4E00]"
                        >
                          <option value="">-- Choose Tournament --</option>
                          {tournaments.map(t => (
                            <option key={t.id} value={t.id}>{t.title} ({t.status})</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Match Title (e.g. Round 1 / Final)</label>
                        <input 
                          placeholder="e.g. Semi Final - Group A"
                          value={matchTitle}
                          onChange={(e) => setMatchTitle(e.target.value)}
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm outline-none focus:border-[#FF4E00]"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Map (Optional)</label>
                        <input 
                          placeholder="e.g. Bermuda / Purgatory"
                          value={matchMap}
                          onChange={(e) => setMatchMap(e.target.value)}
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm outline-none focus:border-[#FF4E00]"
                        />
                      </div>
                      <div className="md:col-span-2 grid grid-cols-2 gap-4 rounded-xl bg-white/5 p-4 border border-[#FF4E00]/20">
                          <div className="space-y-2">
                              <label className="text-[10px] uppercase tracking-widest text-[#FF4E00]">Room ID</label>
                              <input 
                                placeholder="Game Lobby ID"
                                value={roomId}
                                onChange={(e) => setRoomId(e.target.value)}
                                className="w-full rounded-lg bg-black/50 border border-white/10 p-3 text-sm font-bold text-white outline-none focus:border-[#FF4E00] transition-all"
                              />
                          </div>
                          <div className="space-y-2">
                              <label className="text-[10px] uppercase tracking-widest text-[#FF4E00]">Room Password</label>
                              <input 
                                placeholder="Room Password"
                                value={roomPassword}
                                onChange={(e) => setRoomPassword(e.target.value)}
                                className="w-full rounded-lg bg-black/50 border border-white/10 p-3 text-sm font-bold text-white outline-none focus:border-[#FF4E00] transition-all"
                              />
                          </div>
                      </div>
                    </div>

                    {/* Helper to check selected tournament */}
                    <div className="space-y-4">
                      <div key="results-header" className="hidden grid-cols-12 gap-4 px-4 text-[10px] uppercase tracking-widest text-white/20 md:grid">
                        <div className="col-span-5 text-left">Team Name</div>
                        <div className="col-span-2 text-center text-left">Rank</div>
                        <div className="col-span-2 text-center text-left">Kills</div>
                        <div className="col-span-2 text-center text-left">Points</div>
                        <div className="col-span-1"></div>
                      </div>

                      {matchResults.map((result) => (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          key={result.id} 
                          className="grid grid-cols-2 gap-4 rounded-2xl bg-white/5 p-4 md:grid-cols-12 md:items-center"
                        >
                          <div className="col-span-2 md:col-span-5">
                            <label className="block mb-1 text-[8px] uppercase text-white/20 md:hidden">Team</label>
                            <select 
                              value={result.teamName}
                              onChange={(e) => updateResultRow(result.id, 'teamName', e.target.value)}
                              className="w-full rounded-lg bg-black border border-white/10 p-2 text-xs font-bold outline-none focus:border-[#FF4E00]"
                            >
                              <option key="default-team" value="">Select Team</option>
                              {approvedTeams.map(team => (
                                <option key={team.id} value={team.teamName}>{team.teamName}</option>
                              ))}
                            </select>
                          </div>
                          <div className="col-span-1 md:col-span-2">
                            <label className="block mb-1 text-[8px] uppercase text-white/20 md:hidden">Rank</label>
                            <input 
                              type="number"
                              value={result.rank}
                              onChange={(e) => updateResultRow(result.id, 'rank', Number(e.target.value))}
                              className="w-full rounded-lg bg-black border border-white/10 p-2 text-xs text-center outline-none focus:border-[#FF4E00]"
                            />
                          </div>
                          <div className="col-span-1 md:col-span-2">
                            <label className="block mb-1 text-[8px] uppercase text-white/20 md:hidden">Kills</label>
                            <input 
                              type="number"
                              value={result.kills}
                              onChange={(e) => updateResultRow(result.id, 'kills', Number(e.target.value))}
                              className="w-full rounded-lg bg-black border border-white/10 p-2 text-xs text-center outline-none focus:border-[#FF4E00]"
                            />
                          </div>
                          <div className="col-span-1 md:col-span-2">
                            <label className="block mb-1 text-[8px] uppercase text-white/20 md:hidden">Points</label>
                            <input 
                              type="number"
                              value={result.points}
                              onChange={(e) => updateResultRow(result.id, 'points', Number(e.target.value))}
                              className="w-full rounded-lg bg-black border border-white/10 p-2 text-xs text-center outline-none focus:border-[#FF4E00]"
                            />
                          </div>
                          <div className="col-span-1 flex justify-end md:col-span-1">
                            <button 
                              onClick={() => removeResultRow(result.id)}
                              className="rounded-lg p-2 text-red-500/40 hover:bg-red-500/10 hover:text-red-500 transition-all"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                      <button 
                        onClick={addResultRow}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#FF4E00]/30 py-4 text-xs font-bold uppercase tracking-widest text-[#FF4E00] hover:bg-[#FF4E00]/5 transition-all"
                      >
                        <Plus className="h-4 w-4" /> Add Team Row
                      </button>
                      <button 
                        onClick={addMatchResult}
                        className="flex-1 rounded-xl bg-[#FF4E00] py-4 font-black uppercase tracking-widest text-white shadow-lg shadow-[#FF4E00]/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                      >
                        Save Match Results
                      </button>
                    </div>

                    {existingMatches.length > 0 && (
                      <div className="mt-20 border-t border-white/5 pt-12">
                        <h4 className="mb-6 text-sm font-bold uppercase tracking-widest text-white/40">Recorded Matches</h4>
                        <div className="space-y-4">
                          {existingMatches.map(m => (
                            <div key={m.id} className="flex items-center justify-between rounded-2xl bg-white/5 p-4 border border-white/5 transition-all hover:bg-white/10">
                              <div>
                                <h5 className="font-bold uppercase tracking-tight text-[#FF4E00]">{m.title}</h5>
                                <p className="text-[10px] text-white/20 uppercase tracking-widest">{m.results?.length || 0} Results recorded</p>
                              </div>
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => editMatch(m)}
                                  className="flex items-center gap-2 rounded-xl bg-white/5 px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-white/40 hover:bg-white/10 hover:text-white transition-all"
                                  title="Edit Match"
                                >
                                  <Edit2 className="h-3 w-3" />
                                  <span>Edit</span>
                                </button>
                                <button 
                                  onClick={() => deleteMatch(m.id)}
                                  className="rounded-xl bg-red-500/10 p-3 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                                  title="Delete Match"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : activeTab === 'finance' ? (
                  // Finance Tab Content
                  <div className="space-y-4">
                    {transactions.length === 0 ? (
                      <div className="py-12 text-center text-white/20 italic">No transactions found.</div>
                    ) : (
                      transactions.map(tx => (
                        <div key={tx.id} className="rounded-2xl bg-[#111] border border-white/5 p-6">
                          <div className="mb-4 flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={cn(
                                  "rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider",
                                  tx.type === 'deposit' ? "bg-green-500/10 text-green-500" : 
                                  tx.type === 'match_fee' ? "bg-blue-500/10 text-blue-500" :
                                  "bg-[#FF4E00]/10 text-[#FF4E00]"
                                )}>
                                  {tx.type.replace('_', ' ')}
                                </span>
                                <h4 className="text-lg font-black tracking-tight text-white">৳{tx.amount}</h4>
                              </div>
                              <p className="mt-1 text-xs text-white/40 break-all">User ID: {tx.userId}</p>
                            </div>
                            <div className="text-right">
                              <p className={cn(
                                "text-[10px] uppercase font-bold",
                                tx.status === 'completed' ? "text-green-500" :
                                tx.status === 'rejected' ? "text-red-500" : "text-yellow-500"
                              )}>
                                {tx.status}
                              </p>
                              <p className="text-[10px] text-white/20 font-mono">
                                {tx.createdAt ? format(tx.createdAt.toDate(), 'HH:mm dd/MM') : 'N/A'}
                              </p>
                            </div>
                          </div>
                          
                          <div className="mb-4 grid grid-cols-2 gap-4 rounded-xl bg-white/5 p-4 text-[10px]">
                            <div>
                              <p className="uppercase text-white/20 mb-1">Method</p>
                              <p className="font-bold text-white">{tx.method} • {tx.accountNumber}</p>
                            </div>
                            {tx.transactionId && (
                              <div>
                                <p className="uppercase text-white/20 mb-1">TrxID</p>
                                <p className="font-mono font-bold text-[#FF4E00] break-all">{tx.transactionId}</p>
                              </div>
                            )}
                          </div>

                          {tx.status === 'pending' && (
                            <div className="flex gap-2">
                              <button 
                                onClick={() => handleTransactionStatus(tx, 'completed')}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-500/10 py-3 text-xs font-bold uppercase text-green-500 hover:bg-green-500 hover:text-white transition-all"
                              >
                                <Check className="h-4 w-4" /> Complete
                              </button>
                              <button 
                                onClick={() => handleTransactionStatus(tx, 'rejected')}
                                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500/10 py-3 text-xs font-bold uppercase text-red-500 hover:bg-red-500 hover:text-white transition-all"
                              >
                                <X className="h-4 w-4" /> Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                ) : activeTab === 'notices' ? (
                  <div className="rounded-3xl bg-[#111] border border-white/10 p-6 space-y-6">
                    <h3 className="font-bold uppercase tracking-widest text-[#FF4E00]">Manage Tournament Notices</h3>
                    <div className="space-y-4">
                      <select 
                          value={selectedTournamentId}
                          onChange={(e) => setSelectedTournamentId(e.target.value)}
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#FF4E00]"
                        >
                          <option key="default-tournament" value="">-- Choose Tournament --</option>
                          {tournaments.map(t => (
                            <option key={t.id} value={t.id}>{t.title}</option>
                          ))}
                        </select>
                        <div className="space-y-2">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">Highlight Notice (Visible in Details)</label>
                            <input 
                              placeholder="e.g. IMPORTANT: Arrive 15 mins early"
                              value={highlightNotice}
                              onChange={(e) => setHighlightNotice(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm outline-none focus:border-[#FF4E00]"
                            />
                            <button 
                              onClick={async () => {
                                if(!selectedTournamentId) return alert("Select tournament");
                                await updateDoc(doc(db, 'tournaments', selectedTournamentId), { highlightNotice });
                                alert("Highlighted notice updated!");
                              }}
                              className="bg-[#FF4E00] px-4 py-2 text-xs font-bold rounded-lg"
                            >
                              Update Highlight
                            </button>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] uppercase tracking-widest text-white/40">Send Notice to Participants</label>
                            <textarea 
                              placeholder="e.g. Match starting in 5 mins"
                              value={noticeMessage}
                              onChange={(e) => setNoticeMessage(e.target.value)}
                              className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm outline-none focus:border-[#FF4E00] h-24"
                            />
                            <button 
                              onClick={async () => {
                                if(!selectedTournamentId || !noticeMessage) return alert("Select tournament and message");
                                await addDoc(collection(db, 'tournaments', selectedTournamentId, 'notices'), {
                                    message: noticeMessage,
                                    createdAt: serverTimestamp()
                                });
                                // Also notify participants
                                for (const team of approvedTeams) {
                                    if (team.captainUid) {
                                      createNotification({
                                        userId: team.captainUid,
                                        title: `Tournament Notice`,
                                        message: noticeMessage,
                                        type: 'update',
                                        link: `/tournament/${selectedTournamentId}`
                                      }).catch(err => console.error("Failed to notify", err));
                                    }
                                }
                                alert("Notice sent to participants!");
                                setNoticeMessage('');
                              }}
                              className="bg-[#FF4E00] px-4 py-2 text-xs font-bold rounded-lg"
                            >
                              Send Notice
                            </button>
                        </div>
                    </div>
                  </div>
                ) : activeTab === 'alerts' ? (
                  <div className="rounded-3xl bg-[#111] border border-white/10 p-6 space-y-6">
                    <h3 className="font-bold uppercase tracking-widest text-[#FF4E00]">Admin Alerts & System Notifications</h3>
                    <div className="space-y-4">
                      {alerts.length === 0 ? (
                        <div className="py-12 text-center text-white/20 italic">No admin alerts found.</div>
                      ) : (
                        alerts.map(alert => (
                          <div key={alert.id} className={cn(
                            "rounded-2xl border p-5 transition-all",
                            alert.isRead ? "bg-white/5 border-white/10 opacity-60" : "bg-[#FF4E00]/5 border-[#FF4E00]/20"
                          )}>
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <h4 className="font-bold uppercase tracking-tight text-white">{alert.title}</h4>
                                <p className="mt-1 text-sm text-white/60">{alert.message}</p>
                                <p className="mt-3 text-[10px] text-white/20 uppercase tracking-widest font-mono">
                                  {alert.createdAt ? format(alert.createdAt.toDate(), 'HH:mm dd/MM/yyyy') : 'N/A'}
                                </p>
                              </div>
                              {!alert.isRead && (
                                <button 
                                  onClick={async () => {
                                    await updateDoc(doc(db, 'notifications', alert.id), { isRead: true });
                                  }}
                                  className="text-[10px] font-bold uppercase tracking-widest text-[#FF4E00] hover:underline"
                                >
                                  Mark Read
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  // App Settings Tab
                  <div className="rounded-3xl bg-[#111] border border-white/10 p-4 lg:p-8">
                    <h3 className="mb-6 lg:mb-8 flex items-center gap-3 text-xl lg:text-2xl font-black uppercase italic tracking-tighter">
                      <Shield className="h-6 w-6 text-[#FF4E00]" />
                      Payment & Support Settings
                    </h3>
                    
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Bkash Personal Number</label>
                        <input 
                          value={appSettings.bkashNumber || ''}
                          onChange={(e) => setAppSettings({...appSettings, bkashNumber: e.target.value})}
                          placeholder="017XXXXXXXX"
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#FF4E00]"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Nagad Personal Number</label>
                        <input 
                          value={appSettings.nagadNumber || ''}
                          onChange={(e) => setAppSettings({...appSettings, nagadNumber: e.target.value})}
                          placeholder="019XXXXXXXX"
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#FF4E00]"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Rocket Personal Number</label>
                        <input 
                          value={appSettings.rocketNumber || ''}
                          onChange={(e) => setAppSettings({...appSettings, rocketNumber: e.target.value})}
                          placeholder="015XXXXXXXX"
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#FF4E00]"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Upay Personal Number</label>
                        <input 
                          value={appSettings.upayNumber || ''}
                          onChange={(e) => setAppSettings({...appSettings, upayNumber: e.target.value})}
                          placeholder="016XXXXXXXX"
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#FF4E00]"
                        />
                      </div>
                      <div className="col-span-2 grid gap-6 md:grid-cols-2">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40">WhatsApp Number</label>
                          <input 
                            value={appSettings.whatsappNumber || ''}
                            onChange={(e) => setAppSettings({...appSettings, whatsappNumber: e.target.value})}
                            placeholder="+88017XXXXXXXX"
                            className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#25D366]"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40">Telegram Username</label>
                          <input 
                            value={appSettings.telegramUsername || ''}
                            onChange={(e) => setAppSettings({...appSettings, telegramUsername: e.target.value})}
                            placeholder="username"
                            className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#24A1DE]"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest text-white/40">Messenger Username/ID</label>
                          <input 
                            value={appSettings.messengerUsername || ''}
                            onChange={(e) => setAppSettings({...appSettings, messengerUsername: e.target.value})}
                            placeholder="username or ID"
                            className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#0084FF]"
                          />
                        </div>
                      </div>

                      <div className="col-span-2 space-y-2">
                        <label className="text-[10px] uppercase tracking-widest text-white/40">Global Notice / Footer Text</label>
                        <textarea 
                          rows={4}
                          value={appSettings.notice || ''}
                          onChange={(e) => setAppSettings({...appSettings, notice: e.target.value})}
                          placeholder="Contact support for urgent issues."
                          className="w-full rounded-xl bg-white/5 border border-white/10 p-4 text-sm outline-none focus:border-[#FF4E00]"
                        />
                      </div>
                    </div>
                    
                    <button
                      onClick={updateAppSettings}
                      className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF4E00] py-4 font-black uppercase tracking-widest text-white transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                      <Save className="h-4 w-4" />
                      Save Global Settings
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
