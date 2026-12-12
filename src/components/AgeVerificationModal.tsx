import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  CreditCard,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Upload,
  Camera,
  RefreshCw,
  Send,
  Lock,
  LogOut,
  Sparkles,
  UserCheck,
  HelpCircle,
  Settings,
} from 'lucide-react';
import { useShopping } from '../context/ShoppingContext';
import { AgeVerificationDocumentType } from '../types/shopping';
import { DobDatePicker } from './DobDatePicker';

interface IdOptionItem {
  type: AgeVerificationDocumentType;
  label: string;
  emoji: string;
  shortTag: string;
  placeholder: string;
  hint: string;
  accentGradient: string;
}

const ID_OPTIONS: IdOptionItem[] = [
  {
    type: 'aadhaar_card',
    label: 'Aadhaar Card 💳',
    emoji: '💳',
    shortTag: 'UIDAI 12-Digit Aadhaar',
    placeholder: 'e.g. 4829 6104 9382',
    hint: 'Enter your 12-digit Aadhaar Card number',
    accentGradient: 'from-amber-500/20 to-orange-600/20 border-amber-500/40',
  },
  {
    type: 'pan_card',
    label: 'PAN Card 🪪',
    emoji: '🪪',
    shortTag: 'Income Tax PAN ID',
    placeholder: 'e.g. ABCDE1234F',
    hint: 'Enter your 10-character Permanent Account Number (PAN)',
    accentGradient: 'from-blue-500/20 to-indigo-600/20 border-blue-500/40',
  },
  {
    type: 'driving_license',
    label: 'Driving License 🪪',
    emoji: '🪪',
    shortTag: 'RTO Driving License',
    placeholder: 'e.g. HR-2620210049281',
    hint: 'Enter your State RTO Driving License number',
    accentGradient: 'from-emerald-500/20 to-teal-600/20 border-emerald-500/40',
  },
  {
    type: 'voter_card',
    label: 'Voter ID Card 🆔',
    emoji: '🆔',
    shortTag: 'Election Commission EPIC',
    placeholder: 'e.g. ABC1234567',
    hint: 'Enter your Voter ID (EPIC) card number',
    accentGradient: 'from-purple-500/20 to-fuchsia-600/20 border-purple-500/40',
  },
  {
    type: 'passport',
    label: 'Passport 🛂',
    emoji: '🛂',
    shortTag: 'National Passport ID',
    placeholder: 'e.g. J8392014',
    hint: 'Enter your Passport document number',
    accentGradient: 'from-cyan-500/20 to-sky-600/20 border-cyan-500/40',
  },
  {
    type: 'school_college_id',
    label: 'School / College ID 🎓',
    emoji: '🎓',
    shortTag: 'Student Identity Card',
    placeholder: 'e.g. STU-2025-8841',
    hint: 'Enter your Student / College Roll or ID Card number',
    accentGradient: 'from-rose-500/20 to-pink-600/20 border-rose-500/40',
  },
  {
    type: 'other_gov_id',
    label: 'Other Government ID 🪪',
    emoji: '🪪',
    shortTag: 'Any Valid Govt ID',
    placeholder: 'e.g. GOV-ID-994120',
    hint: 'Enter your Government ID card name and number',
    accentGradient: 'from-slate-500/20 to-zinc-600/20 border-slate-500/40',
  },
];

export const AgeVerificationModal: React.FC = () => {
  const {
    currentCustomerUser,
    needsAgeVerification,
    currentAgeVerificationStatus,
    currentAgeVerificationRecord,
    submitAgeVerification,
    checkCurrentAgeVerificationStatus,
    logoutCustomer,
    setIsAdminDashboardOpen,
    setIsConnectionSettingsOpen,
    isAdminAuthenticated,
    loginAdmin,
  } = useShopping();

  const [selectedDocType, setSelectedDocType] = useState<AgeVerificationDocumentType>(
    currentAgeVerificationRecord?.documentType || 'aadhaar_card'
  );
  const [documentNumber, setDocumentNumber] = useState<string>(
    currentAgeVerificationRecord?.documentNumber || ''
  );
  const [dateOfBirth, setDateOfBirth] = useState<string>(
    currentAgeVerificationRecord?.dateOfBirth || ''
  );
  const [ageYears, setAgeYears] = useState<string>(
    currentAgeVerificationRecord?.ageYears ? String(currentAgeVerificationRecord.ageYears) : ''
  );
  const [documentImage, setDocumentImage] = useState<string>(
    currentAgeVerificationRecord?.documentImage || ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isEditingResubmit, setIsEditingResubmit] = useState(false);
  const [isSmallSettingMenuOpen, setIsSmallSettingMenuOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (currentAgeVerificationRecord) {
      setSelectedDocType(currentAgeVerificationRecord.documentType || 'aadhaar_card');
      if (currentAgeVerificationRecord.documentNumber) {
        setDocumentNumber(currentAgeVerificationRecord.documentNumber);
      }
      if (currentAgeVerificationRecord.dateOfBirth) {
        setDateOfBirth(currentAgeVerificationRecord.dateOfBirth);
      }
      if (currentAgeVerificationRecord.ageYears) {
        setAgeYears(String(currentAgeVerificationRecord.ageYears));
      }
      if (currentAgeVerificationRecord.documentImage) {
        setDocumentImage(currentAgeVerificationRecord.documentImage);
      }
    }
  }, [currentAgeVerificationRecord]);

  // If status switches to unverified, automatically open the form so the user can try again
  useEffect(() => {
    if (currentAgeVerificationStatus === 'unverified') {
      setIsEditingResubmit(true);
    }
  }, [currentAgeVerificationStatus]);

  if (!currentCustomerUser || !needsAgeVerification) {
    return null;
  }

  const activeOption =
    ID_OPTIONS.find((opt) => opt.type === selectedDocType) || ID_OPTIONS[0];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDocumentImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!documentNumber.trim() || documentNumber.trim().length < 4) {
      setErrorMsg(`Please enter a valid ${activeOption.label} number (at least 4 characters).`);
      return;
    }

    setIsSubmitting(true);
    const parsedAge = ageYears.trim() ? Number(ageYears.trim()) : undefined;
    const res = await submitAgeVerification({
      documentType: selectedDocType,
      documentLabel: activeOption.label,
      documentNumber: documentNumber.trim(),
      dateOfBirth: dateOfBirth.trim() || undefined,
      ageYears: parsedAge && !Number.isNaN(parsedAge) ? parsedAge : undefined,
      documentImage: documentImage || undefined,
    });
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'Failed to submit ID verification. Please try again.');
      return;
    }

    setIsEditingResubmit(false);
    setSuccessMsg(
      `Your ${activeOption.label} has been sent to Admin Full Dashboard (Verification Users)!`
    );
  };

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await checkCurrentAgeVerificationStatus();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleOpenAdminDashboard = async () => {
    setIsSmallSettingMenuOpen(false);
    try {
      sessionStorage.setItem('dowith_admin_initial_tab', 'verification_users');
    } catch {}
    if (!isAdminAuthenticated) {
      await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
    }
    setIsAdminDashboardOpen(true);
  };

  const handleOpenSettingModal = async () => {
    setIsSmallSettingMenuOpen(false);
    if (!isAdminAuthenticated) {
      await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
    }
    setIsConnectionSettingsOpen(true);
  };

  const showPendingWaitingCard =
    currentAgeVerificationStatus === 'pending' && !isEditingResubmit;

  return (
    <div className="fixed inset-0 z-[115] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-3xl bg-slate-900 border border-indigo-500/30 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] my-auto relative">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 px-5 sm:px-7 py-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 shadow-inner">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Step 2 of 2 • After Terms & Policy
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Choose Any 1 ID Card 🪪
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight mt-1">
                Age Check Verification 🪪 🆔 💳
              </h2>
              <p className="text-xs text-slate-400">
                Logged in as <span className="text-indigo-300 font-semibold">{currentCustomerUser.name}</span> ({currentCustomerUser.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            {/* Small Setting Icon ⚙️ (Allows going straight to Setting / Admin Full Dashboard without Age Verification first) */}
            <button
              type="button"
              onClick={() => setIsSmallSettingMenuOpen((prev) => !prev)}
              className="w-8 h-8 rounded-xl bg-slate-800/90 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-400/50 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-sm"
              title="Settings (Admin Full Dashboard)"
              aria-label="Open Settings"
            >
              <Settings className="w-4 h-4" />
            </button>

            {isSmallSettingMenuOpen && (
              <div className="absolute right-0 top-10 z-50 w-64 rounded-2xl bg-slate-900 border border-indigo-500/40 shadow-2xl p-2 space-y-1.5 animate-in fade-in duration-150">
                <div className="px-2.5 py-1 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
                    ⚙️ Setting Menu
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSmallSettingMenuOpen(false)}
                    className="text-[10px] text-slate-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleOpenAdminDashboard}
                  className="w-full p-2.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-left transition flex items-center gap-2.5 cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-white truncate">
                      Admin Full Dashboard
                    </div>
                    <div className="text-[10px] text-indigo-200 truncate">
                      Verification Users • Verify Myself
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleOpenSettingModal}
                  className="w-full p-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-left transition flex items-center gap-2.5 cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center shrink-0">
                    <Settings className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-200 truncate">
                      Admin &amp; Seller Setting
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Contains Full Admin Dashboard
                    </div>
                  </div>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={logoutCustomer}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              title="Switch Account / Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 custom-scrollbar">
          {/* UNVERIFIED / REJECTED BANNER (Exact message requested by user) */}
          {currentAgeVerificationStatus === 'unverified' && (
            <div className="rounded-2xl bg-rose-950/90 border-2 border-rose-500 p-5 shadow-xl animate-pulse-slow">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center shrink-0 text-rose-300">
                  <XCircle className="w-7 h-7" />
                </div>
                <div className="space-y-2 flex-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black uppercase tracking-wider">
                    📄 Admin Verification Result: Unverified
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white leading-snug">
                    ❌ Wrong ID verification! Please try again with anyone of your Aadhaar Card 💳, Driving License 🪪, PAN Card 🪪, Voter Card 🆔, etc.
                  </h3>
                  {currentAgeVerificationRecord?.rejectionReason && (
                    <p className="text-xs text-rose-200/90 bg-rose-900/50 border border-rose-500/30 rounded-xl px-3 py-2">
                      {currentAgeVerificationRecord.rejectionReason}
                    </p>
                  )}
                  <p className="text-xs text-rose-200/80">
                    Previously submitted:{' '}
                    <span className="font-bold text-white">
                      {currentAgeVerificationRecord?.documentLabel || 'ID Card'}
                    </span>{' '}
                    ({currentAgeVerificationRecord?.documentNumber || 'N/A'}). Please select any one valid ID below and send again.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PENDING REVIEW SCREEN */}
          {showPendingWaitingCard ? (
            <div className="rounded-3xl bg-slate-950/90 border border-amber-500/40 p-6 sm:p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-300 shadow-lg">
                <Clock className="w-8 h-8 animate-spin" style={{ animationDuration: '8s' }} />
              </div>

              <div className="space-y-2 max-w-xl mx-auto">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                  ⏳ Sent to Admin Full Dashboard • Verification Users
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  Waiting for Admin Age Verification Approval
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Your chosen ID card has been sent to the <strong className="text-amber-300">Admin Full Dashboard → Verification Users</strong> page. As soon as the Admin marks your request as <strong className="text-emerald-400">✅ Verified</strong>, the app will unlock automatically!
                </p>
              </div>

              {/* Summary of Submitted Single Chosen ID */}
              <div className="max-w-md mx-auto rounded-2xl bg-slate-900 border border-slate-800 p-4 text-left space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Your Chosen ID Option (1 Only)
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-extrabold">
                    {currentAgeVerificationRecord?.documentLabel || activeOption.label}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">ID Card Number:</span>
                  <span className="font-mono font-bold text-white">
                    {currentAgeVerificationRecord?.documentNumber || documentNumber}
                  </span>
                </div>
                {(currentAgeVerificationRecord?.dateOfBirth || currentAgeVerificationRecord?.ageYears) && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">DOB / Age:</span>
                    <span className="font-semibold text-slate-200">
                      {currentAgeVerificationRecord?.dateOfBirth || ''}{' '}
                      {currentAgeVerificationRecord?.ageYears
                        ? `(${currentAgeVerificationRecord.ageYears} yrs)`
                        : ''}
                    </span>
                  </div>
                )}
                {currentAgeVerificationRecord?.documentImage && (
                  <div className="pt-2 border-t border-slate-800">
                    <p className="text-[11px] text-slate-400 mb-1.5">Attached ID Card Snapshot:</p>
                    <img
                      src={currentAgeVerificationRecord.documentImage}
                      alt="Submitted ID Card"
                      className="w-full h-32 object-cover rounded-xl border border-slate-700"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={isRefreshing}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-all"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{isRefreshing ? 'Checking Status...' : 'Check Verification Status Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsEditingResubmit(true)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-all"
                >
                  Change / Try Another ID Card 🪪
                </button>

                <button
                  type="button"
                  onClick={() => setIsSmallSettingMenuOpen(true)}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-400/50 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                  title="Settings (Admin Full Dashboard)"
                  aria-label="Settings"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* FORM TO CHOOSE ANY 1 ID OPTION AND SEND TO ADMIN */
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Info Banner */}
              <div className="rounded-2xl bg-indigo-950/40 border border-indigo-500/30 p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300 space-y-1 leading-relaxed">
                  <p className="font-bold text-white">
                    Choose Any ONE (1) Identity Card for Age Check Verification
                  </p>
                  <p className="text-slate-400">
                    Select any one option below — <strong className="text-slate-200">Aadhaar Card 💳, PAN Card 🪪, Driving License 🪪, Voter ID Card 🆔, Passport 🛂, etc.</strong> Your chosen single ID option will be sent to the <strong className="text-indigo-300">Admin Full Dashboard (Verification Users)</strong> for approval.
                  </p>
                </div>
              </div>

              {/* Step 1: Choose Any 1 ID Option */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <span>1. Choose Any One (1) ID Card Option:</span>
                  </label>
                  <span className="text-[11px] font-bold text-indigo-400">
                    Selected: {activeOption.label}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ID_OPTIONS.map((option) => {
                    const isSelected = selectedDocType === option.type;
                    return (
                      <button
                        key={option.type}
                        type="button"
                        onClick={() => setSelectedDocType(option.type)}
                        className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                          isSelected
                            ? `bg-gradient-to-br ${option.accentGradient} ring-2 ring-indigo-400 shadow-lg`
                            : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-400'
                        }`}
                      >
                        <span className="text-2xl leading-none select-none">{option.emoji}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className={`text-xs font-black truncate ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                              {option.label}
                            </p>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 truncate mt-0.5">
                            {option.shortTag}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Enter Chosen ID Number & Age/DOB */}
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{activeOption.emoji}</span>
                    <div>
                      <h4 className="text-sm font-black text-white">
                        Enter {activeOption.label} Details
                      </h4>
                      <p className="text-[11px] text-slate-400">{activeOption.hint}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[10px] font-extrabold">
                    Sending 1 Chosen ID
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      {activeOption.label} Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={documentNumber}
                      onChange={(e) => setDocumentNumber(e.target.value)}
                      placeholder={activeOption.placeholder}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm font-mono font-bold text-white placeholder:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Your Age (Years)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={120}
                      value={ageYears}
                      onChange={(e) => setAgeYears(e.target.value)}
                      placeholder="e.g. 21"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-indigo-500 focus:outline-none text-sm font-bold text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Date of Birth (As on {activeOption.label})
                    </label>
                    <DobDatePicker
                      value={dateOfBirth}
                      onChange={(nextDob) => {
                        setDateOfBirth(nextDob);
                        if (nextDob) {
                          const bDate = new Date(nextDob);
                          if (!isNaN(bDate.getTime())) {
                            const diffY = Math.floor((Date.now() - bDate.getTime()) / (365.25 * 24 * 3600 * 1000));
                            if (diffY >= 0 && diffY < 130) setAgeYears(String(diffY));
                          }
                        }
                      }}
                      darkVariant
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Upload / Capture ID Card Photo (Optional)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-indigo-300 flex items-center justify-center gap-2 transition-all"
                      >
                        <Camera className="w-4 h-4" />
                        <span>{documentImage ? 'Change ID Photo' : 'Upload ID Card Photo'}</span>
                      </button>
                      {documentImage && (
                        <button
                          type="button"
                          onClick={() => setDocumentImage('')}
                          className="px-2.5 py-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-bold"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {documentImage && (
                  <div className="pt-2">
                    <p className="text-[11px] text-slate-400 mb-1">ID Card Photo Preview:</p>
                    <img
                      src={documentImage}
                      alt="ID Preview"
                      className="h-28 rounded-xl border border-slate-700 object-cover"
                    />
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {currentAgeVerificationStatus === 'pending' && isEditingResubmit && (
                  <button
                    type="button"
                    onClick={() => setIsEditingResubmit(false)}
                    className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                  >
                    ← Back to Pending Status
                  </button>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black text-sm shadow-xl shadow-indigo-600/25 flex items-center justify-center gap-2.5 transition-all disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'Sending Chosen ID to Admin Dashboard...'
                      : `Send Chosen ${activeOption.label} to Admin for Verification`}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
