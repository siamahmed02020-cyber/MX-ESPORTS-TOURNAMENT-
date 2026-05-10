import React, { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { MessageCircle, Send, Facebook } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function FloatingSupport() {
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'settings'), (snap) => {
      if (!snap.empty) {
        setSettings(snap.docs[0].data());
      }
    });
    return () => unsub();
  }, []);

  if (!settings) return null;

  const { whatsappNumber, telegramUsername, messengerUsername } = settings;

  return (
    <div className="fixed bottom-24 right-4 z-[100] flex flex-col items-center gap-3 lg:bottom-8 lg:right-8">
      <AnimatePresence>
        {messengerUsername && (
          <motion.a
            key="messenger"
            href={`https://m.me/${messengerUsername}`}
            target="_blank"
            rel="noreferrer"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0084FF] text-white shadow-xl"
            title="Messenger"
          >
            <Facebook className="h-6 w-6" />
          </motion.a>
        )}

        {telegramUsername && (
          <motion.a
            key="telegram"
            href={`https://t.me/${telegramUsername}`}
            target="_blank"
            rel="noreferrer"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-[#24A1DE] text-white shadow-xl"
            title="Telegram"
          >
            <Send className="h-6 w-6" />
          </motion.a>
        )}

        {whatsappNumber && (
          <motion.a
            key="whatsapp"
            href={`https://wa.me/${whatsappNumber.replace('+', '')}`}
            target="_blank"
            rel="noreferrer"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-2xl shadow-[#25D366]/40"
            title="WhatsApp"
          >
            <MessageCircle className="h-7 w-7" />
            <div className="absolute -inset-1 animate-ping rounded-full bg-[#25D366]/20" />
          </motion.a>
        )}
      </AnimatePresence>
    </div>
  );
}
