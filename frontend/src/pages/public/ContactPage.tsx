import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Contact Bapuji Hospital, Davangere</h1>
        <p className="text-slate-600 mt-2">
          Official institutional reference details from J.J.M. Medical College (jjmmc.org) alongside our academic demonstration helpdesk form.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          {[
            {
              icon: <MapPin className="w-5 h-5 text-teal-600" />,
              title: 'Hospital Campus (Official Reference)',
              detail: "JJM Medical College Campus, M.C.C. 'B' Block / P.J. Extension, Bapuji Hospital, Davangere - 577004, Karnataka",
            },
            {
              icon: <Phone className="w-5 h-5 text-sky-700" />,
              title: 'Institutional Switchboard (jjmmc.org)',
              detail: '+91-8192-253850 to 253858 • Toll-Free: 1800-425-99099',
            },
            {
              icon: <Mail className="w-5 h-5 text-blue-900" />,
              title: 'Official Institutional Portal',
              detail: 'https://www.jjmmc.org (Academic demo form below is local only)',
            },
            {
              icon: <Clock className="w-5 h-5 text-teal-600" />,
              title: 'Casualty & Emergency',
              detail: '24/7 Emergency & Casualty Services • Demo OPD Slots: Mon–Sat',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="bg-white rounded-2xl p-5 border border-slate-200 flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center shrink-0">
                {card.icon}
              </div>
              <div>
                <h2 className="font-bold text-slate-900 text-sm">{card.title}</h2>
                <p className="text-sm text-slate-600 mt-1">{card.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Inquiry Received</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Thank you for contacting the MediCare demo desk. Your message has been logged for academic demonstration review.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 px-5 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900">Send a Message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Message</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your inquiry here (do not enter real sensitive medical details)..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition-colors"
              >
                <Send className="w-4 h-4" /> Send Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
