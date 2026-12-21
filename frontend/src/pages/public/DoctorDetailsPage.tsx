import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import type { Doctor } from '../../types';
import { BookingWidget } from '../../components/common/BookingWidget';
import { DoctorAvatar } from '../../components/common/DoctorAvatar';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export const DoctorDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadDoctor = async () => {
      try {
        const res = await apiClient.get<Doctor>(`/doctors/${id}`);
        setDoctor(res.data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Doctor profile could not be loaded.'));
      } finally {
        setLoading(false);
      }
    };
    void loadDoctor();
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading doctor profile..." />;

  if (error || !doctor) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800">
          {error || 'Doctor not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <Link
        to="/doctors"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Bapuji Hospital Doctors Directory
      </Link>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 flex flex-col sm:flex-row gap-6">
          <DoctorAvatar
            name={doctor.name}
            id={doctor.id}
            photoUrl={doctor.photo_url}
            size="lg"
          />
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                {doctor.department_name || 'Clinical Specialist'}
              </span>
              {doctor.is_verified ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified Profile
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  <Clock className="w-3.5 h-3.5" /> Pending Admin Verification
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{doctor.name}</h1>
            <p className="text-base font-semibold text-teal-700">{doctor.specialization}</p>
            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-sky-700" />
              {doctor.hospital_name || 'Bapuji Hospital, Davangere'}
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              {doctor.availability?.bio ||
                'Specialist faculty profile configured for Bapuji Hospital, Davangere academic demonstration.'}
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Stethoscope className="w-4 h-4 text-teal-600" />
                {doctor.qualification}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Award className="w-4 h-4 text-sky-700" />
                {doctor.experience_years > 0
                  ? `${doctor.experience_years} Years Experience`
                  : 'JJMMC Faculty Directory'}
              </span>
              {doctor.availability?.room_number && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin className="w-4 h-4 text-slate-500" />
                  {doctor.availability.room_number}
                </span>
              )}
            </div>
            {doctor.verification_source && (
              <p className="text-[11px] text-slate-500 inline-flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                Record Source: {doctor.verification_source}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-sky-50/70 rounded-2xl p-5 border border-sky-100 flex flex-col justify-between space-y-4">
          {doctor.is_verified ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Consultation Fee (Demo)
                </span>
                <span className="text-2xl font-extrabold text-slate-900">
                  ₹{doctor.consultation_fee ?? 0}
                </span>
              </div>
              <div className="pt-2 border-t border-sky-200/70">
                <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-2">
                  <CalendarDays className="w-4 h-4 text-teal-600" /> Working Days
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(doctor.availability?.days || []).map((day) => (
                    <span
                      key={day}
                      className="px-2 py-0.5 rounded-md bg-white border border-sky-200 text-[11px] font-medium text-slate-700"
                    >
                      {day}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-1">
                  <Clock className="w-4 h-4 text-teal-600" /> Standard Slots
                </p>
                <p className="text-xs text-slate-600">
                  {(doctor.availability?.slots || []).length} consultation slots configured daily
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold text-amber-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Verification Required
              </div>
              <p className="leading-relaxed">
                Consultation fee and OPD appointment availability are hidden until an Administrator verifies this Bapuji Hospital doctor profile.
              </p>
            </div>
          )}
        </div>
      </div>

      {doctor.is_verified ? (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-900">
            Book Consultation with {doctor.name}
          </h2>
          <BookingWidget
            initialDoctorId={doctor.id}
            initialDepartmentId={doctor.department_id || undefined}
          />
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm text-amber-900">
          Appointment booking is disabled for unverified profiles. Please select a verified Bapuji Hospital specialist from the{' '}
          <Link to="/doctors" className="font-bold underline">
            Doctors Directory
          </Link>
          .
        </div>
      )}
    </div>
  );
};
