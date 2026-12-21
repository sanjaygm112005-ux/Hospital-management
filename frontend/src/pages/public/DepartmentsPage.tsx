import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Baby,
  Bone,
  HeartPulse,
  Scissors,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import type { Department } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const DEPT_ICONS: Record<string, React.ReactNode> = {
  'General Medicine': <Stethoscope className="w-7 h-7 text-teal-600" />,
  'General Surgery': <Scissors className="w-7 h-7 text-sky-700" />,
  Paediatrics: <Baby className="w-7 h-7 text-emerald-600" />,
  Orthopaedics: <Bone className="w-7 h-7 text-amber-600" />,
  Dermatology: <Sparkles className="w-7 h-7 text-indigo-600" />,
  'Emergency & Trauma Medicine': <Activity className="w-7 h-7 text-rose-600" />,
  Cardiology: <HeartPulse className="w-7 h-7 text-rose-600" />,
};

export const DepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiClient.get<Department[]>('/departments/');
        setDepartments(res.data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load departments.'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">
          Bapuji Hospital Clinical Departments
        </h1>
        <p className="text-slate-600 mt-2">
          Specialized departments at Bapuji Hospital, Davangere (J.J.M. Medical College teaching hospital).
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading departments..." />
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <div
              key={dept.id}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center">
                    {DEPT_ICONS[dept.name] || <Stethoscope className="w-7 h-7 text-teal-600" />}
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                    {dept.doctor_count} {dept.doctor_count === 1 ? 'Specialist' : 'Specialists'}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900">{dept.name}</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {dept.description || 'Comprehensive specialty care and outpatient consultation services.'}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={`/doctors?department=${dept.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
                >
                  View Department Doctors <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
