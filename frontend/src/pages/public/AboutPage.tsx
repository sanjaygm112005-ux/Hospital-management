import React from 'react';
import { Award, CheckCircle2, HeartHandshake, Shield } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="bg-gradient-to-br from-sky-900 to-teal-900 rounded-3xl p-8 md:p-12 text-white">
        <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/15 text-teal-200 mb-4">
          Bapuji Hospital • Davangere, Karnataka
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold max-w-3xl leading-tight">
          Bapuji Hospital Digital Management Portal (SEPM Project)
        </h1>
        <p className="text-sky-100 mt-4 max-w-2xl leading-relaxed">
          Attached to J.J.M. Medical College (Bapuji Educational Association), Bapuji Hospital serves Davangere and central Karnataka as a major multi-specialty teaching hospital. This MediCare portal demonstrates structured appointment booking, verified doctor directories, and inpatient ward &amp; bed allocation.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: <HeartHandshake className="w-6 h-6 text-teal-600" />,
            title: 'Patient-First Coordination',
            desc: 'Seamless appointment booking, transparent billing, and instant access to digital prescriptions and consultation notes.',
          },
          {
            icon: <Shield className="w-6 h-6 text-sky-700" />,
            title: 'Privacy by Architecture',
            desc: 'Strict authorization boundaries ensure patients access only their records, doctors manage only assigned cases, and admins govern hospital operations.',
          },
          {
            icon: <Award className="w-6 h-6 text-blue-900" />,
            title: 'SEPM Engineering Standards',
            desc: 'Built following modular layered architecture with SQLAlchemy ORM, Pydantic schema validation, JWT tokens, and automated pytest verification.',
          },
        ].map((item) => (
          <div key={item.title} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center mb-4">
              {item.icon}
            </div>
            <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-8 border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Academic &amp; Data Accuracy Notice</h2>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            This platform is an academic software engineering demonstration focused solely on Bapuji Hospital, Davangere, and is NOT connected to Bapuji Hospital&apos;s live hospital systems. Institutional details and faculty listings reference official J.J.M. Medical College records (<span className="font-semibold">jjmmc.org</span>); patient records, appointments, OPD fees, and live bed counts are clearly labeled DEMO DATA.
          </p>
        </div>
        <ul className="space-y-3 text-sm text-slate-700">
          {[
            'Does not provide real medical diagnosis or clinical treatment advice.',
            'Enforces database-level unique active slot indexing to prevent double booking.',
            'Powered by FastAPI, SQLAlchemy, Neon PostgreSQL, and React TypeScript.',
          ].map((point) => (
            <li key={point} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
