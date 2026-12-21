import React, { useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  BedDouble,
  Calendar,
  Clock,
  FilePlus2,
  LayoutDashboard,
  Pill,
  Plus,
  Printer,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import type {
  Appointment,
  Doctor,
  MedicalRecord,
  MedicineItem,
  Prescription,
  User,
} from '../../types';
import { BedBoard } from '../../components/common/BedBoard';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DashboardLayout, type SidebarNavItem } from '../../components/layout/DashboardLayout';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/doctor', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { to: '/doctor/appointments', label: 'My Appointments', icon: <Calendar className="w-4 h-4" /> },
  { to: '/doctor/patients', label: 'Patient Details', icon: <Users className="w-4 h-4" /> },
  { to: '/doctor/availability', label: 'Availability', icon: <Clock className="w-4 h-4" /> },
  { to: '/doctor/records', label: 'Consultation Records', icon: <FilePlus2 className="w-4 h-4" /> },
  { to: '/doctor/prescriptions', label: 'Prescriptions', icon: <Pill className="w-4 h-4" /> },
  { to: '/doctor/beds', label: 'Ward & Beds', icon: <BedDouble className="w-4 h-4" /> },
];

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ALL_TIME_SLOTS = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
  '04:00 PM',
  '04:30 PM',
];

export const DoctorDashboard: React.FC = () => {
  const [doctorProfile, setDoctorProfile] = useState<Doctor | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<User[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [apptSearch, setApptSearch] = useState('');
  const [apptStatusFilter, setApptStatusFilter] = useState('All');
  const [patientSearch, setPatientSearch] = useState('');

  // Availability editor state
  const [availDays, setAvailDays] = useState<string[]>([]);
  const [availSlots, setAvailSlots] = useState<string[]>([]);
  const [roomNumber, setRoomNumber] = useState('');
  const [bio, setBio] = useState('');
  const [savingAvail, setSavingAvail] = useState(false);

  // Prescription modal state
  const [rxAppt, setRxAppt] = useState<Appointment | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [medicines, setMedicines] = useState<MedicineItem[]>([
    { name: '', dosage: '', frequency: '', duration: '' },
  ]);

  // Consultation note & printable summary modal state
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [notePatientId, setNotePatientId] = useState<number | ''>('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteDesc, setNoteDesc] = useState('');
  const [printRx, setPrintRx] = useState<Prescription | null>(null);
  const [printNote, setPrintNote] = useState<MedicalRecord | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [docRes, apptRes, patRes, recRes, rxRes] = await Promise.all([
        apiClient.get<Doctor>('/doctors/me'),
        apiClient.get<Appointment[]>('/appointments/'),
        apiClient.get<User[]>('/patients/'),
        apiClient.get<MedicalRecord[]>('/medical-records/'),
        apiClient.get<Prescription[]>('/prescriptions/'),
      ]);
      setDoctorProfile(docRes.data);
      setAvailDays(docRes.data.availability?.days || []);
      setAvailSlots(docRes.data.availability?.slots || []);
      setRoomNumber(docRes.data.availability?.room_number || '');
      setBio(docRes.data.availability?.bio || '');
      setAppointments(apptRes.data);
      setPatients(patRes.data);
      setRecords(recRes.data);
      setPrescriptions(rxRes.data);
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to load doctor dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const updateApptStatus = async (id: number, status: string) => {
    try {
      await apiClient.patch(`/appointments/${id}/status`, { status });
      setFeedback(`Appointment #${id} marked as ${status}.`);
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to update appointment status.'));
    }
  };

  const handleSaveAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAvail(true);
    try {
      await apiClient.put('/doctors/me/availability', {
        days: availDays,
        slots: availSlots,
        room_number: roomNumber || null,
        bio: bio || null,
      });
      setFeedback('Availability schedule updated.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to update availability.'));
    } finally {
      setSavingAvail(false);
    }
  };

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rxAppt) return;
    try {
      await apiClient.post('/prescriptions/', {
        appointment_id: rxAppt.id,
        diagnosis,
        medicines: medicines.filter((m) => m.name.trim()),
        instructions: instructions || null,
      });
      setRxAppt(null);
      setDiagnosis('');
      setInstructions('');
      setMedicines([{ name: '', dosage: '', frequency: '', duration: '' }]);
      setFeedback('Prescription created and appointment marked completed.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to issue prescription.'));
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notePatientId) return;
    try {
      await apiClient.post('/medical-records/', {
        patient_id: Number(notePatientId),
        record_title: noteTitle,
        record_description: noteDesc,
      });
      setNoteModalOpen(false);
      setNotePatientId('');
      setNoteTitle('');
      setNoteDesc('');
      setFeedback('Consultation record saved.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to save consultation note.'));
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayAppointments = appointments.filter((a) => a.appointment_date === todayStr);

  const filteredAppointments = appointments.filter((a) => {
    const matchesStatus = apptStatusFilter === 'All' || a.status === apptStatusFilter;
    const q = apptSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.patient_name.toLowerCase().includes(q) ||
      a.patient_email.toLowerCase().includes(q) ||
      a.reason.toLowerCase().includes(q) ||
      `#${a.id}`.includes(q);
    return matchesStatus && matchesQuery;
  });

  const filteredPatients = patients.filter((p) => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.phone || '').toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout title="Doctor Workspace" roleLabel="Doctor" navItems={NAV_ITEMS}>
      {feedback && (
        <div className="mb-6 flex items-center justify-between p-4 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-sm">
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

      {loading ? (
        <LoadingSpinner label="Loading clinical workspace..." />
      ) : (
        <Routes>
          <Route
            index
            element={
              <div className="space-y-6">
                <div className="bg-gradient-to-r from-sky-900 to-teal-800 rounded-2xl p-6 text-white">
                  <p className="text-xs uppercase tracking-wider text-teal-200 font-semibold">
                    {doctorProfile?.department_name} • {doctorProfile?.specialization}
                  </p>
                  <h2 className="text-2xl font-extrabold mt-1">Welcome, {doctorProfile?.name}</h2>
                  <p className="text-sm text-sky-100 mt-1">
                    {doctorProfile?.qualification} • Consultation Fee: ₹
                    {doctorProfile?.consultation_fee}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: "Today's Visits", value: todayAppointments.length },
                    { label: 'Total Appointments', value: appointments.length },
                    { label: 'Assigned Patients', value: patients.length },
                    { label: 'Prescriptions Issued', value: prescriptions.length },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs"
                    >
                      <p className="text-xs font-semibold uppercase text-slate-500">{s.label}</p>
                      <p className="text-3xl font-extrabold text-slate-900 mt-2">{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h3 className="text-lg font-bold text-slate-900">Active Appointment Queue</h3>
                  {appointments.length === 0 ? (
                    <p className="text-sm text-slate-500">No appointments assigned yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {appointments.slice(0, 6).map((a) => (
                        <div
                          key={a.id}
                          className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{a.patient_name}</span>
                              <StatusBadge status={a.status} />
                            </div>
                            <p className="text-xs text-slate-600 mt-1">
                              {a.appointment_date} at {a.time_slot} — {a.reason}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {a.status === 'Pending' && (
                              <button
                                type="button"
                                onClick={() => void updateApptStatus(a.id, 'Confirmed')}
                                className="px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-semibold"
                              >
                                Confirm
                              </button>
                            )}
                            {(a.status === 'Pending' || a.status === 'Confirmed') && (
                              <button
                                type="button"
                                onClick={() => setRxAppt(a)}
                                className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                              >
                                Issue Rx
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            }
          />

          <Route
            path="appointments"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-xl font-bold text-slate-900">
                    My Appointments ({filteredAppointments.length})
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setApptStatusFilter(st)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                          apptStatusFilter === st
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={apptSearch}
                    onChange={(e) => setApptSearch(e.target.value)}
                    placeholder="Search appointments by patient name, email, reason, or #ID..."
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm"
                  />
                </div>
                {filteredAppointments.length === 0 ? (
                  <p className="text-sm text-slate-500">No appointments match the current filter.</p>
                ) : (
                  <div className="space-y-3">
                    {filteredAppointments.map((a) => (
                    <div
                      key={a.id}
                      className="p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">
                            #{a.id} • {a.patient_name}
                          </span>
                          <StatusBadge status={a.status} />
                        </div>
                        <p className="text-xs text-slate-500">
                          {a.patient_email} {a.patient_phone ? `• ${a.patient_phone}` : ''}
                        </p>
                        <p className="text-xs font-semibold text-sky-800">
                          {a.appointment_date} at {a.time_slot}
                        </p>
                        <p className="text-xs text-slate-600">Reason: {a.reason}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {a.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => void updateApptStatus(a.id, 'Confirmed')}
                            className="px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                        )}
                        {a.status === 'Confirmed' && (
                          <button
                            type="button"
                            onClick={() => void updateApptStatus(a.id, 'Completed')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Mark Completed
                          </button>
                        )}
                        {a.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => setRxAppt(a)}
                            className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                          >
                            Add Prescription
                          </button>
                        )}
                        {(a.status === 'Pending' || a.status === 'Confirmed') && (
                          <button
                            type="button"
                            onClick={() => void updateApptStatus(a.id, 'Cancelled')}
                            className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  </div>
                )}
              </div>
            }
          />

          <Route
            path="patients"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Assigned Patients</h2>
                    <p className="text-xs text-slate-500">
                      Only patients with scheduled visits under your care are visible.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNoteModalOpen(true)}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                  >
                    + Add Consultation Note
                  </button>
                </div>

                {patients.length === 0 ? (
                  <p className="text-sm text-slate-500">No patients assigned yet.</p>
                ) : (
                  <div className="space-y-4">
                    <div className="relative max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        placeholder="Search assigned patients by name, email, or phone..."
                        className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm"
                      />
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                          <tr>
                            <th className="py-3 pr-4">Patient Name</th>
                            <th className="py-3 pr-4">Email</th>
                            <th className="py-3 pr-4">Phone</th>
                            <th className="py-3">Visits</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredPatients.map((p) => {
                            const visits = appointments.filter((a) => a.patient_id === p.id).length;
                            return (
                              <tr key={p.id}>
                                <td className="py-3 pr-4 font-semibold text-slate-900">{p.name}</td>
                                <td className="py-3 pr-4 text-slate-600">{p.email}</td>
                                <td className="py-3 pr-4 text-slate-600">{p.phone || '-'}</td>
                                <td className="py-3 font-semibold text-teal-700">{visits}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            }
          />

          <Route
            path="availability"
            element={
              <form
                onSubmit={handleSaveAvailability}
                className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 max-w-3xl"
              >
                <h2 className="text-xl font-bold text-slate-900">Manage Availability Schedule</h2>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Working Days
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {WEEKDAYS.map((day) => {
                      const active = availDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() =>
                            setAvailDays((prev) =>
                              prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
                            )
                          }
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Time Slots
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {ALL_TIME_SLOTS.map((slot) => {
                      const active = availSlots.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() =>
                            setAvailSlots((prev) =>
                              prev.includes(slot)
                                ? prev.filter((s) => s !== slot)
                                : [...prev, slot]
                            )
                          }
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-sky-800 text-white border-sky-800'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Clinic / Room Number
                    </label>
                    <input
                      type="text"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Profile Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingAvail}
                  className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm"
                >
                  {savingAvail ? 'Saving...' : 'Save Availability'}
                </button>
              </form>
            }
          />

          <Route
            path="records"
            element={
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900">Consultation Records</h2>
                  <button
                    type="button"
                    onClick={() => setNoteModalOpen(true)}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                  >
                    + New Consultation Note
                  </button>
                </div>
                {records.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
                    No consultation records created yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {records.map((rec) => (
                      <div
                        key={rec.id}
                        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="font-bold text-slate-900">{rec.record_title}</h3>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-slate-500">
                              {new Date(rec.created_at).toLocaleDateString()}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPrintNote(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
                            >
                              <Printer className="w-3 h-3" /> Print
                            </button>
                          </div>
                        </div>
                        <p className="text-xs font-semibold text-sky-800">
                          Patient: {rec.patient_name}
                        </p>
                        <p className="text-sm text-slate-600">{rec.record_description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            }
          />

          <Route
            path="prescriptions"
            element={
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-slate-900">Issued Prescriptions</h2>
                {prescriptions.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
                    No prescriptions issued yet. Open an appointment to issue one.
                  </div>
                ) : (
                  prescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-slate-900">
                          Rx #{rx.id} — Patient: {rx.patient_name}
                        </h3>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500">
                            Appt #{rx.appointment_id} • {new Date(rx.created_at).toLocaleDateString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPrintRx(rx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                          >
                            <Printer className="w-3.5 h-3.5" /> Print Rx
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700">
                        <strong>Diagnosis:</strong> {rx.diagnosis}
                      </p>
                      <ul className="text-xs text-slate-600 list-disc pl-5 space-y-1">
                        {rx.medicines.map((m, i) => (
                          <li key={i}>
                            <strong>{m.name}</strong> — {m.dosage}, {m.frequency} ({m.duration})
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            }
          />
          <Route
            path="beds"
            element={
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-slate-900">
                  Ward &amp; Bed Allocation Board
                </h2>
                <BedBoard
                  mode="doctor"
                  patients={patients}
                  onChanged={() => void loadAll()}
                />
              </div>
            }
          />
        </Routes>
      )}

      {/* Issue Prescription Modal */}
      <Modal
        isOpen={!!rxAppt}
        onClose={() => setRxAppt(null)}
        title={`Issue Prescription — ${rxAppt?.patient_name || ''}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreatePrescription} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Diagnosis</label>
            <textarea
              required
              rows={2}
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="Clinical summary / diagnosis (demo record)..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-700">Medicines</label>
              <button
                type="button"
                onClick={() =>
                  setMedicines((prev) => [
                    ...prev,
                    { name: '', dosage: '', frequency: '', duration: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add Row
              </button>
            </div>
            {medicines.map((med, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  required
                  placeholder="Name"
                  value={med.name}
                  onChange={(e) => {
                    const copy = [...medicines];
                    copy[index].name = e.target.value;
                    setMedicines(copy);
                  }}
                  className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Dosage"
                  value={med.dosage}
                  onChange={(e) => {
                    const copy = [...medicines];
                    copy[index].dosage = e.target.value;
                    setMedicines(copy);
                  }}
                  className="col-span-2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Frequency"
                  value={med.frequency}
                  onChange={(e) => {
                    const copy = [...medicines];
                    copy[index].frequency = e.target.value;
                    setMedicines(copy);
                  }}
                  className="col-span-3 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Duration"
                  value={med.duration}
                  onChange={(e) => {
                    const copy = [...medicines];
                    copy[index].duration = e.target.value;
                    setMedicines(copy);
                  }}
                  className="col-span-2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                {medicines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setMedicines((prev) => prev.filter((_, i) => i !== index))}
                    className="col-span-1 text-rose-500 flex justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Instructions</label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Follow-up or care instructions..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRxAppt(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
            >
              Save Prescription
            </button>
          </div>
        </form>
      </Modal>

      {/* Consultation Note Modal */}
      <Modal
        isOpen={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title="Add Consultation Record"
      >
        <form onSubmit={handleCreateNote} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Patient</label>
            <select
              required
              value={notePatientId}
              onChange={(e) => setNotePatientId(e.target.value ? Number(e.target.value) : '')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            >
              <option value="">Select assigned patient...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Record Title</label>
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="e.g., Follow-Up Vitals Review"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Consultation Notes
            </label>
            <textarea
              rows={4}
              required
              value={noteDesc}
              onChange={(e) => setNoteDesc(e.target.value)}
              placeholder="Enter demo consultation findings..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
            >
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Print Prescription Summary */}
      <Modal
        isOpen={!!printRx}
        onClose={() => setPrintRx(null)}
        title={`Prescription Summary #${printRx?.id || ''}`}
        maxWidth="max-w-2xl"
      >
        {printRx && (
          <div className="space-y-4 print-only-card">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  MediCare Clinical Prescription
                </p>
                <h4 className="text-lg font-extrabold text-slate-900">{printRx.doctor_name}</h4>
                <p className="text-xs text-slate-500">{printRx.doctor_specialization}</p>
              </div>
              <div className="text-right text-xs text-slate-500">
                <p>Patient: {printRx.patient_name}</p>
                <p>Appointment #{printRx.appointment_id}</p>
                <p>{new Date(printRx.created_at).toLocaleDateString()}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">Diagnosis</p>
              <p className="text-sm text-slate-800 mt-1">{printRx.diagnosis}</p>
            </div>
            <table className="w-full text-xs text-left border border-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="p-2">Medicine</th>
                  <th className="p-2">Dosage</th>
                  <th className="p-2">Frequency</th>
                  <th className="p-2">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {printRx.medicines.map((m, i) => (
                  <tr key={i}>
                    <td className="p-2 font-semibold">{m.name}</td>
                    <td className="p-2">{m.dosage}</td>
                    <td className="p-2">{m.frequency}</td>
                    <td className="p-2">{m.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {printRx.instructions && (
              <p className="text-xs text-slate-600 bg-sky-50 p-3 rounded-xl border border-sky-100">
                <strong>Instructions:</strong> {printRx.instructions}
              </p>
            )}
            <div className="flex justify-end no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
              >
                <Printer className="w-4 h-4" /> Print / Save PDF
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Print Consultation Summary */}
      <Modal
        isOpen={!!printNote}
        onClose={() => setPrintNote(null)}
        title={`Consultation Summary #${printNote?.id || ''}`}
      >
        {printNote && (
          <div className="space-y-4 print-only-card">
            <div className="border-b border-slate-200 pb-3 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-teal-700">
                  MediCare Consultation Note
                </p>
                <h4 className="text-lg font-extrabold text-slate-900">{printNote.record_title}</h4>
              </div>
              <span className="text-xs text-slate-500">
                {new Date(printNote.created_at).toLocaleDateString()}
              </span>
            </div>
            <div className="text-xs space-y-1 text-slate-600">
              <p><strong>Patient:</strong> {printNote.patient_name}</p>
              <p><strong>Doctor:</strong> {printNote.doctor_name} ({printNote.doctor_specialization})</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800">
              {printNote.record_description}
            </div>
            <p className="text-[11px] text-slate-500">
              Fictional SEPM Academic Demonstration Record — Not real medical documentation.
            </p>
            <div className="flex justify-end no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
              >
                <Printer className="w-4 h-4" /> Print / Save PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};
