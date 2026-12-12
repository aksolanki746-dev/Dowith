import React, { useState } from 'react';
import {
  ShieldCheck,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  LogOut,
  Lock
} from 'lucide-react';
import { useShopping } from '../context/ShoppingContext';
import { DOWITH_TERMS_METADATA, DOWITH_TERMS_SECTIONS } from '../data/termsPolicyContent';
import { DoWithLogo } from './DoWithLogo';

export const TermsAndConditionsModal: React.FC = () => {
  const {
    currentCustomerUser,
    acceptTermsAndConditions,
    declineTermsAndConditions,
    logoutCustomer
  } = useShopping();

  const [isSubmitting, setIsSubmitting] = useState<'accept' | 'decline' | null>(null);
  const [confirmDeclineStep, setConfirmDeclineStep] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAccept = async () => {
    setErrorMsg(null);
    setIsSubmitting('accept');
    try {
      const res = await acceptTermsAndConditions();
      if (!res.success) {
        setErrorMsg(res.error || 'Could not record your acceptance. Please try again.');
      }
    } finally {
      setIsSubmitting(null);
    }
  };

  const handleDeclineConfirmed = async () => {
    setErrorMsg(null);
    setIsSubmitting('decline');
    try {
      const res = await declineTermsAndConditions();
      if (!res.success) {
        setErrorMsg(res.error || 'Could not process decline request. Please try again.');
      }
    } finally {
      setIsSubmitting(null);
      setConfirmDeclineStep(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dowith-terms-heading"
    >
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-blue-700 to-slate-900 text-white px-5 sm:px-7 py-5 shrink-0">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="bg-white/10 p-1.5 rounded-xl border border-white/20">
                <DoWithLogo size={36} />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  First-Time Post-Login Consent • Version {DOWITH_TERMS_METADATA.version}
                </div>
                <h1
                  id="dowith-terms-heading"
                  className="text-lg sm:text-xl font-extrabold leading-tight mt-0.5"
                >
                  {DOWITH_TERMS_METADATA.title}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => logoutCustomer()}
              disabled={isSubmitting !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/20 transition-colors cursor-pointer shrink-0"
              title="Sign out and switch account"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-100 bg-white/10 rounded-xl px-3.5 py-2 border border-white/15">
            <span className="flex items-center gap-1.5 font-medium">
              <FileText className="w-3.5 h-3.5 text-amber-300" />
              Effective Date: <strong className="text-white">{DOWITH_TERMS_METADATA.effectiveDate}</strong>
            </span>
            {currentCustomerUser && (
              <span className="truncate max-w-full">
                Signed in as{' '}
                <strong className="text-white">
                  {currentCustomerUser.name} ({currentCustomerUser.email})
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* Scrollable Policy Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5 bg-slate-50">
          <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 text-sm text-indigo-950 font-medium leading-relaxed">
            {DOWITH_TERMS_METADATA.welcome}
          </div>

          <div className="space-y-4">
            {DOWITH_TERMS_SECTIONS.map((section) => (
              <section
                key={section.number}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs"
              >
                <h2 className="text-base font-extrabold text-slate-900 mb-2 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-black flex items-center justify-center shrink-0">
                    {section.number}
                  </span>
                  <span>
                    {section.number}. {section.title}
                  </span>
                </h2>

                {section.intro && (
                  <p className="text-sm text-slate-700 leading-relaxed mb-2.5">{section.intro}</p>
                )}

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 mb-2.5">
                    {section.bullets.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                )}

                {section.numberedSteps && section.numberedSteps.length > 0 && (
                  <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 mb-2.5">
                    {section.numberedSteps.map((step, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                )}

                {section.paragraphs && section.paragraphs.length > 0 && (
                  <div className="space-y-1.5 text-sm text-slate-700 leading-relaxed">
                    {section.paragraphs.map((p, idx) => (
                      <p
                        key={idx}
                        className={
                          p.endsWith(':')
                            ? 'font-bold text-slate-900 pt-1.5'
                            : p.startsWith('•')
                            ? 'pl-3 text-slate-700'
                            : ''
                        }
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <Lock className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <p className="text-sm font-semibold text-emerald-950 leading-relaxed">
              {DOWITH_TERMS_METADATA.closingStatement}
            </p>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="bg-white border-t border-slate-200 px-5 sm:px-7 py-4 shrink-0 space-y-3">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {confirmDeclineStep ? (
            <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-300 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-red-950 space-y-1">
                  <p className="font-black uppercase tracking-wide text-red-700">
                    ⚠️ WARNING: DECLINING WILL BLOCK YOUR ACCOUNT FOR LIFETIME!
                  </p>
                  <p className="text-red-900 leading-relaxed">
                    If you decline the DoWith Terms &amp; Conditions, your account will be set to{' '}
                    <strong>TERMS_DECLINED (LIFETIME BLOCK)</strong>. All customer and seller features
                    will be permanently blocked for lifetime —{' '}
                    <strong>ONLY the authorized DoWith Owner can unblock you</strong>.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeclineStep(false)}
                  disabled={isSubmitting !== null}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  onClick={handleDeclineConfirmed}
                  disabled={isSubmitting !== null}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting === 'decline' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  Confirm Decline (Block for Lifetime)
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeclineStep(true)}
                disabled={isSubmitting !== null}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-extrabold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <XCircle className="w-4 h-4" />
                DECLINE
              </button>

              <button
                type="button"
                onClick={handleAccept}
                disabled={isSubmitting !== null}
                className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-60"
              >
                {isSubmitting === 'accept' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                ACCEPT &amp; CONTINUE
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
