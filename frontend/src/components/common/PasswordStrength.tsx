import React from 'react';
import { Check, Circle } from 'lucide-react';

export interface PasswordRuleResult {
  id: string;
  label: string;
  met: boolean;
}

export function evaluatePassword(password: string): {
  rules: PasswordRuleResult[];
  isValid: boolean;
  score: number;
} {
  const rules: PasswordRuleResult[] = [
    { id: 'len', label: 'At least 8 characters', met: password.length >= 8 },
    { id: 'upper', label: '1 uppercase letter (A-Z)', met: /[A-Z]/.test(password) },
    { id: 'lower', label: '1 lowercase letter (a-z)', met: /[a-z]/.test(password) },
    { id: 'num', label: '1 number (0-9)', met: /\d/.test(password) },
    { id: 'special', label: '1 special character (@, #, $, !, etc.)', met: /[^A-Za-z0-9]/.test(password) },
  ];
  const score = rules.filter((r) => r.met).length;
  return { rules, isValid: score === rules.length, score };
}

export const PasswordChecklist: React.FC<{ password: string }> = ({ password }) => {
  const { rules, score } = evaluatePassword(password);
  const barColor =
    score <= 2 ? 'bg-rose-500' : score <= 4 ? 'bg-amber-500' : 'bg-emerald-500';
  const strengthLabel =
    score === 0 ? 'Enter password' : score <= 2 ? 'Weak' : score <= 4 ? 'Fair' : 'Strong';

  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-600">Password Strength</span>
        <span
          className={`font-bold ${
            score === 5 ? 'text-emerald-700' : score >= 3 ? 'text-amber-700' : 'text-slate-600'
          }`}
        >
          {strengthLabel} ({score}/5)
        </span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${barColor}`}
          style={{ width: `${(score / 5) * 100}%` }}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {rules.map((r) => (
          <div
            key={r.id}
            className={`flex items-center gap-1.5 text-[11px] font-medium ${
              r.met ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            {r.met ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            ) : (
              <Circle className="w-3 h-3 text-slate-400 shrink-0" />
            )}
            <span>{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
