import React, { useState, useEffect, useRef } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { useCall } from '../context/CallContext';
import { DobDatePicker } from './DobDatePicker';
import {
  X,
  Bot,
  User,
  MessageSquare,
  Send,
  Sparkles,
  LogIn,
  LogOut,
  Mail,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  RefreshCw,
  ShoppingBag,
  ExternalLink,
  Phone,
  PhoneCall,
  Radio,
  Clock,
  RotateCcw,
  AlertTriangle,
  FileText,
  ChevronRight,
  ClipboardList,
  Check,
  Heart,
  Trash2,
  ShoppingCart,
  Bell,
  MapPin,
  Globe,
  Search
} from 'lucide-react';

import { LoginProviderType, LoginHistoryShortcut } from '../types/shopping';

export const AppSettingModal: React.FC = () => {
  const {
    isAppSettingOpen,
    setIsAppSettingOpen,
    currentCustomerUser,
    setCurrentCustomerUser,
    users,
    registerUser,
    syncConfig,
    products,
    appSettingTab,
    setAppSettingTab,
    complaints,
    fetchComplaints,
    submitProductComplaint,
    complaintTargetProduct,
    setComplaintTargetProduct,
    orders,
    loginHistoryShortcuts,
    loginCustomerWithSave,
    registerCustomerAccount,
    loginCustomerWithPassword,
    removeLoginShortcut,
    logoutCustomer,
    deleteCustomerAccount,
    setIsEntryLoginOpen,
    favourites,
    toggleFavourite,
    addToCart,
    setSelectedProduct,
    setIsUserNotificationCentreOpen,
    setUserNotificationTab,
    unreadNotificationCount,
    setIsAdminUnlockSetupPageOpen,
    setIsPinModalOpen,
    isAdminAuthenticated,
    setIsPrivacyPolicyOpen,
    updateUserFullProfile
  } = useShopping();

  const {
    wsConnected,
    onlineOwnerCount,
    callStatus,
    callNotice,
    clearCallNotice,
    startCallToOwner,
    isOwnerReceiverMode,
    setIsOwnerReceiverMode
  } = useCall();

  const [activeTab, setActiveTab] = useState<'ai_chat' | 'login' | 'talk_owner' | 'complaints'>(
    appSettingTab && appSettingTab !== 'saved_products' ? appSettingTab : 'login'
  );
  const [confirmDeleteMyAccount, setConfirmDeleteMyAccount] = useState(false);
  const [isDeletingMyAccount, setIsDeletingMyAccount] = useState(false);

  // Logged-in User Full Details Setup State
  const [isEditingFullProfile, setIsEditingFullProfile] = useState(false);
  const [isSavingFullProfile, setIsSavingFullProfile] = useState(false);
  const [isLocatingProfile, setIsLocatingProfile] = useState(false);
  const [profileSetupBanner, setProfileSetupBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [fullProfileForm, setFullProfileForm] = useState({
    name: '',
    email: '',
    dob: '',
    ageYears: '',
    gender: '',
    job: '',
    phone: '',
    alternatePhone: '',
    address: '',
    location: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'India'
  });

  useEffect(() => {
    if (currentCustomerUser) {
      setFullProfileForm({
        name: currentCustomerUser.name || '',
        email: currentCustomerUser.email || '',
        dob: currentCustomerUser.dob || '',
        ageYears: typeof currentCustomerUser.ageYears === 'number' ? String(currentCustomerUser.ageYears) : '',
        gender: currentCustomerUser.gender || '',
        job: currentCustomerUser.job || '',
        phone: currentCustomerUser.phone || '',
        alternatePhone: currentCustomerUser.alternatePhone || '',
        address: currentCustomerUser.address || '',
        location: currentCustomerUser.location || '',
        city: currentCustomerUser.city || '',
        state: currentCustomerUser.state || '',
        zipCode: currentCustomerUser.zipCode || '',
        country: currentCustomerUser.country || 'India'
      });
    }
  }, [currentCustomerUser]);

  const handleAutoDetectUserLocation = () => {
    if (!navigator.geolocation) {
      setProfileSetupBanner({ type: 'error', message: 'Geolocation is not supported in this browser.' });
      return;
    }
    setIsLocatingProfile(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        let detectedLocation = `GPS: ${lat}, ${lng}`;
        let detectedCity = fullProfileForm.city;
        let detectedState = fullProfileForm.state;
        let detectedPin = fullProfileForm.zipCode;
        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
          );
          if (geoRes.ok) {
            const geoData = await geoRes.json();
            if (geoData.display_name) {
              detectedLocation = `${geoData.display_name} (${lat}, ${lng})`;
            }
            if (geoData.address) {
              detectedCity = geoData.address.city || geoData.address.town || geoData.address.village || detectedCity;
              detectedState = geoData.address.state || detectedState;
              detectedPin = geoData.address.postcode || detectedPin;
            }
          }
        } catch {
          // fallback to GPS coordinates
        }
        setFullProfileForm((prev) => ({
          ...prev,
          location: detectedLocation,
          city: detectedCity,
          state: detectedState,
          zipCode: detectedPin
        }));
        setIsLocatingProfile(false);
        setProfileSetupBanner({ type: 'success', message: `📍 Live location detected: ${detectedLocation}` });
      },
      () => {
        setIsLocatingProfile(false);
        setProfileSetupBanner({
          type: 'error',
          message: 'Could not auto-detect GPS location. Please type your location / landmark manually.'
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveFullUserSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCustomerUser) return;
    setIsSavingFullProfile(true);
    setProfileSetupBanner(null);
    const parsedAge = fullProfileForm.ageYears.trim() !== '' && !Number.isNaN(Number(fullProfileForm.ageYears))
      ? Number(fullProfileForm.ageYears)
      : undefined;
    const res = await updateUserFullProfile({
      userId: currentCustomerUser.id,
      email: fullProfileForm.email.trim() || currentCustomerUser.email,
      name: fullProfileForm.name.trim() || currentCustomerUser.name,
      dob: fullProfileForm.dob.trim(),
      ageYears: parsedAge,
      gender: fullProfileForm.gender.trim(),
      job: fullProfileForm.job.trim(),
      phone: fullProfileForm.phone.trim(),
      alternatePhone: fullProfileForm.alternatePhone.trim(),
      address: fullProfileForm.address.trim(),
      location: fullProfileForm.location.trim(),
      city: fullProfileForm.city.trim(),
      state: fullProfileForm.state.trim(),
      zipCode: fullProfileForm.zipCode.trim(),
      country: fullProfileForm.country.trim() || 'India'
    });
    setIsSavingFullProfile(false);
    if (res.success) {
      setProfileSetupBanner({
        type: 'success',
        message: '✅ Your FULL user details (DOB, Age, Gender/Sex, Job, Email, Address, Phone & Location) are saved and synced to Admin USER FULL DATA!'
      });
      setIsEditingFullProfile(false);
    } else {
      setProfileSetupBanner({
        type: 'error',
        message: res.error || 'Failed to save full user profile details.'
      });
    }
  };

  useEffect(() => {
    if (appSettingTab && appSettingTab !== 'saved_products') {
      setActiveTab(appSettingTab);
    }
  }, [appSettingTab, isAppSettingOpen]);

  const handleTabSwitch = (tab: 'ai_chat' | 'login' | 'talk_owner' | 'complaints') => {
    setActiveTab(tab);
    setAppSettingTab(tab);
  };

  // ---------------------------------------------------------------------------
  // COMPLAINTS FOR THE PRODUCT STATE
  // ---------------------------------------------------------------------------
  const [complaintsSubTab, setComplaintsSubTab] = useState<'form' | 'history'>('form');
  const [complaintProductId, setComplaintProductId] = useState<string>('');
  const [complaintCustomProductName, setComplaintCustomProductName] = useState<string>('');
  const [complaintOrderNumber, setComplaintOrderNumber] = useState<string>('');
  const [complaintType, setComplaintType] = useState<string>('damaged_product');
  const [complaintTitle, setComplaintTitle] = useState<string>('');
  const [complaintDescription, setComplaintDescription] = useState<string>('');
  const [desiredResolution, setDesiredResolution] = useState<string>('replacement');
  const [complaintCustomerName, setComplaintCustomerName] = useState<string>('');
  const [complaintCustomerEmail, setComplaintCustomerEmail] = useState<string>('');
  const [complaintCustomerPhone, setComplaintCustomerPhone] = useState<string>('');
  const [isSubmittingComplaint, setIsSubmittingComplaint] = useState<boolean>(false);
  const [complaintFeedback, setComplaintFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    ticketNumber?: string;
  } | null>(null);

  // Auto-fill from selected target product or customer details
  useEffect(() => {
    if (complaintTargetProduct) {
      setComplaintProductId(complaintTargetProduct.id);
      setComplaintCustomProductName(complaintTargetProduct.name);
      setComplaintTitle(`Issue with ${complaintTargetProduct.name}`);
    } else if (products.length > 0 && !complaintProductId) {
      setComplaintProductId(products[0].id);
    }
  }, [complaintTargetProduct, products]);

  useEffect(() => {
    if (currentCustomerUser) {
      if (currentCustomerUser.name && !complaintCustomerName) {
        setComplaintCustomerName(currentCustomerUser.name);
      }
      if (currentCustomerUser.email && !complaintCustomerEmail) {
        setComplaintCustomerEmail(currentCustomerUser.email);
      }
    }
  }, [currentCustomerUser]);

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedProd = products.find((p) => p.id === complaintProductId);
    const finalProdName = selectedProd?.name || complaintCustomProductName.trim();

    if (!finalProdName) {
      setComplaintFeedback({ type: 'error', message: 'Please select a product or enter the product name.' });
      return;
    }
    if (!complaintCustomerEmail.trim()) {
      setComplaintFeedback({ type: 'error', message: 'Please provide a valid contact email address.' });
      return;
    }
    if (!complaintDescription.trim()) {
      setComplaintFeedback({ type: 'error', message: 'Please describe the problem or grievance in detail.' });
      return;
    }

    setIsSubmittingComplaint(true);
    setComplaintFeedback(null);

    const res = await submitProductComplaint({
      productId: selectedProd?.id || undefined,
      productName: finalProdName,
      productSku: selectedProd?.sku || selectedProd?.websiteSku || undefined,
      productImage: selectedProd?.image || undefined,
      orderNumber: complaintOrderNumber.trim() || undefined,
      complaintType,
      complaintTitle: complaintTitle.trim() || `Complaint: ${finalProdName}`,
      description: complaintDescription.trim(),
      desiredResolution,
      customerName: complaintCustomerName.trim() || (currentCustomerUser?.name || 'Valued Customer'),
      customerEmail: complaintCustomerEmail.trim().toLowerCase(),
      customerPhone: complaintCustomerPhone.trim() || undefined
    });

    setIsSubmittingComplaint(false);

    if (res.success && res.ticketNumber) {
      setComplaintFeedback({
        type: 'success',
        message: res.message || 'Product complaint registered successfully!',
        ticketNumber: res.ticketNumber
      });
      setComplaintTitle('');
      setComplaintDescription('');
      setComplaintOrderNumber('');
      fetchComplaints();
    } else {
      setComplaintFeedback({
        type: 'error',
        message: res.error || 'Failed to submit complaint. Please check fields and try again.'
      });
    }
  };

  // 10 MINUTES AI HELP RESET THE CHAT
  const CHAT_INACTIVITY_LIMIT_MS = 10 * 60 * 1000; // 10 minutes = 600,000 ms

  interface ChatThreadMessage {
    id: string;
    sender: 'user' | 'ai';
    text: string;
    time: string;
    showAdminFeesCard?: boolean;
    matchedProducts?: typeof products;
    groundingSources?: Array<{ title: string; uri: string }>;
    searchQueries?: string[];
    modelUsed?: string;
    googleSearchEnabled?: boolean;
    assistantRole?: string;
  }

  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [assistantRole, setAssistantRole] = useState<'shopping_concierge' | 'market_researcher' | 'order_support'>('shopping_concierge');
  const [aiMode, setAiMode] = useState<'smart_search' | 'fast' | 'complex' | 'deep_reasoning'>('smart_search');
  const [useGoogleSearch, setUseGoogleSearch] = useState<boolean>(true);

  const isPasswordOrAdminFeeQuery = (q: string): boolean => {
    const lower = q.toLowerCase();
    const hasPass =
      lower.includes('password') ||
      lower.includes('passward') ||
      lower.includes('passcode') ||
      lower.includes('pin') ||
      lower.includes('key') ||
      lower.includes('🔑') ||
      lower.includes('unlock') ||
      lower.includes('secret') ||
      lower.includes('code') ||
      lower.includes('access') ||
      lower.includes('fee') ||
      lower.includes('250');
    const hasTarget =
      lower.includes('admin') ||
      lower.includes('seller') ||
      lower.includes('setting') ||
      lower.includes('portal') ||
      lower.includes('dashboard') ||
      lower.includes('owner');
    if (hasPass && hasTarget) return true;
    if (
      lower.includes('admin password') ||
      lower.includes('seller password') ||
      lower.includes('admin pin') ||
      lower.includes('seller pin') ||
      lower.includes('setting password') ||
      lower.includes('what is the password') ||
      lower.includes('give me password')
    ) {
      return true;
    }
    return false;
  };

  const getInitialAiGreeting = (): ChatThreadMessage => {
    return {
      id: `welcome-${Date.now()}`,
      sender: 'ai',
      text: `Hello! I'm your upgraded DoWith Helper AI (powered by Gemini + Live Google Search Grounding). I'm connected to our live catalog of ${products.length} products synced with ${syncConfig?.websiteUrl || 'dowith.com.free'} and real-time Google Search data. Choose a specialist role or intelligence mode above, or ask me about products, market prices, returns, 3D product views, or Admin & Seller Setting access!`,
      time: 'Just now',
      googleSearchEnabled: true,
      modelUsed: 'gemini-4-hydrogen'
    };
  };

  const [messages, setMessages] = useState<ChatThreadMessage[]>(() => {
    try {
      const savedThread = localStorage.getItem('dowith_helper_ai_messages');
      const savedActive = localStorage.getItem('dowith_ai_chat_last_active');
      if (savedThread && savedActive) {
        const parsedTime = parseInt(savedActive, 10);
        if (!isNaN(parsedTime) && Date.now() - parsedTime < CHAT_INACTIVITY_LIMIT_MS) {
          const parsedMsgs = JSON.parse(savedThread);
          if (Array.isArray(parsedMsgs) && parsedMsgs.length > 0) {
            return parsedMsgs;
          }
        }
      }
    } catch {}
    return [
      {
        id: 'welcome',
        sender: 'ai',
        text: `Hello! I'm your DoWith Smart Helper. I'm connected to our live catalog synced with ${syncConfig?.websiteUrl || 'dowith.com.free'}. Ask me anything about products, prices, 3D product view, live shipping tracking, or Admin & Seller Setting access!`,
        time: 'Just now'
      }
    ];
  });
  const [inputMessage, setInputMessage] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem('dowith_helper_ai_messages', JSON.stringify(messages.slice(-24)));
    } catch {}
  }, [messages]);

  // Auto-reset state & timer tracking
  const [lastChatActiveTime, setLastChatActiveTime] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('dowith_ai_chat_last_active');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && Date.now() - parsed < 10 * 60 * 1000) {
          return parsed;
        }
      }
    } catch {}
    return Date.now();
  });

  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(600);
  const [autoResetNotice, setAutoResetNotice] = useState<string | null>(null);

  const resetAiChat = (isAuto: boolean = false) => {
    const nextGreeting = getInitialAiGreeting();
    setMessages([nextGreeting]);
    setInputMessage('');
    const now = Date.now();
    setLastChatActiveTime(now);
    setTimeRemainingSeconds(600);
    try {
      localStorage.setItem('dowith_ai_chat_last_active', String(now));
      localStorage.setItem('dowith_helper_ai_messages', JSON.stringify([nextGreeting]));
    } catch {}

    if (isAuto) {
      setAutoResetNotice('DoWith Smart Helper chat was automatically reset after 10 minutes of inactivity.');
      setTimeout(() => setAutoResetNotice(null), 6000);
    } else {
      setAutoResetNotice('Conversation history cleared. Ready for a fresh chat.');
      setTimeout(() => setAutoResetNotice(null), 3000);
    }
  };

  const touchChatActivity = () => {
    const now = Date.now();
    setLastChatActiveTime(now);
    setTimeRemainingSeconds(600);
    try {
      localStorage.setItem('dowith_ai_chat_last_active', String(now));
    } catch {}
  };

  // 10-minute inactivity timer check
  useEffect(() => {
    const checkTimer = () => {
      const elapsed = Date.now() - lastChatActiveTime;
      const remainingSec = Math.max(0, Math.ceil((CHAT_INACTIVITY_LIMIT_MS - elapsed) / 1000));
      setTimeRemainingSeconds(remainingSec);

      if (elapsed >= CHAT_INACTIVITY_LIMIT_MS) {
        if (messages.length > 1) {
          resetAiChat(true);
        } else {
          setLastChatActiveTime(Date.now());
          setTimeRemainingSeconds(600);
        }
      }
    };

    checkTimer();
    const timerInterval = setInterval(checkTimer, 1000);
    return () => clearInterval(timerInterval);
  }, [lastChatActiveTime, messages.length]);

  // Login State
  const [loginMode, setLoginMode] = useState<'signin' | 'signup'>('signin');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginName, setLoginName] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginDob, setLoginDob] = useState('');
  const [loginAge, setLoginAge] = useState('');
  const [loginGender, setLoginGender] = useState('');
  const [loginJob, setLoginJob] = useState('');
  const [loginCity, setLoginCity] = useState('');
  const [loginAddress, setLoginAddress] = useState('');
  const [loginFeedback, setLoginFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Talk to Owner Live Chat State
  const [ownerSenderName, setOwnerSenderName] = useState(currentCustomerUser?.name || '');
  const [ownerSenderEmail, setOwnerSenderEmail] = useState(currentCustomerUser?.email || '');
  const [ownerMessage, setOwnerMessage] = useState('');
  const [isSendingOwnerMsg, setIsSendingOwnerMsg] = useState(false);
  const [ownerFeedback, setOwnerFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [sentMessages, setSentMessages] = useState<Array<any>>([]);
  const ownerChatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (currentCustomerUser) {
      setOwnerSenderName(currentCustomerUser.name);
      setOwnerSenderEmail(currentCustomerUser.email);
    }
  }, [currentCustomerUser]);

  useEffect(() => {
    if (activeTab === 'ai_chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  // Load two-way chat thread with owner
  const fetchOwnerMessages = async () => {
    const cleanEmail = ownerSenderEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setSentMessages([]);
      return;
    }
    try {
      const res = await fetch(`/api/owner/messages?email=${encodeURIComponent(cleanEmail)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.messages)) {
          setSentMessages(data.messages);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isAppSettingOpen && activeTab === 'talk_owner') {
      fetchOwnerMessages();
      const poll = setInterval(() => {
        fetchOwnerMessages();
      }, 2500);
      return () => clearInterval(poll);
    }
  }, [isAppSettingOpen, activeTab, ownerSenderEmail]);

  useEffect(() => {
    if (isAppSettingOpen && activeTab === 'talk_owner') {
      ownerChatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [sentMessages.length, isAppSettingOpen, activeTab]);

  if (!isAppSettingOpen) return null;

  // Send Multi-Turn AI Message to Backend
  const handleSendAiMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isAiLoading) return;

    const historyForApi = messages.map((m) => ({
      sender: m.sender,
      text: m.text
    }));

    const userMsg: ChatThreadMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsAiLoading(true);
    touchChatActivity();

    const clientDetectedAdminFees = isPasswordOrAdminFeeQuery(text);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyForApi,
          assistantRole,
          mode: aiMode,
          useGoogleSearch
        })
      });

      const data = await res.json();
      const shouldOpenAdminFees = Boolean(data.openAdminFeesPage) || clientDetectedAdminFees;

      if (data.success && data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: 'ai',
            text: data.reply,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            showAdminFeesCard: shouldOpenAdminFees,
            matchedProducts: Array.isArray(data.matchedProducts) ? data.matchedProducts : undefined,
            groundingSources: Array.isArray(data.groundingSources) ? data.groundingSources : undefined,
            searchQueries: Array.isArray(data.searchQueries) ? data.searchQueries : undefined,
            modelUsed: data.modelUsed,
            googleSearchEnabled: Boolean(data.googleSearchEnabled),
            assistantRole: data.assistantRole || assistantRole
          }
        ]);
        if (shouldOpenAdminFees) {
          setIsAdminUnlockSetupPageOpen(true);
        }
      } else {
        throw new Error(data.error || 'Failed to get answer');
      }
    } catch {
      const fallbackText = clientDetectedAdminFees
        ? '🔑 The Admin & Seller Settings password/PIN is protected. To unlock full Admin & Seller Setup access, the official licensing fee is ₹250 Inc. (1-Year Full Setup). I have opened the Admin & Seller Fees Page (₹250 Inc.) for you right now!'
        : `I'm here to help with "${text}"! You can browse all ${products.length} products on our storefront, inspect items in 3D, or message the store owner at a.k.solanki746@gmail.com.`;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: fallbackText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          showAdminFeesCard: clientDetectedAdminFees
        }
      ]);
      if (clientDetectedAdminFees) {
        setIsAdminUnlockSetupPageOpen(true);
      }
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleCopyMessageText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 1800);
  };

  // Real Website & App Customer Sign-In / Create Account Handler
  const handleCustomerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginEmail.includes('@')) {
      setLoginFeedback({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    if (!loginPassword) {
      setLoginFeedback({ type: 'error', message: 'Please enter your account password.' });
      return;
    }

    const email = loginEmail.trim().toLowerCase();
    const parsedLoginAge =
      loginAge.trim() !== '' && !Number.isNaN(Number(loginAge.trim())) ? Number(loginAge.trim()) : undefined;
    const res =
      loginMode === 'signin'
        ? await loginCustomerWithPassword({
            email,
            password: loginPassword,
            name: loginName.trim() || undefined,
            dob: loginDob.trim() || undefined,
            ageYears: parsedLoginAge,
            gender: loginGender.trim() || undefined,
            job: loginJob.trim() || undefined,
            phone: loginPhone.trim() || undefined,
            city: loginCity.trim() || undefined,
            address: loginAddress.trim() || undefined,
            saveShortcut: true
          })
        : await registerCustomerAccount({
            name: loginName.trim(),
            email,
            password: loginPassword,
            dob: loginDob.trim() || undefined,
            ageYears: parsedLoginAge,
            gender: loginGender.trim() || undefined,
            job: loginJob.trim() || undefined,
            phone: loginPhone.trim(),
            city: loginCity.trim(),
            address: loginAddress.trim(),
            saveShortcut: true
          });

    if (res.success && res.user) {
      setLoginFeedback({
        type: 'success',
        message: `Welcome ${res.user.name}! Signed in to your Website & App account.`
      });
      setLoginEmail('');
      setLoginPassword('');
      setLoginName('');
      setLoginPhone('');
      setLoginDob('');
      setLoginAge('');
      setLoginGender('');
      setLoginJob('');
      setLoginCity('');
      setLoginAddress('');
      setTimeout(() => setLoginFeedback(null), 3500);
    } else {
      setLoginFeedback({ type: 'error', message: res.error || 'Authentication failed.' });
    }
  };

  const handleShortcutQuickLogin = async (shortcut: LoginHistoryShortcut) => {
    if (shortcut.provider === 'google') {
      const res = await loginCustomerWithSave({
        email: shortcut.email,
        name: shortcut.name,
        phone: shortcut.phone || '',
        city: shortcut.city || '',
        address: shortcut.address || '',
        zipCode: shortcut.zipCode || '',
        provider: 'google',
        saveShortcut: true
      });
      if (res.success && res.user) {
        setLoginFeedback({
          type: 'success',
          message: `Signed in as ${res.user.name} (Google).`
        });
        setTimeout(() => setLoginFeedback(null), 3500);
      } else {
        setLoginFeedback({ type: 'error', message: res.error || 'Failed to login with shortcut.' });
      }
      return;
    }

    setLoginMode('signin');
    setLoginEmail(shortcut.email);
    setLoginPassword('');
    setLoginFeedback({
      type: 'success',
      message: `Selected ${shortcut.email}. Enter your password below to sign in.`
    });
  };

  // Send Chat Message to Owner
  const handleSendToOwner = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!ownerSenderEmail.trim() || !ownerSenderEmail.includes('@')) {
      setOwnerFeedback({ type: 'error', message: 'Please enter your valid email address to chat with the owner.' });
      return;
    }
    if (!ownerMessage.trim()) {
      setOwnerFeedback({ type: 'error', message: 'Please type a chat message before sending.' });
      return;
    }

    setIsSendingOwnerMsg(true);
    setOwnerFeedback(null);

    try {
      const res = await fetch('/api/owner/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: ownerSenderName.trim() || ownerSenderEmail.split('@')[0] || 'Valued Shopper',
          senderEmail: ownerSenderEmail.trim().toLowerCase(),
          subject: 'Talk to Owner Live Chat',
          message: ownerMessage.trim()
        })
      });

      const data = await res.json();
      if (data.success) {
        setOwnerMessage('');
        await fetchOwnerMessages();
        setOwnerFeedback({
          type: 'success',
          message: 'Message sent! The Store Owner will see it and reply from the Admin Full Dashboard → Talk to Owner Messages page.'
        });
        setTimeout(() => setOwnerFeedback(null), 4000);
      } else {
        setOwnerFeedback({ type: 'error', message: data.error || 'Failed to deliver chat message.' });
      }
    } catch (err: any) {
      setOwnerFeedback({ type: 'error', message: err.message || 'Error contacting owner.' });
    } finally {
      setIsSendingOwnerMsg(false);
    }
  };

  const samplePrompts = [
    'Compare latest trending sneaker & gadget prices on Google Search with DoWith catalog',
    'Recommend top products in stock right now',
    'How do I generate a Return Ticket 🎟️ for a delivered order?',
    '🔑 What is the password of Admin & Seller Setting?'
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header: Standalone Talk to Owner modal when opened from Menu, OR App Setting header without Talk to Owner */}
        {activeTab === 'talk_owner' ? (
          <div className="bg-emerald-950 text-white px-5 py-4 flex items-center justify-between border-b border-emerald-800/70 shrink-0">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md shrink-0">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-base tracking-tight text-white">Talk to Owner</h3>
                  <span className="text-[11px] text-emerald-300 font-medium">
                    · Direct Live Chat
                  </span>
                </div>
                <p className="text-xs text-emerald-200/80 mt-0.5">
                  Send messages directly to the Store Owner and receive live replies here
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsAppSettingOpen(false)}
              className="p-2 rounded-xl hover:bg-emerald-900 text-emerald-200 hover:text-white transition cursor-pointer"
              aria-label="Close Talk to Owner"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <>
            {/* Decorated Premium App Setting Header (Order-Wise Directory) */}
            <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-950 text-white px-5 py-4 flex items-center justify-between border-b border-indigo-900/60 shrink-0">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-500 flex items-center justify-center text-white shadow-lg ring-2 ring-white/15 shrink-0">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-base tracking-tight text-white">App Setting</h3>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[10px] text-indigo-200 font-black uppercase tracking-wider">
                      Order-Wise Control Hub
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    01. Account Details · 02. DoWith Helper AI · 03. Product Complaints · 04. Notifications &amp; Privacy
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAppSettingOpen(false)}
                className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
                aria-label="Close App Setting"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Decorated Order-Wise (01 -> 02 -> 03 -> 04) Quick Action Cards Bar */}
            <div className="px-4 py-2.5 bg-gradient-to-r from-slate-100 via-indigo-50/50 to-slate-100 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] shrink-0">
              {/* 01. Account Details */}
              <button
                type="button"
                onClick={() => handleTabSwitch('login')}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border font-bold transition cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-black font-mono shrink-0 ${
                      activeTab === 'login'
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                    }`}
                  >
                    01
                  </span>
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{currentCustomerUser ? currentCustomerUser.name : 'Account'}</span>
                </span>
                <span className="text-[9.5px] font-mono opacity-85 ml-1 shrink-0">
                  {currentCustomerUser ? 'Active' : 'Login'}
                </span>
              </button>

              {/* 02. DoWith Helper AI */}
              <button
                type="button"
                onClick={() => handleTabSwitch('ai_chat')}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border font-bold transition cursor-pointer ${
                  activeTab === 'ai_chat'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-black font-mono shrink-0 ${
                      activeTab === 'ai_chat'
                        ? 'bg-white/20 text-white'
                        : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    02
                  </span>
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Helper AI</span>
                </span>
                <span className="text-[9.5px] font-mono opacity-85 ml-1 shrink-0">Gemini</span>
              </button>

              {/* 03. Product Complaints */}
              <button
                type="button"
                onClick={() => handleTabSwitch('complaints')}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border font-bold transition cursor-pointer ${
                  activeTab === 'complaints'
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                    : 'bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-black font-mono shrink-0 ${
                      activeTab === 'complaints'
                        ? 'bg-slate-950/15 text-slate-950'
                        : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    03
                  </span>
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Complaints</span>
                </span>
                <span className="text-[9.5px] font-mono opacity-85 ml-1 shrink-0">
                  {complaints.length}
                </span>
              </button>

              {/* 04. Notification Settings */}
              <button
                type="button"
                onClick={() => {
                  setIsAppSettingOpen(false);
                  setUserNotificationTab('settings');
                  setIsUserNotificationCentreOpen(true);
                }}
                className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 hover:border-rose-400 text-slate-700 dark:text-slate-200 font-bold transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[9.5px] font-black font-mono shrink-0">
                    04
                  </span>
                  <Bell className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span className="truncate">Alerts</span>
                </span>
                {unreadNotificationCount > 0 ? (
                  <span className="text-[9.5px] font-mono text-rose-600 dark:text-rose-400 font-black ml-1 shrink-0">
                    {unreadNotificationCount} new
                  </span>
                ) : (
                  <span className="text-[9.5px] font-mono opacity-70 ml-1 shrink-0">Open</span>
                )}
              </button>
            </div>

            {/* 3 Order-Wise Segmented Navigation Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold shrink-0">
              <button
                type="button"
                onClick={() => handleTabSwitch('login')}
                className={`py-2.5 px-3 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'login'
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-black shadow-xs border border-indigo-200 dark:border-indigo-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-mono text-[10px] font-black">
                  1
                </span>
                <User className="w-4 h-4 text-cyan-500 shrink-0" />
                <span>Account Details</span>
              </button>

              <button
                type="button"
                onClick={() => handleTabSwitch('ai_chat')}
                className={`py-2.5 px-3 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'ai_chat'
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-black shadow-xs border border-indigo-200 dark:border-indigo-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="px-1.5 py-0.2 rounded bg-blue-500/15 text-blue-600 dark:text-blue-300 font-mono text-[10px] font-black">
                  2
                </span>
                <Bot className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>DoWith Helper AI</span>
              </button>

              <button
                type="button"
                onClick={() => handleTabSwitch('complaints')}
                className={`py-2.5 px-3 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  activeTab === 'complaints'
                    ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 font-black shadow-xs border border-amber-200 dark:border-amber-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Lodge an official product complaint"
              >
                <span className="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300 font-mono text-[10px] font-black">
                  3
                </span>
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Complaints</span>
              </button>
            </div>
          </>
        )}

        {/* Tab 1: DOWITH HELPER AI (Multi-Turn Gemini Chat) */}
        {activeTab === 'ai_chat' && (
          <div className="flex-1 flex flex-col p-3.5 overflow-hidden min-h-[420px]">
            {/* Compact Single-Row Helper AI Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 text-[11px] mb-1.5 shrink-0">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 flex-wrap">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="font-bold text-slate-800 dark:text-slate-100">DoWith Gemini Helper AI</span>
                <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
                  <Globe className="w-2.5 h-2.5" />
                  <span>Google Search Grounded</span>
                </span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <Clock className="w-3 h-3 text-indigo-500 shrink-0" />
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {Math.floor(timeRemainingSeconds / 60)}m {String(timeRemainingSeconds % 60).padStart(2, '0')}s
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('complaints')}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-400/40 font-semibold text-[10px] transition cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <AlertTriangle className="w-3 h-3 text-amber-500" />
                  <span>File Complaint</span>
                </button>

                <button
                  type="button"
                  onClick={() => resetAiChat(false)}
                  className="flex items-center gap-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-white dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 transition cursor-pointer whitespace-nowrap"
                  title="Clear conversation history"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Gemini Chatbot Role Persona, Model Tier & Google Search Grounding Controls */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 mb-2 rounded-xl bg-indigo-50/70 dark:bg-slate-800/70 border border-indigo-200/70 dark:border-slate-700 text-[10px] shrink-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-slate-600 dark:text-slate-300">Role:</span>
                <select
                  value={assistantRole}
                  onChange={(e) => setAssistantRole(e.target.value as any)}
                  className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="shopping_concierge">🛍️ Shopping Concierge</option>
                  <option value="market_researcher">🌐 Market &amp; Web Analyst</option>
                  <option value="order_support">🎟️ Orders, Returns &amp; Policy</option>
                </select>

                <span className="font-bold text-slate-600 dark:text-slate-300 ml-1">Engine:</span>
                <select
                  value={aiMode}
                  onChange={(e) => {
                    const nextMode = e.target.value as 'smart_search' | 'fast' | 'complex' | 'deep_reasoning';
                    setAiMode(nextMode);
                    if (nextMode === 'smart_search') {
                      setUseGoogleSearch(true);
                    }
                  }}
                  className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold text-indigo-700 dark:text-indigo-300 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="smart_search">⚡ Smart + Google Search (Hydrogen)</option>
                  <option value="fast">🚀 Fast Instant (Flash-Lite)</option>
                  <option value="complex">🧠 Complex Interactive (Neon)</option>
                  <option value="deep_reasoning">🔬 Deep Reasoning (Carbon)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setUseGoogleSearch((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg font-extrabold flex items-center gap-1 border transition cursor-pointer ${
                  useGoogleSearch
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                }`}
                title="Toggle live Google Search grounding data"
              >
                <Search className="w-3 h-3" />
                <span>Google Search: {useGoogleSearch ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            {/* Inactivity Reset Notification Banner */}
            {autoResetNotice && (
              <div className="mb-2 p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-semibold flex items-center justify-between gap-2 animate-in fade-in duration-200 shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{autoResetNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoResetNotice(null)}
                  className="p-1 text-amber-600 hover:text-amber-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Scrollable Multi-Turn Chat Thread */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.sender === 'ai' && (
                    <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  <div className="max-w-[86%] space-y-2">
                    <div
                      className={`rounded-2xl p-3 leading-relaxed whitespace-pre-wrap ${
                        m.sender === 'user'
                          ? 'bg-indigo-600 text-white rounded-br-xs shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 rounded-bl-xs border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div>{m.text}</div>

                      {/* Google Search Grounding Sources & Queries */}
                      {m.sender === 'ai' &&
                        ((m.groundingSources && m.groundingSources.length > 0) ||
                          (m.searchQueries && m.searchQueries.length > 0)) && (
                          <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400">
                              <Globe className="w-3 h-3 shrink-0" />
                              <span>Google Search Grounding Data</span>
                            </div>

                            {m.searchQueries && m.searchQueries.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {m.searchQueries.map((q, qIdx) => (
                                  <span
                                    key={qIdx}
                                    className="px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[9px] font-medium flex items-center gap-1"
                                  >
                                    <Search className="w-2.5 h-2.5 text-slate-500" />
                                    <span>{q}</span>
                                  </span>
                                ))}
                              </div>
                            )}

                            {m.groundingSources && m.groundingSources.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {m.groundingSources.map((src, sIdx) => (
                                  <a
                                    key={sIdx}
                                    href={src.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 transition max-w-full truncate"
                                  >
                                    <ExternalLink className="w-2.5 h-2.5 shrink-0 text-emerald-600" />
                                    <span className="truncate max-w-[180px]">{src.title}</span>
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                      <div
                        className={`flex items-center justify-between gap-2 text-[9px] mt-1.5 pt-1 ${
                          m.sender === 'user' ? 'text-indigo-200' : 'text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{m.time}</span>
                          {m.sender === 'ai' && m.modelUsed && (
                            <span className="px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300 font-mono text-[8px]">
                              {m.modelUsed}
                            </span>
                          )}
                          {m.sender === 'ai' && m.googleSearchEnabled && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold text-[8px]">
                              Google Search
                            </span>
                          )}
                        </div>
                        {m.sender === 'ai' && (
                          <button
                            type="button"
                            onClick={() => handleCopyMessageText(m.id, m.text)}
                            className="hover:text-indigo-500 transition cursor-pointer flex items-center gap-1"
                            title="Copy response"
                          >
                            {copiedMsgId === m.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span className="text-emerald-500">Copied</span>
                              </>
                            ) : (
                              <span>Copy</span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Interactive Admin & Seller Setup Fees Page (₹250 Inc.) Card inside AI Turn */}
                    {m.sender === 'ai' && m.showAdminFeesCard && (
                      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border-2 border-amber-400/70 shadow-lg space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                            🔑 Admin &amp; Seller Access Key
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-black">
                            💎 ₹250 Inc. (1-Year Full Setup)
                          </span>
                        </div>
                        <div className="font-black text-xs text-white leading-snug">
                          Unlock Admin &amp; Seller Setting Full Setup — ₹250 Inc. Fees Page
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          To receive the official Admin &amp; Seller Setting password/PIN, open the ₹250 Inc. Admin Fees Page below to contact the owner (<span className="font-mono text-amber-300">a.k.solanki746@gmail.com</span>) or enter your 6-digit PIN.
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAdminUnlockSetupPageOpen(true);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-[11px] uppercase tracking-wider shadow-md transition cursor-pointer"
                          >
                            🔑 Open Admin Fees Page (₹250 Inc.)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsAppSettingOpen(false);
                              setIsPinModalOpen(true);
                            }}
                            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-[11px] transition cursor-pointer"
                          >
                            Have PIN? Unlock Now
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Interactive Matched Store Products inside AI Turn */}
                    {m.sender === 'ai' && m.matchedProducts && m.matchedProducts.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                        {m.matchedProducts.map((prod) => (
                          <div
                            key={prod.id}
                            className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2.5 shadow-2xs"
                          >
                            <div
                              onClick={() => {
                                setSelectedProduct(prod);
                                setIsAppSettingOpen(false);
                              }}
                              className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                            >
                              <img
                                src={prod.image}
                                alt={prod.name}
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 rounded-lg object-cover bg-slate-100 border border-slate-200 dark:border-slate-700 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-[11px] text-slate-900 dark:text-white truncate">
                                  {prod.name}
                                </div>
                                <div className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                                  ${prod.price.toFixed(2)}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                addToCart(prod, 1, 'mobile_app');
                                setAddedProductId(prod.id);
                                setTimeout(() => setAddedProductId(null), 1500);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[10px] shrink-0 transition cursor-pointer whitespace-nowrap"
                            >
                              {addedProductId === prod.id ? 'Added ✓' : '+ Cart'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isAiLoading && (
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs pl-2 py-1">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    DoWith Smart Helper is composing a reply...
                  </span>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Suggested Conversation Starters */}
            <div className="pt-2.5 pb-1.5 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {samplePrompts.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSendAiMessage(prompt)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-[11px] text-slate-700 dark:text-slate-300 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 whitespace-nowrap transition cursor-pointer shrink-0"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Multi-Turn Message Composer */}
            <div className="pt-1.5 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => {
                  setInputMessage(e.target.value);
                  touchChatActivity();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendAiMessage();
                }}
                placeholder="Ask anything about products, prices, orders, or Admin & Seller password..."
                className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => handleSendAiMessage()}
                disabled={!inputMessage.trim() || isAiLoading}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl font-semibold text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: LOGIN */}
        {activeTab === 'login' && (
          <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-slate-200 flex-1">
            {loginFeedback && (
              <div
                className={`p-3.5 rounded-xl border font-medium flex items-center gap-2 ${
                  loginFeedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                }`}
              >
                {loginFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{loginFeedback.message}</span>
              </div>
            )}

            {/* STEP 01 HEADER */}
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white font-mono text-[10px] font-black uppercase">
                  Order 01
                </span>
                <span className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                  Active Account Profile &amp; Delivery Details
                </span>
              </div>
              <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                {currentCustomerUser ? 'Verified Profile ✓' : 'Guest Session'}
              </span>
            </div>

            {currentCustomerUser ? (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-slate-850 dark:to-slate-900 border border-indigo-200 dark:border-slate-700 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-sm shrink-0">
                      {(currentCustomerUser.name || currentCustomerUser.email).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Your Account Details
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {currentCustomerUser.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          {currentCustomerUser.status.toUpperCase()}
                        </span>
                        {currentCustomerUser.loginProvider && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 text-[10px] font-black uppercase">
                            {currentCustomerUser.loginProvider}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Account ID: {currentCustomerUser.id}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAppSettingOpen(false);
                        setIsEntryLoginOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      Switch Account
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        logoutCustomer();
                        setLoginFeedback({ type: 'success', message: 'You have logged out.' });
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteMyAccount(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Account</span>
                    </button>
                  </div>
                </div>

                {/* Detailed Account Information Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-indigo-200/70 dark:border-slate-700/80">
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                      <User className="w-3 h-3 text-indigo-500" />
                      <span>Account Name &amp; ID</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {currentCustomerUser.name} <span className="text-[10px] font-mono text-slate-500">({currentCustomerUser.id})</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-rose-500" />
                      <span>DOB, Age, Gender/Sex &amp; Job</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {currentCustomerUser.dob
                        ? `${currentCustomerUser.dob}${typeof currentCustomerUser.ageYears === 'number' ? ` (${currentCustomerUser.ageYears} yrs)` : ''}`
                        : typeof currentCustomerUser.ageYears === 'number'
                        ? `${currentCustomerUser.ageYears} yrs`
                        : 'DOB not set'}
                      {currentCustomerUser.gender ? ` • ${currentCustomerUser.gender}` : ''}
                      {currentCustomerUser.job ? ` • 💼 ${currentCustomerUser.job}` : ''}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                      <Mail className="w-3 h-3 text-indigo-500" />
                      <span>Email Address</span>
                    </div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 break-all">
                      {currentCustomerUser.email}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-emerald-500" />
                      <span>Phone &amp; Alternate Phone</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {currentCustomerUser.phone || 'Not added yet'}
                      {currentCustomerUser.alternatePhone ? ` / ${currentCustomerUser.alternatePhone}` : ''}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-blue-500" />
                      <span>City, State &amp; PIN Code</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                      {[
                        currentCustomerUser.city,
                        currentCustomerUser.state,
                        currentCustomerUser.zipCode ? `PIN: ${currentCustomerUser.zipCode}` : '',
                        currentCustomerUser.country
                      ]
                        .filter(Boolean)
                        .join(' • ') || 'Not added yet'}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80">
                    <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                      <Globe className="w-3 h-3 text-cyan-500" />
                      <span>Live Location / Area Landmark</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5 break-words">
                      {currentCustomerUser.location || currentCustomerUser.city || 'Location not added yet'}
                    </div>
                  </div>

                  <div className="sm:col-span-2 p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Full Delivery Address</div>
                      <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                        {currentCustomerUser.address || 'No saved delivery address yet'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingFullProfile((prev) => !prev);
                          setProfileSetupBanner(null);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition cursor-pointer flex items-center gap-1.5"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>{isEditingFullProfile ? 'Close Full Setup' : 'Full Setup of My Details ✅'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {profileSetupBanner && (
                  <div
                    className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      profileSetupBanner.type === 'success'
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700'
                        : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700'
                    }`}
                  >
                    {profileSetupBanner.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    )}
                    <span>{profileSetupBanner.message}</span>
                  </div>
                )}

                {/* FULL SETUP OF LOGGED-IN USER DETAILS FORM */}
                {isEditingFullProfile && (
                  <form
                    onSubmit={handleSaveFullUserSetup}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 border-indigo-400 dark:border-indigo-600 shadow-lg space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <h4 className="font-black text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 uppercase tracking-wide">
                          Full Setup of Logged-In User Details (Synced to Admin USER FULL DATA)
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Complete or update your DOB, Account Name, Email, Phone, Full Address, and Live Location.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAutoDetectUserLocation}
                        disabled={isLocatingProfile}
                        className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{isLocatingProfile ? 'Detecting GPS...' : '📍 Detect Live Location'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Account Holder Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={fullProfileForm.name}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, name: e.target.value }))}
                          placeholder="Full Name"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Date of Birth (DOB) *
                        </label>
                        <DobDatePicker
                          value={fullProfileForm.dob}
                          onChange={(nextDob) => {
                            let calcAge = fullProfileForm.ageYears;
                            if (nextDob) {
                              const bDate = new Date(nextDob);
                              if (!isNaN(bDate.getTime())) {
                                const diffY = Math.floor((Date.now() - bDate.getTime()) / (365.25 * 24 * 3600 * 1000));
                                if (diffY >= 0 && diffY < 130) calcAge = String(diffY);
                              }
                            }
                            setFullProfileForm((p) => ({ ...p, dob: nextDob, ageYears: calcAge }));
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Age (Years)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={125}
                            value={fullProfileForm.ageYears}
                            onChange={(e) => setFullProfileForm((p) => ({ ...p, ageYears: e.target.value }))}
                            placeholder="Age"
                            className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                            Gender / Sex
                          </label>
                          <select
                            value={fullProfileForm.gender}
                            onChange={(e) => setFullProfileForm((p) => ({ ...p, gender: e.target.value }))}
                            className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                          >
                            <option value="">Select</option>
                            <option value="Female">Female</option>
                            <option value="Male">Male</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={fullProfileForm.email}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, email: e.target.value }))}
                          placeholder="user@example.com"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-mono font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Job / Occupation
                        </label>
                        <input
                          type="text"
                          value={fullProfileForm.job}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, job: e.target.value }))}
                          placeholder="e.g. Student, Engineer, Business Owner"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Primary Phone Number *
                        </label>
                        <input
                          type="tel"
                          value={fullProfileForm.phone}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, phone: e.target.value }))}
                          placeholder="+91 98765 43210"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Alternate Phone Number
                        </label>
                        <input
                          type="tel"
                          value={fullProfileForm.alternatePhone}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, alternatePhone: e.target.value }))}
                          placeholder="Optional alternate phone"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Full Delivery Street Address (House No., Building, Street) *
                        </label>
                        <input
                          type="text"
                          value={fullProfileForm.address}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, address: e.target.value }))}
                          placeholder="House/Flat No., Building Name, Street, Sector/Colony"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Location / Area Landmark / GPS Coordinates *
                        </label>
                        <input
                          type="text"
                          value={fullProfileForm.location}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, location: e.target.value }))}
                          placeholder="e.g., Near Metro Station, Connaught Place, New Delhi or GPS coordinates"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          City / Town *
                        </label>
                        <input
                          type="text"
                          value={fullProfileForm.city}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, city: e.target.value }))}
                          placeholder="City"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          State / Province *
                        </label>
                        <input
                          type="text"
                          value={fullProfileForm.state}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, state: e.target.value }))}
                          placeholder="State"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          PIN Code / ZIP Code *
                        </label>
                        <input
                          type="text"
                          value={fullProfileForm.zipCode}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, zipCode: e.target.value }))}
                          placeholder="6-digit PIN Code"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                          Country
                        </label>
                        <input
                          type="text"
                          value={fullProfileForm.country}
                          onChange={(e) => setFullProfileForm((p) => ({ ...p, country: e.target.value }))}
                          placeholder="India"
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingFullProfile(false)}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingFullProfile}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        <span>{isSavingFullProfile ? 'Saving Full Details...' : 'Save Full User Details ✅'}</span>
                      </button>
                    </div>
                  </form>
                )}

                {/* DELETION OF YOUR ACCOUNT SECTION */}
                <div className="p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-800/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Trash2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-black text-xs sm:text-sm text-rose-900 dark:text-rose-200 uppercase tracking-wide">
                          Deletion of Your Account
                        </h4>
                        <p className="text-[11px] text-rose-700 dark:text-rose-300/90 leading-relaxed">
                          Permanently delete the account you created (<span className="font-mono font-bold">{currentCustomerUser.email}</span>) and return directly to the Login / Create New Account page.
                        </p>
                      </div>
                    </div>

                    {!confirmDeleteMyAccount && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMyAccount(true)}
                        className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete Your Account</span>
                      </button>
                    )}
                  </div>

                  {confirmDeleteMyAccount && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border-2 border-rose-500 space-y-3 animate-in fade-in duration-150">
                      <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 font-bold">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <span>
                          Confirm Permanent Account Deletion: Are you sure you want to delete your account &ldquo;{currentCustomerUser.name}&rdquo; ({currentCustomerUser.email})? This will remove your saved account and return you to the new Login page.
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={isDeletingMyAccount}
                          onClick={() => setConfirmDeleteMyAccount(false)}
                          className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isDeletingMyAccount}
                          onClick={async () => {
                            setIsDeletingMyAccount(true);
                            const res = await deleteCustomerAccount();
                            setIsDeletingMyAccount(false);
                            setConfirmDeleteMyAccount(false);
                            if (!res.success) {
                              setLoginFeedback({
                                type: 'error',
                                message: res.error || 'Could not delete account. Please try again.'
                              });
                            }
                          }}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>
                            {isDeletingMyAccount
                              ? 'Deleting Account...'
                              : 'Confirm Delete My Account & Return to Login Page'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">No Account Signed In</div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Sign in below or open the Login Portal to view your full account details here in App Setting.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAppSettingOpen(false);
                    setIsEntryLoginOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
                >
                  Sign In / Create Account
                </button>
              </div>
            )}

            {/* STEP 02: SAVED 1-TAP HISTORY LOGIN SHORTCUTS */}
            {loginHistoryShortcuts.length > 0 && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-blue-600 text-white font-mono text-[10px] font-black uppercase">
                      Order 02
                    </span>
                    <span className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                      Saved History Login Shortcuts (1-Tap Sign In)
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-black">
                    {loginHistoryShortcuts.length} Saved
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {loginHistoryShortcuts.map((sc) => {
                    const isActive = currentCustomerUser?.email.toLowerCase() === sc.email.toLowerCase();
                    return (
                      <div
                        key={sc.id || sc.email}
                        onClick={() => handleShortcutQuickLogin(sc)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition ${
                          isActive
                            ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                            : 'bg-white dark:bg-slate-900 hover:border-indigo-400 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                              {sc.name}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[9px] font-black uppercase">
                              {sc.provider}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono truncate">{sc.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeLoginShortcut(sc.email);
                          }}
                          className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 text-slate-400 hover:text-rose-600 transition cursor-pointer shrink-0"
                          title="Remove Shortcut"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <form onSubmit={handleCustomerLogin} className="space-y-3.5">
              <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-600 text-white font-mono text-[10px] font-black uppercase">
                      Order 03
                    </span>
                    <LogIn className="w-4 h-4 text-indigo-600" />
                    <span>Website &amp; App Account Login</span>
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Sign in with Email &amp; Password or use the full login portal with Google Sign-In.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAppSettingOpen(false);
                    setIsEntryLoginOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer transition"
                >
                  Open Login Portal
                </button>
              </div>

              {/* Sign In / Create Account Mode Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLoginMode('signin')}
                  className={`py-2 px-3 rounded-xl border font-bold text-xs transition cursor-pointer ${
                    loginMode === 'signin'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setLoginMode('signup')}
                  className={`py-2 px-3 rounded-xl border font-bold text-xs transition cursor-pointer ${
                    loginMode === 'signup'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={loginMode === 'signup' ? 6 : 1}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder={loginMode === 'signup' ? 'Min 6 characters' : 'Enter password'}
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              {/* DOB, Age, Gender / Sex, Job / Occupation on Login Tab */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Date of Birth (DOB)
                  </label>
                  <DobDatePicker
                    value={loginDob}
                    onChange={(nextDob) => {
                      setLoginDob(nextDob);
                      if (nextDob) {
                        const bDate = new Date(nextDob);
                        if (!isNaN(bDate.getTime())) {
                          const diffY = Math.floor((Date.now() - bDate.getTime()) / (365.25 * 24 * 3600 * 1000));
                          if (diffY >= 0 && diffY < 130) setLoginAge(String(diffY));
                        }
                      }
                    }}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Age (Years)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={125}
                    value={loginAge}
                    onChange={(e) => setLoginAge(e.target.value)}
                    placeholder="e.g. 24"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Gender / Sex
                  </label>
                  <select
                    value={loginGender}
                    onChange={(e) => setLoginGender(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs cursor-pointer"
                  >
                    <option value="">Select Sex/Gender</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Job / Occupation
                  </label>
                  <input
                    type="text"
                    value={loginJob}
                    onChange={(e) => setLoginJob(e.target.value)}
                    placeholder="e.g. Student, Engineer"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                  />
                </div>
              </div>

              {loginMode === 'signup' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={loginName}
                        onChange={(e) => setLoginName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={loginPhone}
                        onChange={(e) => setLoginPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        value={loginCity}
                        onChange={(e) => setLoginCity(e.target.value)}
                        placeholder="City"
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Delivery Address
                      </label>
                      <input
                        type="text"
                        value={loginAddress}
                        onChange={(e) => setLoginAddress(e.target.value)}
                        placeholder="Street / Area"
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 text-xs"
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {loginMode === 'signin'
                    ? 'Sign In to Web & App Account'
                    : 'Create Web & App Account'}
                </span>
              </button>
            </form>

            {/* ORDER 04: QUICK STORE PREFERENCES & SECURITY DIRECTORY */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-indigo-50/40 dark:from-slate-800/70 dark:to-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white font-mono text-[10px] font-black uppercase">
                    Order 04
                  </span>
                  <span className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                    Store Services, Alerts &amp; Privacy Directory
                  </span>
                </div>
                <span className="text-[10px] font-bold text-slate-500">Quick Access</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('ai_chat')}
                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-left transition cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Bot className="w-4 h-4 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 dark:text-white truncate">DoWith Helper AI</div>
                      <div className="text-[10px] text-slate-500 truncate">Gemini + Search</div>
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => handleTabSwitch('complaints')}
                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-left transition cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Product Complaints</div>
                      <div className="text-[10px] text-slate-500 truncate">{complaints.length} Registered</div>
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsAppSettingOpen(false);
                    setIsPrivacyPolicyOpen(true);
                  }}
                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-left transition cursor-pointer flex items-center justify-between"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-slate-900 dark:text-white truncate">Privacy Policy</div>
                      <div className="text-[10px] text-slate-500 truncate">Terms &amp; Security</div>
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: TALK TO OWNER (LIVE TWO-WAY CHAT SYSTEM) */}
        {activeTab === 'talk_owner' && (
          <div className="flex-1 flex flex-col overflow-hidden text-xs text-slate-700 dark:text-slate-200">
            {/* Top Owner Banner + Identity Strip */}
            <div className="p-4 pb-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0 bg-slate-50/70 dark:bg-slate-900/70">
              <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-950 to-slate-900 text-white border border-emerald-800/60 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shrink-0">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">Talk to Owner — Live Chat</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                          Direct Owner Desk
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-300 font-mono">
                        a.k.solanki746@gmail.com • Two-Way Chat with Store Owner
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fetchOwnerMessages()}
                      className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-200 transition cursor-pointer"
                      title="Refresh Chat"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabSwitch('complaints')}
                      className="px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10.5px] transition cursor-pointer flex items-center gap-1"
                    >
                      <AlertTriangle className="w-3 h-3" />
                      <span>Product Issue</span>
                    </button>
                  </div>
                </div>

                {/* Real Device-to-Device Live Voice Call + Direct Phone Call Strip */}
                <div className="pt-2.5 border-t border-emerald-800/60 space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          onlineOwnerCount > 0
                            ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                            : 'bg-slate-800/90 text-slate-300 border-slate-700'
                        }`}
                      >
                        <Radio className={`w-3 h-3 ${onlineOwnerCount > 0 ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`} />
                        <span>
                          {onlineOwnerCount > 0
                            ? `Owner Device Online (${onlineOwnerCount}) — Live Call Ready`
                            : wsConnected
                            ? 'Owner Device Offline in App — Use Direct Phone'
                            : 'Connecting Live Call Line...'}
                        </span>
                      </span>
                    </div>

                    {isAdminAuthenticated && (
                      <button
                        type="button"
                        onClick={() => setIsOwnerReceiverMode(!isOwnerReceiverMode)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                          isOwnerReceiverMode
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                            : 'bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        {isOwnerReceiverMode ? 'Owner Receiver: ON (Attending Calls)' : 'Owner Receiver: OFF'}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="text-emerald-100 font-semibold">Owner Number:</span>
                      <span className="font-mono font-bold text-white tracking-wide">+91-9084012072</span>
                    </div>

                    <div className="flex items-center flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={callStatus !== 'idle'}
                        onClick={() => startCallToOwner(ownerSenderName, ownerSenderEmail)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-[11px] transition shadow-sm cursor-pointer disabled:opacity-50"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>
                          {callStatus !== 'idle' ? 'Call Active...' : 'Call Owner Device 🤙🏻'}
                        </span>
                      </button>

                      <a
                        href="tel:+919084012072"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-emerald-400/40 font-bold text-[11px] transition"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-300" />
                        <span>Dial +91-9084012072</span>
                      </a>
                    </div>
                  </div>

                  {callNotice && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-100 text-[11px]">
                      <span>{callNotice}</span>
                      <button
                        type="button"
                        onClick={clearCallNotice}
                        className="px-2 py-0.5 rounded bg-black/30 hover:bg-black/50 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Customer Identity Fields (auto-filled when signed in) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={ownerSenderName}
                    onChange={(e) => setOwnerSenderName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                    Your Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={ownerSenderEmail}
                    onChange={(e) => setOwnerSenderEmail(e.target.value)}
                    placeholder="your-email@example.com"
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-emerald-500 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Scrollable Live Chat Conversation */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-100/60 dark:bg-slate-950/60 min-h-[220px] max-h-[340px]">
              {!ownerSenderEmail.trim() || !ownerSenderEmail.includes('@') ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4 text-slate-400 space-y-2">
                  <MessageSquare className="w-10 h-10 stroke-1 text-emerald-500/60" />
                  <p className="font-bold text-xs text-slate-600 dark:text-slate-300">
                    Enter your email above to start chatting with the Store Owner
                  </p>
                  <p className="text-[11px] max-w-xs">
                    Your messages go directly to the Owner&apos;s Admin Full Dashboard (Talk to Owner Messages page) and replies appear right here!
                  </p>
                </div>
              ) : sentMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4 text-slate-400 space-y-2">
                  <MessageSquare className="w-10 h-10 stroke-1 text-emerald-500/70" />
                  <p className="font-bold text-xs text-slate-700 dark:text-slate-200">
                    Start a Live Chat with the Store Owner
                  </p>
                  <p className="text-[11px] max-w-xs">
                    Ask anything about products, bulk orders, custom requests, or store help. The owner will reply back directly in this chat!
                  </p>
                </div>
              ) : (
                sentMessages.map((m) => {
                  const isOwner = m.senderType === 'owner';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isOwner ? 'items-start' : 'items-end'} space-y-1`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 px-1">
                        <span className={`font-bold ${isOwner ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                          {isOwner ? '👑 Store Owner' : (m.senderName || 'You')}
                        </span>
                        <span>•</span>
                        <span>
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 shadow-xs text-xs leading-relaxed whitespace-pre-wrap ${
                          isOwner
                            ? 'rounded-tl-xs bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-slate-800 dark:text-slate-100'
                            : 'rounded-tr-xs bg-emerald-600 text-white'
                        }`}
                      >
                        <p>{m.message}</p>
                        {!isOwner && (
                          <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-emerald-100/90">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            <span>{m.status === 'replied' ? 'Replied by Owner' : 'Sent to Owner'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={ownerChatBottomRef} />
            </div>

            {/* Feedback Banner */}
            {ownerFeedback && (
              <div
                className={`mx-4 mt-2 p-2.5 rounded-xl border text-[11px] font-medium flex items-center gap-2 shrink-0 ${
                  ownerFeedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                }`}
              >
                {ownerFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                )}
                <span>{ownerFeedback.message}</span>
              </div>
            )}

            {/* Bottom Chat Input Form */}
            <form
              onSubmit={handleSendToOwner}
              className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-end gap-2 shrink-0"
            >
              <textarea
                rows={2}
                value={ownerMessage}
                onChange={(e) => setOwnerMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendToOwner();
                  }
                }}
                placeholder="Type your chat message to Store Owner... (Press Enter to send)"
                className="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none focus:border-emerald-500 text-xs resize-none"
              />
              <button
                type="submit"
                disabled={isSendingOwnerMsg || !ownerMessage.trim()}
                className="px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-4 h-4" />
                <span>{isSendingOwnerMsg ? 'Sending...' : 'Send'}</span>
              </button>
            </form>
          </div>
        )}

        {/* Tab 4: COMPLAINTS FOR THE PRODUCT */}
        {activeTab === 'complaints' && (
          <div className="flex-1 flex flex-col p-4 sm:p-5 overflow-y-auto max-h-[68vh] space-y-4">
            
            {/* Header Desk Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-amber-500/10 border border-amber-300 dark:border-amber-700/60 flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500 text-white shadow-md shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
                    <span>Complaints for the Product</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 text-[10px] font-bold">
                      Direct Store Quality Desk
                    </span>
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                    Received damaged, defective, counterfeit, or wrong items? Submit an official product complaint below. Each ticket receives an official tracking number and direct owner review within 24–48 hours.
                  </p>
                </div>
              </div>
            </div>

            {/* Sub-navigation tabs: File Complaint / Track Complaints */}
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <button
                type="button"
                onClick={() => setComplaintsSubTab('form')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  complaintsSubTab === 'form'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>File Product Complaint</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setComplaintsSubTab('history');
                  fetchComplaints();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  complaintsSubTab === 'history'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Track My Complaints</span>
                {complaints.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-900 text-white text-[10px] font-mono">
                    {complaints.length}
                  </span>
                )}
              </button>
            </div>

            {/* Sub-view 1: File Product Complaint Form */}
            {complaintsSubTab === 'form' && (
              <form onSubmit={handleSubmitComplaint} className="space-y-4">
                
                {/* Feedback Toast */}
                {complaintFeedback && (
                  <div
                    className={`p-3.5 rounded-2xl text-xs flex items-start gap-2.5 animate-in fade-in duration-200 ${
                      complaintFeedback.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border border-rose-300 dark:border-rose-800'
                    }`}
                  >
                    {complaintFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="font-bold">{complaintFeedback.message}</p>
                      {complaintFeedback.ticketNumber && (
                        <div className="flex items-center gap-2 pt-1 font-mono text-[11px]">
                          <span className="bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded text-emerald-800 dark:text-emerald-200 font-bold">
                            Ticket: {complaintFeedback.ticketNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => setComplaintsSubTab('history')}
                            className="text-emerald-700 dark:text-emerald-300 underline font-semibold cursor-pointer"
                          >
                            View in Track Complaints &rarr;
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 1. Select Product for Complaint */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-tight">
                    1. Select Product with Issue *
                  </label>
                  {products.length > 0 ? (
                    <div className="space-y-2">
                      <select
                        value={complaintProductId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setComplaintProductId(id);
                          const prod = products.find((p) => p.id === id);
                          if (prod) {
                            setComplaintCustomProductName(prod.name);
                            setComplaintTitle(`Issue with ${prod.name}`);
                          }
                        }}
                        className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-400 text-slate-900 dark:text-white"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} {p.sku ? `(SKU: ${p.sku})` : ''} — ${p.price.toFixed(2)}
                          </option>
                        ))}
                        <option value="custom">Other Product (Enter Name Below)</option>
                      </select>

                      {/* Selected product preview pill */}
                      {complaintProductId && complaintProductId !== 'custom' && (() => {
                        const currentP = products.find((p) => p.id === complaintProductId);
                        if (!currentP) return null;
                        return (
                          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
                            <img
                              src={currentP.image}
                              alt={currentP.name}
                              className="w-10 h-10 object-cover rounded-lg bg-white border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-slate-900 dark:text-white truncate">{currentP.name}</div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                SKU: {currentP.sku || currentP.websiteSku || currentP.id} • ${currentP.price.toFixed(2)}
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 text-[10px] font-bold shrink-0">
                              Target Item
                            </span>
                          </div>
                        );
                      })()}

                      {complaintProductId === 'custom' && (
                        <input
                          type="text"
                          required
                          value={complaintCustomProductName}
                          onChange={(e) => setComplaintCustomProductName(e.target.value)}
                          placeholder="Type exact product name or description..."
                          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      required
                      value={complaintCustomProductName}
                      onChange={(e) => setComplaintCustomProductName(e.target.value)}
                      placeholder="Type product name or SKU..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-400"
                    />
                  )}
                </div>

                {/* 2. Nature of Complaint / Issue Type & Order Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Nature of Grievance / Defect *
                    </label>
                    <select
                      value={complaintType}
                      onChange={(e) => setComplaintType(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-400 text-slate-900 dark:text-white"
                    >
                      <option value="damaged_product">Damaged / Broken upon Arrival 📦💔</option>
                      <option value="defective_item">Defective / Malfunctioning Item ⚡⚠️</option>
                      <option value="wrong_item">Wrong Item Received 🔄</option>
                      <option value="missing_parts">Missing Parts or Accessories 🧩</option>
                      <option value="quality_issue">Quality / Material Dissatisfaction 🔍</option>
                      <option value="counterfeit_fake">Suspected Counterfeit / Fake Item 🛑</option>
                      <option value="delayed_delivery">Severe Delivery Delay / Courier Issue 🚚</option>
                      <option value="other">Other Grievance / General Issue 📝</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Associated Order # (Optional)
                    </label>
                    {orders.length > 0 ? (
                      <select
                        value={complaintOrderNumber}
                        onChange={(e) => setComplaintOrderNumber(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-400 text-slate-900 dark:text-white"
                      >
                        <option value="">-- Select Order or Type Below --</option>
                        {orders.map((o) => (
                          <option key={o.id} value={o.orderNumber}>
                            #{o.orderNumber} (${o.total.toFixed(2)}) - {new Date(o.createdAt || Date.now()).toLocaleDateString()}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={complaintOrderNumber}
                        onChange={(e) => setComplaintOrderNumber(e.target.value)}
                        placeholder="e.g. DW-882910"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    )}
                  </div>
                </div>

                {/* 3. Complaint Title */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Complaint Summary / Headline *
                  </label>
                  <input
                    type="text"
                    required
                    value={complaintTitle}
                    onChange={(e) => setComplaintTitle(e.target.value)}
                    placeholder="e.g. Cracked casing on unboxing, item does not power on"
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-400 text-slate-900 dark:text-white"
                  />
                </div>

                {/* 4. Detailed Description */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Detailed Complaint Description &amp; Defect Details *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={complaintDescription}
                    onChange={(e) => setComplaintDescription(e.target.value)}
                    placeholder="Please explain the issue thoroughly: when did you receive it, how is it damaged/defective, serial number, packaging condition, etc."
                    className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-400 text-slate-900 dark:text-white"
                  />
                </div>

                {/* 5. Desired Resolution */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    What resolution are you requesting? *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {[
                      { id: 'replacement', label: 'Free Replacement 🔄', desc: 'New unit shipped' },
                      { id: 'refund', label: 'Full Refund 💰', desc: '100% money back' },
                      { id: 'store_credit', label: 'Store Credit 🎁', desc: 'Instant credit' },
                      { id: 'repair', label: 'Repair / Service 🛠️', desc: 'Fix defective part' }
                    ].map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => setDesiredResolution(res.id)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer active:scale-95 ${
                          desiredResolution === res.id
                            ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 font-bold ring-1 ring-amber-400'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{res.label}</div>
                        <div className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5">{res.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 6. Customer Contact Details */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-700/80 space-y-2.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                    Your Contact &amp; Notification Details
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">Your Name</label>
                      <input
                        type="text"
                        value={complaintCustomerName}
                        onChange={(e) => setComplaintCustomerName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs outline-none text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">Contact Email *</label>
                      <input
                        type="email"
                        required
                        value={complaintCustomerEmail}
                        onChange={(e) => setComplaintCustomerEmail(e.target.value)}
                        placeholder="you@email.com"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs outline-none text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 mb-0.5">Phone Number (Optional)</label>
                      <input
                        type="tel"
                        value={complaintCustomerPhone}
                        onChange={(e) => setComplaintCustomerPhone(e.target.value)}
                        placeholder="+91 9876543210"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs outline-none text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Action Button */}
                <button
                  type="submit"
                  disabled={isSubmittingComplaint}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-rose-600 hover:from-amber-600 hover:to-rose-700 active:scale-98 disabled:opacity-50 text-white font-black text-xs shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>
                    {isSubmittingComplaint
                      ? 'Registering Official Complaint...'
                      : 'Submit Complaint for the Product (Generate Ticket 📋)'}
                  </span>
                </button>
              </form>
            )}

            {/* Sub-view 2: Track Complaints History */}
            {complaintsSubTab === 'history' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Your Registered Product Complaints ({complaints.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => fetchComplaints()}
                    className="text-xs text-amber-600 hover:text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh</span>
                  </button>
                </div>

                {complaints.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-slate-850 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                      <ClipboardList className="w-6 h-6" />
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                        No Complaints Filed Yet
                      </h5>
                      <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                        If you ever experience defective, damaged, or incorrect products, lodge a complaint here for immediate owner resolution.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setComplaintsSubTab('form')}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                    >
                      File New Product Complaint
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {complaints.map((c) => (
                      <div
                        key={c.id}
                        className="p-3.5 bg-white dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-lg border border-amber-200 dark:border-amber-800">
                              #{c.ticketNumber}
                            </span>
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {c.productName}
                            </span>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              c.status === 'resolved'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                                : c.status === 'rejected'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                                : c.status === 'in_progress'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                            }`}
                          >
                            {c.status.replace('_', ' ')}
                          </span>
                        </div>

                        <div className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                          {c.complaintTitle}
                        </div>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                          {c.description}
                        </p>

                        <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-2 gap-2">
                          <div className="flex items-center gap-2">
                            <span>Requested: <strong className="text-slate-800 dark:text-slate-200 capitalize">{c.desiredResolution}</strong></span>
                            {c.orderNumber && <span>• Order: <strong className="font-mono">#{c.orderNumber}</strong></span>}
                          </div>
                          <span className="font-mono">{new Date(c.createdAt).toLocaleString()}</span>
                        </div>

                        {c.resolutionNotes && (
                          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-[11px]">
                            <strong className="text-emerald-900 dark:text-emerald-300 block mb-0.5">
                              Store Quality Team Resolution:
                            </strong>
                            <p className="text-emerald-800 dark:text-emerald-200">{c.resolutionNotes}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        )}

        {/* Footer */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50 dark:bg-slate-900 flex items-center justify-between flex-wrap gap-2">
          <span className="text-[11px] text-slate-500">
            Storefront synchronized with <strong>{syncConfig?.websiteUrl || 'dowith.com.free'}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPrivacyPolicyOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Privacy Policy 🔏</span>
            </button>
            <button
              onClick={() => setIsAppSettingOpen(false)}
              className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
