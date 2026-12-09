import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { db } from '../firebase';
import { doc, getDoc, setDoc, updateDoc, increment, Timestamp } from 'firebase/firestore';

const COUNTED_KEY = 'hp:visitCountedMonth';
let visitRun: Promise<number> | null = null;

function readCountedMonth() {
  try { return localStorage.getItem(COUNTED_KEY); } catch { return null; }
}

function saveCountedMonth(monthKey: string) {
  try { localStorage.setItem(COUNTED_KEY, monthKey); } catch { /* not remembered; fine */ }
}

// Shows how many visitors this month. Each browser is counted once per month,
// so reloads and page changes don't inflate the number.
export function VisitorCounter() {
  const [visitors, setVisitors] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const today = new Date();
    const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`; // e.g. "2026-01"
    const counterRef = doc(db, 'siteStats', 'visitorCounter');

    const run = async () => {
      const snap = await getDoc(counterRef);
      const data = snap.exists() ? snap.data() : null;
      const sameMonth = data?.currentMonth === monthKey;
      const current = sameMonth ? (data?.count || 0) : 0;

      if (readCountedMonth() === monthKey) return current; // already counted this month

      if (!data) {
        await setDoc(counterRef, { currentMonth: monthKey, count: 1, lastReset: Timestamp.now() });
      } else if (!sameMonth) {
        await updateDoc(counterRef, { currentMonth: monthKey, count: 1, lastReset: Timestamp.now() });
      } else {
        await updateDoc(counterRef, { count: increment(1) });
      }
      saveCountedMonth(monthKey);
      return current + 1;
    };

    // Share one run per page load (React dev mode mounts effects twice).
    visitRun ??= run();
    visitRun
      .then((count) => { if (!cancelled) setVisitors(count); })
      .catch((error) => {
        console.error('Error counting visit:', error);
        if (!cancelled) setFailed(true);
      });

    return () => { cancelled = true; };
  }, []);

  if (failed) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex items-center justify-center space-x-3 text-gold"
    >
      <Sparkles className="h-5 w-5 animate-pulse" />
      <span className="text-lg font-medium">
        {visitors === null ? 'Counting wizards...' : `${visitors.toLocaleString()} wizards have visited this month`}
      </span>
      <Sparkles className="h-5 w-5 animate-pulse" />
    </motion.div>
  );
}
