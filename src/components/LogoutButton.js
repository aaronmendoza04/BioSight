'use client';
import { createAppSupabaseClient } from '../utils/supabaseClient';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export default function LogoutButton() {
  const router = useRouter();
  const supabase = createAppSupabaseClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
    router.push('/login'); // Redirect to login screen
  };

  return (
    <button 
      onClick={handleLogout}
      className="flex items-center gap-2 text-red-500 font-bold bg-red-50 px-4 py-2 rounded-xl hover:bg-red-100 transition w-full justify-center"
    >
      <LogOut size={18} />
      Sign Out
    </button>
  );
}