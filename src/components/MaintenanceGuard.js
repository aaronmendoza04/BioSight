'use client';
import { useEffect, useState } from 'react';
import { createAppSupabaseClient } from '../utils/supabaseClient';
import { usePathname } from 'next/navigation';
import { Settings, Sparkles } from 'lucide-react';

export default function MaintenanceGuard({ children }) {
  const [isMaintenance, setIsMaintenance] = useState(false);
  const pathname = usePathname();
  const supabase = createAppSupabaseClient();

  useEffect(() => {
    const checkSystemStatus = async () => {
      const { data, error } = await supabase
        .from('system_settings')
        .select('maintenance_mode')
        .eq('id', 1)
        .single();
        
      if (error) {
        console.error("Database Error (Maintenance Check):", error.message);
      }

      if (data && data.maintenance_mode === true) {
        setIsMaintenance(true);
      } else {
        setIsMaintenance(false);
      }
    };

    checkSystemStatus();
  }, [pathname]);

  // Rule 1: Always allow access to ANY /admin routes
  if (pathname?.startsWith('/admin')) {
    return <>{children}</>;
  }

  // Rule 2: If Maintenance is ON, show the lockdown screen 
  if (isMaintenance) {
    return (
      <>
        {/* We render the maintenance screen over the entire viewport */}
        <div className="fixed inset-0 z-[9999] min-h-screen flex flex-col items-center justify-center text-center p-6 bg-stone-50 dark:bg-slate-950 transition-colors duration-500 font-sans overflow-hidden selection:bg-emerald-500/30">
          
          {/* Ambient Background Glows */}
          <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-500/20 dark:bg-emerald-500/10 blur-[120px] pointer-events-none animate-pulse" style={{ animationDuration: '7s' }}></div>
          <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-green-400/20 dark:bg-lime-500/10 blur-[120px] pointer-events-none animate-pulse" style={{ animationDuration: '5s', animationDelay: '1s' }}></div>
          
          {/* Glassmorphic Maintenance Card */}
          <div className="relative z-10 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-8 md:p-10 rounded-[2.5rem] border border-white/60 dark:border-slate-800 shadow-2xl shadow-slate-200/50 dark:shadow-black/40 max-w-md w-full animate-in zoom-in-95 duration-700 ease-out">
              
              {/* Floating Maintenance Icon */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-24 h-24 bg-gradient-to-tr from-emerald-400 to-green-600 rounded-3xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/30 rotate-3 hover:-rotate-3 transition-transform duration-500">
                <Settings size={40} strokeWidth={1.5} className="animate-[spin_6s_linear_infinite]" />
                <Sparkles size={16} className="absolute top-4 right-4 text-emerald-100 animate-pulse" />
              </div>

              <h1 className="text-3xl font-black mb-3 mt-8 text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600 tracking-tight">
                System Upgrade
              </h1>
              
              <p className="text-slate-500 dark:text-slate-400 font-medium mb-8 leading-relaxed text-sm">
                BioSight is currently receiving a vital ecosystem update. Field operations and explorer tools are resting right now. Please check back soon!
              </p>
              
              {/* Fluid Progress Bar */}
              <div className="w-full bg-slate-100 dark:bg-slate-800/50 h-3 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700/50 shadow-inner">
                  <div className="bg-gradient-to-r from-emerald-400 to-green-500 w-full h-full rounded-full animate-pulse shadow-sm"></div>
              </div>
              
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-4 uppercase tracking-widest font-bold">
                Optimizing Environment...
              </p>
          </div>
        </div>
        
        {/* We hide the normal app content in the DOM so hydration doesn't fail */}
        <div className="hidden">{children}</div>
      </>
    );
  }

  // Rule 3: Normal operation (Maintenance is OFF)
  return <>{children}</>;
}