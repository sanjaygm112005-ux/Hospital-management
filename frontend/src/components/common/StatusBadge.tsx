import React from 'react';

const STATUS_STYLES: Record<string, string> = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Refunded: 'bg-slate-100 text-slate-600 border-slate-200',
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Occupied: 'bg-rose-50 text-rose-700 border-rose-200',
  Reserved: 'bg-amber-50 text-amber-700 border-amber-200',
  'Under Maintenance': 'bg-slate-100 text-slate-600 border-slate-200',
  Maintenance: 'bg-slate-100 text-slate-600 border-slate-200',
  Admitted: 'bg-rose-50 text-rose-700 border-rose-200',
  Discharged: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Transferred: 'bg-sky-50 text-sky-700 border-sky-200',
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}
    >
      {status}
    </span>
  );
};
