import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { BookingWidget } from '../../components/common/BookingWidget';

export const BookAppointmentPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const doctorId = searchParams.get('doctor') ? Number(searchParams.get('doctor')) : undefined;
  const deptId = searchParams.get('department') ? Number(searchParams.get('department')) : undefined;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
          <CalendarCheck className="w-4 h-4 text-teal-600" /> Real-Time Slot Availability
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900">Book an Appointment</h1>
        <p className="text-sm text-slate-600">
          Select a department, specialist, date, and open time slot. Double booking is automatically prevented by the backend.
        </p>
      </div>

      <BookingWidget initialDoctorId={doctorId} initialDepartmentId={deptId} />
    </div>
  );
};
