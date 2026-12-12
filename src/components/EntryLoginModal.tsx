import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { signInWithFirebaseGoogle, signInWithFirebaseFacebook } from '../firebase';
import { LoginHistoryShortcut, LoginProviderType } from '../types/shopping';
import { DobDatePicker } from './DobDatePicker';
import {
  LogIn,
  UserPlus,
  User,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Lock,
  History,
  Eye,
  EyeOff,
  Globe,
  Smartphone
} from 'lucide-react';

export const ProviderBadgeIcon: React.FC<{ provider: LoginProviderType; size?: 'sm' | 'md' | 'lg' }> = ({
  provider,
  size = 'md'
}) => {
  const dim = size === 'sm' ? 'w-5 h-5 text-[10px]' : size === 'lg' ? 'w-9 h-9 text-base' : 'w-7 h-7 text-xs';

  if (provider === 'google') {
    return (
      <div
        className={`${dim} rounded-full bg-white border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-center font-black shrink-0`}
        title="Google Account"
      >
        <span className="bg-gradient-to-r from-blue-600 via-red-500 to-amber-500 bg-clip-text text-transparent">
          G
        </span>
      </div>
    );
  }

  if (provider === 'facebook') {
    return (
      <div
        className={`${dim} rounded-full bg-[#1877F2] text-white shadow-xs flex items-center justify-center font-black shrink-0`}
        title="Facebook Account"
      >
        f
      </div>
    );
  }

  if (provider === 'instagram') {
    return (
      <div
        className={`${dim} rounded-full bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white shadow-xs flex items-center justify-center font-black shrink-0`}
        title="Instagram Account"
      >
        IG
      </div>
    );
  }

  if (provider === 'apple') {
    return (
      <div
        className={`${dim} rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs flex items-center justify-center font-black shrink-0`}
        title="Apple ID"
      >
        
      </div>
    );
  }

  return (
    <div
      className={`${dim} rounded-full bg-indigo-600 text-white shadow-xs flex items-center justify-center font-bold shrink-0`}
      title="Email Account"
    >
      @
    </div>
  );
};

export const EntryLoginModal: React.FC = () => {
  const {
    isEntryLoginOpen,
    currentCustomerUser,
    loginHistoryShortcuts,
    loginCustomerWithSave,
    registerCustomerAccount,
    loginCustomerWithPassword,
    removeLoginShortcut,
    syncConfig,
    viewMode,
    setIsPrivacyPolicyOpen
  } = useShopping();

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [ageYears, setAgeYears] = useState<string>('');
  const [gender, setGender] = useState('');
  const [job, setJob] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [location, setLocation] = useState('');
  const [saveToHistory, setSaveToHistory] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGooglePopupLoading, setIsGooglePopupLoading] = useState(false);
  const [isFacebookPopupLoading, setIsFacebookPopupLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleDobChange = (nextDob: string) => {
    setDob(nextDob);
    if (nextDob) {
      const birthDate = new Date(nextDob);
      if (!isNaN(birthDate.getTime())) {
        const diffY = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
        if (diffY >= 0 && diffY < 130) {
          setAgeYears(String(diffY));
        }
      }
    }
  };

  useEffect(() => {
    if (isEntryLoginOpen && !currentCustomerUser) {
      setFeedback(null);
      setPassword('');
      setConfirmPassword('');
    }
  }, [isEntryLoginOpen, currentCustomerUser]);

  if (!isEntryLoginOpen) return null;

  const formatShortcutTime = (iso: string) => {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'Recently';
    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} • ${d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })}`;
  };

  const parsedAgeNum =
    ageYears.trim() !== '' && !Number.isNaN(Number(ageYears.trim()))
      ? Number(ageYears.trim())
      : undefined;

  // Real 1-Click Firebase Google Sign-In
  const handleFirebaseGoogleSignIn = async () => {
    setFeedback(null);
    setIsGooglePopupLoading(true);
    const popupRes = await signInWithFirebaseGoogle();
    setIsGooglePopupLoading(false);

    if (!popupRes.success || !popupRes.email) {
      setFeedback({
        type: 'error',
        message:
          popupRes.error ||
          'Google Sign-In popup was cancelled or blocked. You can Sign In with Facebook or Email & Password.'
      });
      return;
    }

    const signedEmail = popupRes.email.trim().toLowerCase();
    const signedName = name.trim() || popupRes.name?.trim() || signedEmail.split('@')[0];

    setIsSubmitting(true);
    const res = await loginCustomerWithSave({
      email: signedEmail,
      name: signedName,
      dob: dob.trim() || undefined,
      ageYears: parsedAgeNum,
      gender: gender.trim() || undefined,
      job: job.trim() || undefined,
      phone: popupRes.phone || phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim() || undefined,
      zipCode: zipCode.trim(),
      location:
        location.trim() ||
        [address.trim(), city.trim(), stateName.trim(), zipCode.trim()].filter(Boolean).join(', ') ||
        undefined,
      provider: 'google',
      avatarUrl: popupRes.avatarUrl,
      uid: popupRes.uid,
      saveShortcut: saveToHistory
    });
    setIsSubmitting(false);

    if (!res.success) {
      setFeedback({
        type: 'error',
        message: res.error || 'Signed in with Google, but failed to initialize session.'
      });
    }
  };

  // Real 1-Click Firebase Facebook Sign-In
  const handleFirebaseFacebookSignIn = async () => {
    setFeedback(null);
    setIsFacebookPopupLoading(true);
    const popupRes = await signInWithFirebaseFacebook();
    setIsFacebookPopupLoading(false);

    if (!popupRes.success) {
      setFeedback({
        type: 'error',
        message:
          popupRes.error ||
          'Facebook Sign-In was cancelled or blocked. You can Sign In with Google or Email & Password.'
      });
      return;
    }

    const signedEmail = (
      popupRes.email?.trim() ||
      email.trim() ||
      (popupRes.uid ? `${popupRes.uid}@facebook.dowith.app` : '')
    ).toLowerCase();

    if (!signedEmail) {
      setFeedback({
        type: 'error',
        message: 'Could not read your Facebook account email. Please enter your email on the right and try again.'
      });
      return;
    }

    const signedName = name.trim() || popupRes.name?.trim() || signedEmail.split('@')[0];

    setIsSubmitting(true);
    const res = await loginCustomerWithSave({
      email: signedEmail,
      name: signedName,
      dob: dob.trim() || undefined,
      ageYears: parsedAgeNum,
      gender: gender.trim() || undefined,
      job: job.trim() || undefined,
      phone: popupRes.phone || phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim() || undefined,
      zipCode: zipCode.trim(),
      location:
        location.trim() ||
        [address.trim(), city.trim(), stateName.trim(), zipCode.trim()].filter(Boolean).join(', ') ||
        undefined,
      provider: 'facebook',
      avatarUrl: popupRes.avatarUrl,
      uid: popupRes.uid,
      saveShortcut: saveToHistory
    });
    setIsSubmitting(false);

    if (!res.success) {
      setFeedback({
        type: 'error',
        message: res.error || 'Signed in with Facebook, but failed to initialize session.'
      });
    }
  };

  // Shortcut click: Google / Facebook shortcut signs in directly; Email/Password shortcut switches to Sign In & pre-fills profile
  const handleOneTapShortcutLogin = async (shortcut: LoginHistoryShortcut) => {
    setFeedback(null);
    if (shortcut.provider === 'google' || shortcut.provider === 'facebook') {
      setIsSubmitting(true);
      const res = await loginCustomerWithSave({
        email: shortcut.email,
        name: shortcut.name,
        dob: dob.trim() || shortcut.dob,
        ageYears: parsedAgeNum ?? shortcut.ageYears,
        gender: gender.trim() || shortcut.gender,
        job: job.trim() || shortcut.job,
        phone: phone.trim() || shortcut.phone,
        address: address.trim() || shortcut.address,
        city: city.trim() || shortcut.city,
        state: stateName.trim() || shortcut.state,
        zipCode: zipCode.trim() || shortcut.zipCode,
        location: location.trim() || shortcut.location,
        provider: shortcut.provider,
        avatarUrl: shortcut.avatarUrl,
        saveShortcut: true
      });
      setIsSubmitting(false);
      if (!res.success) {
        setFeedback({
          type: 'error',
          message: res.error || `Could not sign in with saved ${shortcut.provider === 'facebook' ? 'Facebook' : 'Google'} account.`
        });
      }
      return;
    }

    setAuthMode('signin');
    setEmail(shortcut.email);
    if (shortcut.name) setName(shortcut.name);
    if (shortcut.dob) handleDobChange(shortcut.dob);
    if (typeof shortcut.ageYears === 'number') setAgeYears(String(shortcut.ageYears));
    if (shortcut.gender) setGender(shortcut.gender);
    if (shortcut.job) setJob(shortcut.job);
    if (shortcut.phone) setPhone(shortcut.phone);
    if (shortcut.address) setAddress(shortcut.address);
    if (shortcut.city) setCity(shortcut.city);
    if (shortcut.state) setStateName(shortcut.state);
    if (shortcut.zipCode) setZipCode(shortcut.zipCode);
    if (shortcut.location) setLocation(shortcut.location);
    setPassword('');
    setFeedback({
      type: 'success',
      message: `Selected ${shortcut.email}. Enter your password to sign in securely.`
    });
  };

  // Real Password Sign In OR Create Account Submission
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setFeedback({ type: 'error', message: 'Please enter a valid Email Address.' });
      return;
    }

    const combinedLocation =
      location.trim() ||
      [address.trim(), city.trim(), stateName.trim(), zipCode.trim()].filter(Boolean).join(', ') ||
      undefined;

    if (authMode === 'signin') {
      if (!password) {
        setFeedback({ type: 'error', message: 'Please enter your account password.' });
        return;
      }
      setIsSubmitting(true);
      const res = await loginCustomerWithPassword({
        email: cleanEmail,
        password,
        name: name.trim() || undefined,
        dob: dob.trim() || undefined,
        ageYears: parsedAgeNum,
        gender: gender.trim() || undefined,
        job: job.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        city: city.trim() || undefined,
        state: stateName.trim() || undefined,
        zipCode: zipCode.trim() || undefined,
        location: combinedLocation,
        saveShortcut: saveToHistory
      });
      setIsSubmitting(false);
      if (!res.success) {
        setFeedback({ type: 'error', message: res.error || 'Invalid email or password.' });
      }
      return;
    }

    // Create Account (Sign Up) Mode
    if (!name.trim()) {
      setFeedback({ type: 'error', message: 'Please enter your Full Name.' });
      return;
    }
    if (!phone.trim()) {
      setFeedback({ type: 'error', message: 'Please enter your Phone Number.' });
      return;
    }
    if (password.length < 6) {
      setFeedback({ type: 'error', message: 'Password must be at least 6 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      setFeedback({ type: 'error', message: 'Passwords do not match. Please re-enter carefully.' });
      return;
    }

    setIsSubmitting(true);
    const res = await registerCustomerAccount({
      name: name.trim(),
      email: cleanEmail,
      password,
      dob: dob.trim() || undefined,
      ageYears: parsedAgeNum,
      gender: gender.trim() || undefined,
      job: job.trim() || undefined,
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim() || undefined,
      zipCode: zipCode.trim(),
      location: combinedLocation,
      saveShortcut: saveToHistory
    });
    setIsSubmitting(false);

    if (!res.success) {
      setFeedback({ type: 'error', message: res.error || 'Registration failed. Please check your details.' });
    }
  };

  const providerLabelMap: Record<LoginProviderType, string> = {
    google: 'Google',
    facebook: 'Facebook',
    apple: 'Apple ID',
    instagram: 'Instagram',
    email: 'Email'
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 backdrop-blur-xl p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border-2 border-indigo-500/40 dark:border-indigo-700/60 overflow-hidden flex flex-col md:flex-row max-h-[95vh]">
        {/* LEFT COLUMN: BRAND WELCOME, GOOGLE SIGN-IN & LOCAL DEVICE ACCOUNTS */}
        <div className="md:w-5/12 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-800 overflow-y-auto">
          <div className="space-y-5">
            {/* Brand Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center font-black text-lg shadow-lg shadow-indigo-600/30">
                  D
                </div>
                <div>
                  <h2 className="font-black text-base tracking-tight text-white flex items-center gap-1.5">
                    <span>DoWith Account</span>
                    <Sparkles className="w-4 h-4 text-amber-400" />
                  </h2>
                  <p className="text-[11px] text-indigo-300 font-mono">
                    {syncConfig?.websiteUrl || 'https://dowith.com.free'}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black flex items-center gap-1 shrink-0">
                {viewMode === 'mobile' ? (
                  <>
                    <Smartphone className="w-3 h-3" />
                    <span>App Login</span>
                  </>
                ) : (
                  <>
                    <Globe className="w-3 h-3" />
                    <span>Web &amp; App</span>
                  </>
                )}
              </span>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[10px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Real Website &amp; App Authentication
              </span>
              <h3 className="text-xl font-black mt-2 leading-tight">
                Sign In or Create Your Account to Enter Store
              </h3>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Sign in securely with <strong>Google</strong>, <strong>Facebook</strong>, or your <strong>Email &amp; Password</strong>. Your DOB, Age, Gender/Sex, Job, and delivery details sync across the Website storefront, Mobile App, and Admin User Full Data.
              </p>
            </div>

            {/* 1-CLICK GOOGLE & FACEBOOK SIGN-IN */}
            <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 space-y-2.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-200">
                Instant Verified Sign-In
              </div>
              <button
                type="button"
                disabled={isGooglePopupLoading || isFacebookPopupLoading || isSubmitting}
                onClick={handleFirebaseGoogleSignIn}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-black text-xs flex items-center justify-center gap-2.5 shadow-md transition cursor-pointer disabled:opacity-50"
              >
                <ProviderBadgeIcon provider="google" size="sm" />
                <span>
                  {isGooglePopupLoading ? 'Connecting to Google...' : 'Continue with Google'}
                </span>
              </button>

              <button
                type="button"
                disabled={isGooglePopupLoading || isFacebookPopupLoading || isSubmitting}
                onClick={handleFirebaseFacebookSignIn}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-black text-xs flex items-center justify-center gap-2.5 shadow-md transition cursor-pointer disabled:opacity-50"
              >
                <span className="w-5 h-5 rounded-full bg-white text-[#1877F2] text-[11px] font-black flex items-center justify-center shrink-0">
                  f
                </span>
                <span>
                  {isFacebookPopupLoading ? 'Connecting to Facebook...' : 'Continue with Facebook'}
                </span>
              </button>
            </div>

            {/* LOCAL DEVICE SAVED ACCOUNTS */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-amber-400" />
                  Saved Accounts on This Device ({loginHistoryShortcuts.length})
                </span>
              </div>

              {loginHistoryShortcuts.length === 0 ? (
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-center text-xs text-slate-400">
                  No accounts saved on this browser yet. Sign in or create an account on the right to get started.
                </div>
              ) : (
                <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
                  {loginHistoryShortcuts.map((shortcut) => (
                    <div
                      key={shortcut.id}
                      className="group relative p-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 hover:border-indigo-400/60 transition flex items-center justify-between gap-2.5"
                    >
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleOneTapShortcutLogin(shortcut)}
                        className="flex-1 flex items-center gap-3 text-left min-w-0 cursor-pointer"
                      >
                        <div className="relative shrink-0">
                          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-black text-sm flex items-center justify-center shadow-md">
                            {shortcut.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="absolute -bottom-1 -right-1">
                            <ProviderBadgeIcon provider={shortcut.provider} size="sm" />
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-white truncate">
                              {shortcut.name}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-indigo-500/30 text-indigo-200 text-[9px] font-extrabold uppercase shrink-0">
                              {providerLabelMap[shortcut.provider] || shortcut.provider}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 font-mono truncate">
                            {shortcut.email}
                          </p>
                          <div className="flex items-center flex-wrap gap-1.5 text-[9.5px] text-slate-400 mt-0.5">
                            <span className="flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5 text-amber-400" />
                              {formatShortcutTime(shortcut.lastLoginAt)}
                            </span>
                            {shortcut.ageYears && <span>• {shortcut.ageYears}y</span>}
                            {shortcut.gender && <span>• {shortcut.gender}</span>}
                            {shortcut.job && <span>• 💼 {shortcut.job}</span>}
                            {shortcut.city && <span>• 📍 {shortcut.city}</span>}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleOneTapShortcutLogin(shortcut)}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-[10px] flex items-center gap-1 shadow-xs transition cursor-pointer"
                        >
                          <span>Use</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeLoginShortcut(shortcut.email);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/10 transition cursor-pointer"
                          title="Remove from device"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
            <span>🔒 Encrypted Password &amp; Session Auth</span>
            <span>Web + Mobile Synced</span>
          </div>
        </div>

        {/* RIGHT COLUMN: REAL SIGN IN / CREATE ACCOUNT FORM WITH DOB, AGE, GENDER/SEX & JOB */}
        <div className="md:w-7/12 p-5 sm:p-6 overflow-y-auto space-y-3.5 text-xs text-slate-700 dark:text-slate-200 flex-1">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5 gap-2">
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                {authMode === 'signin' ? (
                  <LogIn className="w-4 h-4 text-indigo-600" />
                ) : (
                  <UserPlus className="w-4 h-4 text-indigo-600" />
                )}
                <span>
                  {authMode === 'signin'
                    ? 'Sign In to Your DoWith Account'
                    : 'Create Your Website & App Account'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                {authMode === 'signin'
                  ? 'Enter your email, password, and personal profile details (DOB, Age, Gender/Sex, Job) below.'
                  : 'Fill your full personal details (DOB, Age, Gender/Sex, Job, Address) and password to register.'}
              </p>
            </div>
          </div>

          {/* MODE SWITCHER: SIGN IN vs CREATE ACCOUNT */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                setFeedback(null);
              }}
              className={`py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                authMode === 'signin'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setFeedback(null);
              }}
              className={`py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                authMode === 'signup'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Create Account</span>
            </button>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl border font-bold flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-3">
            {/* ACCOUNT CREDENTIALS: FULL NAME, PHONE, EMAIL & PASSWORD */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name {authMode === 'signup' ? '*' : ''}
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required={authMode === 'signup'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Phone Number {authMode === 'signup' ? '*' : ''}
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    required={authMode === 'signup'}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className={authMode === 'signup' ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'}>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs font-mono"
                  />
                </div>
              </div>

              <div className={authMode === 'signup' ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : ''}>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={authMode === 'signup' ? 6 : 1}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={authMode === 'signup' ? 'Min 6 characters' : 'Enter your password'}
                      className="w-full pl-8 pr-9 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authMode === 'signup' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* PERSONAL PROFILE DETAILS SECTION: DOB, AGE, GENDER / SEX, JOB / OCCUPATION, LOCATION & ADDRESS */}
            <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/50 border border-indigo-200/80 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <span>📄 Personal Details: DOB, Age, Gender/Sex, Job &amp; Address</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  Synced to User Full Data ✓
                </span>
              </div>

              {/* Row 1: DOB, Age (Years), Gender / Sex, Job / Occupation */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Date of Birth (DOB)
                  </label>
                  <DobDatePicker
                    value={dob}
                    onChange={(nextDob) => handleDobChange(nextDob)}
                  />
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Age (Years)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={125}
                    value={ageYears}
                    onChange={(e) => setAgeYears(e.target.value)}
                    placeholder="e.g. 24"
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Gender / Sex
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs font-semibold cursor-pointer"
                  >
                    <option value="">Select Sex/Gender</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Job / Occupation
                  </label>
                  <input
                    type="text"
                    list="dowith-job-suggestions"
                    value={job}
                    onChange={(e) => setJob(e.target.value)}
                    placeholder="e.g. Student, Engineer"
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                  <datalist id="dowith-job-suggestions">
                    <option value="Student" />
                    <option value="Software Engineer / IT" />
                    <option value="Teacher / Professor" />
                    <option value="Business Owner / Entrepreneur" />
                    <option value="Doctor / Healthcare" />
                    <option value="Government Employee" />
                    <option value="Private Job / Salaried" />
                    <option value="Homemaker" />
                    <option value="Freelancer / Creator" />
                    <option value="Other" />
                  </datalist>
                </div>
              </div>

              {/* Row 2: Location, City, State, PIN Code */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Location / Landmark
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Area / Landmark"
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    placeholder="PIN Code"
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Row 3: Full Delivery Address */}
              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Delivery Address
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House/Plot No., Street, Area"
                    className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={saveToHistory}
                onChange={(e) => setSaveToHistory(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <div className="text-[11px]">
                <span className="font-bold text-slate-900 dark:text-white block">
                  Remember this account on my device
                </span>
                <span className="text-slate-500 dark:text-slate-400 text-[10px]">
                  Keeps your account &amp; profile details synced between Website &amp; Mobile App
                </span>
              </div>
            </label>

            <button
              type="submit"
              disabled={isSubmitting || isGooglePopupLoading || isFacebookPopupLoading}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-700 hover:to-blue-800 text-white font-black text-xs sm:text-sm shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-50"
            >
              {authMode === 'signin' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>
                {isSubmitting
                  ? authMode === 'signin'
                    ? 'Verifying Credentials...'
                    : 'Creating Account...'
                  : authMode === 'signin'
                  ? 'Sign In & Enter Store'
                  : 'Create Account & Enter Store'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>By continuing, you agree to DoWith&apos;s privacy terms.</span>
              <button
                type="button"
                onClick={() => setIsPrivacyPolicyOpen(true)}
                className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Privacy Policy 🔏</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
