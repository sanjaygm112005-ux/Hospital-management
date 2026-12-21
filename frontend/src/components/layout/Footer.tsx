import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <span className="text-lg font-extrabold text-white">Bapuji Hospital HMS</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Academic SEPM Hospital Management portal representing Bapuji Hospital, Davangere, Karnataka (attached to J.J.M. Medical College).
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-200 bg-amber-950/60 border border-amber-700/60 px-2.5 py-1 rounded-lg">
              <ShieldCheck className="w-3.5 h-3.5" /> Academic Demo — Not Live Hospital Data
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-teal-400 transition-colors">About Bapuji HMS</Link></li>
              <li><Link to="/departments" className="hover:text-teal-400 transition-colors">Departments</Link></li>
              <li><Link to="/beds" className="hover:text-teal-400 transition-colors">Bed Facility (Demo)</Link></li>
              <li><Link to="/doctors" className="hover:text-teal-400 transition-colors">Doctors Directory</Link></li>
              <li><Link to="/book-appointment" className="hover:text-teal-400 transition-colors">Book Appointment</Link></li>
              <li><Link to="/help" className="hover:text-teal-400 transition-colors">Help & User Guide</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Portals</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-teal-400 transition-colors">Patient Portal</Link></li>
              <li><Link to="/login" className="hover:text-teal-400 transition-colors">Doctor Portal</Link></li>
              <li><Link to="/login" className="hover:text-teal-400 transition-colors">Admin Console</Link></li>
              <li><Link to="/register" className="hover:text-teal-400 transition-colors">New Patient Registration</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Official Campus Reference</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>JJM Medical College Campus, Bapuji Hospital, Davangere - 577004, Karnataka</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                <span>+91-8192-253850 • Toll-Free: 1800-425-99099</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Source: jjmmc.org (Institutional Directory)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} MediCare HMS — Bapuji Hospital, Davangere (SEPM Academic Project).</p>
          <p>Disclaimer: Academic demonstration only; not connected to Bapuji Hospital’s live hospital systems. Bed counts, appointments, and fees shown are demo data.</p>
        </div>
      </div>
    </footer>
  );
};
