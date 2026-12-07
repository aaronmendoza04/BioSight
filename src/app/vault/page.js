'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Trash2, UploadCloud, WifiOff, Scan } from 'lucide-react';
import { getVaultItems, removeFromVault } from '../../utils/offlineVault';

export default function OfflineVaultPage() {
  const router = useRouter();
  const [savedScans, setSavedScans] = useState([]);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    loadVault();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const loadVault = async () => {
    const items = await getVaultItems();
    setSavedScans(items);
  };

  const handleDelete = async (id) => {
    await removeFromVault(id);
    loadVault(); // Refresh the list
  };

  // THE MAGIC BRIDGE TO THE SCANNER
  const handleScanNow = (scanItem) => {
    if (!isOnline) {
      alert("You need an internet connection to scan!");
      return;
    }

    if (typeof window !== 'undefined') {
      // Pin the image and its ID to local memory
      localStorage.setItem('vault_transfer_image', scanItem.image);
      localStorage.setItem('vault_transfer_id', scanItem.id);
      
      // Teleport the user to the scanner
      router.push('/scanner');
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-slate-950 p-6 text-slate-800 dark:text-white">
      <header className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <button className="w-10 h-10 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-sm border border-slate-200 dark:border-slate-700">
              <ArrowLeft size={20} />
            </button>
          </Link>
          <h1 className="text-2xl font-black text-emerald-600">Offline Vault</h1>
        </div>
        {!isOnline && (
          <span className="flex items-center gap-2 text-xs font-bold bg-rose-100 text-rose-600 px-3 py-1.5 rounded-full">
            <WifiOff size={14} /> Offline
          </span>
        )}
      </header>

      {savedScans.length === 0 ? (
        <div className="text-center py-20 opacity-50">
          <UploadCloud size={48} className="mx-auto mb-4" />
          <p className="font-bold">Your vault is empty.</p>
          <p className="text-sm">Pictures taken offline will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {savedScans.map((scan) => (
            <div key={scan.id} className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm border border-slate-200 dark:border-slate-800 flex gap-4 items-center">
              <img src={scan.image} alt="Saved scan" className="w-20 h-20 object-cover rounded-xl bg-slate-100" />
              
              <div className="flex-1">
                <h3 className="font-bold text-sm mb-1">Pending Scan</h3>
                <p className="text-[10px] text-slate-400 font-medium mb-3">{scan.date}</p>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleScanNow(scan)}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${isOnline ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                  >
                    <Scan size={14} /> Scan
                  </button>
                  <button 
                    onClick={() => handleDelete(scan.id)}
                    className="w-8 h-8 flex items-center justify-center bg-rose-50 text-rose-500 rounded-lg hover:bg-rose-100 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}