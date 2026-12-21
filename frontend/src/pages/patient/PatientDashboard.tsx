import React, { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import {
  AlertTriangle,
  BedDouble,
  Bell,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckCheck,
  CreditCard,
  FileText,
  Info,
  LayoutDashboard,
  Pill,
  Printer,
  Search,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type {
  Appointment,
  AvailableSlotsResponse,
  Bill,
  FormularyResponse,
  MedicalRecord,
  NotificationsResponse,
  Prescription,
  QueueNotification,
} from '../../types';
import { BookingWidget } from '../../components/common/BookingWidget';
import { BedBoard } from '../../components/common/BedBoard';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import {
  PasswordChecklist,
  evaluatePassword,
} from '../../components/common/PasswordStrength';
import { StatusBadge } from '../../components/common/StatusBadge';
import { VisitQrPass } from '../../components/common/VisitQrPass';
import { DashboardLayout, type SidebarNavItem } from '../../components/layout/DashboardLayout';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/patient', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { to: '/patient/book', label: 'Book Appointment', icon: <CalendarPlus className="w-4 h-4" /> },
  { to: '/patient/appointments', label: 'My Appointments', icon: <Calendar className="w-4 h-4" /> },
  { to: '/patient/prescriptions', label: 'Prescriptions', icon: <Pill className="w-4 h-4" /> },
  { to: '/patient/pharmacy', label: 'Medicine Lookup', icon: <BookOpen className="w-4 h-4" /> },
  { to: '/patient/beds', label: 'Bed Availability', icon: <BedDouble className="w-4 h-4" /> },
  { to: '/patient/reports', label: 'Medical Reports', icon: <FileText className="w-4 h-4" /> },
  { to: '/patient/billing', label: 'Billing', icon: <CreditCard className="w-4 h-4" /> },
  { to: '/patient/profile', label: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
];

export const PatientDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [formulary, setFormulary] = useState<FormularyResponse | null>(null);
  const [notifications, setNotifications] = useState<QueueNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [medSearch, setMedSearch] = useState('');
  const [medFilter, setMedFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Payment & Printable Document modal state
  const [payingBill, setPayingBill] = useState<Bill | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [processingPay, setProcessingPay] = useState(false);
  const [slipAppt, setSlipAppt] = useState<Appointment | null>(null);
  const [printRx, setPrintRx] = useState<Prescription | null>(null);
  const [receiptBill, setReceiptBill] = useState<Bill | null>(null);

  // Reschedule modal state
  const [reschedAppt, setReschedAppt] = useState<Appointment | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedAvail, setReschedAvail] = useState<AvailableSlotsResponse | null>(null);
  const [reschedSlot, setReschedSlot] = useState('');
  const [loadingReschedSlots, setLoadingReschedSlots] = useState(false);
  const [savingResched, setSavingResched] = useState(false);

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profilePassword, setProfilePassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [a, p, r, b, f, n] = await Promise.all([
        apiClient.get<Appointment[]>('/appointments/'),
        apiClient.get<Prescription[]>('/prescriptions/'),
        apiClient.get<MedicalRecord[]>('/medical-records/'),
        apiClient.get<Bill[]>('/billing/'),
        apiClient.get<FormularyResponse>('/pharmacy/formulary'),
        apiClient.get<NotificationsResponse>('/notifications/'),
      ]);
      setAppointments(a.data);
      setPrescriptions(p.data);
      setRecords(r.data);
      setBills(b.data);
      setFormulary(f.data);
      setNotifications(n.data.items);
      setUnreadCount(n.data.unread_count);
    } catch {
      // handled gracefully per section
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Poll live queue notifications every 15s so doctor completion triggers an instant alert
  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        const res = await apiClient.get<NotificationsResponse>('/notifications/');
        setNotifications(res.data.items);
        setUnreadCount(res.data.unread_count);
      } catch {
        // silent background poll
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const handleMarkNotificationRead = async (id: number) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      setUnreadCount((c) => Math.max(c - 1, 0));
    } catch {
      // ignore
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await apiClient.post('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      setProfileName(user.name);
      setProfilePhone(user.phone || '');
    }
  }, [user]);

  const handleCancelAppointment = async (id: number) => {
    try {
      await apiClient.patch(`/appointments/${id}/status`, { status: 'Cancelled' });
      setFeedback('Appointment cancelled successfully.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not cancel appointment.'));
    }
  };

  const openRescheduleModal = (appt: Appointment) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const initialDate = appt.appointment_date >= todayStr ? appt.appointment_date : todayStr;
    setReschedAppt(appt);
    setReschedDate(initialDate);
    setReschedSlot('');
    setReschedAvail(null);
  };

  useEffect(() => {
    if (!reschedAppt || !reschedDate) return;
    const fetchReschedSlots = async () => {
      setLoadingReschedSlots(true);
      setReschedSlot('');
      try {
        const res = await apiClient.get<AvailableSlotsResponse>(
          `/doctors/${reschedAppt.doctor_id}/availability`,
          { params: { target_date: reschedDate } }
        );
        setReschedAvail(res.data);
      } catch {
        setReschedAvail(null);
      } finally {
        setLoadingReschedSlots(false);
      }
    };
    void fetchReschedSlots();
  }, [reschedAppt, reschedDate]);

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reschedAppt || !reschedDate || !reschedSlot) return;
    setSavingResched(true);
    try {
      await apiClient.patch(`/appointments/${reschedAppt.id}/reschedule`, {
        appointment_date: reschedDate,
        time_slot: reschedSlot,
      });
      setFeedback(`Appointment #${reschedAppt.id} rescheduled to ${reschedDate} at ${reschedSlot}.`);
      setReschedAppt(null);
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not reschedule appointment.'));
    } finally {
      setSavingResched(false);
    }
  };

  const handlePayBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingBill) return;
    setProcessingPay(true);
    try {
      await apiClient.post(`/billing/${payingBill.id}/pay`, { payment_method: paymentMethod });
      setPayingBill(null);
      setFeedback('Payment recorded successfully.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Payment failed.'));
    } finally {
      setProcessingPay(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profilePassword && !evaluatePassword(profilePassword).isValid) {
      setFeedback(
        'New password must be 8+ characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character.'
      );
      return;
    }
    setSavingProfile(true);
    try {
      await apiClient.put('/auth/me', {
        name: profileName.trim(),
        phone: profilePhone.trim() || null,
        password: profilePassword ? profilePassword : null,
      });
      setProfilePassword('');
      await refreshUser();
      setFeedback('Profile updated successfully.');
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const upcomingCount = appointments.filter(
    (a) => a.status === 'Pending' || a.status === 'Confirmed'
  ).length;
  const pendingBillsTotal = bills
    .filter((b) => b.payment_status === 'Pending')
    .reduce((sum, b) => sum + b.amount, 0);

  const normalizedMedQuery = medSearch.trim().toLowerCase();
  const prescribedMedicineMatches = prescriptions.flatMap((rx) =>
    rx.medicines
      .filter((m) => {
        if (!normalizedMedQuery) return true;
        return (
          m.name.toLowerCase().includes(normalizedMedQuery) ||
          m.dosage.toLowerCase().includes(normalizedMedQuery) ||
          rx.doctor_name.toLowerCase().includes(normalizedMedQuery) ||
          rx.diagnosis.toLowerCase().includes(normalizedMedQuery)
        );
      })
      .map((m, idx) => ({
        key: `${rx.id}-${idx}-${m.name}`,
        medicine: m,
        rx,
      }))
  );

  const formularyItems = (formulary?.items || []).filter((item) => {
    if (medFilter === 'My Prescribed Only') return false;
    const matchesCategory = medFilter === 'All' || item.category === medFilter;
    if (!matchesCategory) return false;
    if (!normalizedMedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedMedQuery) ||
      item.generic_name.toLowerCase().includes(normalizedMedQuery) ||
      item.category.toLowerCase().includes(normalizedMedQuery) ||
      item.dosage_form.toLowerCase().includes(normalizedMedQuery) ||
      item.id.toLowerCase().includes(normalizedMedQuery)
    );
  });

  const navItems: SidebarNavItem[] = NAV_ITEMS.map((item) =>
    item.to === '/patient/appointments'
      ? item
      : item
  ).concat([]);
  navItems.splice(3, 0, {
    to: '/patient/notifications',
    label: 'Queue Messages',
    icon: <Bell className="w-4 h-4" />,
    badge: unreadCount,
  });

  const latestPriorityAlert = notifications.find(
    (n) =>
      !n.is_read &&
      (n.notification_type === 'one_person_before' || n.notification_type === 'turn_next')
  );

  return (
    <DashboardLayout
      title="Patient Portal"
      roleLabel="Patient"
      navItems={navItems}
      headerRight={
        <Link
          to="/patient/notifications"
          className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          <Bell className="w-4 h-4 text-teal-600" />
          <span className="hidden md:inline">Alerts</span>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
              {unreadCount}
            </span>
          )}
        </Link>
      }
    >
      {latestPriorityAlert && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-sm shadow-xs">
          <div className="flex items-start gap-2.5">
            <Bell className="w-5 h-5 text-amber-700 shrink-0 mt-0.5 animate-bounce" />
            <div>
              <p className="font-bold">{latestPriorityAlert.title}</p>
              <p className="text-xs text-amber-900 mt-0.5">{latestPriorityAlert.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/patient/notifications"
              className="px-3 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-semibold"
            >
              Open Messages
            </Link>
            <button
              type="button"
              onClick={() => void handleMarkNotificationRead(latestPriorityAlert.id)}
              className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-amber-900"
            >
              Mark Read
            </button>
          </div>
        </div>
      )}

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
        <LoadingSpinner label="Loading your health portal..." />
      ) : (
        <Routes>
          <Route
            index
            element={
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Upcoming Visits', value: upcomingCount, color: 'text-sky-700' },
                    { label: 'Total Appointments', value: appointments.length, color: 'text-slate-900' },
                    { label: 'Prescriptions', value: prescriptions.length, color: 'text-teal-700' },
                    {
                      label: 'Pending Dues',
                      value: `₹${pendingBillsTotal.toFixed(0)}`,
                      color: 'text-amber-700',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {stat.label}
                      </p>
                      <p className={`text-3xl font-extrabold mt-2 ${stat.color}`}>{stat.value}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900">Recent Appointments</h2>
                    <Link
                      to="/patient/book"
                      className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                    >
                      + Book New Visit
                    </Link>
                  </div>
                  {appointments.length === 0 ? (
                    <p className="text-sm text-slate-500">No appointments booked yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 pr-4">Doctor</th>
                            <th className="py-2.5 pr-4">Department</th>
                            <th className="py-2.5 pr-4">Date & Slot</th>
                            <th className="py-2.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {appointments.slice(0, 5).map((a) => (
                            <tr key={a.id}>
                              <td className="py-3 pr-4 font-semibold text-slate-900">
                                {a.doctor_name}
                              </td>
                              <td className="py-3 pr-4 text-slate-600">{a.department_name}</td>
                              <td className="py-3 pr-4 text-slate-600">
                                {a.appointment_date} • {a.time_slot}
                              </td>
                              <td className="py-3">
                                <StatusBadge status={a.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            }
          />

          <Route
            path="book"
            element={
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-slate-900">Book an Appointment</h2>
                <BookingWidget onSuccess={() => void loadAll()} />
              </div>
            }
          />

          <Route
            path="appointments"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900">My Appointments</h2>
                  <Link
                    to="/patient/book"
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                  >
                    + Book Appointment
                  </Link>
                </div>
                {appointments.length === 0 ? (
                  <p className="text-sm text-slate-500">You have no appointments yet.</p>
                ) : (
                  <div className="space-y-3">
                    {appointments.map((appt) => (
                      <div
                        key={appt.id}
                        className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{appt.doctor_name}</span>
                            <StatusBadge status={appt.status} />
                            {(appt.status === 'Pending' || appt.status === 'Confirmed') &&
                              appt.patients_ahead !== null &&
                              appt.patients_ahead !== undefined && (
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                    appt.patients_ahead === 0
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : appt.patients_ahead === 1
                                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                                      : 'bg-sky-50 text-sky-800 border-sky-200'
                                  }`}
                                >
                                  {appt.patients_ahead === 0
                                    ? 'Next in Queue (#1)'
                                    : appt.patients_ahead === 1
                                    ? '1 Person Before You'
                                    : `Queue #${appt.queue_position} (${appt.patients_ahead} ahead)`}
                                </span>
                              )}
                          </div>
                          <p className="text-xs text-slate-600">
                            {appt.department_name} • {appt.doctor_specialization}
                          </p>
                          <p className="text-xs font-semibold text-sky-800">
                            {appt.appointment_date} at {appt.time_slot}
                          </p>
                          <p className="text-xs text-slate-500">Reason: {appt.reason}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSlipAppt(appt)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
                          >
                            <Printer className="w-3.5 h-3.5" /> Visit Slip
                          </button>
                          {(appt.status === 'Pending' || appt.status === 'Confirmed') && (
                            <>
                              <button
                                type="button"
                                onClick={() => openRescheduleModal(appt)}
                                className="px-3.5 py-2 rounded-xl border border-sky-200 text-sky-800 hover:bg-sky-50 text-xs font-semibold"
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleCancelAppointment(appt.id)}
                                className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                              >
                                Cancel Visit
                              </button>
                            </>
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
            path="notifications"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                      <Bell className="w-5 h-5 text-teal-600" />
                      Queue Alerts &amp; Messages ({unreadCount} unread)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Automatic messages when 1 patient remains ahead of you or when the patient right before you completes their visit (In-App &amp; Demo SMS simulation).
                    </p>
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleMarkAllNotificationsRead()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                    >
                      <CheckCheck className="w-4 h-4" /> Mark All Read
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No queue messages yet. Book an appointment to receive live turn alerts.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          n.is_read
                            ? 'border-slate-200 bg-white'
                            : n.notification_type === 'one_person_before' ||
                              n.notification_type === 'turn_next'
                            ? 'border-amber-300 bg-amber-50/70'
                            : 'border-sky-200 bg-sky-50/60'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{n.title}</span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                              {n.channel}
                            </span>
                            {!n.is_read && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-600 text-white">
                                NEW
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{n.message}</p>
                          <p className="text-[11px] text-slate-400">
                            {new Date(n.created_at).toLocaleString()}
                          </p>
                        </div>
                        {!n.is_read && (
                          <button
                            type="button"
                            onClick={() => void handleMarkNotificationRead(n.id)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shrink-0"
                          >
                            Mark Read
                          </button>
                        )}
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
                <h2 className="text-xl font-bold text-slate-900">My Prescriptions</h2>
                {prescriptions.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
                    No prescriptions available yet.
                  </div>
                ) : (
                  prescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                          <h3 className="font-bold text-slate-900">
                            Prescription #{rx.id} — {rx.doctor_name}
                          </h3>
                          <p className="text-xs text-slate-500">{rx.doctor_specialization}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-slate-500">
                            Issued: {new Date(rx.created_at).toLocaleDateString()}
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
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Diagnosis
                        </span>
                        <p className="text-sm text-slate-800 mt-1">{rx.diagnosis}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Prescribed Items
                        </span>
                        <div className="mt-2 overflow-x-auto">
                          <table className="w-full text-xs text-left border border-slate-200 rounded-lg overflow-hidden">
                            <thead className="bg-slate-50 text-slate-600">
                              <tr>
                                <th className="p-2.5">Medicine</th>
                                <th className="p-2.5">Dosage</th>
                                <th className="p-2.5">Frequency</th>
                                <th className="p-2.5">Duration</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {rx.medicines.map((m, idx) => (
                                <tr key={idx}>
                                  <td className="p-2.5 font-semibold text-slate-900">{m.name}</td>
                                  <td className="p-2.5">{m.dosage}</td>
                                  <td className="p-2.5">{m.frequency}</td>
                                  <td className="p-2.5">{m.duration}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                      {rx.instructions && (
                        <p className="text-xs text-slate-600 bg-sky-50/70 p-3 rounded-xl border border-sky-100">
                          <strong>Instructions:</strong> {rx.instructions}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            }
          />

          <Route
            path="pharmacy"
            element={
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">
                        Safe Hospital Pharmacy &amp; Prescription Lookup
                      </h2>
                      <p className="text-xs text-slate-600 mt-1">
                        Search medicines from your doctor-issued prescriptions alongside our read-only Hospital Formulary Reference.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" /> Educational Demo Only
                    </span>
                  </div>

                  {/* Strict Safety & Medical Disclaimer */}
                  <div className="p-4 rounded-xl bg-amber-50/90 border border-amber-200 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-950 leading-relaxed space-y-1">
                      <p className="font-bold">
                        Educational Demo Only — Not Medical Advice
                      </p>
                      <p>
                        {formulary?.disclaimer ||
                          'This lookup provides educational formulary details (generic name, category, storage, and precaution notes) and displays medicines prescribed by your doctor. It never recommends tablets for symptoms or replaces a licensed doctor’s consultation.'}
                      </p>
                    </div>
                  </div>

                  {/* Search & Filter Controls */}
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        value={medSearch}
                        onChange={(e) => setMedSearch(e.target.value)}
                        placeholder="Search by medicine name, generic ingredient, dosage form, or prescribing doctor..."
                        className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['All', 'My Prescribed Only', ...(formulary?.categories || [])].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setMedFilter(cat)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                            medFilter === cat
                              ? 'bg-teal-600 text-white border-teal-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section 1: Patient's Own Doctor-Issued Prescriptions */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Pill className="w-4 h-4 text-teal-600" />
                      From Your Doctor-Issued Prescriptions ({prescribedMedicineMatches.length})
                    </h3>
                    <Link
                      to="/patient/prescriptions"
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      View Full Prescriptions →
                    </Link>
                  </div>

                  {prescribedMedicineMatches.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      {prescriptions.length === 0
                        ? 'You have no doctor-issued prescriptions yet.'
                        : 'No prescribed medicines match your current search.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {prescribedMedicineMatches.map(({ key, medicine, rx }) => (
                        <div
                          key={key}
                          className="p-4 rounded-xl border border-teal-200 bg-teal-50/40 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="font-bold text-slate-900 text-sm">{medicine.name}</h4>
                              <p className="text-xs text-slate-600">
                                Prescribed by {rx.doctor_name} • Rx #{rx.id}
                              </p>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[11px] font-semibold shrink-0">
                              Your Rx
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                            <div className="bg-white rounded-lg p-2 border border-slate-200">
                              <span className="text-slate-400 block text-[10px] uppercase">Dosage</span>
                              <strong className="text-slate-800">{medicine.dosage}</strong>
                            </div>
                            <div className="bg-white rounded-lg p-2 border border-slate-200">
                              <span className="text-slate-400 block text-[10px] uppercase">Frequency</span>
                              <strong className="text-slate-800">{medicine.frequency}</strong>
                            </div>
                            <div className="bg-white rounded-lg p-2 border border-slate-200">
                              <span className="text-slate-400 block text-[10px] uppercase">Duration</span>
                              <strong className="text-slate-800">{medicine.duration}</strong>
                            </div>
                          </div>
                          <p className="text-xs text-slate-600">
                            <strong>Visit Note:</strong> {rx.diagnosis}
                          </p>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-slate-500">
                              Issued {new Date(rx.created_at).toLocaleDateString()}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPrintRx(rx)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                            >
                              <Printer className="w-3.5 h-3.5" /> Open Printable Rx
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Section 2: Hospital Formulary Reference */}
                {medFilter !== 'My Prescribed Only' && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Info className="w-4 h-4 text-sky-700" />
                        Hospital Formulary Reference ({formularyItems.length})
                      </h3>
                      <span className="text-[11px] text-slate-500">
                        Reference lookup only — not a recommendation engine
                      </span>
                    </div>

                    {formularyItems.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No formulary reference entries matched "{medSearch}".
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {formularyItems.map((item) => (
                          <div
                            key={item.id}
                            className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                                    {item.id}
                                  </span>
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                                    {item.category}
                                  </span>
                                </div>
                                <h4 className="font-bold text-slate-900 text-sm mt-1.5">
                                  {item.name}
                                </h4>
                                <p className="text-xs text-slate-600">
                                  Generic: <strong>{item.generic_name}</strong>
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className="bg-white rounded-lg p-2 border border-slate-200">
                                <span className="text-slate-400 block text-[10px] uppercase">
                                  Dosage Form
                                </span>
                                <span className="font-semibold text-slate-800">
                                  {item.dosage_form} ({item.standard_strength})
                                </span>
                              </div>
                              <div className="bg-white rounded-lg p-2 border border-slate-200">
                                <span className="text-slate-400 block text-[10px] uppercase">
                                  Dispensing Note
                                </span>
                                <span className="font-semibold text-slate-800">
                                  {item.prescription_status}
                                </span>
                              </div>
                            </div>

                            <div className="text-xs text-slate-600 space-y-1">
                              <p>
                                <strong className="text-slate-700">Storage:</strong> {item.storage_note}
                              </p>
                              <p className="bg-amber-50/70 border border-amber-100 rounded-lg p-2 text-amber-950">
                                <strong>Precaution Note (Demo):</strong> {item.precaution_note}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            }
          />

          <Route
            path="beds"
            element={
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-slate-900">
                  Hospital Ward &amp; Bed Availability
                </h2>
                <BedBoard mode="patient" />
              </div>
            }
          />

          <Route
            path="reports"
            element={
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-slate-900">Medical Reports & Notes</h2>
                {records.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-sm text-slate-500">
                    No medical reports recorded yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {records.map((rec) => (
                      <div
                        key={rec.id}
                        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-slate-900">{rec.record_title}</h3>
                          <span className="text-[11px] text-slate-500 shrink-0">
                            {new Date(rec.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-teal-700">
                          {rec.doctor_name} ({rec.doctor_specialization})
                        </p>
                        <p className="text-sm text-slate-600 pt-1">{rec.record_description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            }
          />

          <Route
            path="billing"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-xl font-bold text-slate-900">Billing & Invoices</h2>
                {bills.length === 0 ? (
                  <p className="text-sm text-slate-500">No billing records found.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                        <tr>
                          <th className="py-3 pr-4">Invoice</th>
                          <th className="py-3 pr-4">Doctor</th>
                          <th className="py-3 pr-4">Visit Date</th>
                          <th className="py-3 pr-4">Amount</th>
                          <th className="py-3 pr-4">Method</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {bills.map((bill) => (
                          <tr key={bill.id}>
                            <td className="py-3 pr-4 font-semibold">#{bill.id}</td>
                            <td className="py-3 pr-4">{bill.doctor_name || 'Consultation'}</td>
                            <td className="py-3 pr-4 text-slate-600">
                              {bill.appointment_date || '-'}
                            </td>
                            <td className="py-3 pr-4 font-bold text-slate-900">
                              ₹{bill.amount.toFixed(0)}
                            </td>
                            <td className="py-3 pr-4 text-slate-600">
                              {bill.payment_method || '-'}
                            </td>
                            <td className="py-3 pr-4">
                              <StatusBadge status={bill.payment_status} />
                            </td>
                            <td className="py-3">
                              {bill.payment_status === 'Pending' ? (
                                <button
                                  type="button"
                                  onClick={() => setPayingBill(bill)}
                                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                                >
                                  Pay Now
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setReceiptBill(bill)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                                >
                                  <Printer className="w-3.5 h-3.5" /> Receipt
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            }
          />

          <Route
            path="profile"
            element={
              <div className="max-w-xl bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                <h2 className="text-xl font-bold text-slate-900">Manage Profile</h2>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Email (Read-Only)
                    </label>
                    <input
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">
                      New Password (leave blank to keep current)
                    </label>
                    <input
                      type="password"
                      minLength={8}
                      value={profilePassword}
                      onChange={(e) => setProfilePassword(e.target.value)}
                      placeholder="e.g. Patient@123"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                    />
                  </div>
                  {profilePassword && <PasswordChecklist password={profilePassword} />}
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm"
                  >
                    {savingProfile ? 'Saving...' : 'Update Profile'}
                  </button>
                </form>
              </div>
            }
          />
        </Routes>
      )}

      <Modal
        isOpen={!!payingBill}
        onClose={() => setPayingBill(null)}
        title={`Pay Invoice #${payingBill?.id || ''}`}
      >
        <form onSubmit={handlePayBill} className="space-y-4">
          <p className="text-sm text-slate-600">
            Consultation with <strong>{payingBill?.doctor_name}</strong> — Amount:{' '}
            <strong className="text-teal-700">₹{payingBill?.amount.toFixed(0)}</strong>
          </p>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Payment Method (Demo Simulation)
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            >
              <option value="UPI">UPI</option>
              <option value="Card">Debit / Credit Card</option>
              <option value="Online">Net Banking</option>
              <option value="Insurance">Insurance Desk</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPayingBill(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processingPay}
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
            >
              {processingPay ? 'Processing...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Appointment Visit Slip */}
      <Modal
        isOpen={!!slipAppt}
        onClose={() => setSlipAppt(null)}
        title={`Appointment Slip #${slipAppt?.id || ''}`}
      >
        {slipAppt && (
          <div className="space-y-4 print-only-card">
            <div className="p-4 rounded-xl bg-sky-900 text-white flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-teal-300 font-bold">
                  MediCare Outpatient Pass
                </p>
                <p className="text-lg font-extrabold">Booking Ref #{slipAppt.id}</p>
              </div>
              <StatusBadge status={slipAppt.status} />
            </div>
            <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-stretch p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="grid grid-cols-2 gap-3 text-xs flex-1 w-full">
                <div>
                  <span className="text-slate-500 block">Patient</span>
                  <strong className="text-slate-900">{slipAppt.patient_name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Doctor</span>
                  <strong className="text-slate-900">{slipAppt.doctor_name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Department</span>
                  <strong className="text-slate-900">{slipAppt.department_name || 'General'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Scheduled Date & Slot</span>
                  <strong className="text-teal-700">
                    {slipAppt.appointment_date} • {slipAppt.time_slot}
                  </strong>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block">Visit Reason</span>
                  <span className="text-slate-800">{slipAppt.reason}</span>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center shrink-0">
                <VisitQrPass code={`MC-VISIT-${String(slipAppt.id).padStart(4, '0')}`} />
                <span className="text-[10px] text-slate-400 mt-1">Check-In Pass</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Academic SEPM Demonstration Slip — Please arrive 10 minutes before your slot.
            </p>
            <div className="flex justify-end gap-2 no-print">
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

      {/* Printable Digital Prescription */}
      <Modal
        isOpen={!!printRx}
        onClose={() => setPrintRx(null)}
        title={`Digital Prescription #${printRx?.id || ''}`}
        maxWidth="max-w-2xl"
      >
        {printRx && (
          <div className="space-y-4 print-only-card">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  MediCare Digital Rx
                </p>
                <h4 className="text-lg font-extrabold text-slate-900">{printRx.doctor_name}</h4>
                <p className="text-xs text-slate-500">{printRx.doctor_specialization}</p>
              </div>
              <div className="text-right text-xs text-slate-500">
                <p>Rx #{printRx.id}</p>
                <p>Patient: {printRx.patient_name}</p>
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
            <p className="text-[11px] text-slate-500">
              Fictional SEPM Demonstration Prescription — Not for real clinical use.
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

      {/* Printable Billing Receipt */}
      <Modal
        isOpen={!!receiptBill}
        onClose={() => setReceiptBill(null)}
        title={`Official Receipt #${receiptBill?.id || ''}`}
      >
        {receiptBill && (
          <div className="space-y-4 print-only-card">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-800">MediCare Billing Receipt</p>
                <p className="text-xl font-extrabold text-slate-900">₹{receiptBill.amount.toFixed(0)}</p>
              </div>
              <StatusBadge status={receiptBill.payment_status} />
            </div>
            <div className="text-xs space-y-2 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p><strong>Invoice #:</strong> {receiptBill.id}</p>
              <p><strong>Patient:</strong> {receiptBill.patient_name}</p>
              <p><strong>Doctor:</strong> {receiptBill.doctor_name || 'Consultation'}</p>
              <p><strong>Visit Date:</strong> {receiptBill.appointment_date || '-'}</p>
              <p><strong>Payment Method:</strong> {receiptBill.payment_method || '-'}</p>
            </div>
            <div className="flex justify-end no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
              >
                <Printer className="w-4 h-4" /> Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Self-Service Reschedule Modal */}
      <Modal
        isOpen={!!reschedAppt}
        onClose={() => setReschedAppt(null)}
        title={`Reschedule Appointment #${reschedAppt?.id || ''}`}
      >
        {reschedAppt && (
          <form onSubmit={handleConfirmReschedule} className="space-y-4">
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-900">
              <strong>{reschedAppt.doctor_name}</strong> ({reschedAppt.department_name})
              <br />
              Current: {reschedAppt.appointment_date} at {reschedAppt.time_slot}
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">New Date</label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={reschedDate}
                onChange={(e) => setReschedDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Available Slots
              </label>
              {loadingReschedSlots ? (
                <p className="text-xs text-slate-500">Checking doctor schedule...</p>
              ) : reschedAvail && !reschedAvail.is_working_day ? (
                <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                  Doctor is not scheduled on {reschedAvail.weekday}s.
                </p>
              ) : reschedAvail && reschedAvail.available_slots.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {reschedAvail.available_slots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setReschedSlot(slot)}
                      className={`px-2 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                        reschedSlot === slot
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No open slots on this date.</p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReschedAppt(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingResched || !reschedSlot}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-semibold"
              >
                {savingResched ? 'Updating...' : 'Confirm Reschedule'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </DashboardLayout>
  );
};
