'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { createBrowserClient } from '@supabase/ssr';
import { useRouter } from 'next/navigation';
import { identifySpecies } from '../actions/identifySpecies';
import { saveToVault, removeFromVault } from '../../utils/offlineVault';
import { playSuccessChime } from '../../utils/sound';
import { buildSpeciesLessonHref } from '../../utils/speciesLesson';
import { ArrowLeft, ArrowRight, BookOpen, MapPin, Camera, Upload, X, ScanLine, Sparkles, AlertTriangle, ShieldCheck, CheckCircle2, Info, Archive, Mic, Square } from 'lucide-react';

// 1. UNIVERSAL COMPRESSION ENGINE
const compressImage = (dataUrl, maxWidth = 1200, quality = 0.7) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxWidth || height > maxWidth) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxWidth) / height);
          height = maxWidth;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
  });
};

export default function ScannerPage() {
  const [image, setImage] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [scanMode, setScanMode] = useState('species'); // 'species' | 'scat' | 'sound' | 'footprint'
  const [audioDataUrl, setAudioDataUrl] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioStreamRef = useRef(null);

  const fileInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const [locationCoords, setLocationCoords] = useState(null);
  const [locationName, setLocationName] = useState(null);

  // 2. BULLETPROOF DIGITAL ZOOM STATE
  const [zoom, setZoom] = useState(1);

  const router = useRouter();
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const transferredImage = localStorage.getItem('vault_transfer_image');
      if (transferredImage) {
        setImage(transferredImage);
        localStorage.removeItem('vault_transfer_image');
      }
    }
    return () => stopCamera();
  }, []);

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setLocationCoords({ latitude, longitude });
          try {
            const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
            if (!res.ok) throw new Error("Network response was not ok");
            const data = await res.json();
            const realName = data.city || data.locality || data.principalSubdivision || "Mindoro, Philippines";
            setLocationName(realName);
          } catch (error) {
            console.error("Geocoding failed:", error);
            setLocationName("Philippines");
          }
        },
        (error) => {
          console.warn("GPS Error/Denied:", error);
          setLocationName("Unknown Location");
        }
      );
    } else {
      setLocationName("GPS Not Supported");
    }
  };

  const startCamera = async () => {
    setIsCameraActive(true);
    setZoom(1); // Reset zoom when starting
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      streamRef.current = stream;
      
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 100);

      getLocation();
    } catch (err) {
      setIsCameraActive(false);
      console.error("Camera access denied or failed:", err);
      alert("Could not access the camera. Please check your browser permissions.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
    setZoom(1);
  };

  const handleZoomChange = (e) => {
    setZoom(Number(e.target.value));
  };

  // 3. DIGITAL CROP CAPTURE
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      
      canvas.width = vw;
      canvas.height = vh;
      const ctx = canvas.getContext('2d');
      
      // Calculate the center crop based on the current zoom level
      const sourceWidth = vw / zoom;
      const sourceHeight = vh / zoom;
      const sourceX = (vw - sourceWidth) / 2;
      const sourceY = (vh - sourceHeight) / 2;
      
      // Draw only the zoomed-in portion
      ctx.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, vw, vh);
      
      const rawDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      
      compressImage(rawDataUrl).then((compressedDataUrl) => {
        setImage(compressedDataUrl);
        setResult(null);
        setSaved(false);
        stopCamera();
      });
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      getLocation();
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressedDataUrl = await compressImage(reader.result);
        setImage(compressedDataUrl);
        setResult(null);
        setSaved(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const executeOfflineVaultSave = async () => {
    try {
      await saveToVault(image, "Pending Offline Scan");
      alert("You are offline, Explorer! We saved this picture to your Offline Vault. You can scan it later when you have Wi-Fi.");
      setImage(null);
    } catch (err) {
      console.error("Failed to save to vault", err);
      alert("Failed to save offline. Please try again.");
    }
  };

  // 2b. SCAT + SOUND AUDIO HELPERS (record mic -> decode -> encode 16-bit PCM WAV -> base64 data URL)
  const audioBufferToWavDataUrl = async (arrayBuffer) => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    const numOfChan = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const numFrames = audioBuffer.length;
    const bytesPerSample = 2;
    const blockAlign = numOfChan * bytesPerSample;
    const dataSize = numFrames * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);
    const writeString = (offset, str) => { for (let i = 0; i < str.length; i++) { view.setUint8(offset + i, str.charCodeAt(i)); } };
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numOfChan, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);
    const channelData = [];
    for (let c = 0; c < numOfChan; c++) { channelData.push(audioBuffer.getChannelData(c)); }
    let offset = 44;
    for (let i = 0; i < numFrames; i++) {
      for (let c = 0; c < numOfChan; c++) {
        const s = Math.max(-1, Math.min(1, channelData[c][i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }
    }
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) { binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)); }
    return `data:audio/wav;base64,${btoa(binary)}`;
  };

  const startAudioRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone API is not available in this WebView.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      // Android WebView does not support every recording container/codec.
      // Hardcoding audio/webm can make MediaRecorder throw, which previously
      // looked like a microphone-permission error. Pick a supported type.
      const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported
        ? candidates.find((type) => MediaRecorder.isTypeSupported(type))
        : null;

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        try {
          const blobType = recorder.mimeType || supportedMime || 'audio/webm';
          const blob = new Blob(audioChunksRef.current, { type: blobType });
          const arrayBuffer = await blob.arrayBuffer();
          const dataUrl = await audioBufferToWavDataUrl(arrayBuffer);
          setAudioDataUrl(dataUrl);
        } catch (err) {
          console.error('Audio conversion failed', err);
          alert('Recording finished but the audio could not be processed. Please try recording again.');
        }
        if (audioStreamRef.current) { audioStreamRef.current.getTracks().forEach((t) => t.stop()); audioStreamRef.current = null; }
        setIsRecording(false);
      };
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Mic access failed', err);
      if (audioStreamRef.current) { audioStreamRef.current.getTracks().forEach((t) => t.stop()); audioStreamRef.current = null; }
      setIsRecording(false);

      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        alert('Microphone access was denied. Please allow the microphone in Settings > Apps > BioSight > Permissions, then try again.');
      } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        alert('No microphone was found on this device.');
      } else if (name === 'NotReadableError' || name === 'AbortError') {
        alert('The microphone is busy or unavailable. Close other apps using it and try again.');
      } else {
        alert(`Could not start recording (${name || err?.message || 'unknown error'}). Please try again.`);
      }
    }
  };

  const stopAudioRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') { mediaRecorderRef.current.stop(); }
  };

  const handleAudioUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => { setAudioDataUrl(reader.result); };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    if (scanMode === 'sound') {
      if (!audioDataUrl) return;

      if (!navigator.onLine) {
        alert("You are offline. Sound analysis needs an internet connection.");
        return;
      }

      setAnalyzing(true);
      setResult(null);

      try {
        const data = await identifySpecies(null, audioDataUrl, 'sound');

        if (data?.error && data.error.includes("Network error")) {
          setAnalyzing(false);
          return; 
        }

        playSuccessChime(); 
        setResult(data);
      } finally {
        setAnalyzing(false);
      }
      return;
    }

    if (!image) return;

    if (!navigator.onLine) {
      await executeOfflineVaultSave();
      return; 
    }

    setAnalyzing(true);
    setResult(null);

    try {
      const data = await identifySpecies(image, null, scanMode);

      if (data?.error && data.error.includes("Network error")) {
        await executeOfflineVaultSave();
        setAnalyzing(false);
        return; 
      }

      playSuccessChime(); 
      setResult(data);
    } catch (error) {
      await executeOfflineVaultSave();
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!result || !image) return;
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert("You must be logged in to save.");
        setSaving(false);
        return;
      }
      
      const res = await fetch(image);
      const blob = await res.blob();
      const file = new File([blob], "sighting.jpg", { type: "image/jpeg" });
      const fileName = `${Date.now()}-sighting.jpg`;
      
      const { error: uploadError } = await supabase.storage.from('sightings').upload(fileName, file);
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage.from('sightings').getPublicUrl(fileName);
      
      let confidenceScore = typeof result.accuracy_confidence === 'string' 
        ? parseInt(result.accuracy_confidence.replace('%', '')) 
        : (result.accuracy_confidence || 0);

      const isDangerous = result.danger_level === 'Venomous' || result.danger_level === 'Poisonous' || result.danger_level === 'Dangerous' || result.danger_level === 'Aggressive' || result.danger_level === 'Toxic';
      let finalStatus = (confidenceScore >= 90 && !isDangerous) ? 'Verified' : 'Pending';

      const { error: dbError } = await supabase.from('sightings').insert([{
        user_id: user.id,
        user_name: user.user_metadata?.full_name || 'Bio Explorer',
        common_name: result.common_name,
        local_name: result.local_name || 'N/A',
        fun_fact_tagalog: result.fun_fact_tagalog || null,
        danger_level: result.danger_level,
        species_name: result.common_name,
        danger_status: result.danger_level,
        description: result.fun_fact,
        scientific_name: result.scientific_name,
        conservation_status: result.conservation_status,
        confidence: confidenceScore,
        image_url: publicUrl,
        status: finalStatus,
        gps_latitude: locationCoords?.latitude || null,
        gps_longitude: locationCoords?.longitude || null,
        location: locationName || "Mindoro, Philippines",
        created_at: new Date().toISOString()
      }]);

      if (dbError) throw dbError;
      
      setSaved(true);
      
      if (finalStatus === 'Verified') {
        alert("Awesome! The AI verified your discovery!");
      } else {
        alert("Saved! Sent to the Admin for review.");
      }

      if (typeof window !== 'undefined') {
        const transferId = localStorage.getItem('vault_transfer_id');
        if (transferId) {
          await removeFromVault(transferId);
          localStorage.removeItem('vault_transfer_id');
        }
      }

    } catch (err) {
      console.error(err);
      alert("Save failed: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const getConfidenceColor = (confidence) => {
    const text = (confidence || '').toString().toLowerCase();
    if (text.includes('low') || text.includes('poor')) return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30';
    if (text.includes('medium') || text.includes('moderate')) return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30';
    return 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30';
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-stone-50 pb-32 font-sans text-slate-800 selection:bg-emerald-500/30 dark:bg-slate-950 dark:text-white">
      
      <div className="pointer-events-none fixed left-[-10%] top-[10%] h-[50%] w-[60%] rounded-full bg-emerald-400/10 blur-[120px] dark:bg-emerald-500/5"></div>
      <div className="pointer-events-none fixed bottom-[20%] right-[-10%] h-[40%] w-[50%] rounded-full bg-green-500/10 blur-[120px] dark:bg-lime-500/5"></div>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-emerald-200/60 bg-emerald-50/70 px-6 py-4 backdrop-blur-xl transition-colors duration-500 dark:border-emerald-800/50 dark:bg-emerald-950/60">
        <Link href="/dashboard">
          <button className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm transition-all hover:scale-105 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ArrowLeft size={20} strokeWidth={2.5} />
          </button>
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-emerald-200/70 bg-white/80 px-4 py-2 shadow-sm backdrop-blur-md dark:border-emerald-800/60 dark:bg-emerald-950/50">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
              {locationName || "Locating..."}
            </span>
          </div>
          <Link href="/vault">
            <button className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm transition-all hover:scale-105 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400">
              <Archive size={18} strokeWidth={2.5} />
            </button>
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-md space-y-6 px-6 pt-6 sm:max-w-lg">
        
        <div className="mb-2 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
            <Sparkles size={12} /> AI Wildlife Identification
          </span>
          <h1 className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-green-600 bg-clip-text text-3xl font-black tracking-tight text-transparent dark:from-emerald-300 dark:via-emerald-400 dark:to-green-400">
            Scanner Lens
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">Capture or upload wildlife, plants, or fungi to identify.</p>
        </div>

        <div className="animate-in zoom-in-95 rounded-[2rem] border border-white/80 bg-white/80 p-3 shadow-xl shadow-slate-200/50 backdrop-blur-xl duration-700 dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-black/20">
          {/* Scan mode selector */}
          <div className="mb-3 flex flex-wrap gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50/70 p-1 dark:border-emerald-800/60 dark:bg-emerald-950/50">
            {[
              { id: 'species', label: 'Species Scan' },
              { id: 'scat', label: 'Scat Scan' },
              { id: 'sound', label: 'Sound Analysis' },
              { id: 'footprint', label: 'Footprint Scan' },
            ].map((m) => (
              <button key={m.id} type="button" onClick={() => setScanMode(m.id)} className={`flex-1 min-w-[90px] rounded-full px-2 py-1.5 text-[9px] font-black uppercase tracking-[0.14em] transition-all ${scanMode === m.id ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md' : 'text-emerald-600 dark:text-emerald-300'}`}>
                {m.label}
              </button>
            ))}
          </div>

          <div className="relative flex aspect-[3/4] w-full flex-col items-center justify-center overflow-hidden rounded-[1.75rem] border border-emerald-200/50 bg-emerald-50/60 dark:border-emerald-800/50 dark:bg-emerald-950/40">
            
            {image ? (
              <>
                <img src={image} alt="Scan Preview" className="w-full h-full object-cover" />
                <button 
                  onClick={() => { setImage(null); setResult(null); }}
                  className="absolute top-4 right-4 w-10 h-10 bg-black/40 backdrop-blur-md text-white rounded-full flex items-center justify-center hover:bg-black/60 transition-colors z-20"
                >
                  <X size={20} strokeWidth={2.5} />
                </button>
              </>
            ) : isCameraActive ? (
              <div className="relative w-full h-full bg-black overflow-hidden">
                {/* 4. CSS ZOOM IMPLEMENTATION */}
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  className="w-full h-full object-cover transition-transform duration-200 origin-center" 
                  style={{ transform: `scale(${zoom})` }}
                />
                <canvas ref={canvasRef} className="hidden" />
                
                {/* UNCONDITIONAL ZOOM UI SLIDER */}
                <div className="absolute right-4 top-1/2 -translate-y-1/2 h-48 bg-black/40 backdrop-blur-md rounded-full py-4 px-2 flex flex-col items-center justify-between z-20 border border-white/20">
                  <span className="text-white text-xs font-bold mb-2">+5x</span>
                  <input 
                    type="range" 
                    min="1" 
                    max="5" 
                    step="0.1" 
                    value={zoom} 
                    onChange={handleZoomChange}
                    className="w-1 h-24 appearance-none bg-white/30 rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-emerald-400 [&::-webkit-slider-thumb]:rounded-full cursor-pointer"
                    style={{ writingMode: 'bt-lr', WebkitAppearance: 'slider-vertical' }}
                  />
                  <span className="text-white text-xs font-bold mt-2">1x</span>
                </div>

                <div className="absolute bottom-6 left-0 right-0 flex justify-center items-center z-20">
                  <button 
                    onClick={capturePhoto}
                    className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full border-2 border-white flex items-center justify-center hover:scale-105 active:scale-95 transition-all p-1"
                  >
                    <div className="w-full h-full bg-white rounded-full shadow-inner"></div>
                  </button>
                </div>
                <button 
                  onClick={stopCamera}
                  className="absolute top-4 left-4 w-10 h-10 bg-black/40 backdrop-blur-md text-white rounded-full flex items-center justify-center hover:bg-black/60 transition-colors z-20"
                >
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4 w-full px-6">
                <button 
                  onClick={startCamera}
                  className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 py-4 font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02] hover:shadow-emerald-500/40 active:scale-[0.99]"
                >
                  <Camera size={20} className="transition-transform group-hover:scale-110" /> Live Camera
                </button>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="group flex w-full items-center justify-center gap-3 rounded-2xl border border-emerald-200 bg-white/80 py-4 font-bold text-emerald-700 shadow-sm transition-all hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-800/60 dark:text-emerald-300 dark:hover:bg-slate-800"
                >
                  <Upload size={20} className="transition-transform group-hover:-translate-y-1" /> Upload Photo
                </button>
              </div>
            )}

            {!image && !isCameraActive && (
              <div className="pointer-events-none absolute inset-6 rounded-[1.5rem]">
                <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-2xl border-l-2 border-t-2 border-emerald-400/50" />
                <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl border-r-2 border-t-2 border-emerald-400/50" />
                <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-2xl border-b-2 border-l-2 border-emerald-400/50" />
                <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-2xl border-b-2 border-r-2 border-emerald-400/50" />
              </div>
            )}

            {analyzing && (
              <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md z-30 flex flex-col items-center justify-center">
                <div className="relative w-20 h-20 flex items-center justify-center mb-4">
                  <div className="absolute inset-0 border-4 border-emerald-500/30 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin"></div>
                  <Sparkles className="text-emerald-500 animate-pulse" size={24} />
                </div>
                <p className="text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest text-xs animate-pulse">
                  AI Analyzing...
                </p>
              </div>
            )}
          </div>

            {scanMode === 'sound' && (
              <div className="mt-4 rounded-[1.75rem] border border-emerald-200/50 bg-emerald-50/60 p-4 dark:border-emerald-800/50 dark:bg-emerald-950/40">
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400 mb-3">Sound Analysis</p>
                {audioDataUrl ? (
                  <div className="flex items-center gap-3">
                    <audio controls src={audioDataUrl} className="w-full" />
                    <button type="button" onClick={() => setAudioDataUrl(null)} className="shrink-0 rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-[10px] font-bold text-rose-600 uppercase tracking-widest">Clear</button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {isRecording ? (
                      <button type="button" onClick={stopAudioRecording} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-500 py-3 text-xs font-bold text-white shadow-lg shadow-rose-500/20">
                        <Square size={14} /> Stop Recording
                      </button>
                    ) : (
                      <button type="button" onClick={startAudioRecording} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-500/20">
                        <Mic size={16} /> Record Animal Sound
                      </button>
                    )}
                    <button type="button" onClick={() => audioInputRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-white/80 py-3 text-xs font-bold text-emerald-700 shadow-sm">
                      <Upload size={16} /> Upload Sound File
                    </button>
                  </div>
                )}
                <p className="mt-2 text-[9px] font-medium text-slate-500 dark:text-slate-400">Record the animal&apos;s call or upload a sound file to pair with the scat photo.</p>
              </div>
            )}
          <input type="file" ref={fileInputRef} accept="image/*" className="hidden" onChange={handleImageUpload} />
          <input type="file" ref={audioInputRef} accept="audio/*" className="hidden" onChange={handleAudioUpload} />

          {!result && (
            <button 
              onClick={handleScan}
              disabled={scanMode === 'sound' ? !audioDataUrl || analyzing : !image || analyzing}
              className={`w-full py-4 mt-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all duration-300 ${
                !image 
                  ? 'bg-emerald-50/60 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed border border-emerald-100/70 dark:border-slate-700' 
                  : 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:scale-[1.02]'
              }`}
            >
              {analyzing ? 'Processing Data...' : (
                <>
                  {scanMode === 'species' && <><ScanLine size={18} /> Identify Species</>}
                  {scanMode === 'scat' && <><ScanLine size={18} /> Identify Scat</>}
                  {scanMode === 'sound' && <><ScanLine size={18} /> Analyze Sound</>}
                  {scanMode === 'footprint' && <><ScanLine size={18} /> Identify Footprint</>}
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex items-start gap-2 rounded-2xl border border-emerald-100/70 bg-emerald-50/70 p-3 dark:border-emerald-500/10 dark:bg-emerald-500/5">
          <Info size={16} className="mt-0.5 shrink-0 text-emerald-500 dark:text-emerald-400" />
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
            <strong className="text-slate-700 dark:text-slate-300">Disclaimer:</strong> BioBot AI can occasionally make misidentifications. Always maintain a safe distance from unknown wildlife and plants, and verify with experts if unsure.
          </p>
        </div>

        {result && (
          <div className="animate-in slide-in-from-bottom-8 duration-700">
            {result.error ? (
              <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-[1.75rem] p-6 flex flex-col items-center text-center shadow-sm">
                <AlertTriangle size={32} className="text-rose-500 mb-3" />
                <p className="text-rose-700 dark:text-rose-400 font-bold">{result.error}</p>
                <button onClick={() => {setImage(null); setResult(null);}} className="mt-4 text-xs font-bold text-rose-500 uppercase tracking-widest hover:underline">Try Again</button>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/90 p-6 shadow-xl shadow-slate-200/50 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/85 dark:shadow-black/20">
                
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>

                <div className="flex justify-between items-start mb-6 relative z-10">
                  <div className="pr-4">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-full uppercase tracking-widest mb-2 border border-emerald-100 dark:border-emerald-500/20">
                      <Sparkles size={12} /> Discovery Match
                    </span>
                    <h2 className="text-2xl font-black text-slate-800 dark:text-white leading-tight">
                      {result.common_name}
                    </h2>
                    {result.local_name && result.local_name !== 'N/A' && (
                      <p className="text-emerald-600 dark:text-emerald-400 font-bold text-sm mt-0.5">
                        Local Name: {result.local_name}
                      </p>
                    )}
                    <p className="text-slate-500 dark:text-slate-400 font-medium text-xs mt-1">
                      {result.scientific_name}
                    </p>
                  </div>
                  
                  <div className={`flex flex-col items-center justify-center w-14 h-14 rounded-2xl shrink-0 border ${
                    result.danger_level === 'Safe' 
                      ? 'bg-emerald-50 border-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400' 
                      : 'bg-rose-50 border-rose-100 text-rose-600 dark:bg-rose-500/10 dark:border-rose-500/20 dark:text-rose-400'
                  }`}>
                    {result.danger_level === 'Safe' ? <ShieldCheck size={20} /> : <AlertTriangle size={20} />}
                    <span className="text-[8px] font-bold uppercase mt-1 tracking-wider text-center px-1 break-words">{result.danger_level}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-6 relative z-10">
                  <div className="flex flex-col justify-center rounded-2xl border border-emerald-100/70 bg-emerald-50/70 p-3 dark:border-emerald-500/10 dark:bg-emerald-500/5">
                    <p className="text-emerald-600/70 dark:text-emerald-300/70 text-[9px] font-bold uppercase tracking-widest mb-0.5">Status</p>
                    <p className="text-emerald-900 dark:text-emerald-100 font-bold text-xs truncate">{result.conservation_status}</p>
                  </div>
                  
                  <div className={`border p-3 rounded-2xl flex flex-col justify-center ${getConfidenceColor(result.accuracy_confidence)}`}>
                    <p className="text-[9px] font-bold uppercase tracking-widest mb-0.5 opacity-80">AI Confidence</p>
                    <p className="font-bold text-xs truncate">{result.accuracy_confidence}</p>
                  </div>
                </div>

                <div className="relative z-10 mb-6 space-y-3 rounded-2xl border border-emerald-100/70 bg-emerald-50/60 p-4 dark:border-emerald-500/10 dark:bg-emerald-500/5">
                  <p className="text-slate-700 dark:text-slate-300 font-medium text-sm leading-relaxed">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-2">Fact:</span>
                    {result.fun_fact}
                  </p>
                  {result.fun_fact_tagalog && (
                    <>
                      <div className="h-px bg-emerald-200/50 dark:bg-emerald-800/50 w-full"></div>
                      <p className="text-slate-700 dark:text-slate-300 font-medium text-sm leading-relaxed">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-2">Kaalaman:</span>
                        {result.fun_fact_tagalog}
                      </p>
                    </>
                  )}
                </div>

                {scanMode !== 'sound' && (
                <button 
                  onClick={handleSave}
                  disabled={saving || saved}
                  className={`relative z-10 flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold transition-all duration-300 ${
                    saved 
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400' 
                      : 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/20 hover:scale-[1.02] hover:shadow-emerald-500/40'
                  }`}
                >
                  {saved ? (
                    <><CheckCircle2 size={18} /> Saved to Profile</>
                  ) : saving ? (
                    'Archiving...'
                  ) : (
                    'Save to Profile'
                  )}
                </button>
                )}

                <Link
                  href={buildSpeciesLessonHref({
                    commonName: result.common_name,
                    scientificName: result.scientific_name,
                    localName: result.local_name,
                    conservationStatus: result.conservation_status,
                    dangerLevel: result.danger_level,
                  })}
                  className="relative z-10 mt-3 flex w-full items-center gap-3 rounded-[1.5rem] border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-left transition-all hover:bg-emerald-100 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/15"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400">
                    <BookOpen size={19} strokeWidth={2.5} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-black text-emerald-900 dark:text-emerald-100">
                      Learn more about this species
                    </span>
                    <span className="mt-0.5 block text-[10px] font-semibold leading-snug text-emerald-700/80 dark:text-emerald-300/80">
                      BioBot field course · 3-question quiz · Species Expert badge
                    </span>
                  </span>
                  <ArrowRight
                    size={17}
                    className="shrink-0 text-emerald-600 dark:text-emerald-400"
                    strokeWidth={2.5}
                  />
                </Link>

                {saved && (
                  <Link
                    href="/profile"
                    className="relative z-10 mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white py-3 text-sm font-bold text-emerald-700 transition-all hover:bg-emerald-50 dark:border-emerald-500/20 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
                  >
                    View in Profile <ArrowRight size={16} strokeWidth={2.5} />
                  </Link>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
