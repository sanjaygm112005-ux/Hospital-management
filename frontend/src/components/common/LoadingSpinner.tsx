import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner: React.FC<{ label?: string }> = ({ label = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-3">
    <Loader2 className="w-7 h-7 animate-spin text-teal-600" />
    <p className="text-sm font-medium">{label}</p>
  </div>
);
