import React, { useState, useEffect } from 'react';
import { useAuth } from '../components/AuthProvider';
import { 
  doc, updateDoc, setDoc, collection, query, where, getDocs, addDoc, serverTimestamp, orderBy, limit 
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { 
  User, Shield, Gamepad2, Trophy, LogOut, Save, Wallet, ArrowDownCircle, ArrowUpCircle, 
  Clock, CheckCircle2, XCircle, AlertCircle, MessageCircle, Send, ExternalLink, Facebook 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, handleFirestoreError, OperationType } from '../lib/utils';
import { format } from 'date-fns';
import { createAdminNotification } from '../lib/notifications';
import { ProfileSkeleton } from '../components/Skeletons';

export default function Profile() {
  const { user, profile, logout, login } = useAuth();
  const [loading, setLoading] = useState(true);
  const [gameId, setGameId] = useState('');
  const [gameName, setGameName] = useState('');
  const [saving, setSaving] = useState(false);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [walletTab, setWalletTab] = useState<'deposit' | 'withdrawal'>('deposit');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Bkash');
  const [accountNumber, setAccountNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [appSettings, setAppSettings] = useState<any>(null);

  useEffect(() => {
    if (profile) {
      setGameId(profile.gameId || '');
      setGameName(profile.gameName || '');
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    if (user) {
      fetchTransactions();
      fetchSettings();
    }
  }, [user]);

  const fetchSettings = async () => {
    try {
      const q = query(collection(db, 'settings'), limit(1));
      const snap = await getDocs(q);
      if (!snap.empty) {
        setAppSettings(snap.docs[0].data());
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'settings', auth);
    }
  };

  const fetchTransactions = async () => {
    if (!user) return;
    try {
      const q = query(
        collection(db, 'transactions'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTransactions(docs);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'transactions', auth);
    }
  };

  const handleTransactionRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      alert("Please enter a valid amount");
      return;
    }

    if (walletTab === 'withdrawal' && numAmount > (profile?.balance || 0)) {
      alert("Insufficient balance");
      return;
    }

    setSubmittingRequest(true);
    try {
      const transactionData = {
        userId: user.uid,
        amount: numAmount,
        type: walletTab,
        status: 'pending',
        method,
        accountNumber,
        transactionId: walletTab === 'deposit' ? transactionId : null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await addDoc(collection(db, 'transactions'), transactionData);
      
      await createAdminNotification({
        title: "New Finance Request",
        message: `${profile?.gameName || user.displayName || 'Player'} requested a ${walletTab}: ৳${numAmount}`,
        type: 'update',
        link: '/admin'
      });
      
      alert(`✅ ${walletTab === 'deposit' ? 'Deposit' : 'Withdrawal'} request submitted successfully!`);
      setAmount('');
      setAccountNumber('');
      setTransactionId('');
      fetchTransactions();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'transactions', auth);
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    console.log("Saving profile:", { uid: user.uid, gameId, gameName });
    try {
      await setDoc(doc(db, 'users', user.uid), {
        gameId,
        gameName
      }, { merge: true });
      alert("✅ Profile updated successfully!");
    } catch (err) {
      console.error("Save error:", err);
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`, auth);
    } finally {
      setSaving(false);
    }
  };

  if (!user) return (
    <div className="flex flex-col items-center justify-center p-20 text-center">
      <p className="mb-6 text-sm font-bold uppercase tracking-widest text-white/40">Please login to view your profile.</p>
      <button
        onClick={login}
        className="flex items-center justify-center gap-3 rounded-full bg-[#111] border border-white/10 px-8 py-4 text-sm font-black uppercase tracking-widest text-white shadow-xl hover:bg-white/5 transition-all active:scale-95"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92v-2.31z" fill="#4285F4" />
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
        </svg>
        Sign in with Google
      </button>
    </div>
  );
  if (loading) return <ProfileSkeleton />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="relative mb-12 overflow-hidden rounded-[2.5rem] border border-white/5 bg-[#111] p-8 lg:p-12">
        <div className="absolute inset-0 z-0 opacity-20">
          <img 
            src="https://images.unsplash.com/photo-1542751110-97427bbecf20?q=80&w=2084&auto=format&fit=crop" 
            alt="Profile background" 
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-[#111]/60 to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#FF4E00] mb-2">Player Profile</p>
            <h1 className="text-2xl sm:text-4xl font-black uppercase italic tracking-tighter lg:text-7xl whitespace-nowrap">
              {profile?.gameName || user?.displayName || 'Elite Warrior'}
            </h1>
          </div>
          <button 
            onClick={() => logout()}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-6 py-3 text-sm font-bold uppercase tracking-widest text-white/40 hover:bg-red-500/10 hover:text-red-500 transition-all"
          >
            <LogOut className="h-4 w-4" />
            Terminal Shutdown
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Profile Card */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl bg-[#111] border border-white/5 p-8">
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="relative mb-4">
                <img 
                  src={user.photoURL || ''} 
                  className="h-24 w-24 rounded-3xl border-2 border-[#FF4E00] object-cover" 
                  alt="Avatar" 
                />
                <div className="absolute -bottom-2 -right-2 rounded-xl bg-[#FF4E00] p-1.5 shadow-lg shadow-[#FF4E00]/20">
                  <Shield className="h-4 w-4 text-white" />
                </div>
              </div>
              <h2 className="text-2xl font-bold">{user.displayName}</h2>
              <p className="text-white/40 text-sm mb-4">{user.email}</p>
              <span className="rounded-full bg-[#FF4E00]/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-[#FF4E00]">
                {profile?.role || 'Player'}
              </span>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-white/40">Free Fire ID</label>
                <div className="relative">
                  <Gamepad2 className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/20" />
                  <input 
                    type="text" 
                    value={gameId}
                    onChange={(e) => setGameId(e.target.value)}
                    placeholder="Enter UID"
                    className="w-full rounded-2xl bg-white/5 border border-white/10 py-3 pl-12 pr-4 text-sm focus:border-[#FF4E00]/50 focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest text-white/40">In-Game Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/20" />
                  <input 
                    type="text" 
                    value={gameName}
                    onChange={(e) => setGameName(e.target.value)}
                    placeholder="Enter IGN"
                    className="w-full rounded-2xl bg-white/5 border border-white/10 py-3 pl-12 pr-4 text-sm focus:border-[#FF4E00]/50 focus:outline-none"
                  />
                </div>
              </div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white text-black py-4 font-black uppercase tracking-widest text-[10px] transition-all hover:bg-[#FF4E00] hover:text-white active:scale-95 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Update Details'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-3xl bg-[#111] border border-white/5 p-6">
              <Trophy className="mb-2 h-5 w-5 text-[#FF4E00]" />
              <div className="text-2xl font-black">{profile?.stats?.totalWins || 0}</div>
              <p className="text-[9px] uppercase tracking-widest text-white/40">Wins</p>
            </div>
            <div className="rounded-3xl bg-[#111] border border-white/5 p-6">
              <Gamepad2 className="mb-2 h-5 w-5 text-blue-500" />
              <div className="text-2xl font-black">{profile?.stats?.totalMatches || 0}</div>
              <p className="text-[9px] uppercase tracking-widest text-white/40">Matches</p>
            </div>
          </div>
        </div>

        {/* Wallet Section */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-3xl bg-[#FF4E00] p-8 text-black shadow-2xl shadow-[#FF4E00]/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-60">Available Balance</p>
                <h3 className="mt-1 text-5xl font-black tracking-tighter">৳ {(profile?.balance || 0).toLocaleString()}</h3>
              </div>
              <Wallet className="h-12 w-12 opacity-20" />
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Transaction Form */}
            <div className="rounded-3xl bg-[#111] border border-white/5 p-8">
              <div className="mb-8 flex gap-2 rounded-2xl bg-white/5 p-1">
                <button 
                  onClick={() => setWalletTab('deposit')}
                  className={cn(
                    "flex-1 rounded-xl py-3 text-[10px] font-black uppercase tracking-widest transition-all",
                    walletTab === 'deposit' ? "bg-white text-black" : "text-white/40 hover:text-white"
                  )}
                >
                  Add Money
                </button>
                <button 
                  onClick={() => setWalletTab('withdrawal')}
                  className={cn(
                    "flex-1 rounded-xl py-3 text-[10px] font-black uppercase tracking-widest transition-all",
                    walletTab === 'withdrawal' ? "bg-white text-black" : "text-white/40 hover:text-white"
                  )}
                >
                  Withdraw
                </button>
              </div>

              {walletTab === 'deposit' && (
                <div className="mb-8 rounded-2xl bg-[#FF4E00]/5 border border-[#FF4E00]/20 p-5">
                  <h4 className="mb-4 text-[10px] font-black uppercase tracking-[0.2em] text-[#FF4E00] flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    Payment Instructions
                  </h4>
                  <div className="space-y-3">
                    {appSettings ? (
                      <>
                        {appSettings.bkashNumber && (
                          <div className="flex items-center justify-between rounded-xl bg-black/40 p-3">
                            <div>
                              <p className="text-[8px] uppercase text-white/40">Bkash (Personal)</p>
                              <p className="text-sm font-bold font-mono">{appSettings.bkashNumber}</p>
                            </div>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(appSettings.bkashNumber);
                                alert("Number copied!");
                              }}
                              className="rounded-lg bg-white/5 px-3 py-1.5 text-[8px] font-bold uppercase hover:bg-white/10"
                            >
                              Copy
                            </button>
                          </div>
                        )}
                        {appSettings.nagadNumber && (
                          <div className="flex items-center justify-between rounded-xl bg-black/40 p-3">
                            <div>
                              <p className="text-[8px] uppercase text-white/40">Nagad (Personal)</p>
                              <p className="text-sm font-bold font-mono">{appSettings.nagadNumber}</p>
                            </div>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(appSettings.nagadNumber);
                                alert("Number copied!");
                              }}
                              className="rounded-lg bg-white/5 px-3 py-1.5 text-[8px] font-bold uppercase hover:bg-white/10"
                            >
                              Copy
                            </button>
                          </div>
                        )}
                        {appSettings.rocketNumber && (
                          <div className="flex items-center justify-between rounded-xl bg-black/40 p-3">
                            <div>
                              <p className="text-[8px] uppercase text-white/40">Rocket (Personal)</p>
                              <p className="text-sm font-bold font-mono">{appSettings.rocketNumber}</p>
                            </div>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(appSettings.rocketNumber);
                                alert("Number copied!");
                              }}
                              className="rounded-lg bg-white/5 px-3 py-1.5 text-[8px] font-bold uppercase hover:bg-white/10"
                            >
                              Copy
                            </button>
                          </div>
                        )}
                        {appSettings.upayNumber && (
                          <div className="flex items-center justify-between rounded-xl bg-black/40 p-3">
                            <div>
                              <p className="text-[8px] uppercase text-white/40">Upay (Personal)</p>
                              <p className="text-sm font-bold font-mono">{appSettings.upayNumber}</p>
                            </div>
                            <button 
                              onClick={() => {
                                navigator.clipboard.writeText(appSettings.upayNumber);
                                alert("Number copied!");
                              }}
                              className="rounded-lg bg-white/5 px-3 py-1.5 text-[8px] font-bold uppercase hover:bg-white/10"
                            >
                              Copy
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-xs text-white/20 italic">Loading payment numbers...</p>
                    )}
                    <p className="text-[9px] text-white/40 mt-2 leading-relaxed">
                      1. Copy administrative number<br/>
                      2. Send target amount via "Send Money"<br/>
                      3. Copy the TrxID and paste it below
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleTransactionRequest} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40">Amount (BDT)</label>
                  <input 
                    type="number"
                    required
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-2xl bg-white/5 border border-white/10 p-4 text-sm outline-none focus:border-[#FF4E00]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40">Payment Method</label>
                  <select 
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full rounded-2xl bg-white/5 border border-white/10 p-4 text-sm font-bold outline-none focus:border-[#FF4E00]"
                  >
                    <option value="Bkash">Bkash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Rocket">Rocket</option>
                    <option value="Upay">Upay</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40">
                    {walletTab === 'deposit' ? 'Your Bkash/Nagad Number' : 'Withdrawal Number'}
                  </label>
                  <input 
                    required
                    type="text"
                    placeholder="017XXXXXXXX"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full rounded-2xl bg-white/5 border border-white/10 p-4 text-sm outline-none focus:border-[#FF4E00]"
                  />
                </div>

                {walletTab === 'deposit' && (
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest text-white/40">Transaction ID (TrxID)</label>
                    <input 
                      required
                      placeholder="e.g. A1B2C3D4E5"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      className="w-full rounded-2xl bg-white/5 border border-white/10 p-4 text-sm outline-none focus:border-[#FF4E00]"
                    />
                  </div>
                )}

                <button
                  disabled={submittingRequest}
                  type="submit"
                  className="w-full rounded-2xl bg-[#FF4E00] py-4 font-black uppercase tracking-widest text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                >
                  {submittingRequest ? 'Processing...' : `Submit ${walletTab === 'deposit' ? 'Deposit' : 'Withdrawal'}`}
                </button>
              </form>
            </div>

            {/* History Section */}
            <div className="rounded-3xl bg-[#111] border border-white/5 p-8">
              <h3 className="mb-6 flex items-center gap-2 text-sm font-black uppercase tracking-[0.2em] text-white/40">
                <Clock className="h-4 w-4" />
                Transaction History
              </h3>
              
              <div className="space-y-6">
                {/* Pending Requests */}
                {transactions.filter(t => t.status === 'pending').length > 0 && (
                  <div>
                    <h4 className="mb-3 text-[9px] font-bold uppercase tracking-widest text-yellow-500/60">Pending Requests</h4>
                    <div className="space-y-2">
                    {transactions
                      .filter(tx => tx.status === 'pending')
                      .map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between rounded-2xl bg-yellow-500/5 p-4 border border-yellow-500/10">
                          <div className="flex items-center gap-3">
                            <Clock className="h-6 w-6 text-yellow-500" />
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-white">
                                    {tx.type.replace('_', ' ')}: ৳{tx.amount}
                                </p>
                                <p className="text-[8px] text-white/40">
                                    {tx.method} • {tx.accountNumber} • {tx.transactionId || 'No ID'}
                                </p>
                            </div>
                          </div>
                          <span className="text-[9px] font-bold text-yellow-500 uppercase">Pending</span>
                        </div>
                    ))}
                    </div>
                  </div>
                )}

                {/* All Activity */}
                <div>
                  <h4 className="mb-3 text-[9px] font-bold uppercase tracking-widest text-white/40">Activity Log</h4>
                  <div className="space-y-4">
                    {transactions.length === 0 ? (
                      <div className="py-8 text-center text-[10px] uppercase tracking-widest text-white/10 italic">
                        No transactions yet
                      </div>
                    ) : (
                      transactions.map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between rounded-2xl bg-white/5 p-4 border border-white/5">
                          <div className="flex items-center gap-3">
                            {tx.type === 'deposit' ? (
                              <ArrowDownCircle className={cn("h-8 w-8", tx.status === 'completed' ? "text-green-500" : "text-yellow-500")} />
                            ) : tx.type === 'match_fee' ? (
                              <Trophy className="h-8 w-8 text-blue-500/40" />
                            ) : (
                              <ArrowUpCircle className={cn("h-8 w-8", tx.status === 'completed' ? "text-[#FF4E00]" : "text-yellow-500")} />
                            )}
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-widest text-white">
                                {tx.type.replace('_', ' ')} • {tx.method}
                              </p>
                              <p className="text-[8px] text-white/40">
                                {tx.createdAt ? format(tx.createdAt.toDate(), 'MMM dd, HH:mm') : 'Creating...'}
                              </p>
                              {tx.transactionId && (
                                <p className="mt-0.5 text-[8px] font-mono text-white/20">
                                    Trx: {tx.transactionId}
                                </p>
                              )}
                              {tx.adminNote && (
                                <p className="mt-1 text-[8px] italic text-[#FF4E00]">
                                  Note: {tx.adminNote}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={cn(
                              "text-sm font-black tracking-tight",
                              tx.type === 'deposit' ? "text-green-500" : "text-[#FF4E00]"
                            )}>
                              {tx.type === 'deposit' ? '+' : '-'} ৳{tx.amount}
                            </p>
                            <div className={cn(
                              "mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[7px] font-bold uppercase tracking-wider",
                              tx.status === 'completed' ? "bg-green-500/10 text-green-500" :
                              tx.status === 'rejected' ? "bg-red-500/10 text-red-500" :
                              "bg-yellow-500/10 text-yellow-500"
                            )}>
                              {tx.status === 'completed' ? <CheckCircle2 className="h-2 w-2" /> :
                               tx.status === 'rejected' ? <XCircle className="h-2 w-2" /> :
                               <Clock className="h-2 w-2" />}
                              {tx.status}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Support Section */}
          <div className="rounded-3xl bg-[#111] border border-white/5 p-8 overflow-hidden relative">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-[#FF4E00]/5 blur-2xl" />
            
            <h3 className="mb-6 flex items-center gap-2 text-sm font-black uppercase tracking-[0.2em] text-white/40">
              <MessageCircle className="h-4 w-4" />
              Support & Help
            </h3>
            
            <div className="space-y-4">
              <p className="text-xs text-white/40 leading-relaxed">
                Having trouble with payments or tournament access? Contact our 24/7 support team.
              </p>
              
              <div className="grid gap-3">
                {appSettings?.whatsappNumber && (
                  <a 
                    href={`https://wa.me/${appSettings.whatsappNumber.replace('+', '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-2xl bg-[#25D366]/10 p-4 border border-[#25D366]/20 group transition-all hover:bg-[#25D366]/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-[#25D366] p-2 text-white">
                        <MessageCircle className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#25D366]">WhatsApp</p>
                        <p className="text-xs font-bold text-white/80">Chat with Admin</p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-white/20 group-hover:text-white transition-colors" />
                  </a>
                )}
                
                {appSettings?.telegramUsername && (
                  <a 
                    href={`https://t.me/${appSettings.telegramUsername}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-2xl bg-[#24A1DE]/10 p-4 border border-[#24A1DE]/20 group transition-all hover:bg-[#24A1DE]/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-[#24A1DE] p-2 text-white">
                        <Send className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#24A1DE]">Telegram</p>
                        <p className="text-xs font-bold text-white/80">Join Support Channel</p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-white/20 group-hover:text-white transition-colors" />
                  </a>
                )}

                {appSettings?.messengerUsername && (
                  <a 
                    href={`https://m.me/${appSettings.messengerUsername}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-2xl bg-[#0084FF]/10 p-4 border border-[#0084FF]/20 group transition-all hover:bg-[#0084FF]/20"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-[#0084FF] p-2 text-white">
                        <Facebook className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-[#0084FF]">Messenger</p>
                        <p className="text-xs font-bold text-white/80">Message on Facebook</p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-white/20 group-hover:text-white transition-colors" />
                  </a>
                )}
                
                {(!appSettings?.whatsappNumber && !appSettings?.telegramUsername && !appSettings?.messengerUsername) && (
                  <div className="text-center py-4 rounded-2xl bg-white/5 border border-white/5">
                    <p className="text-[10px] uppercase tracking-widest text-white/20 italic">Contact info coming soon</p>
                  </div>
                )}
              </div>
              
              {appSettings?.notice && (
                <div className="mt-4 rounded-xl bg-blue-500/5 p-4 border border-blue-500/10">
                  <p className="text-[10px] text-blue-400 font-medium italic leading-relaxed">
                    "{appSettings.notice}"
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

