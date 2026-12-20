import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  KeyRound,
  Search,
  ShieldCheck,
  Stethoscope,
  UserCog,
  Users,
} from 'lucide-react';

interface FaqItem {
  category: 'Patient' | 'Doctor' | 'Admin' | 'Account & Security';
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    category: 'Account & Security',
    question: 'What are the password requirements when registering or updating my password?',
    answer:
      'Every MediCare password must be at least 8 characters long and contain at least 1 uppercase letter (A-Z), 1 lowercase letter (a-z), 1 number (0-9), and 1 special character (such as @, #, $, !). Example: Care@2026.',
  },
  {
    category: 'Account & Security',
    question: 'How do I test the Patient, Doctor, and Admin portals?',
    answer:
      'Visit the Sign In page (/login) and click any of the three one-click demo credential cards (Demo Patient, Demo Doctor, or Demo Admin) to auto-fill and sign in immediately.',
  },
  {
    category: 'Patient',
    question: 'How do I book an appointment without double-booking?',
    answer:
      'Go to Book Appointment, select a department and doctor, then choose a date. Booked time slots are automatically crossed out and blocked by the PostgreSQL database so two patients can never reserve the same slot.',
  },
  {
    category: 'Patient',
    question: 'How do I cancel an appointment, check medicines, or download my Visit Slip / Receipt?',
    answer:
      'Open your Patient Dashboard → My Appointments to reschedule, cancel, or print your Visit Slip. Use Prescriptions to print Digital Rx, Medicine Lookup to search your prescribed items and the educational Hospital Formulary Reference, and Billing to pay invoices or print Receipts.',
  },
  {
    category: 'Doctor',
    question: 'How can a doctor change their working days and consultation time slots?',
    answer:
      'Sign in to the Doctor Workspace and open Availability. Toggle your working days (Monday–Sunday), click time slots to enable/disable them, update your clinic room number or bio, and click Save Availability.',
  },
  {
    category: 'Doctor',
    question: 'How do doctors issue prescriptions and add consultation notes?',
    answer:
      'In Doctor Workspace → My Appointments, click Add Prescription on any active visit to enter diagnosis, medicine rows, and instructions. To record general consultation notes, go to Patient Details or Consultation Records.',
  },
  {
    category: 'Admin',
    question: 'How can an administrator add doctors, staff, or export hospital reports?',
    answer:
      'Sign in to the Admin Command Center. Use Doctor Management, Department Management, or Staff Management to create/remove records, and open Reports to view department charts or click Export Appointments CSV.',
  },
  {
    category: 'Account & Security',
    question: 'Is real patient medical data stored on this website?',
    answer:
      'No. MediCare is an SEPM academic project. All preloaded patients, doctors, prescriptions, and bills are fictional demonstration records, and the system does not provide real medical diagnosis.',
  },
];

export const HelpPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const categories = ['All', 'Patient', 'Doctor', 'Admin', 'Account & Security'];

  const filteredFaqs = FAQS.filter((item) => {
    const matchesCat = activeCategory === 'All' || item.category === activeCategory;
    const term = search.trim().toLowerCase();
    const matchesSearch =
      !term ||
      item.question.toLowerCase().includes(term) ||
      item.answer.toLowerCase().includes(term);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="bg-gradient-to-br from-sky-900 to-teal-800 rounded-3xl p-8 md:p-12 text-white space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-teal-200 text-xs font-semibold">
          <HelpCircle className="w-4 h-4" /> MediCare Help & User Guide
        </div>
        <h1 className="text-3xl md:text-4xl font-extrabold">How Can We Help You?</h1>
        <p className="text-sky-100 max-w-2xl text-sm leading-relaxed">
          Step-by-step instructions for patients, doctors, and administrators, plus password rules and quick links.
        </p>
        <div className="relative max-w-xl pt-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-5.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help topics (e.g., password, booking, prescription, CSV)..."
            className="w-full rounded-2xl bg-white text-slate-900 pl-11 pr-4 py-3 text-sm shadow-md focus:outline-none focus:ring-2 focus:ring-teal-400"
          />
        </div>
      </div>

      {/* Role Quick-Start Guides */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {[
          {
            icon: <Users className="w-6 h-6 text-teal-600" />,
            title: 'Patient Guide',
            steps: ['Register with strong password', 'Pick doctor, date & free slot', 'Print Visit Slip, Rx & Receipt'],
            to: '/book-appointment',
            cta: 'Book Visit →',
          },
          {
            icon: <Stethoscope className="w-6 h-6 text-sky-700" />,
            title: 'Doctor Guide',
            steps: ['Confirm/complete daily visits', 'Set working days & time slots', 'Issue digital Rx & clinical notes'],
            to: '/login',
            cta: 'Doctor Login →',
          },
          {
            icon: <UserCog className="w-6 h-6 text-blue-900" />,
            title: 'Admin Guide',
            steps: ['Add doctors, staff & units', 'Monitor status & revenue charts', 'Export CSV operational reports'],
            to: '/login',
            cta: 'Admin Login →',
          },
          {
            icon: <KeyRound className="w-6 h-6 text-emerald-700" />,
            title: 'Password Policy',
            steps: ['Minimum 8 characters', '1 Uppercase + 1 Lowercase', '1 Number + 1 Special (@#$!)'],
            to: '/register',
            cta: 'Create Account →',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center">
                {card.icon}
              </div>
              <h2 className="font-bold text-slate-900">{card.title}</h2>
              <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                {card.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <Link to={card.to} className="text-xs font-bold text-teal-700 hover:text-teal-800">
              {card.cta}
            </Link>
          </div>
        ))}
      </div>

      {/* Interactive FAQ Accordion */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-teal-600" />
            <h2 className="text-xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  activeCategory === cat
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredFaqs.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No help articles matched "{search}". Try another keyword or{' '}
              <Link to="/contact" className="text-teal-700 font-semibold underline">
                contact support
              </Link>
              .
            </p>
          ) : (
            filteredFaqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-slate-200 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 bg-slate-50/60 hover:bg-sky-50/60 transition-colors"
                  >
                    <div className="space-y-1">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                        {faq.category}
                      </span>
                      <p className="font-bold text-slate-900 text-sm">{faq.question}</p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-500 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 py-4 text-sm text-slate-600 bg-white border-t border-slate-100 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Still need help CTA */}
      <div className="bg-sky-50 rounded-2xl border border-sky-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-teal-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-slate-900">Still need help navigating MediCare?</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Reach our campus helpdesk for appointment, account, or billing questions.
            </p>
          </div>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
          >
            <CalendarCheck className="w-4 h-4" /> Contact Helpdesk
          </Link>
        </div>
      </div>
    </div>
  );
};
