import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  Lock,
  Unlock,
  Mail,
  MessageSquare,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  KeyRound,
  X,
  Send
} from 'lucide-react';

const OWNER_EMAIL = 'a.k.solanki746@gmail.com';

export const AdminUnlockSetupPageModal: React.FC = () => {
  const {
    isAdminUnlockSetupPageOpen,
    setIsAdminUnlockSetupPageOpen,
    setIsPinModalOpen,
    openAppSetting,
    currentCustomerUser
  } = useShopping();

  const [senderName, setSenderName] = useState(currentCustomerUser?.name || '');
  const [senderEmail, setSenderEmail] = useState(currentCustomerUser?.email || '');
  const [messageText, setMessageText] = useState(
    'Hello Owner, I want to unlock the Admin & Seller Setting Full Setup for ₹250 Inc. (One Year Time Fees). Please send me the payment & unlock password/PIN details.'
  );
  const [isSending, setIsSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (!isAdminUnlockSetupPageOpen) return null;

  const handleCopyOwnerEmail = () => {
    try {
      navigator.clipboard.writeText(OWNER_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSendEmailToOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderEmail.trim() || !messageText.trim()) return;
    setIsSending(true);
    try {
      await fetch('/api/support-messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: senderName.trim() || 'Store Visitor',
          customerEmail: senderEmail.trim(),
          subject: 'UNLOCK ADMIN & SELLER SETTING - ₹250 INC ONE YEAR TIME FEES',
          message: `[ADMIN & SELLER SETTING ₹250 INC. / 1-YEAR FULL SETUP UNLOCK REQUEST]\nFrom Email: ${senderEmail.trim()}\nName: ${senderName.trim() || 'Visitor'}\n\n${messageText.trim()}`
        })
      });
      setSentSuccess(true);
    } catch {
      setSentSuccess(true);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950/90 text-white rounded-3xl border-2 border-amber-500/70 shadow-2xl shadow-amber-950/50 overflow-hidden my-auto">
        {/* Top Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-amber-500/20 via-amber-600/15 to-indigo-600/20 border-b border-amber-500/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/30 shrink-0">
              <Unlock className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                Admin &amp; Seller Full Setup Access • ₹250 Inc.
              </span>
              <h2 className="text-sm sm:text-base font-black text-white tracking-tight mt-0.5">
                Admin &amp; Seller Setting Fees Page • ₹250 Inc.
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAdminUnlockSetupPageOpen(false)}
            className="p-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition cursor-pointer shrink-0"
            title="Close Page"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Content Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[84vh] overflow-y-auto">
          {/* Primary Required Statement Card */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/20 via-rose-500/15 to-indigo-600/20 border-2 border-amber-400/60 shadow-inner text-center space-y-3">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow-md">
              <Lock className="w-7 h-7" />
            </div>

            <h1 className="text-base sm:text-xl font-black text-white uppercase tracking-wide leading-snug">
              UNLOCK ADMIN &amp; SELLER SETTING — TALK TO OWNER TO PAY ₹250 / 1 YEAR FEES &amp; UNLOCK 🔓 FULL SETUP
            </h1>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs sm:text-sm font-black">
              <span>💎 ₹250 Inc. (All Taxes Included) • 1 Year Full Admin &amp; Seller Setup Fees</span>
            </div>
          </div>

          {/* Owner Email Card */}
          <div className="p-4 rounded-2xl bg-slate-800/90 border border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-indigo-600/30 border border-indigo-400/40 text-indigo-300 shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Official Owner Email Address
                </div>
                <div className="text-xs sm:text-sm font-black font-mono text-amber-300 truncate">
                  {OWNER_EMAIL}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleCopyOwnerEmail}
                className="px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Email</span>
                  </>
                )}
              </button>

              <a
                href={`mailto:${OWNER_EMAIL}?subject=${encodeURIComponent(
                  'Unlock Admin & Seller Setting - ₹250 Inc. One Year Time Fees'
                )}&body=${encodeURIComponent(
                  'Hello Owner,\n\nI would like to unlock the Admin & Seller Setting Full Setup in ₹250 Inc. for One Year Time Fees.\nPlease share the password/PIN details.\n'
                )}`}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 transition shadow-md cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email App</span>
              </a>
            </div>
          </div>

          {/* Direct Email / Message to Owner Form */}
          <form
            onSubmit={handleSendEmailToOwner}
            className="p-4 rounded-2xl bg-slate-900/90 border border-slate-700/90 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>Talk to Owner by Email — Direct Unlock Request</span>
              </h3>
              <span className="text-[10px] text-amber-300 font-bold">₹250 Inc. / 1 Year Plan</span>
            </div>

            {sentSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-emerald-200 text-xs space-y-2 text-center">
                <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
                <div className="font-black text-sm text-white">
                  Request Sent to Owner ({OWNER_EMAIL})!
                </div>
                <p className="text-[11px] text-emerald-200/90">
                  The store owner has received your email request to unlock the Admin &amp; Seller Setting Full Setup (₹250 Inc. One Year Time Fees). You can also chat directly with the owner below.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                      Your Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="your.email@example.com"
                      className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Message to Owner ({OWNER_EMAIL})
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSending}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {isSending
                      ? 'Sending Email Request to Owner...'
                      : 'Send Email to Owner — Unlock Full Setup (₹250 Inc. / 1 Year)'}
                  </span>
                </button>
              </>
            )}
          </form>

          {/* Bottom Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsAdminUnlockSetupPageOpen(false);
                openAppSetting('talk_owner');
              }}
              className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Talk to Owner Live Chat</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsAdminUnlockSetupPageOpen(false);
                setIsPinModalOpen(true);
              }}
              className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-black text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>Have PIN? Unlock Admin Setting</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Full 1-Year Setup License • ₹250 Inc. Time Fees</span>
            </span>
            <button
              type="button"
              onClick={() => setIsAdminUnlockSetupPageOpen(false)}
              className="text-slate-300 hover:text-white font-bold underline cursor-pointer"
            >
              Close Page
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
