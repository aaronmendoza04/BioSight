'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { LogOut, ChevronLeft, ChevronRight, X, UserCircle, Moon, Bell, Volume2, ShieldQuestion, Info, Bug, Upload, Trash2, Activity as ActivityIcon, Map as MapIcon, MessageSquare as MessageSquareIcon, User as UserIcon } from 'lucide-react';
import { prepareAvatarImage, uploadAvatar, deleteAvatarByUrl, isImageFile } from '../../utils/avatar';
import { createAppSupabaseClient } from '../../utils/supabaseClient';

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);

  const [notifications, setNotifications] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [sound, setSound] = useState(true);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmoji, setEditEmoji] = useState('🐾');
  const [editAvatarUrl, setEditAvatarUrl] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarError, setAvatarError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [avatarImageFailed, setAvatarImageFailed] = useState(false);

  // Updated to Forest/Mindoro-themed avatars
  const avatarOptions = ['🐾', '🐃', '🦅', '🐗', '🦎', '🦇', '🦋', '🐍', '🐸', '🦉', '🐒', '🐢'];

  const [supabase] = useState(() => createAppSupabaseClient());

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        setEditName(user.user_metadata?.full_name || '');
        setEditEmoji(user.user_metadata?.avatar_emoji || '🐾');
        setEditAvatarUrl(user.user_metadata?.avatar_url || null);
        setAvatarPreview(user.user_metadata?.avatar_url || null);
      }
    };
    fetchUser();

    const storedDarkMode = localStorage.getItem('biosight_dark') === 'true';
    setDarkMode(storedDarkMode);
    document.documentElement.classList.toggle('dark', storedDarkMode);
    const storedNotifications = localStorage.getItem('biosight_notif') === 'true';
    setNotifications(storedNotifications);
    setSound(localStorage.getItem('biosight_sound') !== 'false');

    if (storedNotifications && Capacitor.isNativePlatform()) {
      LocalNotifications.checkPermissions()
        .then((status) => {
          if (status.display !== 'granted') {
            setNotifications(false);
            localStorage.setItem('biosight_notif', 'false');
          }
        })
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    setAvatarImageFailed(false);
    return () => {
      if (avatarPreview?.startsWith('blob:')) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const openEditProfile = () => {
    setEditName(user?.user_metadata?.full_name || '');
    setEditEmoji(user?.user_metadata?.avatar_emoji || '🐾');
    setEditAvatarUrl(user?.user_metadata?.avatar_url || null);
    setAvatarFile(null);
    setAvatarPreview(user?.user_metadata?.avatar_url || null);
    setAvatarError('');
    setIsEditModalOpen(true);
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!isImageFile(file)) {
      setAvatarError('Please choose an image file.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setAvatarError('That photo is too large. Please choose one under 15 MB.');
      return;
    }

    setAvatarError('');
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const clearAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    setEditAvatarUrl(null);
    setAvatarError('');
  };

  const handleEmojiSelect = (emoji) => {
    setEditEmoji(emoji);
    if (avatarFile || avatarPreview) clearAvatar();
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!editName.trim() || !user) return;

    setIsSaving(true);
    setAvatarError('');
    let uploadedAvatarUrl = null;

    try {
      let nextAvatarUrl = editAvatarUrl;

      if (avatarFile) {
        const preparedFile = await prepareAvatarImage(avatarFile);
        uploadedAvatarUrl = await uploadAvatar(supabase, user.id, preparedFile);
        nextAvatarUrl = uploadedAvatarUrl;
      }

      const { data, error } = await supabase.auth.updateUser({
        data: {
          full_name: editName.trim(),
          avatar_emoji: editEmoji,
          avatar_url: nextAvatarUrl || null,
        },
      });

      if (error) throw error;

      if (editAvatarUrl && editAvatarUrl !== nextAvatarUrl) {
        await deleteAvatarByUrl(supabase, editAvatarUrl).catch(() => {});
      }

      if (data?.user) {
        setUser(data.user);
        setEditAvatarUrl(nextAvatarUrl || null);
        setAvatarFile(null);
        setAvatarPreview(nextAvatarUrl || null);
        setIsEditModalOpen(false);
      }
    } catch (error) {
      if (uploadedAvatarUrl) {
        await deleteAvatarByUrl(supabase, uploadedAvatarUrl).catch(() => {});
      }
      console.error('Profile update failed:', error);
      setAvatarError(error.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleDarkMode = () => {
    const newVal = !darkMode;
    setDarkMode(newVal);
    localStorage.setItem('biosight_dark', newVal);
    if (newVal) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  };

  const toggleNotifications = async () => {
    const newVal = !notifications;

    if (newVal) {
      try {
        // 1. NATIVE ANDROID LOGIC
        if (Capacitor.isNativePlatform()) {
          
          // First, check the current status
          let permStatus = await LocalNotifications.checkPermissions();
          
          // If not already granted, request it
          if (permStatus.display !== 'granted') {
            permStatus = await LocalNotifications.requestPermissions();
          }

          if (permStatus.display === 'granted') {
            setNotifications(true);
            localStorage.setItem('biosight_notif', 'true');
            window.dispatchEvent(new Event('biosight:notif-changed'));
            
            try {
              await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
            } catch (cancelError) {
              // Nothing scheduled yet — safe to ignore.
            }

            // Schedule the daily morning reminder
            await LocalNotifications.schedule({
              notifications: [
                {
                  title: "BioSight Expeditions",
                  body: "Your daily wildlife expeditions have reset! Time to explore.",
                  id: 1,
                  schedule: { allowWhileIdle: true, on: { hour: 8, minute: 0 } }, 
                }
              ]
            });
            await LocalNotifications.schedule({
              notifications: [
                {
                  title: "BioSight",
                  body: "Push notifications are now enabled! You'll get alerts for likes, comments, and post approvals.",
                  id: 9999,
                  autoCancel: true,
                }
              ]
            });
            alert("Push notifications enabled! You'll get a daily reminder and instant alerts.");
          } else {
            alert("Permission denied. Please enable notifications in your Android App Settings.");
          }
        } 
        // 2. WEB FALLBACK LOGIC
        else if ('Notification' in window) {
          const permission = await Notification.requestPermission();
          if (permission === 'granted') {
            setNotifications(true);
            localStorage.setItem('biosight_notif', 'true');
            window.dispatchEvent(new Event('biosight:notif-changed'));
          } else {
            alert("Please enable notifications in your browser settings.");
          }
        }
      } catch (error) {
        console.error("Notification Error:", error);
        alert("Setup failed. Ensure your AndroidManifest contains the POST_NOTIFICATIONS permission.");
      }
    } else {
      // TURN OFF
      setNotifications(false);
      localStorage.setItem('biosight_notif', 'false');
      window.dispatchEvent(new Event('biosight:notif-changed'));
      if (Capacitor.isNativePlatform()) {
        try {
          const pending = await LocalNotifications.getPending();
          if (pending.notifications.length > 0) {
            await LocalNotifications.cancel({ notifications: pending.notifications });
          }
        } catch (e) {
          console.error("Cancel Notification Error:", e);
        }
      }
    }
  };

  const toggleSound = () => {
    const newVal = !sound;
    setSound(newVal);
    localStorage.setItem('biosight_sound', newVal);
  };

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to log out?")) {
      await supabase.auth.signOut();
      router.refresh();
      router.replace('/login');
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 pb-32 transition-colors duration-500 font-sans relative overflow-x-hidden selection:bg-emerald-500/30 dark:bg-slate-950 dark:text-white">
      
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-400/10 dark:bg-emerald-500/5 blur-[120px] pointer-events-none"></div>

      <header className="relative overflow-hidden rounded-b-[2.5rem] bg-gradient-to-br from-emerald-900 via-emerald-700 to-green-600 px-4 pb-20 pt-6 text-white shadow-xl shadow-emerald-900/20 sm:px-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />

        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.back()}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition-all duration-300 hover:scale-105 hover:bg-white/20"
              >
                <ChevronLeft size={20} strokeWidth={2.5} />
              </button>
              <h1 className="text-2xl font-black tracking-tight">Settings</h1>
            </div>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.12em] text-emerald-50 backdrop-blur-md">
              Explorer settings
            </span>
          </div>
        </div>
      </header>

      <main className="relative z-20 mx-auto -mt-10 max-w-3xl space-y-6 px-4 pb-32 sm:px-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
        
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl p-6 rounded-[2rem] border border-white dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-black/20 flex flex-col sm:flex-row items-center sm:justify-between gap-4 transition-all">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 bg-gradient-to-tr from-emerald-500 to-green-600 rounded-[1.5rem] flex items-center justify-center text-4xl shadow-md text-white overflow-hidden">
              {user?.user_metadata?.avatar_url && !avatarImageFailed ? (
                <img
                  src={user.user_metadata.avatar_url}
                  alt={`${user?.user_metadata?.full_name || 'User'} profile`}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarImageFailed(true)}
                />
              ) : (
                user?.user_metadata?.avatar_emoji || "🐾"
              )}
            </div>
            <div className="text-center sm:text-left">
              <h2 className="font-black text-xl text-slate-800 dark:text-white truncate">
                {user?.user_metadata?.full_name || "Bio Explorer"}
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {user?.email}
              </p>
            </div>
          </div>
          <button 
            onClick={openEditProfile}
            className="w-full sm:w-auto bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-5 py-2.5 rounded-full font-bold text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            Edit Profile
          </button>
        </div>

        <section>
          <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest mb-3 ml-2">Preferences</h3>
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2rem] border border-white dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-black/20 overflow-hidden">
            
            <ToggleRow icon={Bell} iconColor="text-rose-500" bg="bg-rose-50 dark:bg-rose-500/10" label="Push Notifications" active={notifications} onToggle={toggleNotifications} />
            <div className="h-px bg-slate-50 dark:bg-slate-800/50 mx-4"></div>
            <ToggleRow icon={Moon} iconColor="text-indigo-500" bg="bg-indigo-50 dark:bg-indigo-500/10" label="Dark Mode" active={darkMode} onToggle={toggleDarkMode} />
            <div className="h-px bg-slate-50 dark:bg-slate-800/50 mx-4"></div>
            <ToggleRow icon={Volume2} iconColor="text-emerald-500" bg="bg-emerald-50 dark:bg-emerald-500/10" label="App Sounds" active={sound} onToggle={toggleSound} />
            
          </div>
        </section>

        <section>
          <h3 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-widest mb-3 ml-2">Support</h3>
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2rem] border border-white dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-black/20 overflow-hidden">
            
            <LinkRow icon={ShieldQuestion} label="Help Center" onClick={() => window.location.href = "mailto:info@mbcfi.org.ph"} />
            <div className="h-px bg-slate-50 dark:bg-slate-800/50 mx-4"></div>
            <LinkRow icon={Bug} label="Report a Bug" onClick={() => window.location.href = "mailto:info@mbcfi.org.ph"} />
            <div className="h-px bg-slate-50 dark:bg-slate-800/50 mx-4"></div>
            <div className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-default">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-500">
                  <Info size={18} />
                </div>
                <span className="font-bold text-sm text-slate-700 dark:text-slate-200">Version</span>
              </div>
              <span className="text-xs font-bold text-slate-400">1.0.0</span>
            </div>
            
          </div>
        </section>

        <button 
          onClick={handleLogout}
          className="w-full py-4 rounded-full font-bold text-sm bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors flex items-center justify-center gap-2"
        >
          <LogOut size={18} strokeWidth={2.5} /> Log Out
        </button>
      </main>

      {isEditModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 sm:p-0 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] w-full max-w-sm p-6 shadow-2xl relative animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-300 border border-white/20 dark:border-slate-800">
            
            <button 
              onClick={() => setIsEditModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full hover:bg-slate-200 transition-colors"
            >
              <X size={18} strokeWidth={2.5} />
            </button>
            
            <h3 className="font-black text-xl text-slate-800 dark:text-white mb-6">Edit Profile</h3>
            
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Display Name</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all shadow-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Profile Photo</label>
                <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div className="w-20 h-20 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-600 flex items-center justify-center text-4xl text-white shadow-sm">
                    {avatarPreview && !avatarImageFailed ? (
                      <img
                        src={avatarPreview}
                        alt="Profile preview"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarImageFailed(true)}
                      />
                    ) : (
                      editEmoji
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className={`flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold text-white transition-colors ${isSaving ? 'bg-emerald-400 cursor-wait' : 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer'}`}>
                      <Upload size={14} strokeWidth={2.5} />
                      {avatarPreview ? 'Change photo' : 'Upload photo'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        disabled={isSaving}
                        className="sr-only"
                      />
                    </label>
                    {avatarPreview && (
                      <button
                        type="button"
                        onClick={clearAvatar}
                        disabled={isSaving}
                        className="flex w-full items-center justify-center gap-2 rounded-full border border-rose-200 dark:border-rose-500/30 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                      >
                        <Trash2 size={14} strokeWidth={2.5} /> Remove photo
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 ml-1 text-[10px] font-medium leading-relaxed text-slate-400">
                  Your photo is cropped into a square and compressed automatically. JPG or PNG up to 15 MB.
                </p>
                {avatarError && (
                  <p className="mt-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                    {avatarError}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 ml-1">Or choose an emoji</label>
                <div className="grid grid-cols-6 gap-2 bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
                  {avatarOptions.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      aria-label={`Use ${emoji} as your avatar`}
                      onClick={() => handleEmojiSelect(emoji)}
                      disabled={isSaving}
                      className={`text-2xl flex items-center justify-center h-12 rounded-xl transition-all disabled:opacity-50 ${
                        editEmoji === emoji && !avatarPreview
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 scale-110 shadow-sm border border-emerald-300 dark:border-emerald-500/50' 
                          : 'hover:bg-slate-200 dark:hover:bg-slate-700 hover:scale-105 opacity-70 hover:opacity-100'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <p className="mt-2 ml-1 text-[10px] font-medium text-slate-400">
                  Picking an emoji removes your custom photo.
                </p>
              </div>

              <button 
                type="submit"
                disabled={isSaving}
                className="w-full py-4 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-full font-bold text-sm shadow-md shadow-emerald-500/20 hover:scale-[1.02] transition-all disabled:opacity-50"
              >
                {isSaving ? (avatarFile ? 'Uploading photo...' : 'Saving...') : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="pointer-events-none fixed bottom-0 left-0 z-50 w-full px-4 pb-5 sm:px-6">
        <nav className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-full border border-white/40 bg-white/90 p-2 shadow-2xl shadow-slate-900/10 backdrop-blur-xl transition-all duration-300 dark:border-slate-800/80 dark:bg-slate-900/90">
          <NavPill href="/dashboard" icon={ActivityIcon} label="Home" active />
          <NavPill href="/map" icon={MapIcon} label="Map" />
          <NavPill href="/chat" icon={MessageSquareIcon} label="Chat" />
          <NavPill href="/profile" icon={UserIcon} label="Profile" />
        </nav>
      </div>
    </div>
  );
}

function NavPill({ href, icon: Icon, label, active }) {
  return (
    <Link
      href={href}
      className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 outline-none transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        active
          ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md shadow-emerald-500/25'
          : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
      }`}
    >
      <Icon
        size={20}
        strokeWidth={active ? 2.5 : 2}
        className={active ? 'animate-in zoom-in duration-300' : ''}
      />
      {active && (
        <span className="animate-in fade-in slide-in-from-left-2 text-sm font-bold tracking-wide duration-300">
          {label}
        </span>
      )}
    </Link>
  );
}

function ToggleRow({ icon: Icon, iconColor, bg, label, active, onToggle }) {
  return (
    <div className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
      <div className="flex items-center gap-4">
        <div className={`w-10 h-10 rounded-2xl ${bg} flex items-center justify-center`}>
          <Icon size={18} className={iconColor} />
        </div>
        <span className="font-bold text-sm text-slate-700 dark:text-slate-200">{label}</span>
      </div>
      <button 
        onClick={onToggle} 
        className={`relative w-12 h-6 rounded-full transition-colors duration-300 ${active ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'}`}
      >
        <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform duration-300 ${active ? 'translate-x-6' : 'translate-x-0'}`}></div>
      </button>
    </div>
  );
}

function LinkRow({ icon: Icon, label, onClick }) {
  return (
    <button onClick={onClick} className="w-full p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition text-left group">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-2xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-500 group-hover:text-emerald-500 transition-colors">
          <Icon size={18} />
        </div>
        <span className="font-bold text-sm text-slate-700 dark:text-slate-200">{label}</span>
      </div>
      <ChevronRight size={18} className="text-slate-400 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
    </button>
  );
}