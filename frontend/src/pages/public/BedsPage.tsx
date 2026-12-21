import React from 'react';
import { BedDouble, ShieldCheck } from 'lucide-react';
import { BedBoard } from '../../components/common/BedBoard';

export const BedsPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="bg-gradient-to-br from-sky-900 to-teal-800 rounded-3xl p-8 md:p-10 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-teal-200 text-xs font-semibold">
            <BedDouble className="w-4 h-4" /> Bapuji Hospital, Davangere • Ward &amp; Bed Facility (DEMO DATA)
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold">Hospital Bed &amp; Ward Dashboard</h1>
          <p className="text-sm text-sky-100 leading-relaxed">
            Browse ICU, General Ward, Private Room, Semi-Private Room, and Emergency bed counts for this Bapuji Hospital, Davangere academic demonstration. Live hospital systems are not connected.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-xs text-teal-100 shrink-0">
          <ShieldCheck className="w-4 h-4 text-teal-300" />
          DEMO DATA • Patient identities redacted
        </div>
      </div>

      <BedBoard mode="public" />
    </div>
  );
};
