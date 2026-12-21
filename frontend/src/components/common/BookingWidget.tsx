import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { Appointment, AvailableSlotsResponse, Department, Doctor } from '../../types';
import { DoctorAvatar } from './DoctorAvatar';
import { StatusBadge } from './StatusBadge';

interface BookingWidgetProps {
  initialDoctorId?: number;
  initialDepartmentId?: number;
  onSuccess?: (appointment: Appointment) => void;
}

export const BookingWidget: React.FC<BookingWidgetProps> = ({
  initialDoctorId,
  initialDepartmentId,
  onSuccess,
}) => {
  const { user } = useAuth();
  const todayStr = new Date().toISOString().split('T')[0];

  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | ''>(
    initialDepartmentId || ''
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | ''>(initialDoctorId || '');
  const [appointmentDate, setAppointmentDate] = useState<string>(todayStr);
  const [availability, setAvailability] = useState<AvailableSlotsResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [reason, setReason] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const [deptRes, docRes] = await Promise.all([
          apiClient.get<Department[]>('/departments/'),
          apiClient.get<Doctor[]>('/doctors/'),
        ]);
        setDepartments(deptRes.data);
        setDoctors(docRes.data);

        if (initialDoctorId) {
          const found = docRes.data.find((d) => d.id === initialDoctorId);
          if (found) {
            setSelectedDoctorId(found.id);
            if (found.department_id) setSelectedDepartmentId(found.department_id);
          }
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load hospital departments and doctors.'));
      }
    };
    void fetchInitial();
  }, [initialDoctorId]);

  const verifiedDoctors = doctors.filter((d) => d.is_verified && d.is_active);
  const filteredDoctors = selectedDepartmentId
    ? verifiedDoctors.filter((d) => d.department_id === Number(selectedDepartmentId))
    : verifiedDoctors;

  const selectedDoctor = verifiedDoctors.find((d) => d.id === Number(selectedDoctorId)) || null;

  useEffect(() => {
    if (!selectedDoctorId || !appointmentDate) {
      setAvailability(null);
      return;
    }
    const fetchSlots = async () => {
      setLoadingSlots(true);
      setSelectedSlot('');
      setError(null);
      try {
        const res = await apiClient.get<AvailableSlotsResponse>(
          `/doctors/${selectedDoctorId}/availability`,
          { params: { target_date: appointmentDate } }
        );
        setAvailability(res.data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Unable to load available time slots.'));
        setAvailability(null);
      } finally {
        setLoadingSlots(false);
      }
    };
    void fetchSlots();
  }, [selectedDoctorId, appointmentDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError('Please sign in with a patient account to confirm your booking.');
      return;
    }
    if (user.role !== 'patient') {
      setError('Only patient accounts can book appointments through this form.');
      return;
    }
    if (!selectedDoctorId || !appointmentDate || !selectedSlot || !reason.trim()) {
      setError('Please select a doctor, date, available time slot, and enter your visit reason.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post<Appointment>('/appointments/', {
        doctor_id: Number(selectedDoctorId),
        appointment_date: appointmentDate,
        time_slot: selectedSlot,
        reason: reason.trim(),
      });
      setConfirmedAppointment(res.data);
      onSuccess?.(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not complete appointment booking.'));
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setConfirmedAppointment(null);
    setSelectedSlot('');
    setReason('');
    setError(null);
  };

  if (confirmedAppointment) {
    return (
      <div className="bg-white rounded-2xl border border-emerald-200 shadow-lg p-6 md:p-8 animate-fade-up">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold text-slate-900">Appointment Confirmed!</h3>
              <StatusBadge status={confirmedAppointment.status} />
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Booking Reference <span className="font-semibold text-slate-900">#{confirmedAppointment.id}</span> has been saved to your MediCare schedule.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 p-4 rounded-xl bg-sky-50/70 border border-sky-100 text-sm">
          <div>
            <span className="text-slate-500 block text-xs uppercase tracking-wider font-semibold">Doctor</span>
            <p className="font-semibold text-slate-900 mt-0.5">{confirmedAppointment.doctor_name}</p>
            <p className="text-slate-600 text-xs">{confirmedAppointment.doctor_specialization}</p>
          </div>
          <div>
            <span className="text-slate-500 block text-xs uppercase tracking-wider font-semibold">Department</span>
            <p className="font-semibold text-slate-900 mt-0.5">{confirmedAppointment.department_name || 'General'}</p>
          </div>
          <div>
            <span className="text-slate-500 block text-xs uppercase tracking-wider font-semibold">Date & Time</span>
            <p className="font-semibold text-slate-900 mt-0.5">
              {confirmedAppointment.appointment_date} at {confirmedAppointment.time_slot}
            </p>
          </div>
          <div>
            <span className="text-slate-500 block text-xs uppercase tracking-wider font-semibold">Consultation Fee</span>
            <p className="font-semibold text-teal-700 mt-0.5">
              ₹{confirmedAppointment.consultation_fee.toFixed(0)} (Invoice generated)
            </p>
          </div>
          <div className="sm:col-span-2">
            <span className="text-slate-500 block text-xs uppercase tracking-wider font-semibold">Visit Reason</span>
            <p className="text-slate-700 mt-0.5">{confirmedAppointment.reason}</p>
          </div>
        </div>

        <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
          {confirmedAppointment.patients_ahead === 0 ? (
            <p>
              <strong>Queue #1:</strong> You are first in line for this session! A notification message has been saved in <strong>Queue Messages</strong>.
            </p>
          ) : confirmedAppointment.patients_ahead === 1 ? (
            <p>
              <strong>Queue Alert (1 Person Before You):</strong> Only 1 patient is ahead of you — we have sent a message to your <strong>Queue Messages</strong> tab so you can arrive early.
            </p>
          ) : (
            <p>
              <strong>Queue Position #{confirmedAppointment.queue_position ?? '-'}:</strong>{' '}
              {confirmedAppointment.patients_ahead ?? 0} patients are ahead of you. You will automatically receive a message when 1 person remains before your turn.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-6">
          <Link
            to="/patient/appointments"
            className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition-colors"
          >
            View My Appointments
          </Link>
          <button
            type="button"
            onClick={resetForm}
            className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
          >
            Book Another Appointment
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8 space-y-6">
      {!user && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-sky-50 border border-sky-200">
          <div className="flex items-start gap-3">
            <UserCheck className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
            <p className="text-sm text-sky-900">
              You can browse live doctor schedules right now. Sign in as a patient to confirm your booking.
            </p>
          </div>
          <Link
            to="/login"
            className="px-4 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold shrink-0 text-center transition-colors"
          >
            Sign In / Demo Login
          </Link>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            1. Select Department
          </label>
          <select
            value={selectedDepartmentId}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : '';
              setSelectedDepartmentId(val);
              setSelectedDoctorId('');
              setSelectedSlot('');
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          >
            <option value="">All Medical Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name} ({dept.doctor_count} specialists)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            2. Select Doctor <span className="text-rose-500">*</span>
          </label>
          <select
            value={selectedDoctorId}
            onChange={(e) => {
              setSelectedDoctorId(e.target.value ? Number(e.target.value) : '');
              setSelectedSlot('');
            }}
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          >
            <option value="">Choose a specialist...</option>
              {filteredDoctors.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.name} — {doc.specialization} (₹{doc.consultation_fee ?? 0})
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedDoctor && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-3.5">
            <DoctorAvatar name={selectedDoctor.name} id={selectedDoctor.id} size="sm" />
            <div>
              <p className="font-bold text-slate-900 text-sm">{selectedDoctor.name}</p>
              <p className="text-xs text-slate-600">
                {selectedDoctor.specialization} • {selectedDoctor.department_name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Stethoscope className="w-4 h-4 text-teal-600" />
              {selectedDoctor.qualification}
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
              <CreditCard className="w-3.5 h-3.5" /> ₹{selectedDoctor.consultation_fee ?? 0}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            3. Appointment Date <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="date"
              min={todayStr}
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            4. Available Time Slots <span className="text-rose-500">*</span>
          </label>
          {!selectedDoctorId ? (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-sm text-slate-500">
              Select a doctor to view live slot availability
            </div>
          ) : loadingSlots ? (
            <div className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-500">
              Checking doctor schedule...
            </div>
          ) : availability && !availability.is_working_day ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
              Doctor is not scheduled on {availability.weekday}s. Please pick another date.
            </div>
          ) : availability && availability.all_slots.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {availability.all_slots.map((slot) => {
                const isBooked = availability.booked_slots.includes(slot);
                const isAvailable = availability.available_slots.includes(slot);
                const isSelected = selectedSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={!isAvailable || isBooked}
                    onClick={() => setSelectedSlot(slot)}
                    className={`flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all ${
                      isBooked
                        ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                        : isSelected
                        ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400 hover:bg-teal-50'
                    }`}
                    title={isBooked ? 'Already booked' : 'Available'}
                  >
                    <Clock className="w-3 h-3" />
                    {slot}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-500">
              No slots available for this date.
            </div>
          )}
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          5. Reason for Visit <span className="text-rose-500">*</span>
        </label>
        <div className="relative">
          <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            minLength={3}
            placeholder="Briefly describe symptoms, follow-up need, or health checkup request (demo data only)..."
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
        <p className="text-xs text-slate-500">
          Academic SEPM Demo: Real-time double-booking validation is enforced on PostgreSQL.
        </p>
        <button
          type="submit"
          disabled={submitting || !selectedSlot}
          className="px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-sm transition-colors"
        >
          {submitting ? 'Confirming Booking...' : 'Confirm Appointment'}
        </button>
      </div>
    </form>
  );
};
