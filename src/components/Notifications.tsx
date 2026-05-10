import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot, updateDoc, doc, limit, writeBatch } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { useAuth } from './AuthProvider';
import { Bell, Trophy, Calendar, Info, Settings, ShieldCheck, CheckSquare, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { cn, handleFirestoreError, OperationType } from '../lib/utils';
import { Link, useNavigate } from 'react-router-dom';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'match' | 'registration' | 'update' | 'system';
  isRead: boolean;
  link?: string;
  createdAt: any;
}

export function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification));
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.isRead).length);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'notifications', auth);
    });

    return () => unsub();
  }, [user]);

  const markAsRead = async (id: string, isRead: boolean, link?: string) => {
    if (!isRead) {
      try {
        await updateDoc(doc(db, 'notifications', id), { isRead: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`, auth);
      }
    }
    if (link) {
      setIsOpen(false);
      navigate(link);
    }
  };

  const markAllAsRead = async () => {
    const unreadNotifications = notifications.filter(n => !n.isRead);
    if (unreadNotifications.length === 0) return;

    const batch = writeBatch(db);
    unreadNotifications.forEach(notif => {
      batch.update(doc(db, 'notifications', notif.id), { isRead: true });
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications', auth);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'match': return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 'registration': return <CheckSquare className="h-5 w-5 text-green-500" />;
      case 'update': return <Info className="h-5 w-5 text-blue-500" />;
      case 'system': return <Settings className="h-5 w-5 text-gray-400" />;
      default: return <Bell className="h-5 w-5 text-white/60" />;
    }
  };

  if (!user) return null;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative rounded-full p-2 text-white/60 transition-colors hover:bg-white/5 hover:text-white"
      >
        <Bell className="h-6 w-6" />
        {unreadCount > 0 && (
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF4E00] text-[10px] font-bold text-white shadow-lg"
          >
            {unreadCount}
          </motion.div>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-40 lg:hidden"
            />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 top-full mt-4 z-50 w-80 overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0A] shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 p-4">
                <h3 className="font-bold uppercase tracking-tight text-white">Notifications</h3>
                {unreadCount > 0 && (
                  <div className="flex gap-2">
                    <button 
                      onClick={markAllAsRead}
                      className="text-xs text-[#FF4E00] hover:text-white transition-colors"
                    >
                      Mark all as read
                    </button>
                    <span className="rounded-full bg-[#FF4E00]/20 px-2 py-0.5 text-xs font-bold text-[#FF4E00]">
                      {unreadCount} new
                    </span>
                  </div>
                )}
              </div>

              <div className="max-h-[60vh] overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-white/40">
                    <Bell className="mx-auto mb-2 h-8 w-8 opacity-20" />
                    No notifications yet
                  </div>
                ) : (
                  <div className="flex flex-col">
                    {notifications.map((notif) => (
                      <button
                        key={notif.id}
                        onClick={() => markAsRead(notif.id, notif.isRead, notif.link)}
                        className={cn(
                          "flex items-start gap-4 border-b border-white/5 p-4 text-left transition-colors hover:bg-white/5",
                          !notif.isRead ? "bg-[#FF4E00]/5" : "opacity-75"
                        )}
                      >
                        <div className="mt-1 flex-shrink-0">
                          {getIcon(notif.type)}
                        </div>
                        <div className="flex-1 space-y-1">
                          <p className={cn(
                            "text-sm font-semibold", 
                            !notif.isRead ? "text-white" : "text-white/70"
                          )}>
                            {notif.title}
                          </p>
                          <p className="text-xs text-white/50 line-clamp-2">
                            {notif.message}
                          </p>
                          <p className="text-[10px] text-white/30 uppercase tracking-wider">
                            {notif.createdAt ? format(notif.createdAt.toDate(), 'MMM d, h:mm a') : 'Just now'}
                          </p>
                        </div>
                        {!notif.isRead && (
                          <div className="h-2 w-2 flex-shrink-0 rounded-full bg-[#FF4E00]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
