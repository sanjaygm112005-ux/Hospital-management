import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  BarChart3,
  BedDouble,
  Building2,
  ClipboardList,
  Plus,
  Printer,
  Search,
  Settings2,
  Trash2,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import type {
  AdmissionRecord,
  BedOccupancyReport,
  BedsSummary,
  Department,
  HospitalBed,
  HospitalWard,
  User,
} from '../../types';
import { LoadingSpinner } from './LoadingSpinner';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';

interface BedBoardProps {
  mode: 'public' | 'patient' | 'doctor' | 'admin';
  patients?: User[];
  departments?: Department[];
  onChanged?: () => void;
}

const BED_CATEGORIES = [
  'All',
  'ICU',
  'General Ward',
  'Private Room',
  'Semi-Private Room',
  'Emergency',
];
const STATUS_FILTERS = ['All', 'Available', 'Occupied', 'Reserved', 'Under Maintenance'];

export const BedBoard: React.FC<BedBoardProps> = ({
  mode,
  patients = [],
  departments = [],
  onChanged,
}) => {
  const [summary, setSummary] = useState<BedsSummary | null>(null);
  const [wards, setWards] = useState<HospitalWard[]>([]);
  const [beds, setBeds] = useState<HospitalBed[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [report, setReport] = useState<BedOccupancyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [wardFilter, setWardFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Admit / Assign modal (Doctor & Admin)
  const [assignBed, setAssignBed] = useState<HospitalBed | null>(null);
  const [assignPatientId, setAssignPatientId] = useState<number | ''>('');
  const [assignStatus, setAssignStatus] = useState<'Occupied' | 'Reserved'>('Occupied');
  const [admissionReason, setAdmissionReason] = useState('');
  const [expectedDischarge, setExpectedDischarge] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [savingAssign, setSavingAssign] = useState(false);

  // Transfer Patient modal (Doctor & Admin)
  const [transferBed, setTransferBed] = useState<HospitalBed | null>(null);
  const [transferTargetId, setTransferTargetId] = useState<number | ''>('');
  const [transferNotes, setTransferNotes] = useState('');
  const [savingTransfer, setSavingTransfer] = useState(false);

  // Add Bed modal (Admin only)
  const [createOpen, setCreateOpen] = useState(false);
  const [bedCode, setBedCode] = useState('');
  const [wardName, setWardName] = useState('General Ward');
  const [bedCategory, setBedCategory] = useState('General Ward');
  const [deptId, setDeptId] = useState<number | ''>('');
  const [floorWing, setFloorWing] = useState('East Wing • Floor 1');
  const [dailyRate, setDailyRate] = useState('800');
  const [bedNotes, setBedNotes] = useState('');

  // Update Ward Capacity modal (Admin only)
  const [editingWard, setEditingWard] = useState<HospitalWard | null>(null);
  const [wardCapInput, setWardCapInput] = useState('0');
  const [wardRateInput, setWardRateInput] = useState('0');

  const canManage = mode === 'doctor' || mode === 'admin';
  const isAdmin = mode === 'admin';

  const loadBeds = useCallback(async () => {
    setLoading(true);
    try {
      const requests: Promise<unknown>[] = [
        apiClient.get<BedsSummary>('/beds/summary'),
        apiClient.get<HospitalWard[]>('/beds/wards'),
        apiClient.get<HospitalBed[]>('/beds/'),
      ];
      if (mode !== 'public') {
        requests.push(apiClient.get<AdmissionRecord[]>('/beds/admissions'));
      }
      if (isAdmin) {
        requests.push(apiClient.get<BedOccupancyReport>('/beds/report'));
      }

      const results = await Promise.all(requests);
      setSummary((results[0] as { data: BedsSummary }).data);
      setWards((results[1] as { data: HospitalWard[] }).data);
      setBeds((results[2] as { data: HospitalBed[] }).data);
      if (mode !== 'public' && results[3]) {
        setAdmissions((results[3] as { data: AdmissionRecord[] }).data);
      }
      if (isAdmin && results[4]) {
        setReport((results[4] as { data: BedOccupancyReport }).data);
      }
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to load hospital bed data.'));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, mode]);

  useEffect(() => {
    void loadBeds();
  }, [loadBeds]);

  const openAssignModal = (bed: HospitalBed) => {
    setAssignBed(bed);
    setAssignPatientId(bed.patient_id || patients[0]?.id || '');
    setAssignStatus(bed.status === 'Reserved' ? 'Reserved' : 'Occupied');
    setAdmissionReason('');
    setExpectedDischarge(bed.expected_discharge_date || '');
    setAssignNotes(bed.notes || '');
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignBed || !assignPatientId) return;
    setSavingAssign(true);
    try {
      await apiClient.patch(`/beds/${assignBed.id}/assign`, {
        status: assignStatus,
        patient_id: Number(assignPatientId),
        admission_reason: admissionReason.trim() || undefined,
        expected_discharge_date: expectedDischarge || null,
        notes: assignNotes || null,
      });
      setAssignBed(null);
      setFeedback(`Bed ${assignBed.bed_code} updated to ${assignStatus}.`);
      await loadBeds();
      onChanged?.();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not update bed assignment.'));
    } finally {
      setSavingAssign(false);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferBed || !transferTargetId) return;
    setSavingTransfer(true);
    try {
      await apiClient.post('/beds/transfer', {
        from_bed_id: transferBed.id,
        to_bed_id: Number(transferTargetId),
        notes: transferNotes.trim() || null,
      });
      setTransferBed(null);
      setTransferTargetId('');
      setTransferNotes('');
      setFeedback(`Patient transferred from ${transferBed.bed_code} successfully.`);
      await loadBeds();
      onChanged?.();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not transfer patient between beds.'));
    } finally {
      setSavingTransfer(false);
    }
  };

  const handleDischarge = async (bed: HospitalBed) => {
    try {
      await apiClient.post(`/beds/${bed.id}/discharge`);
      setFeedback(`Patient discharged and bed ${bed.bed_code} automatically marked Available.`);
      await loadBeds();
      onChanged?.();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to discharge bed.'));
    }
  };

  const handleQuickStatus = async (bed: HospitalBed, nextStatus: 'Available' | 'Under Maintenance') => {
    try {
      await apiClient.patch(`/beds/${bed.id}/assign`, { status: nextStatus });
      setFeedback(
        nextStatus === 'Available'
          ? `Bed ${bed.bed_code} marked Available.`
          : `Bed ${bed.bed_code} placed Under Maintenance.`
      );
      await loadBeds();
      onChanged?.();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to update bed status.'));
    }
  };

  const handleCreateBed = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/beds/', {
        bed_code: bedCode,
        ward_name: wardName,
        ward_type: bedCategory,
        bed_category: bedCategory,
        department_id: deptId ? Number(deptId) : null,
        floor_wing: floorWing,
        daily_rate: Number(dailyRate) || 0,
        notes: bedNotes || null,
      });
      setCreateOpen(false);
      setBedCode('');
      setBedNotes('');
      setFeedback('New hospital bed added to Bapuji Hospital facility (Demo).');
      await loadBeds();
      onChanged?.();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not create bed.'));
    }
  };

  const handleUpdateWard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWard) return;
    try {
      await apiClient.patch(`/beds/wards/${editingWard.id}`, {
        total_capacity: Number(wardCapInput) || 0,
        daily_rate: Number(wardRateInput) || 0,
      });
      setEditingWard(null);
      setFeedback(`Updated ward capacity and rate for ${editingWard.name}.`);
      await loadBeds();
      onChanged?.();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not update ward configuration.'));
    }
  };

  const handleDeleteBed = async (bed: HospitalBed) => {
    try {
      await apiClient.delete(`/beds/${bed.id}`);
      setFeedback(`Bed ${bed.bed_code} removed.`);
      await loadBeds();
      onChanged?.();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not delete bed.'));
    }
  };

  const wardNames = ['All', ...Array.from(new Set(beds.map((b) => b.ward_name)))];
  const availableTargetBeds = beds.filter((b) => b.status === 'Available');

  const filteredBeds = beds.filter((b) => {
    const matchesCat =
      categoryFilter === 'All' || b.bed_category.toLowerCase() === categoryFilter.toLowerCase();
    const matchesWard = wardFilter === 'All' || b.ward_name === wardFilter;
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.bed_code.toLowerCase().includes(q) ||
      b.ward_name.toLowerCase().includes(q) ||
      b.bed_category.toLowerCase().includes(q) ||
      b.floor_wing.toLowerCase().includes(q) ||
      (b.notes || '').toLowerCase().includes(q) ||
      (canManage && (b.patient_name || '').toLowerCase().includes(q));
    return matchesCat && matchesWard && matchesStatus && matchesSearch;
  });

  if (loading) {
    return <LoadingSpinner label="Loading Bapuji Hospital bed availability (Demo)..." />;
  }

  return (
    <div className="space-y-6">
      {/* Data Accuracy & Academic Disclaimer */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 space-y-1 leading-relaxed">
          <p className="font-bold">
            DEMO DATA — Not Connected to Bapuji Hospital Live Systems
          </p>
          <p>{summary?.demo_notice}</p>
          <p className="text-amber-800">{summary?.official_reference_note}</p>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-sm">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold text-sky-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Primary Status Cards (Total, Available, Occupied, Reserved, Under Maintenance) */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Total Beds (Demo)', value: summary.total_beds, tone: 'text-slate-900' },
            { label: 'Available Beds', value: summary.available_beds, tone: 'text-emerald-700' },
            { label: 'Occupied Beds', value: summary.occupied_beds, tone: 'text-rose-700' },
            { label: 'Reserved Beds', value: summary.reserved_beds, tone: 'text-amber-700' },
            {
              label: 'Under Maintenance',
              value: summary.maintenance_beds,
              tone: 'text-slate-600',
            },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {kpi.label}
              </p>
              <p className={`text-2xl sm:text-3xl font-extrabold mt-1.5 ${kpi.tone}`}>
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Category Breakdown Cards + Interactive Visual Charts */}
      {summary && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-600" />
                Bed Category Capacity &amp; Occupancy Chart (Demo)
              </h3>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                DEMO DATA
              </span>
            </div>
            <div className="space-y-3">
              {summary.categories.map((cat) => {
                const occPct = cat.total
                  ? Math.round(((cat.occupied + cat.reserved) / cat.total) * 100)
                  : 0;
                const availPct = cat.total ? Math.round((cat.available / cat.total) * 100) : 0;
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        {cat.category} ({cat.total} beds)
                      </span>
                      <span className="text-slate-600">
                        <strong className="text-emerald-700">{cat.available} free</strong> •{' '}
                        <span className="text-rose-700">{cat.occupied} occ</span> •{' '}
                        {cat.reserved} res • {cat.maintenance} maint
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                      <div
                        className="h-full bg-rose-500 transition-all"
                        style={{ width: `${occPct}%` }}
                        title={`Occupied/Reserved: ${occPct}%`}
                      />
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${availPct}%` }}
                        title={`Available: ${availPct}%`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Hospital Occupancy Gauge</h3>
              <span className="text-xs font-semibold text-teal-700">
                Active Admissions: {summary.current_admissions}
              </span>
            </div>

            <div className="flex items-center gap-6">
              <div className="relative w-28 h-28 shrink-0">
                <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9"
                    fill="none"
                    stroke="#0d9488"
                    strokeWidth="3.5"
                    strokeDasharray={`${summary.occupancy_rate}, 100`}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-extrabold text-slate-900">
                    {summary.occupancy_rate}%
                  </span>
                  <span className="text-[10px] text-slate-500">Occupied</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs flex-1">
                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-100">
                  <span className="text-slate-500 block text-[10px] uppercase">ICU Beds</span>
                  <strong className="text-slate-900">
                    {summary.icu_available}/{summary.icu_total} Free
                  </strong>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px] uppercase">General</span>
                  <strong className="text-slate-900">{summary.general_ward_total} Total</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px] uppercase">Private</span>
                  <strong className="text-slate-900">{summary.private_room_total} Total</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px] uppercase">Emergency</span>
                  <strong className="text-slate-900">{summary.emergency_total} Total</strong>
                </div>
              </div>
            </div>

            {isAdmin && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" /> Add Bed
                </button>
                <button
                  type="button"
                  onClick={() => setShowReport(!showReport)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-semibold"
                >
                  <ClipboardList className="w-4 h-4" />
                  {showReport ? 'Hide Occupancy Report' : 'Bed Occupancy Report'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Admin Occupancy Report Panel */}
      {isAdmin && showReport && report && (
        <div className="bg-white rounded-2xl border border-sky-200 p-6 space-y-4 print-only-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Bapuji Hospital Bed Occupancy Report (DEMO DATA)
              </h3>
              <p className="text-xs text-slate-500">
                Estimated Daily Inpatient Tariff (Occupied Demo Beds):{' '}
                <strong className="text-teal-700">
                  ₹{report.estimated_daily_inpatient_revenue.toFixed(0)}/day
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-900 text-white text-xs font-semibold no-print"
            >
              <Printer className="w-4 h-4" /> Print Report
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-3">Ward</th>
                  <th className="py-2 pr-3">Block / Floor</th>
                  <th className="py-2 pr-3">Tracked</th>
                  <th className="py-2 pr-3">Available</th>
                  <th className="py-2 pr-3">Occupied</th>
                  <th className="py-2 pr-3">Maint.</th>
                  <th className="py-2">Tariff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.summary.wards.map((w) => (
                  <tr key={w.ward_name}>
                    <td className="py-2 pr-3 font-semibold text-slate-900">{w.ward_name}</td>
                    <td className="py-2 pr-3 text-slate-600">{w.floor_wing}</td>
                    <td className="py-2 pr-3">{w.total}</td>
                    <td className="py-2 pr-3 text-emerald-700 font-bold">{w.available}</td>
                    <td className="py-2 pr-3 text-rose-700 font-bold">{w.occupied}</td>
                    <td className="py-2 pr-3">{w.maintenance}</td>
                    <td className="py-2 font-semibold">₹{w.daily_rate.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Ward Summary Strip (Admin can update Ward Capacity & Rate) */}
      {summary && summary.wards.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-teal-600" />
            Wards &amp; Blocks (Bapuji Hospital Demo Layout)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {summary.wards.map((w) => {
              const occPct = w.total ? Math.round(((w.occupied + w.reserved) / w.total) * 100) : 0;
              const matchedWard = wards.find((item) => item.id === w.ward_id || item.name === w.ward_name);
              return (
                <div
                  key={w.ward_name}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{w.ward_name}</h4>
                      <p className="text-xs text-slate-500">{w.floor_wing}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-teal-700 block">
                        ₹{w.daily_rate.toFixed(0)}/day
                      </span>
                      {isAdmin && matchedWard && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWard(matchedWard);
                            setWardCapInput(String(matchedWard.total_capacity));
                            setWardRateInput(String(matchedWard.daily_rate));
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-sky-700 hover:underline mt-0.5"
                        >
                          <Settings2 className="w-3 h-3" /> Update Capacity
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-sky-600"
                      style={{ width: `${occPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>
                      <strong className="text-emerald-700">{w.available}</strong> free / {w.total} beds
                    </span>
                    <span>Target Cap: {w.configured_capacity || w.total}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Bed Map & Search/Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BedDouble className="w-5 h-5 text-teal-600" />
            Live Bed Status Board ({filteredBeds.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  statusFilter === st
                    ? 'bg-sky-900 text-white border-sky-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-sky-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                canManage
                  ? 'Search by bed ID, ward, category, floor, or patient name...'
                  : 'Search by bed ID, ward, category, or floor...'
              }
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
            >
              {wardNames.map((wn) => (
                <option key={wn} value={wn}>
                  {wn === 'All' ? 'All Wards' : wn}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
            >
              {BED_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Bed Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredBeds.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No hospital beds match your filters.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBeds.map((bed) => {
              const cardBorder =
                bed.status === 'Available'
                  ? 'border-emerald-200 bg-emerald-50/30'
                  : bed.status === 'Occupied'
                  ? 'border-rose-200 bg-rose-50/30'
                  : bed.status === 'Reserved'
                  ? 'border-amber-200 bg-amber-50/30'
                  : 'border-slate-200 bg-slate-50';

              return (
                <div
                  key={bed.id}
                  className={`p-4 rounded-xl border ${cardBorder} flex flex-col justify-between gap-3`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-900">
                            {bed.bed_code}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            {bed.bed_category}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-teal-800 mt-0.5">
                          {bed.ward_name}
                        </p>
                      </div>
                      <StatusBadge status={bed.status} />
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <p>
                        {bed.floor_wing} • <strong>₹{bed.daily_rate.toFixed(0)}/day</strong>
                      </p>
                      {bed.notes && <p className="text-slate-500">{bed.notes}</p>}
                    </div>

                    {bed.patient_name && (
                      <div className="p-2.5 rounded-lg bg-white border border-rose-200 text-xs space-y-1">
                        <span className="text-slate-500 block text-[10px] uppercase">
                          {mode === 'patient' ? 'Assigned to You' : `Patient #${bed.patient_id}`}
                        </span>
                        <strong className="text-slate-900 block">{bed.patient_name}</strong>
                        <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
                          {bed.admitted_at && (
                            <span>Admitted: {new Date(bed.admitted_at).toLocaleDateString()}</span>
                          )}
                          {bed.expected_discharge_date && (
                            <span>Est. Discharge: {bed.expected_discharge_date}</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {canManage && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                      {(bed.status === 'Available' || bed.status === 'Reserved') && (
                        <button
                          type="button"
                          onClick={() => openAssignModal(bed)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> Admit / Assign
                        </button>
                      )}
                      {bed.status === 'Occupied' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setTransferBed(bed);
                              setTransferTargetId(availableTargetBeds[0]?.id || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-sky-300 bg-white text-sky-800 hover:bg-sky-50 text-xs font-semibold"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" /> Transfer
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDischarge(bed)}
                            className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 text-xs font-semibold"
                          >
                            Discharge
                          </button>
                        </>
                      )}
                      {bed.status === 'Reserved' && (
                        <button
                          type="button"
                          onClick={() => void handleQuickStatus(bed, 'Available')}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
                        >
                          Release
                        </button>
                      )}
                      {isAdmin && bed.status === 'Available' && (
                        <button
                          type="button"
                          onClick={() => void handleQuickStatus(bed, 'Under Maintenance')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                        >
                          <Wrench className="w-3.5 h-3.5" /> Maintenance
                        </button>
                      )}
                      {isAdmin && bed.status === 'Under Maintenance' && (
                        <button
                          type="button"
                          onClick={() => void handleQuickStatus(bed, 'Available')}
                          className="px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-semibold"
                        >
                          Mark Available
                        </button>
                      )}
                      {isAdmin && bed.status !== 'Occupied' && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteBed(bed)}
                          className="ml-auto p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete bed"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Role-scoped Admissions Table */}
      {mode !== 'public' && admissions.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            {mode === 'patient' ? 'Your Admission History (Demo)' : `Inpatient Admissions (${admissions.length})`}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Patient</th>
                  <th className="py-2 pr-3">Bed &amp; Ward</th>
                  <th className="py-2 pr-3">Reason</th>
                  <th className="py-2 pr-3">Admitted</th>
                  <th className="py-2 pr-3">Est. Discharge</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admissions.slice(0, 12).map((adm) => (
                  <tr key={adm.id}>
                    <td className="py-2.5 pr-3 text-slate-500">#{adm.id}</td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{adm.patient_name}</td>
                    <td className="py-2.5 pr-3 text-slate-700">
                      {adm.bed_code || '-'} • {adm.ward_name || '-'}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{adm.admission_reason}</td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {new Date(adm.admission_date).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {adm.expected_discharge_date || '-'}
                    </td>
                    <td className="py-2.5">
                      <StatusBadge status={adm.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admit / Assign Modal */}
      <Modal
        isOpen={!!assignBed}
        onClose={() => setAssignBed(null)}
        title={`Assign Bed ${assignBed?.bed_code || ''}`}
      >
        {assignBed && (
          <form onSubmit={handleAssignSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-900">
              <strong>{assignBed.ward_name}</strong> ({assignBed.bed_category}) • ₹
              {assignBed.daily_rate.toFixed(0)}/day
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Select Patient
              </label>
              <select
                required
                value={assignPatientId}
                onChange={(e) => setAssignPatientId(e.target.value ? Number(e.target.value) : '')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              >
                <option value="">Choose patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.email})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={assignStatus}
                  onChange={(e) => setAssignStatus(e.target.value as 'Occupied' | 'Reserved')}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Occupied">Occupied (Admitted)</option>
                  <option value="Reserved">Reserved</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Expected Discharge
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={expectedDischarge}
                  onChange={(e) => setExpectedDischarge(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admission Reason
              </label>
              <input
                type="text"
                value={admissionReason}
                onChange={(e) => setAdmissionReason(e.target.value)}
                placeholder="e.g., Post-OPD observation stay (Demo)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                placeholder="Ward notes..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignBed(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAssign || !assignPatientId}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-semibold"
              >
                {savingAssign ? 'Saving...' : 'Confirm Allocation'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Transfer Patient Modal */}
      <Modal
        isOpen={!!transferBed}
        onClose={() => setTransferBed(null)}
        title={`Transfer Patient from ${transferBed?.bed_code || ''}`}
      >
        {transferBed && (
          <form onSubmit={handleTransferSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-900">
              Patient: <strong>{transferBed.patient_name}</strong>
              <br />
              Current Bed: {transferBed.bed_code} ({transferBed.ward_name})
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Destination Available Bed
              </label>
              {availableTargetBeds.length === 0 ? (
                <p className="text-xs text-rose-700">No available beds to transfer to.</p>
              ) : (
                <select
                  required
                  value={transferTargetId}
                  onChange={(e) => setTransferTargetId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                >
                  <option value="">Select destination bed...</option>
                  {availableTargetBeds.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bed_code} — {b.ward_name} ({b.bed_category}, ₹{b.daily_rate}/day)
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Transfer Reason / Notes
              </label>
              <input
                type="text"
                value={transferNotes}
                onChange={(e) => setTransferNotes(e.target.value)}
                placeholder="e.g., Step-down transfer from ICU to Semi-Private"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTransferBed(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTransfer || !transferTargetId}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-semibold"
              >
                {savingTransfer ? 'Transferring...' : 'Confirm Transfer'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Bed Modal (Admin) */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Add New Hospital Bed">
        <form onSubmit={handleCreateBed} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Bed ID (e.g., ICU-105)"
              value={bedCode}
              onChange={(e) => setBedCode(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <select
              value={bedCategory}
              onChange={(e) => setBedCategory(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            >
              {BED_CATEGORIES.filter((t) => t !== 'All').map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            placeholder="Ward Name (e.g., Intensive Care Unit (ICU))"
            value={wardName}
            onChange={(e) => setWardName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Floor / Block (e.g., Main Block • Floor 3)"
              value={floorWing}
              onChange={(e) => setFloorWing(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              required
              placeholder="Daily Tariff (₹)"
              value={dailyRate}
              onChange={(e) => setDailyRate(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <select
            value={deptId}
            onChange={(e) => setDeptId(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          >
            <option value="">General / Unassigned Unit</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Equipment / Facility Note (optional)"
            value={bedNotes}
            onChange={(e) => setBedNotes(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
            >
              Create Bed
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Ward Capacity Modal (Admin) */}
      <Modal
        isOpen={!!editingWard}
        onClose={() => setEditingWard(null)}
        title={`Update Capacity — ${editingWard?.name || ''}`}
      >
        {editingWard && (
          <form onSubmit={handleUpdateWard} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Configured Bed Capacity (Demo)
              </label>
              <input
                type="number"
                min="0"
                required
                value={wardCapInput}
                onChange={(e) => setWardCapInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Daily Ward Rate (₹)
              </label>
              <input
                type="number"
                min="0"
                required
                value={wardRateInput}
                onChange={(e) => setWardRateInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingWard(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
              >
                Save Capacity
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
