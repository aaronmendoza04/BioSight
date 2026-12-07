'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { ArrowLeft, View, Info, Sparkles, Box } from 'lucide-react';

export default function ARPage() {
  const marineModels = [
    {
      id: 1,
      name: "Sea Turtle",
      scientific: "Chelonioidea",
      description: "Sea turtles are ancient marine reptiles that inhabit all of the world's oceans except the polar regions.",
      src: "/sea_turtle.glb", 
      poster: "https://images.unsplash.com/photo-1437622368342-7a3d73a34c8f?q=80&w=600&auto=format&fit=crop",
      emoji: "🐢"
    },
    {
      id: 2,
      name: "Great White Shark",
      scientific: "Carcharodon carcharias",
      description: "Known for its size, this shark is a top predator in the marine ecosystem.",
      src: "/great_white_shark.glb",
      poster: "https://images.unsplash.com/photo-1560275619-4662e36fa65c?q=80&w=600&auto=format&fit=crop",
      emoji: "🦈"
    },
    {
      id: 3,
      name: "Bottlenose Dolphin",
      scientific: "Tursiops truncatus",
      description: "Highly intelligent and social marine mammals known for their playful behavior and complex communication.",
      src: "/model_61a_-_bottlenose_dolphin.glb",
      poster: "data:image/jpeg;base64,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",
      emoji: "🐬"
    },
    {
      id: 4,
      name: "Ocellaris Clownfish",
      scientific: "Amphiprion ocellaris",
      description: "Small, brightly colored fish that form unique symbiotic relationships with sea anemones for protection.",
      src: "/clownfish.glb",
      poster: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR1KHBK1hAFoEAvMgBL9IA5e1aXahFdWiXGvg&s",
      emoji: "🐠"
    },
    {
      id: 5,
      name: "Giant Manta Ray",
      scientific: "Mobula birostris",
      description: "The largest type of ray in the world, known for their graceful swimming and massive wingspan.",
      src: "/manta.glb",
      poster: "https://cdn.discovermagazine.com/assets/image/51252/Untitled_design_-_2023-08-22T122806.667-x.jpg",
      emoji: "🌊"
    },
    {
      id: 6,
      name: "Brain Coral",
      scientific: "Mussidae",
      description: "Spheroid-shaped corals whose grooved surface resembles a brain. They are crucial reef-building organisms.",
      src: "/brain_coral.glb",
      poster: "https://images.unsplash.com/photo-1546026423-cc4642628d2b?q=80&w=600&auto=format&fit=crop",
      emoji: "🧠"
    }
  ];

  const [activeModel, setActiveModel] = useState(marineModels[0]);

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 text-slate-800 dark:text-white pb-20 font-sans transition-colors duration-500 overflow-x-hidden relative selection:bg-cyan-500/30">
      
      {/* IMPORTS GOOGLE'S AR VIEWER SCRIPT */}
      <Script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.4.0/model-viewer.min.js" />
      
      {/* AMBIENT BACKGROUND */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-400/10 dark:bg-cyan-500/5 blur-[120px] pointer-events-none z-0"></div>
      
      {/* HEADER */}
      <div className="sticky top-0 z-40 px-6 py-4 flex items-center gap-4 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xl border-b border-white/20 dark:border-slate-800/50 transition-colors duration-500">
        <Link href="/dashboard">
          <button className="w-10 h-10 bg-white/50 dark:bg-slate-800/50 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 shadow-sm hover:scale-105 transition-all text-slate-600 dark:text-slate-300">
            <ArrowLeft size={20} strokeWidth={2.5} />
          </button>
        </Link>
        <h1 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-blue-600 truncate">
          AR Visualizer
        </h1>
      </div>

      {/* 3D / AR VIEWER AREA */}
      <div className="w-full h-[50vh] sm:h-[55vh] relative z-10 bg-slate-100/50 dark:bg-slate-900/50">
        <model-viewer
          src={activeModel.src}
          ar
          ar-modes="webxr scene-viewer quick-look"
          camera-controls
          tone-mapping="neutral"
          poster={activeModel.poster}
          shadow-intensity="1"
          auto-rotate
          style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
        >
          {/* Custom AR Button - Fluid Pill Style */}
          <button slot="ar-button" className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white px-6 py-3 rounded-full font-bold text-sm shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 hover:scale-[1.02] transition-all flex items-center gap-2 uppercase tracking-wider whitespace-nowrap">
            <View size={18} strokeWidth={2.5} />
            View in Space
          </button>
        </model-viewer>
      </div>

      {/* INFO AND CONTROLS (Floating Glass Card) */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-8 relative z-20">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-[2.5rem] p-6 sm:p-8 shadow-xl shadow-slate-200/40 dark:shadow-black/20 border border-white dark:border-slate-800 transition-all duration-300 animate-in slide-in-from-bottom-8 duration-700">
          
          {/* Model Details */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-12 h-12 bg-gradient-to-tr from-cyan-400 to-blue-500 rounded-2xl flex items-center justify-center text-white text-2xl shadow-sm">
                {activeModel.emoji}
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-800 dark:text-white tracking-tight leading-none">
                  {activeModel.name}
                </h2>
                <p className="text-cyan-600 dark:text-cyan-400 font-bold text-xs tracking-widest uppercase mt-1">
                  {activeModel.scientific}
                </p>
              </div>
            </div>
            
            <div className="bg-cyan-50/50 dark:bg-slate-800/50 p-5 rounded-[1.5rem] border border-cyan-100 dark:border-slate-700/50 mt-5">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-3">
                <Info className="text-cyan-500 shrink-0 mt-0.5" size={18} strokeWidth={2.5} />
                {activeModel.description}
              </p>
            </div>
            
            <div className="flex justify-center mt-5">
              <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-4 py-1.5 rounded-full font-bold uppercase tracking-widest flex items-center gap-1.5">
                <Sparkles size={12} /> Drag to rotate · Pinch to zoom
              </span>
            </div>
          </div>

          {/* Staggered Grid to pick different animals */}
          <div className="flex items-center gap-2 mb-4 px-1">
            <Box size={18} className="text-cyan-500" />
            <h3 className="text-slate-800 dark:text-white font-bold text-sm uppercase tracking-wider">
              Available Models
            </h3>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {marineModels.map((model) => (
              <div 
                key={model.id}
                onClick={() => setActiveModel(model)}
                className={`group relative overflow-hidden rounded-[1.5rem] cursor-pointer border transition-all duration-300 flex flex-col ${
                  activeModel.id === model.id 
                    ? 'border-cyan-500 shadow-md shadow-cyan-500/20 scale-[1.02] bg-white dark:bg-slate-800' 
                    : 'border-slate-200 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/30 hover:bg-white dark:hover:bg-slate-800 hover:border-cyan-300 dark:hover:border-cyan-700 hover:-translate-y-1'
                }`}
              >
                {/* Image Header */}
                <div className="h-24 bg-slate-200 dark:bg-slate-700 relative overflow-hidden border-b border-slate-100 dark:border-slate-700/50">
                  <img src={model.poster} alt={model.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out opacity-90 group-hover:opacity-100" />
                  
                  {/* Active Glow Overlay */}
                  {activeModel.id === model.id && (
                    <div className="absolute inset-0 bg-cyan-500/10 mix-blend-overlay"></div>
                  )}

                  <div className="absolute top-2 right-2 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md w-7 h-7 rounded-full flex items-center justify-center text-sm shadow-sm">
                    {model.emoji}
                  </div>
                </div>
                
                {/* Text Footer */}
                <div className="p-3 text-center flex-1 flex items-center justify-center">
                  <span className={`text-xs font-bold leading-tight ${
                    activeModel.id === model.id ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-700 dark:text-slate-300'
                  }`}>
                    {model.name}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
        </div>
      </div>
    </div>
  );
}