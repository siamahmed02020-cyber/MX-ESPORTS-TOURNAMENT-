import React from 'react';
import { motion } from 'motion/react';
import { useAuth } from './AuthProvider';
import { Activity, Shield, Wifi } from 'lucide-react';

export const GamingLayout = ({ children }: { children: React.ReactNode }) => {
  const { profile } = useAuth();

  return (
    <div className="relative min-h-screen bg-black overflow-x-hidden font-sans text-white selection:bg-[#FF4E00] selection:text-white">
      {/* Global Background Image */}
      <div 
        className="fixed inset-0 z-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'url("https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2070&auto=format&fit=crop")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          mixBlendMode: 'screen'
        }}
      />

      {/* Dynamic Background Glow */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -left-[10%] -top-[10%] h-[40%] w-[40%] rounded-full bg-[#FF4E00]/5 blur-[120px] animate-pulse-glow" />
        <div className="absolute -right-[10%] -bottom-[10%] h-[50%] w-[50%] rounded-full bg-blue-500/5 blur-[150px] animate-pulse-glow" />
      </div>

      {/* Retro Scanlines Overlay */}
      <div className="fixed inset-0 gaming-scanlines z-[100] opacity-10 mix-blend-overlay" />

      {/* Decorative HUD Corners */}
      <div className="fixed inset-0 pointer-events-none z-[110] p-4 lg:p-8">
        <div className="relative h-full w-full">
          {/* Top Left */}
          <div className="gaming-corner top-0 left-0 border-t-2 border-l-2 opacity-40" />
          {/* Top Right */}
          <div className="gaming-corner top-0 right-0 border-t-2 border-r-2 opacity-40" />
          {/* Bottom Left */}
          <div className="gaming-corner bottom-0 left-0 border-b-2 border-l-2 opacity-40" />
          {/* Bottom Right */}
          <div className="gaming-corner bottom-0 right-0 border-b-2 border-r-2 opacity-40" />
          
          {/* HUD Data Elements */}
          <div className="absolute top-0 left-12 h-[1px] w-32 bg-gradient-to-r from-[#FF4E00] to-transparent opacity-20" />
          <div className="absolute bottom-0 right-12 h-[1px] w-32 bg-gradient-to-l from-[#FF4E00] to-transparent opacity-20" />
          <div className="absolute top-12 left-0 w-[1px] h-32 bg-gradient-to-b from-[#FF4E00] to-transparent opacity-20" />
          <div className="absolute bottom-12 right-0 w-[1px] h-32 bg-gradient-to-t from-[#FF4E00] to-transparent opacity-20" />

          {/* HUD Status Bar */}
          <div className="absolute bottom-4 right-4 hidden lg:flex items-center gap-6 text-[8px] font-black uppercase tracking-[0.3em] text-white/20">
            <div className="flex items-center gap-2">
              <Activity className="h-3 w-3 text-[#FF4E00]" />
              <span>System: Nominal</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="h-3 w-3 text-blue-500" />
              <span>Shield: Active</span>
            </div>
            <div className="flex items-center gap-2">
              <Wifi className="h-3 w-3 text-green-500" />
              <span>Ping: 12ms</span>
            </div>
          </div>

          <div className="absolute top-4 right-4 hidden lg:block">
             <div className="flex flex-col items-end gap-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4E00]">Battle Station</span>
                <span className="text-[8px] font-mono text-white/40 uppercase">Lat: 23.8103° N | Lon: 90.4125° E</span>
             </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="relative z-10">
        {children}
      </main>

      {/* Vignette Overlay */}
      <div className="fixed inset-0 pointer-events-none z-50 bg-[radial-gradient(circle_at_center,_transparent_60%,_black_95%)] opacity-40" />
    </div>
  );
};
