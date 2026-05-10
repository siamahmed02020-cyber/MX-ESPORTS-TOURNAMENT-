
import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface TournamentActionsProps {
  tournament: any;
  updateStatus: (id: string, status: string) => void;
  deleteTournament: (id: string) => void;
}

export const TournamentActions: React.FC<TournamentActionsProps> = ({ tournament, updateStatus, deleteTournament }) => {
  const [isOpen, setIsOpen] = useState(false);

  const statuses = ['upcoming', 'open', 'ongoing', 'completed'];

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="rounded-lg bg-black border border-white/10 px-3 py-1.5 text-xs font-bold uppercase text-white outline-none hover:border-[#FF4E00]"
      >
        {tournament.status}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-[2rem] border border-white/10 bg-[#111] p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="font-bold text-white uppercase tracking-widest text-sm">Update Status</h3>
              <button onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-2 mb-8">
              {statuses.map(status => (
                <button
                  key={status}
                  onClick={() => { updateStatus(tournament.id, status); setIsOpen(false); }}
                  className={cn(
                    "w-full flex items-center justify-between rounded-xl px-4 py-3 text-sm font-bold uppercase",
                    tournament.status === status ? "bg-[#FF4E00] text-black" : "bg-white/5 text-white/60 hover:bg-white/10"
                  )}
                >
                  {status}
                  {tournament.status === status && <div className="h-2 w-2 rounded-full bg-black" />}
                </button>
              ))}
            </div>

            <button
              onClick={() => { deleteTournament(tournament.id); setIsOpen(false); }}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-red-500/10 py-3 text-red-500 font-bold uppercase text-xs hover:bg-red-500 hover:text-white transition-all"
            >
              <Trash2 className="h-4 w-4" />
              Delete Tournament
            </button>
          </div>
        </div>
      )}
    </>
  );
};
