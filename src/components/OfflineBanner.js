'use client';
import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';

function subscribe(callback) {
  window.addEventListener('offline', callback);
  window.addEventListener('online', callback);
  return () => {
    window.removeEventListener('offline', callback);
    window.removeEventListener('online', callback);
  };
}

function getSnapshot() {
  return !navigator.onLine;
}

function getServerSnapshot() {
  return false;
}

export default function OfflineBanner() {
  const isOffline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!isOffline) return null;

  return (
    <div className="relative z-[100] w-full animate-in slide-in-from-top-4">
      <div className="bg-rose-500 text-white px-4 py-2.5 text-center text-sm font-bold flex items-center justify-center gap-2 shadow-md">
        <WifiOff size={16} className="shrink-0" />
        <span>You are offline, Explorer! Downloaded field courses still work; AI scans and chat need internet.</span>
      </div>
    </div>
  );
}
