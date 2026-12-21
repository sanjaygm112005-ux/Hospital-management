import React, { useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  FileBarChart2,
  GitBranch,
  Plus,
  Power,
  Search,
  Stethoscope,
  Trash2,
  UserCog,
  Users,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import type {
  AdminStats,
  Appointment,
  Bill,
  Department,
  Doctor,
  ReportsSummary,
  StaffMember,
  User,
} from '../../types';
import { BedBoard } from '../../components/common/BedBoard';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';
import { PasswordChecklist } from '../../components/common/PasswordStrength';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DashboardLayout, type SidebarNavItem } from '../../components/layout/DashboardLayout';
import { SepmBlueprintPage } from '../public/SepmBlueprintPage';

const NAV_ITEMS: SidebarNavItem[] = [
  { to: '/admin', label: 'Statistics', icon: <BarChart3 className="w-4 h-4" />, end: true },
  { to: '/admin/doctors', label: 'Doctor Management', icon: <Stethoscope className="w-4 h-4" /> },
  { to: '/admin/patients', label: 'Patient Management', icon: <Users className="w-4 h-4" /> },
  { to: '/admin/departments', label: 'Departments', icon: <Building2 className="w-4 h-4" /> },
  { to: '/admin/appointments', label: 'Appointments', icon: <Calendar className="w-4 h-4" /> },
  { to: '/admin/beds', label: 'Bed Management', icon: <BedDouble className="w-4 h-4" /> },
  { to: '/admin/staff', label: 'Staff Management', icon: <UserCog className="w-4 h-4" /> },
  { to: '/admin/billing', label: 'Billing Management', icon: <CreditCard className="w-4 h-4" /> },
  { to: '/admin/reports', label: 'Reports', icon: <FileBarChart2 className="w-4 h-4" /> },
  { to: '/admin/sepm-blueprint', label: 'SEPM Blueprint', icon: <GitBranch className="w-4 h-4" /> },
];

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [reports, setReports] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [doctorSearch, setDoctorSearch] = useState('');
  const [patientSearch, setPatientSearch] = useState('');
  const [apptSearch, setApptSearch] = useState('');
  const [apptStatusFilter, setApptStatusFilter] = useState('All');
  const [billSearch, setBillSearch] = useState('');
  const [billStatusFilter, setBillStatusFilter] = useState('All');

  // Add Doctor Modal
  const [docModal, setDocModal] = useState(false);
  const [docName, setDocName] = useState('');
  const [docEmail, setDocEmail] = useState('');
  const [docPassword, setDocPassword] = useState('Doctor@123');
  const [docPhone, setDocPhone] = useState('+91-8192-253850');
  const [docDeptId, setDocDeptId] = useState<number | ''>('');
  const [docSpec, setDocSpec] = useState('');
  const [docQual, setDocQual] = useState('');
  const [docExp, setDocExp] = useState('0');
  const [docPhotoUrl, setDocPhotoUrl] = useState('');
  const [docFee, setDocFee] = useState('300');
  const [docVerified, setDocVerified] = useState(false);
  const [docSource, setDocSource] = useState('');

  // Edit Doctor Modal
  const [editingDoc, setEditingDoc] = useState<Doctor | null>(null);
  const [editDocName, setEditDocName] = useState('');
  const [editDocPhone, setEditDocPhone] = useState('');
  const [editDocDeptId, setEditDocDeptId] = useState<number | ''>('');
  const [editDocSpec, setEditDocSpec] = useState('');
  const [editDocQual, setEditDocQual] = useState('');
  const [editDocExp, setEditDocExp] = useState('0');
  const [editDocPhotoUrl, setEditDocPhotoUrl] = useState('');
  const [editDocFee, setEditDocFee] = useState('300');
  const [editDocSource, setEditDocSource] = useState('');

  // Add Department Modal
  const [deptModal, setDeptModal] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');

  // Add Staff Modal
  const [staffModal, setStaffModal] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffDesig, setStaffDesig] = useState('');
  const [staffDeptId, setStaffDeptId] = useState<number | ''>('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, dRes, pRes, depRes, aRes, stRes, bRes, rRes] = await Promise.all([
        apiClient.get<AdminStats>('/admin/stats'),
        apiClient.get<Doctor[]>('/doctors/', { params: { include_inactive: true } }),
        apiClient.get<User[]>('/patients/'),
        apiClient.get<Department[]>('/departments/'),
        apiClient.get<Appointment[]>('/appointments/'),
        apiClient.get<StaffMember[]>('/staff/'),
        apiClient.get<Bill[]>('/billing/'),
        apiClient.get<ReportsSummary>('/reports/summary'),
      ]);
      setStats(sRes.data);
      setDoctors(dRes.data);
      setPatients(pRes.data);
      setDepartments(depRes.data);
      setAppointments(aRes.data);
      setStaff(stRes.data);
      setBills(bRes.data);
      setReports(rRes.data);
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to load admin dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/doctors/', {
        name: docName,
        email: docEmail,
        password: docPassword,
        phone: docPhone || null,
        department_id: docDeptId ? Number(docDeptId) : null,
        hospital_name: 'Bapuji Hospital, Davangere',
        specialization: docSpec,
        qualification: docQual,
        experience_years: Number(docExp) || 0,
        photo_url: docPhotoUrl.trim() || null,
        consultation_fee: Number(docFee),
        is_verified: docVerified,
        verification_source: docSource.trim() || (docVerified ? 'Verified by Admin' : 'DEMO DATA — Pending Verification'),
      });
      setDocModal(false);
      setDocName('');
      setDocEmail('');
      setDocSpec('');
      setDocQual('');
      setDocExp('0');
      setDocPhotoUrl('');
      setDocVerified(false);
      setDocSource('');
      setFeedback('Doctor profile created for Bapuji Hospital, Davangere.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not add doctor.'));
    }
  };

  const openEditDoctor = (d: Doctor) => {
    setEditingDoc(d);
    setEditDocName(d.name);
    setEditDocPhone(d.phone || '');
    setEditDocDeptId(d.department_id || '');
    setEditDocSpec(d.specialization);
    setEditDocQual(d.qualification);
    setEditDocExp(String(d.experience_years || 0));
    setEditDocPhotoUrl(d.photo_url || '');
    setEditDocFee(String(d.consultation_fee ?? 300));
    setEditDocSource(d.verification_source || '');
  };

  const handleUpdateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;
    try {
      await apiClient.put(`/doctors/${editingDoc.id}`, {
        name: editDocName.trim(),
        phone: editDocPhone.trim() || null,
        department_id: editDocDeptId ? Number(editDocDeptId) : null,
        specialization: editDocSpec.trim(),
        qualification: editDocQual.trim(),
        experience_years: Number(editDocExp) || 0,
        photo_url: editDocPhotoUrl.trim() || null,
        consultation_fee: Number(editDocFee) || 0,
        verification_source: editDocSource.trim() || null,
      });
      setEditingDoc(null);
      setFeedback('Doctor profile updated.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not update doctor.'));
    }
  };

  const handleToggleVerifyDoctor = async (d: Doctor) => {
    try {
      await apiClient.patch(`/doctors/${d.id}/verify`, {
        is_verified: !d.is_verified,
      });
      setFeedback(
        !d.is_verified
          ? `${d.name} marked Verified (fee & schedule now visible).`
          : `${d.name} marked Unverified (fee & schedule hidden).`
      );
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not update verification status.'));
    }
  };

  const handleToggleActiveDoctor = async (d: Doctor) => {
    try {
      await apiClient.patch(`/doctors/${d.id}/status`, { is_active: !d.is_active });
      setFeedback(!d.is_active ? `${d.name} reactivated.` : `${d.name} deactivated.`);
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not change doctor active status.'));
    }
  };

  const handleDeleteDoctor = async (id: number) => {
    try {
      await apiClient.delete(`/doctors/${id}`);
      setFeedback('Doctor removed.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not delete doctor.'));
    }
  };

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/departments/', { name: deptName, description: deptDesc });
      setDeptModal(false);
      setDeptName('');
      setDeptDesc('');
      setFeedback('Department created.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not create department.'));
    }
  };

  const handleDeleteDept = async (id: number) => {
    try {
      await apiClient.delete(`/departments/${id}`);
      setFeedback('Department deleted.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not delete department.'));
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/staff/', {
        name: staffName,
        email: staffEmail,
        designation: staffDesig,
        department_id: staffDeptId ? Number(staffDeptId) : null,
      });
      setStaffModal(false);
      setStaffName('');
      setStaffEmail('');
      setStaffDesig('');
      setFeedback('Staff member added.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not add staff member.'));
    }
  };

  const handleDeleteStaff = async (id: number) => {
    try {
      await apiClient.delete(`/staff/${id}`);
      setFeedback('Staff member removed.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to remove staff.'));
    }
  };

  const handleDeletePatient = async (id: number) => {
    try {
      await apiClient.delete(`/patients/${id}`);
      setFeedback('Patient record removed.');
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not delete patient.'));
    }
  };

  const handleApptStatus = async (id: number, status: string) => {
    try {
      await apiClient.patch(`/appointments/${id}/status`, { status });
      setFeedback(`Appointment #${id} updated to ${status}.`);
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to update appointment.'));
    }
  };

  const handleMarkBillPaid = async (bill: Bill) => {
    try {
      await apiClient.put(`/billing/${bill.id}`, {
        payment_status: 'Paid',
        payment_method: 'Admin Desk',
      });
      setFeedback(`Bill #${bill.id} marked Paid.`);
      await loadAll();
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Failed to update bill.'));
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const res = await apiClient.get('/reports/export/appointments.csv', {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'medicare_appointments_report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback(getApiErrorMessage(err, 'Could not download CSV report.'));
    }
  };

  const filteredDoctors = doctors.filter((d) => {
    const q = doctorSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      d.name.toLowerCase().includes(q) ||
      (d.department_name || '').toLowerCase().includes(q) ||
      d.specialization.toLowerCase().includes(q)
    );
  });

  const filteredPatients = patients.filter((p) => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      (p.phone || '').toLowerCase().includes(q) ||
      `#${p.id}`.includes(q)
    );
  });

  const filteredAppointments = appointments.filter((a) => {
    const matchesStatus = apptStatusFilter === 'All' || a.status === apptStatusFilter;
    const q = apptSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      a.patient_name.toLowerCase().includes(q) ||
      a.doctor_name.toLowerCase().includes(q) ||
      `#${a.id}`.includes(q);
    return matchesStatus && matchesQuery;
  });

  const filteredBills = bills.filter((b) => {
    const matchesStatus = billStatusFilter === 'All' || b.payment_status === billStatusFilter;
    const q = billSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      b.patient_name.toLowerCase().includes(q) ||
      (b.doctor_name || '').toLowerCase().includes(q) ||
      `#${b.id}`.includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <DashboardLayout title="Admin Command Center" roleLabel="Administrator" navItems={NAV_ITEMS}>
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
        <LoadingSpinner label="Loading hospital administration metrics..." />
      ) : (
        <Routes>
          {/* 1. Statistics */}
          <Route
            index
            element={
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Registered Doctors', value: stats?.counts.doctors || 0 },
                    { label: 'Verified Doctors', value: stats?.counts.verified_doctors ?? 0 },
                    { label: 'Total Beds (Demo)', value: stats?.counts.beds_total ?? 0 },
                    { label: 'Available Beds (Demo)', value: stats?.counts.beds_available ?? 0 },
                    { label: 'Occupied Beds (Demo)', value: stats?.counts.beds_occupied ?? 0 },
                    { label: 'ICU Beds Available', value: stats?.counts.icu_available ?? 0 },
                    { label: 'Current Admissions', value: stats?.counts.current_admissions ?? 0 },
                    {
                      label: 'Collected Revenue',
                      value: `₹${(stats?.revenue.paid || 0).toFixed(0)}`,
                    },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {kpi.label}
                      </p>
                      <p className="text-3xl font-extrabold text-slate-900 mt-2">{kpi.value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h2 className="font-bold text-slate-900">Appointments by Status</h2>
                    <div className="space-y-3 text-sm">
                      {Object.entries(stats?.appointments_by_status || {}).map(([st, count]) => {
                        const total = Math.max(stats?.counts.appointments || 1, 1);
                        const pct = Math.round((count / total) * 100);
                        const barColor =
                          st === 'Completed'
                            ? 'bg-emerald-500'
                            : st === 'Confirmed'
                            ? 'bg-sky-500'
                            : st === 'Cancelled'
                            ? 'bg-rose-400'
                            : 'bg-amber-400';
                        return (
                          <div key={st} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <StatusBadge status={st} />
                              <span className="font-bold text-slate-900 text-xs">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barColor} transition-all`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                      <div className="flex justify-between">
                        <span>Pending Billing Dues</span>
                        <span className="font-bold text-amber-700">
                          ₹{(stats?.revenue.pending || 0).toFixed(0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Hospital Beds Free</span>
                        <span className="font-bold text-emerald-700">
                          {stats?.counts.beds_available ?? 0} / {stats?.counts.beds_total ?? 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                    <h2 className="font-bold text-slate-900">Recent Hospital Appointments</h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                          <tr>
                            <th className="py-2 pr-3">Patient</th>
                            <th className="py-2 pr-3">Doctor</th>
                            <th className="py-2 pr-3">Date</th>
                            <th className="py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(stats?.recent_appointments || []).map((a) => (
                            <tr key={a.id}>
                              <td className="py-2.5 pr-3 font-medium text-slate-900">
                                {a.patient_name}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-600">{a.doctor_name}</td>
                              <td className="py-2.5 pr-3 text-slate-600">{a.appointment_date}</td>
                              <td className="py-2.5">
                                <StatusBadge status={a.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            }
          />

          {/* 2. Doctor Management */}
          <Route
            path="doctors"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900">
                    Doctor Management ({filteredDoctors.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setDocModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" /> Add Doctor
                  </button>
                </div>
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                    placeholder="Filter doctors by name, department, or specialty..."
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-3 pr-4">Doctor</th>
                        <th className="py-3 pr-4">Department</th>
                        <th className="py-3 pr-4">Qualification</th>
                        <th className="py-3 pr-4">Fee</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredDoctors.map((d) => (
                        <tr key={d.id} className={!d.is_active ? 'opacity-60 bg-slate-50' : ''}>
                          <td className="py-3 pr-4">
                            <p className="font-semibold text-slate-900">{d.name}</p>
                            <p className="text-xs text-slate-500">{d.specialization}</p>
                          </td>
                          <td className="py-3 pr-4 text-slate-600">{d.department_name || '-'}</td>
                          <td className="py-3 pr-4 text-xs text-slate-600">{d.qualification}</td>
                          <td className="py-3 pr-4 font-semibold">
                            {d.consultation_fee !== null ? `₹${d.consultation_fee}` : '-'}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex flex-col gap-1 items-start">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  d.is_verified
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {d.is_verified ? 'Verified' : 'Unverified'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                  d.is_active
                                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {d.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditDoctor(d)}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                                title="Edit profile"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleVerifyDoctor(d)}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                                  d.is_verified
                                    ? 'border-amber-200 text-amber-800 hover:bg-amber-50'
                                    : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                {d.is_verified ? 'Unverify' : 'Verify'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleActiveDoctor(d)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 text-slate-700 hover:bg-slate-100"
                              >
                                <Power className="w-3 h-3" />
                                {d.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteDoctor(d.id)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                                title="Delete doctor"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            }
          />

          {/* 3. Patient Management */}
          <Route
            path="patients"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-xl font-bold text-slate-900">
                  Patient Management ({filteredPatients.length})
                </h2>
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                    placeholder="Search patients by name, email, phone, or #ID..."
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-3 pr-4">ID</th>
                        <th className="py-3 pr-4">Name</th>
                        <th className="py-3 pr-4">Email</th>
                        <th className="py-3 pr-4">Phone</th>
                        <th className="py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPatients.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 pr-4 text-slate-500">#{p.id}</td>
                          <td className="py-3 pr-4 font-semibold text-slate-900">{p.name}</td>
                          <td className="py-3 pr-4 text-slate-600">{p.email}</td>
                          <td className="py-3 pr-4 text-slate-600">{p.phone || '-'}</td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => void handleDeletePatient(p.id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                              title="Delete patient"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            }
          />

          {/* 4. Department Management */}
          <Route
            path="departments"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900">Department Management</h2>
                  <button
                    type="button"
                    onClick={() => setDeptModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" /> Add Department
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {departments.map((dept) => (
                    <div
                      key={dept.id}
                      className="p-4 rounded-xl border border-slate-200 flex items-start justify-between gap-4"
                    >
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {dept.name}{' '}
                          <span className="text-xs font-normal text-teal-700">
                            ({dept.doctor_count} doctors)
                          </span>
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">{dept.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteDept(dept.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            }
          />

          {/* 5. Appointment Management */}
          <Route
            path="appointments"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-xl font-bold text-slate-900">
                    Appointment Management ({filteredAppointments.length})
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
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={apptSearch}
                    onChange={(e) => setApptSearch(e.target.value)}
                    placeholder="Search by patient, doctor, or #ID..."
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-3 pr-3">ID</th>
                        <th className="py-3 pr-3">Patient</th>
                        <th className="py-3 pr-3">Doctor</th>
                        <th className="py-3 pr-3">Date & Slot</th>
                        <th className="py-3 pr-3">Status</th>
                        <th className="py-3">Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAppointments.map((a) => (
                        <tr key={a.id}>
                          <td className="py-3 pr-3 text-slate-500">#{a.id}</td>
                          <td className="py-3 pr-3 font-medium text-slate-900">{a.patient_name}</td>
                          <td className="py-3 pr-3 text-slate-600">{a.doctor_name}</td>
                          <td className="py-3 pr-3 text-slate-600">
                            {a.appointment_date} • {a.time_slot}
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge status={a.status} />
                          </td>
                          <td className="py-3">
                            <select
                              value={a.status}
                              onChange={(e) => void handleApptStatus(a.id, e.target.value)}
                              className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            }
          />

          {/* 6. Staff Management */}
          <Route
            path="staff"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-slate-900">Hospital Staff Management</h2>
                  <button
                    type="button"
                    onClick={() => setStaffModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4" /> Add Staff
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-3 pr-4">Name</th>
                        <th className="py-3 pr-4">Email</th>
                        <th className="py-3 pr-4">Designation</th>
                        <th className="py-3 pr-4">Department</th>
                        <th className="py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staff.map((s) => (
                        <tr key={s.id}>
                          <td className="py-3 pr-4 font-semibold text-slate-900">{s.name}</td>
                          <td className="py-3 pr-4 text-slate-600">{s.email}</td>
                          <td className="py-3 pr-4 text-slate-600">{s.designation}</td>
                          <td className="py-3 pr-4 text-slate-600">{s.department_name || '-'}</td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => void handleDeleteStaff(s.id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            }
          />

          {/* 7. Billing Management */}
          <Route
            path="billing"
            element={
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-xl font-bold text-slate-900">
                    Billing Management ({filteredBills.length})
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', 'Pending', 'Paid', 'Refunded'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setBillStatusFilter(st)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                          billStatusFilter === st
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={billSearch}
                    onChange={(e) => setBillSearch(e.target.value)}
                    placeholder="Search invoices by patient, doctor, or #ID..."
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-3 pr-4">Invoice</th>
                        <th className="py-3 pr-4">Patient</th>
                        <th className="py-3 pr-4">Doctor</th>
                        <th className="py-3 pr-4">Amount</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredBills.map((b) => (
                        <tr key={b.id}>
                          <td className="py-3 pr-4 font-semibold">#{b.id}</td>
                          <td className="py-3 pr-4 text-slate-900">{b.patient_name}</td>
                          <td className="py-3 pr-4 text-slate-600">{b.doctor_name || '-'}</td>
                          <td className="py-3 pr-4 font-bold">₹{b.amount.toFixed(0)}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={b.payment_status} />
                          </td>
                          <td className="py-3">
                            {b.payment_status === 'Pending' ? (
                              <button
                                type="button"
                                onClick={() => void handleMarkBillPaid(b)}
                                className="px-3 py-1 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                              >
                                Mark Paid
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400">
                                {b.payment_method || 'Settled'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            }
          />

          {/* 8. Reports */}
          <Route
            path="reports"
            element={
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Hospital Operational Reports</h2>
                    <p className="text-xs text-slate-500">
                      Department utilization, doctor workload, and billing revenue summary.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDownloadCsv()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-900 hover:bg-sky-950 text-white text-xs font-semibold"
                  >
                    <Download className="w-4 h-4" /> Export Appointments CSV
                  </button>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">Department Revenue & Load Chart</h3>
                    <span className="text-xs text-slate-500">Live Neon PostgreSQL Metrics</span>
                  </div>
                  <div className="space-y-3">
                    {(reports?.department_breakdown || []).map((row) => {
                      const maxRev = Math.max(
                        ...(reports?.department_breakdown || []).map((r) => r.collected_revenue),
                        1
                      );
                      const widthPct = Math.max(
                        Math.round((row.collected_revenue / maxRev) * 100),
                        row.total_appointments > 0 ? 8 : 0
                      );
                      return (
                        <div key={row.department_id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-800">
                              {row.department_name} ({row.total_appointments} visits)
                            </span>
                            <span className="font-bold text-teal-700">
                              ₹{row.collected_revenue.toFixed(0)}
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-teal-500 to-sky-600 transition-all"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h3 className="font-bold text-slate-900">Department Performance</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Department</th>
                          <th className="py-2.5 pr-4">Doctors</th>
                          <th className="py-2.5 pr-4">Appointments</th>
                          <th className="py-2.5 pr-4">Completed</th>
                          <th className="py-2.5">Revenue</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(reports?.department_breakdown || []).map((row) => (
                          <tr key={row.department_id}>
                            <td className="py-2.5 pr-4 font-semibold text-slate-900">
                              {row.department_name}
                            </td>
                            <td className="py-2.5 pr-4">{row.doctor_count}</td>
                            <td className="py-2.5 pr-4">{row.total_appointments}</td>
                            <td className="py-2.5 pr-4">{row.completed_appointments}</td>
                            <td className="py-2.5 font-bold text-teal-700">
                              ₹{row.collected_revenue.toFixed(0)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h3 className="font-bold text-slate-900">Doctor Workload Summary</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 uppercase border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">Doctor</th>
                          <th className="py-2.5 pr-4">Department</th>
                          <th className="py-2.5 pr-4">Total</th>
                          <th className="py-2.5 pr-4">Completed</th>
                          <th className="py-2.5 pr-4">Cancelled</th>
                          <th className="py-2.5">Collected</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(reports?.doctor_workload || []).map((row) => (
                          <tr key={row.doctor_id}>
                            <td className="py-2.5 pr-4 font-semibold text-slate-900">
                              {row.doctor_name}
                            </td>
                            <td className="py-2.5 pr-4 text-slate-600">{row.department_name}</td>
                            <td className="py-2.5 pr-4">{row.total_appointments}</td>
                            <td className="py-2.5 pr-4">{row.completed_appointments}</td>
                            <td className="py-2.5 pr-4">{row.cancelled_appointments}</td>
                            <td className="py-2.5 font-bold text-teal-700">
                              ₹{row.collected_revenue.toFixed(0)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            }
          />

          {/* 9. Bed & Ward Management */}
          <Route
            path="beds"
            element={
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-slate-900">
                  Hospital Bed &amp; Ward Facility Management
                </h2>
                <BedBoard
                  mode="admin"
                  patients={patients}
                  departments={departments}
                  onChanged={() => void loadAll()}
                />
              </div>
            }
          />

          {/* 10. Admin-Only SEPM Blueprint */}
          <Route path="sepm-blueprint" element={<SepmBlueprintPage />} />
        </Routes>
      )}

      {/* Add Doctor Modal */}
      <Modal isOpen={docModal} onClose={() => setDocModal(false)} title="Add New Doctor">
        <form onSubmit={handleCreateDoctor} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Full Name (e.g., Dr. Kavita Sen)"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={docEmail}
            onChange={(e) => setDocEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="password"
              required
              minLength={8}
              placeholder="Initial Password"
              value={docPassword}
              onChange={(e) => setDocPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={docPhone}
              onChange={(e) => setDocPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <PasswordChecklist password={docPassword} />
          <select
            value={docDeptId}
            onChange={(e) => setDocDeptId(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          >
            <option value="">Select Department...</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Specialization"
            value={docSpec}
            onChange={(e) => setDocSpec(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Qualification"
              value={docQual}
              onChange={(e) => setDocQual(e.target.value)}
              className="col-span-2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              required
              min="0"
              placeholder="Exp (Yrs)"
              value={docExp}
              onChange={(e) => setDocExp(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              required
              min="0"
              placeholder="Fee (₹)"
              value={docFee}
              onChange={(e) => setDocFee(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="url"
              placeholder="Photo URL (optional)"
              value={docPhotoUrl}
              onChange={(e) => setDocPhotoUrl(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            placeholder="Verification source (e.g., jjmmc.org or Hospital Record)"
            value={docSource}
            onChange={(e) => setDocSource(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={docVerified}
              onChange={(e) => setDocVerified(e.target.checked)}
              className="rounded border-slate-300 text-teal-600"
            />
            Mark Verified immediately (fee &amp; OPD schedule become visible publicly)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDocModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
            >
              Create Doctor
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Doctor Modal */}
      <Modal
        isOpen={!!editingDoc}
        onClose={() => setEditingDoc(null)}
        title={`Edit Doctor — ${editingDoc?.name || ''}`}
      >
        {editingDoc && (
          <form onSubmit={handleUpdateDoctor} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={editDocName}
              onChange={(e) => setEditDocName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="tel"
                placeholder="Phone"
                value={editDocPhone}
                onChange={(e) => setEditDocPhone(e.target.value)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
              <select
                value={editDocDeptId}
                onChange={(e) => setEditDocDeptId(e.target.value ? Number(e.target.value) : '')}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              >
                <option value="">No Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              placeholder="Specialization"
              value={editDocSpec}
              onChange={(e) => setEditDocSpec(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Qualification"
                value={editDocQual}
                onChange={(e) => setEditDocQual(e.target.value)}
                className="col-span-2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
              <input
                type="number"
                min="0"
                placeholder="Exp (Yrs)"
                value={editDocExp}
                onChange={(e) => setEditDocExp(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min="0"
                required
                placeholder="Fee (₹)"
                value={editDocFee}
                onChange={(e) => setEditDocFee(e.target.value)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
              <input
                type="url"
                placeholder="Photo URL (optional)"
                value={editDocPhotoUrl}
                onChange={(e) => setEditDocPhotoUrl(e.target.value)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Verification source"
              value={editDocSource}
              onChange={(e) => setEditDocSource(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Department Modal */}
      <Modal isOpen={deptModal} onClose={() => setDeptModal(false)} title="Add Department">
        <form onSubmit={handleCreateDept} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Department Name"
            value={deptName}
            onChange={(e) => setDeptName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <textarea
            rows={3}
            placeholder="Department Description"
            value={deptDesc}
            onChange={(e) => setDeptDesc(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeptModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
            >
              Save Department
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Staff Modal */}
      <Modal isOpen={staffModal} onClose={() => setStaffModal(false)} title="Add Staff Member">
        <form onSubmit={handleCreateStaff} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Staff Full Name"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="email"
            required
            placeholder="Staff Email"
            value={staffEmail}
            onChange={(e) => setStaffEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Designation (e.g., Head Nurse)"
            value={staffDesig}
            onChange={(e) => setStaffDesig(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <select
            value={staffDeptId}
            onChange={(e) => setStaffDeptId(e.target.value ? Number(e.target.value) : '')}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          >
            <option value="">Assign Department (Optional)...</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStaffModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
            >
              Add Staff
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
