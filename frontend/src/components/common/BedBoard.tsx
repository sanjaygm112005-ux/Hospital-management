import React, { useCallback, useEffect, useState } from 'react';
import { BedDouble, Building2, Plus, Search, Trash2, UserCheck, Wrench } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import type { BedsSummary, Department, HospitalBed, User } from '../../types';
import { LoadingSpinner } from './LoadingSpinner';
import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';

interface BedBoardProps {
  mode: 'public' | 'patient' | 'doctor' | 'admin';
  patients?: User[];
  departments?: Department[];
  onChanged?: () => void;
}

const WARD_TYPES = ['All', 'ICU', 'Cardiac', 'General', 'Pediatric', 'Orthopedic', 'Emergency'];
const STATUS_FILTERS = ['All', 'Available', 'Occupied', 'Reserved', 'Maintenance'];

export const BedBoard: React.FC<BedBoardProps> = ({
  mode,
  patients = [],
  departments = [],
  onChanged,
}) => {
  const [summary, setSummary] = useState<BedsSummary | null>(null);
  const [beds, setBeds] = useState<HospitalBed[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [wardFilter, setWardFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Assign / Admit modal (Doctor & Admin)
  const [assignBed, setAssignBed] = useState<HospitalBed | null>(null);
  const [assignPatientId, setAssignPatientId] = useState<number | ''>('');
  const [assignStatus, setAssignStatus] = useState<'Occupied' | 'Reserved'>('Occupied');
  const [assignNotes, setAssignNotes] = useState('');
  const [savingAssign, setSavingAssign] = useState(false);

  // Add Bed modal (Admin only)
  const [createOpen, setCreateOpen] = useState(false);
  const [bedCode, setBedCode] = useState('');
  const [wardName, setWardName] = useState('General Medicine Ward');
  const [wardType, setWardType] = useState('General');
  const [deptId, setDeptId] = useState<number | ''>('');
  const [floorWing, setFloorWing] = useState('Wing B • Floor 1');
  const [dailyRate, setDailyRate] = useState('1200');
  const [bedNotes, setBedNotes] = useState('');

  const canManage = mode === 'doctor' || mode === 'admin';
  const isAdmin = mode === 'admin';

  const loadBeds = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, bedsRes] = await Promise.all([
        apiClient.get<BedsSummary>('/beds/summary'),
        apiClient.get<HospitalBed[]>('/beds/'),
      ]);
      setSummary(sumRes.data);
      setBeds(bedsRes.data);
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to load hospital bed data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBeds();
  }, [loadBeds]);

  const openAssignModal = (bed: HospitalBed) => {
    setAssignBed(bed);
    setAssignPatientId(bed.patient_id || patients[0]?.id || '');
    setAssignStatus(bed.status === 'Reserved' ? 'Reserved' : 'Occupied');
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

  const handleQuickStatus = async (bed: HospitalBed, nextStatus: 'Available' | 'Maintenance') => {
    try {
      await apiClient.patch(`/beds/${bed.id}/assign`, { status: nextStatus });
      setFeedback(
        nextStatus === 'Available'
          ? `Bed ${bed.bed_code} discharged / marked Available.`
          : `Bed ${bed.bed_code} placed under Maintenance.`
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
        ward_type: wardType,
        department_id: deptId ? Number(deptId) : null,
        floor_wing: floorWing,
        daily_rate: Number(dailyRate) || 0,
        notes: bedNotes || null,
      });
      setCreateOpen(false);
      setBedCode('');
      setBedNotes('');
      setFeedback('New hospital bed added to facility.');
      await loadBeds();
      onChanged?.();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not create bed.'));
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

  const filteredBeds = beds.filter((b) => {
    const matchesWard = wardFilter === 'All' || b.ward_type.toLowerCase() === wardFilter.toLowerCase();
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.bed_code.toLowerCase().includes(q) ||
      b.ward_name.toLowerCase().includes(q) ||
      b.floor_wing.toLowerCase().includes(q) ||
      (b.notes || '').toLowerCase().includes(q) ||
      (canManage && (b.patient_name || '').toLowerCase().includes(q));
    return matchesWard && matchesStatus && matchesSearch;
  });

  if (loading) {
    return <LoadingSpinner label="Loading live ward and bed status..." />;
  }

  return (
    <div className="space-y-6">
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

      {/* Capacity KPI Strip */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Beds', value: summary.total_beds, tone: 'text-slate-900' },
            { label: 'Available Now', value: summary.available_beds, tone: 'text-emerald-700' },
            { label: 'Occupied / Reserved', value: summary.occupied_beds + summary.reserved_beds, tone: 'text-rose-700' },
            { label: 'Occupancy Rate', value: `${summary.occupancy_rate}%`, tone: 'text-sky-800' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {kpi.label}
              </p>
              <p className={`text-3xl font-extrabold mt-2 ${kpi.tone}`}>{kpi.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Ward Summary Strip */}
      {summary && summary.wards.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-teal-600" />
                Ward Capacity Overview
              </h3>
              <p className="text-xs text-slate-500">
                Live inpatient bed availability across hospital wards (demo facility data).
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Bed
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {summary.wards.map((w) => {
              const occPct = w.total ? Math.round(((w.occupied + w.reserved) / w.total) * 100) : 0;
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
                    <span className="text-xs font-bold text-teal-700 shrink-0">
                      ₹{w.daily_rate.toFixed(0)}/day
                    </span>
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
                    <span>
                      {w.occupied} occ • {w.reserved} res
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Interactive Bed Map & Filters */}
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

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                canManage
                  ? 'Search by bed code, ward, floor, equipment note, or patient name...'
                  : 'Search by bed code, ward, floor, or equipment note...'
              }
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {WARD_TYPES.map((wt) => (
              <button
                key={wt}
                type="button"
                onClick={() => setWardFilter(wt)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  wardFilter === wt
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
                }`}
              >
                {wt}
              </button>
            ))}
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
                        <span className="text-sm font-extrabold text-slate-900">
                          {bed.bed_code}
                        </span>
                        <p className="text-xs font-semibold text-teal-800">{bed.ward_name}</p>
                      </div>
                      <StatusBadge status={bed.status} />
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <p>
                        {bed.floor_wing} • <strong>₹{bed.daily_rate.toFixed(0)}/day</strong>
                      </p>
                      {bed.department_name && <p>Unit: {bed.department_name}</p>}
                      {bed.notes && <p className="text-slate-500">{bed.notes}</p>}
                    </div>

                    {bed.patient_name && (
                      <div className="p-2.5 rounded-lg bg-white border border-rose-200 text-xs">
                        <span className="text-slate-500 block text-[10px] uppercase">
                          {mode === 'patient' ? 'Assigned to You' : 'Assigned Patient'}
                        </span>
                        <strong className="text-slate-900">{bed.patient_name}</strong>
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
                      {(bed.status === 'Occupied' || bed.status === 'Reserved') && (
                        <button
                          type="button"
                          onClick={() => void handleQuickStatus(bed, 'Available')}
                          className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 text-xs font-semibold"
                        >
                          Discharge / Free
                        </button>
                      )}
                      {isAdmin && bed.status === 'Available' && (
                        <button
                          type="button"
                          onClick={() => void handleQuickStatus(bed, 'Maintenance')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                        >
                          <Wrench className="w-3.5 h-3.5" /> Maintenance
                        </button>
                      )}
                      {isAdmin && bed.status === 'Maintenance' && (
                        <button
                          type="button"
                          onClick={() => void handleQuickStatus(bed, 'Available')}
                          className="px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-semibold"
                        >
                          Mark Ready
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

      {/* Assign / Admit Modal */}
      <Modal
        isOpen={!!assignBed}
        onClose={() => setAssignBed(null)}
        title={`Assign Bed ${assignBed?.bed_code || ''}`}
      >
        {assignBed && (
          <form onSubmit={handleAssignSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-900">
              <strong>{assignBed.ward_name}</strong> ({assignBed.floor_wing}) • ₹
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
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Bed Allocation Status
              </label>
              <select
                value={assignStatus}
                onChange={(e) => setAssignStatus(e.target.value as 'Occupied' | 'Reserved')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              >
                <option value="Occupied">Occupied (Admitted Now)</option>
                <option value="Reserved">Reserved (Upcoming Admission)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Ward / Care Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={assignNotes}
                onChange={(e) => setAssignNotes(e.target.value)}
                placeholder="e.g., Post-consultation observation stay (Demo)"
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

      {/* Add Bed Modal (Admin) */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Add New Hospital Bed">
        <form onSubmit={handleCreateBed} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Bed Code (e.g., ICU-104)"
              value={bedCode}
              onChange={(e) => setBedCode(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <select
              value={wardType}
              onChange={(e) => setWardType(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            >
              {WARD_TYPES.filter((t) => t !== 'All').map((t) => (
                <option key={t} value={t}>
                  {t} Ward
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
              placeholder="Floor / Wing (e.g., Wing A • Floor 3)"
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
    </div>
  );
};
