import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import { apiClient } from '../../api/client';
import type { Department, Doctor } from '../../types';
import { DoctorAvatar } from '../../components/common/DoctorAvatar';

export const HomePage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [activeDeptId, setActiveDeptId] = useState<number | 'all'>('all');

  useEffect(() => {
    const loadHighlights = async () => {
      try {
        const [d1, d2] = await Promise.all([
          apiClient.get<Department[]>('/departments/'),
          apiClient.get<Doctor[]>('/doctors/'),
        ]);
        setDepartments(d1.data);
        setDoctors(d2.data);
      } catch {
        // Non-blocking fallback for public hero
      }
    };
    void loadHighlights();
  }, []);

  const visibleDoctors =
    activeDeptId === 'all'
      ? doctors.slice(0, 4)
      : doctors.filter((d) => d.department_id === activeDeptId);

  return (
    <div className="space-y-20 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-sky-50 via-white to-teal-50/80 border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-22 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
              <HeartPulse className="w-4 h-4 text-teal-600" />
              Bapuji Hospital, Davangere • SEPM Academic Demo
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.08]">
              Bapuji Hospital, Davangere{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-sky-700">
                Digital Care Portal.
              </span>
            </h1>
            <p className="text-lg text-slate-600 max-w-2xl leading-relaxed">
              Academic Hospital Management portal tailored for Bapuji Hospital, Davangere, Karnataka — connecting OPD Appointments, Verified Faculty Directory, Inpatient Ward &amp; Bed Management (Demo), and Billing.
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/book-appointment"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold shadow-md shadow-teal-600/20 transition-all"
              >
                <CalendarCheck className="w-5 h-5" />
                Book Appointment
              </Link>
              <Link
                to="/doctors"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold border border-slate-300 transition-colors"
              >
                Doctors Directory
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/beds"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 font-semibold border border-sky-200 transition-colors"
              >
                Bed Facility (Demo)
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
              <div className="bg-white/95 rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
                <p className="text-2xl font-extrabold text-sky-900">{departments.length || 6}</p>
                <p className="text-xs text-slate-500 font-medium">Bapuji Units</p>
              </div>
              <div className="bg-white/95 rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
                <p className="text-2xl font-extrabold text-teal-700">
                  {doctors.filter((d) => d.is_verified).length || 6}
                </p>
                <p className="text-xs text-slate-500 font-medium">Verified Faculty</p>
              </div>
              <div className="bg-white/95 rounded-2xl p-3.5 border border-slate-200/80 shadow-xs">
                <p className="text-2xl font-extrabold text-sky-900">0</p>
                <p className="text-xs text-slate-500 font-medium">Double Bookings</p>
              </div>
            </div>
          </div>

          {/* Interactive Live Command Card */}
          <div className="lg:col-span-5">
            <div className="relative bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xl space-y-5">
              <div className="rounded-2xl bg-gradient-to-br from-sky-900 via-blue-950 to-teal-900 p-6 text-white space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                    MediCare Live Telemetry
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    PostgreSQL Synced
                  </span>
                </div>
                <svg viewBox="0 0 320 110" className="w-full h-24 animate-ecg" aria-hidden="true">
                  <rect x="0" y="6" width="320" height="98" rx="14" fill="rgba(255,255,255,0.06)" />
                  <path
                    d="M15 62 L70 62 L88 28 L108 88 L128 40 L145 62 L205 62 L220 34 L236 78 L252 62 L305 62"
                    fill="none"
                    stroke="#2dd4bf"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="252" cy="62" r="5" fill="#5eead4" />
                </svg>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white/10 rounded-xl p-3">
                    <Clock className="w-4 h-4 text-teal-300 mb-1" />
                    <p className="font-semibold">Unique Slot Lock</p>
                    <p className="text-slate-300 text-[11px]">Partial DB index guard</p>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3">
                    <ShieldCheck className="w-4 h-4 text-sky-300 mb-1" />
                    <p className="font-semibold">Strict RBAC</p>
                    <p className="text-slate-300 text-[11px]">JWT + bcrypt verified</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Instant Demo Portal Access
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <Link
                    to="/login"
                    className="p-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-xs font-bold text-sky-900 transition-colors"
                  >
                    Patient
                  </Link>
                  <Link
                    to="/login"
                    className="p-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-xs font-bold text-teal-900 transition-colors"
                  >
                    Doctor
                  </Link>
                  <Link
                    to="/login"
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-900 transition-colors"
                  >
                    Admin
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3-Step Patient Care Journey */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
                <Sparkles className="w-4 h-4" /> Smart Digital Workflow
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                From Booking to Prescription in 3 Connected Steps
              </h2>
            </div>
            <Link
              to="/book-appointment"
              className="text-sm font-semibold text-teal-700 hover:text-teal-800 shrink-0"
            >
              Try live booking →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Real-Time Slot Selection',
                desc: 'Pick a department, doctor, and date. Booked slots are automatically locked out via PostgreSQL.',
              },
              {
                step: '02',
                title: 'Doctor Consultation & Rx',
                desc: 'Doctors confirm visits, record consultation notes, and issue structured digital prescriptions.',
              },
              {
                step: '03',
                title: 'Printable Passes & Billing',
                desc: 'Patients receive printable appointment slips, prescription sheets, and one-click invoice settlement.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-5 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-2"
              >
                <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-lg bg-sky-900 text-white">
                  Step {item.step}
                </span>
                <h3 className="font-bold text-slate-900 text-base pt-1">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl font-extrabold text-slate-900">Built for Every Role in Care</h2>
          <p className="text-slate-600 mt-2">
            Dedicated portals for patients, doctors, and hospital administrators working in real-time synchronization.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: <Users className="w-6 h-6 text-teal-600" />,
              title: 'Patient Self-Service',
              points: [
                'Live slot availability & conflict-free booking',
                'Printable appointment slips & prescriptions',
                'Instant UPI/Card demo bill settlement',
              ],
            },
            {
              icon: <Stethoscope className="w-6 h-6 text-sky-700" />,
              title: 'Doctor Clinical Workspace',
              points: [
                'Manage weekly working days & daily slots',
                'Create consultation notes for assigned patients',
                'Issue multi-medicine digital prescriptions',
              ],
            },
            {
              icon: <Building2 className="w-6 h-6 text-blue-900" />,
              title: 'Admin Command Center',
              points: [
                'Interactive visual workload & revenue charts',
                'Full CRUD for doctors, staff & departments',
                'One-click CSV appointment report export',
              ],
            },
          ].map((card) => (
            <div
              key={card.title}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow space-y-4"
            >
              <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center">
                {card.icon}
              </div>
              <h3 className="text-lg font-bold text-slate-900">{card.title}</h3>
              <ul className="space-y-2 text-xs text-slate-600">
                {card.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Specialist Filter Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-slate-900">Find Specialists by Unit</h2>
            <p className="text-slate-600 mt-1">
              Filter live doctors synced directly from Neon PostgreSQL.
            </p>
          </div>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Browse full directory <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveDeptId('all')}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
              activeDeptId === 'all'
                ? 'bg-sky-900 text-white border-sky-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
            }`}
          >
            All Units
          </button>
          {departments.map((dept) => (
            <button
              key={dept.id}
              type="button"
              onClick={() => setActiveDeptId(dept.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                activeDeptId === dept.id
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400'
              }`}
            >
              {dept.name} ({dept.doctor_count})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visibleDoctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3.5 mb-4">
                  <DoctorAvatar name={doc.name} id={doc.id} photoUrl={doc.photo_url} size="md" />
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm truncate">{doc.name}</h3>
                    <p className="text-xs text-teal-700 font-semibold truncate">
                      {doc.department_name}
                    </p>
                  </div>
                </div>
                <p className="text-xs font-medium text-slate-700">{doc.specialization}</p>
                <p className="text-xs text-slate-500 mt-1">{doc.qualification}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                {doc.is_verified && doc.consultation_fee !== null ? (
                  <span className="text-sm font-bold text-slate-900">₹{doc.consultation_fee}</span>
                ) : (
                  <span className="text-[11px] font-semibold text-amber-700">
                    Verification Pending
                  </span>
                )}
                <Link
                  to={`/doctors/${doc.id}`}
                  className="text-xs font-semibold text-sky-700 hover:text-teal-700"
                >
                  {doc.is_verified ? 'View & Book →' : 'View Profile →'}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
