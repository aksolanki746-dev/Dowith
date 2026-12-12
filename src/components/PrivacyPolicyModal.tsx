import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Copy,
  Check,
  ExternalLink,
  Lock,
  Phone,
  Mail,
  FileText,
  Smartphone
} from 'lucide-react';
import { useShopping } from '../context/ShoppingContext';

const PUBLISHED_PRIVACY_POLICY_URL =
  'https://ais-pre-k2pnjgtctllf6m2oqpivq3-770352125310.asia-northeast1.run.app/privacy-policy';

export const PrivacyPolicyModal: React.FC = () => {
  const { isPrivacyPolicyOpen, setIsPrivacyPolicyOpen } = useShopping();
  const [copiedUrl, setCopiedUrl] = useState<'current' | 'published' | null>(null);

  if (!isPrivacyPolicyOpen) return null;

  const currentPolicyUrl = `${window.location.origin}/privacy-policy`;

  const copyToClipboard = (url: string, kind: 'current' | 'published') => {
    try {
      navigator.clipboard.writeText(url);
      setCopiedUrl(kind);
      setTimeout(() => setCopiedUrl(null), 2500);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-slate-950 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center text-white shadow-md shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base tracking-tight text-white">
                Privacy Policy — DoWith
              </h3>
              <p className="text-xs text-slate-400">
                Google Play Console &amp; Website Policy · DOWITH-6B6A1 · Updated Nov 2026
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsPrivacyPolicyOpen(false)}
            className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            aria-label="Close Privacy Policy"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dedicated Public Privacy Policy URL Box for Google Play Console */}
        <div className="px-5 py-3.5 bg-indigo-50/80 dark:bg-indigo-950/30 border-b border-indigo-200 dark:border-indigo-900/60 space-y-2 shrink-0 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Google Play Console &amp; OAuth Privacy Policy URL</span>
            </span>
            <a
              href="/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <span>Open Standalone HTML Page</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 rounded-xl px-3 py-2">
            <code className="flex-1 text-[11px] font-mono text-slate-800 dark:text-slate-200 truncate">
              {PUBLISHED_PRIVACY_POLICY_URL}
            </code>
            <button
              type="button"
              onClick={() => copyToClipboard(PUBLISHED_PRIVACY_POLICY_URL, 'published')}
              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition"
            >
              {copiedUrl === 'published' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedUrl === 'published' ? 'Copied' : 'Copy URL'}</span>
            </button>
          </div>

          <p className="text-[10.5px] text-indigo-900/80 dark:text-indigo-200/80 flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
            <span>
              Paste this HTTPS URL into <strong>Google Play Console → App Content → Privacy Policy</strong> and{' '}
              <strong>Data Safety</strong>.
            </span>
          </p>

          {currentPolicyUrl !== PUBLISHED_PRIVACY_POLICY_URL && (
            <div className="flex items-center gap-2 bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5">
              <span className="text-[10px] font-bold text-slate-500 uppercase shrink-0">Current URL:</span>
              <code className="flex-1 text-[10.5px] font-mono text-slate-600 dark:text-slate-300 truncate">
                {currentPolicyUrl}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard(currentPolicyUrl, 'current')}
                className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer shrink-0"
              >
                {copiedUrl === 'current' ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>

        {/* Policy Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-indigo-500" />
              <span>1. Overview &amp; Google Play Compliance</span>
            </h4>
            <p>
              <strong>DoWith : Two-way shopping &amp; store hub</strong> (Project Reference:{' '}
              <code>DOWITH-6B6A1</code>) respects your privacy and complies with Google Play Console Privacy Policy,
              Data Safety, and Account Deletion requirements across our website, PWA, and Android app.
            </p>
          </section>

          <section className="space-y-2">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              2. Google Play Data Safety Summary
            </h4>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <th className="px-3 py-2 font-bold border-b border-slate-200 dark:border-slate-700">Category</th>
                    <th className="px-3 py-2 font-bold border-b border-slate-200 dark:border-slate-700">Data Collected</th>
                    <th className="px-3 py-2 font-bold border-b border-slate-200 dark:border-slate-700">Purpose</th>
                    <th className="px-3 py-2 font-bold border-b border-slate-200 dark:border-slate-700">Sold?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  <tr>
                    <td className="px-3 py-2 font-semibold">Personal Info</td>
                    <td className="px-3 py-2">Name, email, phone, shipping address</td>
                    <td className="px-3 py-2">Account login, orders &amp; delivery</td>
                    <td className="px-3 py-2 font-bold text-emerald-600 dark:text-emerald-400">No</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-semibold">Messages</td>
                    <td className="px-3 py-2">Talk to Owner chat &amp; support tickets</td>
                    <td className="px-3 py-2">Direct owner customer support</td>
                    <td className="px-3 py-2 font-bold text-emerald-600 dark:text-emerald-400">No</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-semibold">Audio (Transient)</td>
                    <td className="px-3 py-2">Live mic during active WebRTC calls</td>
                    <td className="px-3 py-2">Real-time voice call (never recorded)</td>
                    <td className="px-3 py-2 font-bold text-emerald-600 dark:text-emerald-400">No</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-semibold">App Activity</td>
                    <td className="px-3 py-2">Cart, favourites, orders, followed shops</td>
                    <td className="px-3 py-2">Website &amp; Mobile App two-way sync</td>
                    <td className="px-3 py-2 font-bold text-emerald-600 dark:text-emerald-400">No</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              3. Permissions &amp; Live Calling Privacy
            </h4>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Microphone (<code>RECORD_AUDIO</code>):</strong> Requested only when you start or attend a live
                call in <strong>Talk to Owner</strong>. Audio streams over encrypted WebRTC (DTLS-SRTP), is never
                accessed in the background, and is <strong>never recorded or stored</strong>.
              </li>
              <li>
                <strong>Notifications (<code>POST_NOTIFICATIONS</code>):</strong> Optional permission for order status
                updates and store alerts.
              </li>
              <li>
                <strong>Network &amp; Phone Dialer:</strong> Used to sync store items, show live call connection
                quality, and open the direct phone dialer (+91-9084012072) when tapped.
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              4. Third-Party Services &amp; Data Security
            </h4>
            <p>
              All data is encrypted in transit via HTTPS/TLS, and Email &amp; Password credentials use salted
              cryptographic hashing. We use trusted Google infrastructure — Firebase Authentication, Cloud Firestore (
              <code>DOWITH-6B6A1</code>), and Google Maps Platform — strictly to power sign-in, sync, and delivery
              tracking. We never sell or rent user data to third-party advertisers.
            </p>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              5. Account &amp; Data Deletion (Google Play Requirement)
            </h4>
            <p>
              You may review your account inside <strong>App Setting → Account Details</strong> or request permanent
              deletion of your account and personal data at any time by emailing{' '}
              <strong>a.k.solanki746@gmail.com</strong>, messaging <strong>Menu → Talk to Owner</strong>, or calling{' '}
              <strong>+91-9084012072</strong>. Verified deletion requests are completed within 7 business days.
            </p>
          </section>

          <section className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
              6. Developer &amp; Privacy Contact
            </h4>
            <p>
              For Google Play privacy inquiries, account support, or data deletion requests, contact the Store Owner:
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 font-semibold">
              <a
                href="mailto:a.k.solanki746@gmail.com"
                className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>a.k.solanki746@gmail.com</span>
              </a>
              <a
                href="tel:+919084012072"
                className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>+91-9084012072</span>
              </a>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-3 bg-slate-50 dark:bg-slate-900 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500">
            DoWith Store · Google Play Console Privacy Ready
          </span>
          <button
            type="button"
            onClick={() => setIsPrivacyPolicyOpen(false)}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
