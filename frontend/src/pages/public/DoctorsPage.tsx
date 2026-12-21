import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Search,
  Stethoscope,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import type { Department, Doctor } from '../../types';
import { DoctorAvatar } from '../../components/common/DoctorAvatar';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export const DoctorsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDept = searchParams.get('department') || '';

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentFilter, setDepartmentFilter] = useState<string>(initialDept);
  const [specFilter, setSpecFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [deptRes, docRes] = await Promise.all([
          apiClient.get<Department[]>('/departments/'),
          apiClient.get<Doctor[]>('/doctors/', {
            params: {
              department_id: departmentFilter ? Number(departmentFilter) : undefined,
              specialization: specFilter || undefined,
              search: searchTerm.trim() || undefined,
            },
          }),
        ]);
        setDepartments(deptRes.data);
        setDoctors(docRes.data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Unable to load Bapuji Hospital doctors directory.'));
      } finally {
        setLoading(false);
      }
    };
    void loadData();
  }, [departmentFilter, specFilter, searchTerm]);

  const specializationOptions = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach((d) => {
      if (d.specialization) set.add(d.specialization);
    });
    return Array.from(set).sort();
  }, [doctors]);

  const handleDepartmentChange = (val: string) => {
    setDepartmentFilter(val);
    if (val) {
      setSearchParams({ department: val });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-950 leading-relaxed">
          <strong>Bapuji Hospital, Davangere Directory (Academic SEPM Demo):</strong> Faculty names and academic roles reference official J.J.M. Medical College records (<span className="font-semibold">jjmmc.org</span>). Consultation fees and appointment schedules are shown <strong>only when verified</strong> by Admin and represent demonstration scheduling rather than live hospital OPD integration.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700 mb-1">
            <Building2 className="w-4 h-4" /> Bapuji Hospital, Davangere, Karnataka
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900">Doctors Directory</h1>
          <p className="text-slate-600 mt-1 text-sm">
            Search verified Bapuji Hospital specialists by name, department, or specialization.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search doctor name..."
              className="w-full sm:w-56 rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => handleDepartmentChange(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Specializations</option>
            {specializationOptions.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading Bapuji Hospital doctors..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : doctors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          No Bapuji Hospital doctors matched your filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-4">
                  <DoctorAvatar name={doc.name} id={doc.id} photoUrl={doc.photo_url} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-1.5 mb-1">
                      <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                        {doc.department_name || 'General'}
                      </span>
                      {doc.is_verified ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" /> Pending Verification
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900 truncate">{doc.name}</h2>
                    <p className="text-xs font-semibold text-teal-700">{doc.specialization}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{doc.hospital_name}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <p className="flex items-start gap-2">
                    <Stethoscope className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <span>{doc.qualification}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      Experience:{' '}
                      {doc.experience_years > 0
                        ? `${doc.experience_years} Years`
                        : 'Senior Faculty (JJMMC Directory)'}
                    </span>
                  </p>
                  {doc.is_verified ? (
                    <p className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-teal-600 shrink-0" />
                      <span className="truncate">
                        OPD Days: {doc.availability?.days?.slice(0, 5).join(', ') || 'Mon–Sat'}
                      </span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5">
                      Availability &amp; consultation fee visible only after Admin verification.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-slate-500 block">Consultation Fee (Demo)</span>
                  {doc.is_verified && doc.consultation_fee !== null ? (
                    <span className="text-base font-extrabold text-slate-900">
                      ₹{doc.consultation_fee}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-amber-700">Unverified</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/doctors/${doc.id}`}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                  >
                    Profile
                  </Link>
                  {doc.is_verified ? (
                    <Link
                      to={`/book-appointment?doctor=${doc.id}`}
                      className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
                    >
                      Book
                    </Link>
                  ) : (
                    <span className="px-3 py-2 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold cursor-not-allowed">
                      Unverified
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
