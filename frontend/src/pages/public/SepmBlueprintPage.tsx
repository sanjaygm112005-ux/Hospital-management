import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Lock,
  Server,
  ShieldCheck,
} from 'lucide-react';

const WATERFALL_PHASES = [
  {
    id: 1,
    title: '1. Requirement Analysis',
    deliverable: 'SRS & Role Matrix',
    summary:
      'Defined functional and non-functional requirements for Public Visitors, Patients, Doctors, and Admins, including double-booking prevention and medical privacy boundaries.',
    artifacts: [
      '3-Role RBAC specification (Patient, Doctor, Admin)',
      'Appointment lifecycle states: Pending → Confirmed → Completed / Cancelled',
      'Billing & refund rules synchronized with appointment cancellations',
    ],
  },
  {
    id: 2,
    title: '2. System Design',
    deliverable: 'ER Schema & REST Contracts',
    summary:
      'Designed an 8-table normalized relational schema in Neon PostgreSQL alongside OpenAPI/Pydantic DTO contracts and modular FastAPI service layers.',
    artifacts: [
      '8 relational tables with Foreign Keys & Check Constraints',
      'Partial unique index preventing active double-booking per doctor slot',
      '3-Tier Architecture: React SPA → FastAPI REST → Neon PostgreSQL',
    ],
  },
  {
    id: 3,
    title: '3. Implementation',
    deliverable: 'Full-Stack Codebase',
    summary:
      'Implemented backend routes, JWT/bcrypt authentication middleware, appointment slot engine, and responsive React + TypeScript + Tailwind CSS dashboards.',
    artifacts: [
      'FastAPI modular folders: routes, models, schemas, services, middleware',
      'React Router role-protected portals with live slot synchronization',
      'Automated consultation invoice creation on appointment booking',
    ],
  },
  {
    id: 4,
    title: '4. Testing',
    deliverable: 'Pytest & TypeScript Suite',
    summary:
      'Verified registration, JWT login, role isolation, slot availability, 409 double-booking conflict protection, prescription creation, and admin CSV reporting.',
    artifacts: [
      '5 automated pytest integration suites covering API & RBAC boundaries',
      'Strict TypeScript compilation (tsc -b) & Vite production bundling',
      'Live Neon PostgreSQL connectivity & seed verification',
    ],
  },
  {
    id: 5,
    title: '5. Deployment',
    deliverable: 'Neon Cloud & Env Config',
    summary:
      'Configured SSL-secured Neon PostgreSQL pooling, environment variable separation (.env / .env.example), and CORS policy.',
    artifacts: [
      'Neon PostgreSQL 18.7 cloud database with sslmode=require',
      'pool_pre_ping=True & pool_recycle=300 for serverless stability',
      'Zero secrets committed (.gitignore + .env.example templates)',
    ],
  },
  {
    id: 6,
    title: '6. Maintenance',
    deliverable: 'Modular Evolution',
    summary:
      'Clean separation of services and schemas allows effortless addition of new departments, doctor slot templates, and audit enhancements.',
    artifacts: [
      'Dynamic department & doctor onboarding via Admin Console',
      'Self-service doctor working day & slot management',
      'Exportable CSV operational reports for hospital audits',
    ],
  },
];

const DB_TABLES = [
  { name: 'users', pk: 'id', cols: 'name, email (UQ), hashed_password, phone, role, created_at' },
  { name: 'departments', pk: 'id', cols: 'name (UQ), description' },
  { name: 'doctors', pk: 'id', cols: 'user_id (FK), department_id (FK), specialization, qualification, consultation_fee, availability (JSON)' },
  { name: 'appointments', pk: 'id', cols: 'patient_id (FK), doctor_id (FK), appointment_date, time_slot, reason, status, created_at' },
  { name: 'prescriptions', pk: 'id', cols: 'appointment_id (FK), doctor_id (FK), patient_id (FK), diagnosis, medicines (JSON), instructions' },
  { name: 'medical_records', pk: 'id', cols: 'patient_id (FK), doctor_id (FK), record_title, record_description, created_at' },
  { name: 'bills', pk: 'id', cols: 'patient_id (FK), appointment_id (FK, UQ), amount, payment_status, payment_method, created_at' },
  { name: 'staff', pk: 'id', cols: 'name, email (UQ), designation, department_id (FK)' },
];

const DIAGRAM_GALLERY = [
  {
    id: 'arch',
    title: '3D System Architecture',
    subtitle: '3-Tier Presentation, FastAPI Security & Neon PostgreSQL Persistence',
    src: '/diagrams/system-architecture-3d.png',
    filename: 'medicare-system-architecture-3d.png',
  },
  {
    id: 'flowchart',
    title: 'System Flowchart',
    subtitle: 'Authentication, Role Routing, Double-Booking Guard & Workflows',
    src: '/diagrams/system-flowchart.png',
    filename: 'medicare-system-flowchart.png',
  },
  {
    id: 'uml',
    title: 'UML Use Case Diagram',
    subtitle: 'Actors (Visitor, Patient, Doctor, Admin) & System Boundaries',
    src: '/diagrams/uml-use-case.png',
    filename: 'medicare-uml-use-case.png',
  },
  {
    id: 'er',
    title: 'ER Diagram',
    subtitle: '8 Relational Tables, Foreign Keys & Partial Unique Index',
    src: '/diagrams/er-diagram.png',
    filename: 'medicare-er-diagram.png',
  },
  {
    id: 'waterfall',
    title: 'Waterfall SDLC Model',
    subtitle: '6 Sequential Phase-Gate Engineering Methodology',
    src: '/diagrams/waterfall-sdlc.png',
    filename: 'medicare-waterfall-sdlc.png',
  },
];

export const SepmBlueprintPage: React.FC = () => {
  const [activePhase, setActivePhase] = useState(WATERFALL_PHASES[0]);
  const [activeDiagram, setActiveDiagram] = useState(DIAGRAM_GALLERY[0]);

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-br from-slate-900 via-sky-950 to-teal-900 rounded-3xl p-8 md:p-10 text-white space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-xs font-semibold">
          <GitBranch className="w-4 h-4" /> SEPM Academic Architecture & SDLC Showcase
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold">
          Engineering Blueprint: Waterfall SDLC & System Design
        </h1>
        <p className="text-sky-100 max-w-3xl text-sm leading-relaxed">
          Interactive overview of the Software Engineering & Project Management methodology, 3-tier architecture, 8-table Neon PostgreSQL schema, and Role-Based Access Control implemented in MediCare.
        </p>
      </div>

      {/* High-Resolution Architecture, UML, Flowchart & ER Diagrams */}
      <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="w-5 h-5 text-teal-600" />
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Visual SEPM Diagrams (Architecture, Flowchart, UML &amp; ER)
              </h2>
              <p className="text-xs text-slate-500">{activeDiagram.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={activeDiagram.src}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Full View
            </a>
            <a
              href={activeDiagram.src}
              download={activeDiagram.filename}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Download PNG
            </a>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {DIAGRAM_GALLERY.map((diag) => {
            const active = activeDiagram.id === diag.id;
            return (
              <button
                key={diag.id}
                type="button"
                onClick={() => setActiveDiagram(diag)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-sky-900 text-white border-sky-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
                }`}
              >
                {diag.title}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4 overflow-hidden">
          <img
            src={activeDiagram.src}
            alt={activeDiagram.title}
            className="w-full h-auto rounded-xl shadow-sm bg-white"
          />
        </div>
      </section>

      {/* Interactive Waterfall SDLC Explorer */}
      <section className="space-y-5">
        <div className="flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-teal-600" />
          <h2 className="text-2xl font-extrabold text-slate-900">
            Waterfall SDLC Model (Interactive Phase Explorer)
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-2.5">
            {WATERFALL_PHASES.map((phase) => {
              const isSelected = activePhase.id === phase.id;
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => setActivePhase(phase)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between ${
                    isSelected
                      ? 'bg-teal-600 text-white border-teal-600 shadow-md'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-teal-400'
                  }`}
                >
                  <div>
                    <p className="font-bold text-sm">{phase.title}</p>
                    <p
                      className={`text-xs mt-0.5 ${
                        isSelected ? 'text-teal-100' : 'text-slate-500'
                      }`}
                    >
                      Deliverable: {phase.deliverable}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    Phase {phase.id}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold">
                  {activePhase.deliverable}
                </span>
                <span className="text-xs font-semibold text-teal-700">
                  Sequential Phase-Gate Verified
                </span>
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900">{activePhase.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{activePhase.summary}</p>

              <div className="pt-2 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Implemented Project Artifacts
                </p>
                {activePhase.artifacts.map((art) => (
                  <div
                    key={art}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-sm text-slate-800"
                  >
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{art}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-900">
              <strong>Why Waterfall?</strong> Fixed healthcare workflows, strict relational foreign keys, and upfront RBAC security rules make sequential verification more reliable than ad-hoc iterations.
            </div>
          </div>
        </div>
      </section>

      {/* 3-Tier Architecture + Neon PostgreSQL Schema */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5 text-sky-700" />
            <h2 className="text-lg font-extrabold text-slate-900">3-Tier System Architecture</h2>
          </div>
          <div className="space-y-3 text-sm">
            <div className="p-4 rounded-xl bg-sky-50 border border-sky-200">
              <p className="font-bold text-sky-950">Tier 1 — Presentation Layer</p>
              <p className="text-xs text-sky-800 mt-1">
                React 18 + TypeScript + Tailwind CSS + Vite + Axios with JWT interceptor & role-guarded routes.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200">
              <p className="font-bold text-teal-950">Tier 2 — Application & Security Layer</p>
              <p className="text-xs text-teal-800 mt-1">
                FastAPI REST API with Pydantic v2 validation, bcrypt password hashing, HS256 JWT middleware, and slot conflict services.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 text-white">
              <p className="font-bold">Tier 3 — Persistence Layer (Neon PostgreSQL)</p>
              <p className="text-xs text-slate-300 mt-1">
                Serverless PostgreSQL 18.7 via SQLAlchemy 2 + psycopg2 SSL connection pooling and partial unique slot index.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-teal-600" />
              <h2 className="text-lg font-extrabold text-slate-900">
                Relational Database Schema (8 Tables)
              </h2>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              Neon PostgreSQL
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DB_TABLES.map((tbl) => (
              <div
                key={tbl.name}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-sky-900">{tbl.name}</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-teal-100 text-teal-800">
                    PK: {tbl.pk}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{tbl.cols}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Graphical Entity-Relationship Diagram */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-teal-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Visual Entity-Relationship (ER) Diagram
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Foreign Key & Cardinality Map (1:1 / 1:N)
          </span>
        </div>

        <div className="overflow-x-auto pb-2">
          <svg
            viewBox="0 0 920 380"
            className="w-full min-w-[760px] h-auto rounded-2xl bg-slate-50 border border-slate-200"
            role="img"
            aria-label="MediCare 8-table Entity Relationship Diagram"
          >
            <defs>
              <marker
                id="arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
              </marker>
            </defs>

            {/* Relationship Lines */}
            <line x1="190" y1="80" x2="290" y2="80" stroke="#0f766e" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="240" y="72" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f766e">1:1</text>

            <line x1="470" y1="80" x2="570" y2="80" stroke="#0369a1" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="520" y="72" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369a1">N:1</text>

            <line x1="750" y1="80" x2="790" y2="80" stroke="#0369a1" strokeWidth="2" />
            <line x1="790" y1="80" x2="790" y2="210" stroke="#0369a1" strokeWidth="2" />
            <line x1="790" y1="210" x2="750" y2="210" stroke="#0369a1" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="815" y="148" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0369a1">1:N</text>

            {/* users -> appointments */}
            <line x1="110" y1="125" x2="110" y2="230" stroke="#0f766e" strokeWidth="2" />
            <line x1="110" y1="230" x2="290" y2="230" stroke="#0f766e" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="200" y="222" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f766e">1:N (patient)</text>

            {/* doctors -> appointments */}
            <line x1="380" y1="125" x2="380" y2="180" stroke="#0369a1" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="405" y="158" fontSize="11" fontWeight="700" fill="#0369a1">1:N</text>

            {/* appointments -> bills */}
            <line x1="470" y1="230" x2="570" y2="230" stroke="#0f766e" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="520" y="222" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f766e">1:1</text>

            {/* appointments -> prescriptions */}
            <line x1="380" y1="275" x2="380" y2="310" stroke="#0f766e" strokeWidth="2" markerEnd="url(#arrow)" />
            <text x="405" y="298" fontSize="11" fontWeight="700" fill="#0f766e">1:N</text>

            {/* users -> medical_records */}
            <line x1="110" y1="230" x2="110" y2="335" stroke="#0369a1" strokeWidth="2" />
            <line x1="110" y1="335" x2="130" y2="335" stroke="#0369a1" strokeWidth="2" markerEnd="url(#arrow)" />

            {/* Entity Boxes */}
            {[
              { x: 30, y: 35, w: 160, h: 90, title: 'users', body: 'PK id\nUQ email, role\nhashed_password' },
              { x: 290, y: 35, w: 180, h: 90, title: 'doctors', body: 'PK id | FK user_id\nFK department_id\navailability (JSON)' },
              { x: 570, y: 35, w: 180, h: 90, title: 'departments', body: 'PK id\nUQ name\ndescription' },
              { x: 570, y: 170, w: 180, h: 80, title: 'staff', body: 'PK id | UQ email\nFK department_id\ndesignation' },
              { x: 290, y: 180, w: 180, h: 95, title: 'appointments', body: 'PK id | FK patient_id\nFK doctor_id | status\nUQ active(doc,date,slot)' },
              { x: 570, y: 280, w: 180, h: 80, title: 'bills', body: 'PK id | FK patient_id\nUQ FK appointment_id\namount, payment_status' },
              { x: 290, y: 310, w: 200, h: 60, title: 'prescriptions', body: 'PK id | FK appointment_id\ndiagnosis, medicines (JSON)' },
              { x: 30, y: 295, w: 200, h: 65, title: 'medical_records', body: 'PK id | FK patient_id\nFK doctor_id, record_title' },
            ].map((box) => (
              <g key={box.title}>
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  rx="10"
                  fill="#ffffff"
                  stroke="#0c4a6e"
                  strokeWidth="1.5"
                />
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height="24"
                  rx="10"
                  fill="#0c4a6e"
                />
                <rect x={box.x} y={box.y + 14} width={box.w} height="10" fill="#0c4a6e" />
                <text
                  x={box.x + 10}
                  y={box.y + 16}
                  fontSize="12"
                  fontWeight="700"
                  fill="#ffffff"
                  fontFamily="monospace"
                >
                  {box.title}
                </text>
                {box.body.split('\n').map((line, i) => (
                  <text
                    key={line}
                    x={box.x + 10}
                    y={box.y + 42 + i * 15}
                    fontSize="10.5"
                    fill="#334155"
                    fontFamily="monospace"
                  >
                    {line}
                  </text>
                ))}
              </g>
            ))}
          </svg>
        </div>
      </section>

      {/* RBAC Security Matrix */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-sky-800" />
          <h2 className="text-lg font-extrabold text-slate-900">
            Role-Based Access Control (RBAC) Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 pr-4">Capability</th>
                <th className="py-2.5 pr-4">Patient</th>
                <th className="py-2.5 pr-4">Doctor</th>
                <th className="py-2.5">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {[
                ['Book & cancel own appointments', 'Yes', 'Cancel assigned', 'Full control'],
                ['Manage doctor weekly availability', 'No', 'Own schedule', 'All doctors'],
                ['View medical records & prescriptions', 'Own records only', 'Assigned patients', 'All records'],
                ['Create prescriptions & clinical notes', 'No', 'Assigned visits', 'View only'],
                ['Billing payment & management', 'Pay own bills', 'No', 'Manage all bills'],
                ['Manage departments, staff & CSV reports', 'No', 'No', 'Full control'],
              ].map(([cap, p, d, a]) => (
                <tr key={cap}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">{cap}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{p}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{d}</td>
                  <td className="py-2.5 font-semibold text-teal-700">{a}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          All endpoints enforce server-side ownership checks and bcrypt + HS256 JWT validation.
        </div>
      </section>
    </div>
  );
};
