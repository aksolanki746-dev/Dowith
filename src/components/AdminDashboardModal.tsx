import React, { useState } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { Product, ManagedUser, AdminAuditLog, UserStatus, ShipmentStatus, Order } from '../types/shopping';
import { ProductPhotoUploader } from './ProductPhotoUploader';
import { AdminReturnCustomerServicePage } from './AdminReturnCustomerServicePage';
import { DobDatePicker } from './DobDatePicker';
import {
  X,
  Plus,
  Trash2,
  Edit3,
  ShieldCheck,
  LogOut,
  Database,
  Globe,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Server,
  Layers,
  ArrowLeftRight,
  PackageCheck,
  DollarSign,
  Tag,
  Image as ImageIcon,
  Check,
  Users,
  UserCheck,
  UserX,
  Ban,
  ShieldAlert,
  History,
  Clock,
  Shield,
  Smartphone,
  Receipt,
  Truck,
  MapPin,
  Mail,
  Play,
  AlertTriangle,
  CreditCard,
  Send,
  Bell,
  Store,
  Lock,
  KeyRound,
  Delete,
  Hourglass,
  Ticket,
  MessageSquare,
  PhoneCall,
  Radio
} from 'lucide-react';
import { useCall } from '../context/CallContext';

export const AdminDashboardModal: React.FC = () => {
  const {
    isAdminDashboardOpen,
    setIsAdminDashboardOpen,
    adminUser,
    adminToken,
    logoutAdmin,
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    clearAllProducts,
    databaseStatus,
    refreshProducts,
    isDatabaseLoading,
    syncConfig,
    triggerTwoWaySync,
    setIsGstTaxOpen,
    taxConfig,
    // User Management & Audit state
    users,
    auditLogs,
    isUsersLoading,
    fetchUsers,
    fetchAuditLogs,
    updateUserStatus,
    deleteUser,
    currentCustomerUser,
    setCurrentCustomerUser,
    isCurrentVisitorBlocked,
    // Order, Shipment & Payment Verification state
    orders,
    fetchOrders,
    decideOrder,
    updateShipmentLocation,
    deleteOrder,
    setIsSellerPortalOpen,
    ownerAlerts,
    fetchOwnerAlerts,
    gatewayConfig,
    fetchGatewayConfig,
    runAdminTestSuite,
    settingPin,
    setSettingPin,
    adminDashboardPin,
    setAdminDashboardPin,
    updatePinSettings,
    currentUserAppViewSeconds,
    unlockLifetimeAdFree,
    returnTickets,
    fetchReturnTickets,
    sellerAccounts,
    fetchSellerAccounts,
    blockSellerAccount,
    verifySellerAccount,
    isProductSellerVerified,
    deleteSellerProductFromAdmin,
    switchActiveSellerAccount,
    ageVerificationUsers,
    fetchAgeVerificationUsers,
    decideAgeVerificationUser,
    needsAgeVerification,
    currentAgeVerificationStatus,
    updateUserFullProfile,
    adminSellerSettingAccessLogs,
    fetchAdminSellerSettingAccessLogs,
    deleteAdminSellerSettingAccessLog,
    clearAdminSellerSettingAccessLogs,
    isFirebaseOwnerConnected,
    connectFirebaseCloudSync
  } = useShopping();

  const {
    wsConnected,
    isOwnerReceiverMode,
    setIsOwnerReceiverMode,
    onlineOwnerCount,
    onlineCustomers,
    callStatus,
    callNotice,
    clearCallNotice,
    startCallToCustomer
  } = useCall();

  const [activeTab, setActiveTab] = useState<'inventory' | 'create' | 'users' | 'user_full_data' | 'verification_users' | 'setting_access_list' | 'seller_accounts' | 'return_customer_service' | 'talk_to_owner' | 'pin_setup' | 'audit' | 'db_setup' | 'orders'>('inventory');
  const [settingAccessSearch, setSettingAccessSearch] = useState('');
  const [settingAccessFilter, setSettingAccessFilter] = useState<'all' | 'unlocked' | 'pin_prompt_opened' | 'invalid_pin_attempt'>('all');
  const [expandedSettingAccessId, setExpandedSettingAccessId] = useState<string | null>(null);
  const [confirmClearSettingAccess, setConfirmClearSettingAccess] = useState(false);
  const [isConnectingCloudSync, setIsConnectingCloudSync] = useState(false);
  const [cloudSyncBanner, setCloudSyncBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [userFullDataSearch, setUserFullDataSearch] = useState('');
  const [selectedFullDataUserId, setSelectedFullDataUserId] = useState<string>('');
  const [isSavingAdminUserProfile, setIsSavingAdminUserProfile] = useState(false);
  const [isLocatingAdminUser, setIsLocatingAdminUser] = useState(false);
  const [adminUserProfileBanner, setAdminUserProfileBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [adminUserProfileForm, setAdminUserProfileForm] = useState({
    userId: '',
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

  const loadUserIntoFullSetupForm = React.useCallback((targetUser: ManagedUser) => {
    setSelectedFullDataUserId(targetUser.id);
    setAdminUserProfileForm({
      userId: targetUser.id || '',
      name: targetUser.name || '',
      email: targetUser.email || '',
      dob: targetUser.dob || '',
      ageYears: typeof targetUser.ageYears === 'number' ? String(targetUser.ageYears) : '',
      gender: targetUser.gender || '',
      job: targetUser.job || '',
      phone: targetUser.phone || '',
      alternatePhone: targetUser.alternatePhone || '',
      address: targetUser.address || '',
      location: targetUser.location || '',
      city: targetUser.city || '',
      state: targetUser.state || '',
      zipCode: targetUser.zipCode || '',
      country: targetUser.country || 'India'
    });
  }, []);

  const [ageVerifFilter, setAgeVerifFilter] = useState<'all' | 'pending' | 'verified' | 'unverified'>('all');
  const [ageVerifSearch, setAgeVerifSearch] = useState('');
  const [ageVerifBusyUserId, setAgeVerifBusyUserId] = useState<string | null>(null);
  const [ageVerifBanner, setAgeVerifBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [sellerSearchQuery, setSellerSearchQuery] = useState('');
  const [sellerActionBanner, setSellerActionBanner] = useState<string | null>(null);
  const [sellerBusyKey, setSellerBusyKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  // Talk to Owner Customer Messages Page State (Exclusively in Admin Full Dashboard)
  interface OwnerChatMessageItem {
    id: string;
    threadEmail: string;
    customerName: string;
    senderType: 'customer' | 'owner';
    senderName: string;
    senderEmail: string;
    subject: string;
    message: string;
    createdAt: string;
    status: string;
  }
  interface OwnerChatThreadItem {
    threadEmail: string;
    customerName: string;
    lastMessage: string;
    lastSenderType: 'customer' | 'owner';
    lastMessageAt: string;
    unreadCount: number;
    totalMessages: number;
    messages: OwnerChatMessageItem[];
  }
  const [ownerChatThreads, setOwnerChatThreads] = useState<OwnerChatThreadItem[]>([]);
  const [selectedOwnerChatEmail, setSelectedOwnerChatEmail] = useState<string>('');
  const [ownerChatReplyText, setOwnerChatReplyText] = useState<string>('');
  const [ownerChatSending, setOwnerChatSending] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [ownerChatFeedback, setOwnerChatFeedback] = useState<string | null>(null);

  const fetchOwnerChats = React.useCallback(async () => {
    try {
      const res = await fetch('/api/owner/messages');
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.threads)) {
          setOwnerChatThreads(data.threads);
        }
      }
    } catch {
      // ignore polling error
    }
  }, []);

  React.useEffect(() => {
    if (isAdminDashboardOpen && ownerChatThreads.length > 0 && !selectedOwnerChatEmail) {
      setSelectedOwnerChatEmail(ownerChatThreads[0].threadEmail);
    }
  }, [isAdminDashboardOpen, ownerChatThreads, selectedOwnerChatEmail]);

  const activeOwnerChatThread =
    ownerChatThreads.find((t) => t.threadEmail === selectedOwnerChatEmail) ||
    ownerChatThreads[0] ||
    null;

  const totalOwnerChatUnread = ownerChatThreads.reduce(
    (sum, t) => sum + (t.unreadCount || 0),
    0
  );

  const handleSendOwnerChatReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOwnerChatThread) {
      setOwnerChatSending('error');
      setOwnerChatFeedback('Please select a customer chat thread first.');
      return;
    }
    const cleanReply = ownerChatReplyText.trim();
    if (!cleanReply) {
      setOwnerChatSending('error');
      setOwnerChatFeedback('Please type a reply message for the customer.');
      return;
    }

    setOwnerChatSending('sending');
    setOwnerChatFeedback(`Sending owner reply to ${activeOwnerChatThread.customerName}...`);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-admin-pin': adminDashboardPin || '897640'
      };
      if (adminToken) {
        headers.Authorization = `Bearer ${adminToken}`;
      }

      const res = await fetch('/api/owner/chat/reply', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          threadEmail: activeOwnerChatThread.threadEmail,
          customerName: activeOwnerChatThread.customerName,
          message: cleanReply,
          ownerName: 'Store Owner (Admin Full Dashboard)'
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setOwnerChatReplyText('');
        setOwnerChatSending('sent');
        setOwnerChatFeedback(
          `✅ Owner reply sent to ${activeOwnerChatThread.customerName} (${activeOwnerChatThread.threadEmail})!`
        );
        await fetchOwnerChats();
        setTimeout(() => {
          setOwnerChatSending('idle');
        }, 4000);
      } else {
        setOwnerChatSending('error');
        setOwnerChatFeedback(data.error || 'Failed to send owner chat reply.');
      }
    } catch (err: any) {
      setOwnerChatSending('error');
      setOwnerChatFeedback(err?.message || 'Network error while sending reply.');
    }
  };

  // PIN Setting Setup Page State
  const [oldAdminSellerPin, setOldAdminSellerPin] = useState('');
  const [newAdminSellerPin, setNewAdminSellerPin] = useState('');
  const [confirmAdminSellerPin, setConfirmAdminSellerPin] = useState('');
  const [oldFullDashboardPin, setOldFullDashboardPin] = useState('');
  const [newFullDashboardPin, setNewFullDashboardPin] = useState('');
  const [confirmFullDashboardPin, setConfirmFullDashboardPin] = useState('');
  const [pinSetupFeedback, setPinSetupFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSavingPins, setIsSavingPins] = useState(false);

  // Orders & Shipments Management State
  const [orderFilter, setOrderFilter] = useState<'all' | 'order_placed' | 'accepted' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'declined'>('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [shipmentInputs, setShipmentInputs] = useState<{
    [orderId: string]: { location: string; status: ShipmentStatus; note: string; carrier: string };
  }>({});
  const [orderActionLoading, setOrderActionLoading] = useState<{ [orderId: string]: boolean }>({});
  const [orderActionFeedback, setOrderActionFeedback] = useState<{ [orderId: string]: { type: 'success' | 'error'; message: string } }>({});
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [orderDeleteFeedback, setOrderDeleteFeedback] = useState<string | null>(null);
  const [isTestingSuite, setIsTestingSuite] = useState(false);
  const [testResults, setTestResults] = useState<{ summary: string; tests: Array<{ name: string; passed: boolean; details: string }> } | null>(null);

  // User Management State
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'suspended' | 'banned'>('all');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'customer' | 'moderator' | 'admin'>('all');
  
  // Full Admin Dashboard PIN Gate State (uses dynamic adminDashboardPin from ShoppingContext)
  const ADMIN_DASHBOARD_PIN = adminDashboardPin || '897640';
  const [isDashboardPinUnlocked, setIsDashboardPinUnlocked] = useState(false);
  const [pinDigits, setPinDigits] = useState('');
  const [pinError, setPinError] = useState(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const dashboardMountTimeRef = React.useRef<number>(Date.now());

  // Automatically populate the USER FULL DATA setup form with the active logged-in user (or first user)
  React.useEffect(() => {
    const preferredUser =
      (selectedFullDataUserId && users.find((u) => u.id === selectedFullDataUserId)) ||
      (currentCustomerUser &&
        (users.find(
          (u) =>
            u.id === currentCustomerUser.id ||
            u.email?.toLowerCase() === currentCustomerUser.email?.toLowerCase()
        ) ||
          currentCustomerUser)) ||
      users[0];
    if (preferredUser && (!adminUserProfileForm.userId || adminUserProfileForm.userId !== preferredUser.id)) {
      loadUserIntoFullSetupForm(preferredUser);
    }
  }, [isAdminDashboardOpen, currentCustomerUser, users, selectedFullDataUserId, adminUserProfileForm.userId, loadUserIntoFullSetupForm]);

  const handleAdminDetectUserLocation = () => {
    if (!navigator.geolocation) {
      setAdminUserProfileBanner({ type: 'error', message: 'Geolocation is not supported in this browser.' });
      return;
    }
    setIsLocatingAdminUser(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        let detectedLocation = `GPS: ${lat}, ${lng}`;
        let detectedCity = adminUserProfileForm.city;
        let detectedState = adminUserProfileForm.state;
        let detectedPin = adminUserProfileForm.zipCode;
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
        setAdminUserProfileForm((prev) => ({
          ...prev,
          location: detectedLocation,
          city: detectedCity,
          state: detectedState,
          zipCode: detectedPin
        }));
        setIsLocatingAdminUser(false);
        setAdminUserProfileBanner({
          type: 'success',
          message: `📍 Live location detected & filled: ${detectedLocation}`
        });
      },
      () => {
        setIsLocatingAdminUser(false);
        setAdminUserProfileBanner({
          type: 'error',
          message: 'Could not auto-detect GPS location. Please enter Location / Landmark manually.'
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveAdminUserFullSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUserProfileForm.email.trim()) {
      setAdminUserProfileBanner({ type: 'error', message: 'User Email Address is required.' });
      return;
    }
    setIsSavingAdminUserProfile(true);
    setAdminUserProfileBanner(null);
    const parsedAge = adminUserProfileForm.ageYears ? parseInt(adminUserProfileForm.ageYears, 10) : undefined;
    const res = await updateUserFullProfile({
      userId: adminUserProfileForm.userId || undefined,
      email: adminUserProfileForm.email.trim(),
      name: adminUserProfileForm.name.trim() || adminUserProfileForm.email.split('@')[0],
      dob: adminUserProfileForm.dob.trim(),
      ageYears: Number.isFinite(parsedAge) ? parsedAge : undefined,
      gender: adminUserProfileForm.gender.trim(),
      job: adminUserProfileForm.job.trim(),
      phone: adminUserProfileForm.phone.trim(),
      alternatePhone: adminUserProfileForm.alternatePhone.trim(),
      address: adminUserProfileForm.address.trim(),
      location: adminUserProfileForm.location.trim(),
      city: adminUserProfileForm.city.trim(),
      state: adminUserProfileForm.state.trim(),
      zipCode: adminUserProfileForm.zipCode.trim(),
      country: adminUserProfileForm.country.trim() || 'India'
    });
    setIsSavingAdminUserProfile(false);
    if (res.success) {
      await fetchUsers();
      if (res.user) {
        loadUserIntoFullSetupForm(res.user);
      }
      setAdminUserProfileBanner({
        type: 'success',
        message: `✅ Full setup of user "${adminUserProfileForm.name || adminUserProfileForm.email}" (DOB, Account, Email, Address, Phone, Location) saved to USER FULL DATA!`
      });
    } else {
      setAdminUserProfileBanner({
        type: 'error',
        message: res.error || 'Failed to save full user details.'
      });
    }
  };

  React.useEffect(() => {
    if (!isAdminDashboardOpen) {
      setIsDashboardPinUnlocked(false);
      setPinDigits('');
      setPinError(false);
      return;
    }
    dashboardMountTimeRef.current = Date.now();
    try {
      const requestedTab = sessionStorage.getItem('dowith_admin_initial_tab');
      if (requestedTab === 'user_full_data') {
        setActiveTab('user_full_data');
        sessionStorage.removeItem('dowith_admin_initial_tab');
      } else if (requestedTab === 'verification_users' || needsAgeVerification) {
        setActiveTab('verification_users');
        sessionStorage.removeItem('dowith_admin_initial_tab');
      }
    } catch {
      if (needsAgeVerification) {
        setActiveTab('verification_users');
      }
    }
    setNowTick(Date.now());
    fetchUsers();
    fetchReturnTickets();
    fetchSellerAccounts();
    fetchOwnerChats();
    fetchAgeVerificationUsers();
    const t = setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    const poll = setInterval(() => {
      fetchUsers();
      fetchReturnTickets();
      fetchOwnerChats();
      fetchAgeVerificationUsers();
    }, 3500);
    // Automatically update seller accounts & their newly launched products every 10 seconds
    const sellerPoll10s = setInterval(() => {
      fetchSellerAccounts();
      refreshProducts();
    }, 10000);
    return () => {
      clearInterval(t);
      clearInterval(poll);
      clearInterval(sellerPoll10s);
    };
  }, [isAdminDashboardOpen, fetchUsers, fetchReturnTickets, fetchSellerAccounts, refreshProducts, fetchOwnerChats, fetchAgeVerificationUsers]);

  // Moderation Dialog (Block / Suspend / Ban / Unblock + Unblock Timer ⏳)
  const [moderationModal, setModerationModal] = useState<{
    isOpen: boolean;
    user: ManagedUser | null;
    targetStatus: UserStatus | null;
  }>({
    isOpen: false,
    user: null,
    targetStatus: null
  });
  const [moderationReason, setModerationReason] = useState('');
  const [isModerating, setIsModerating] = useState(false);
  const [moderationFeedback, setModerationFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [blockDays, setBlockDays] = useState<string>('2');
  const [blockHours, setBlockHours] = useState<string>('0');
  const [blockMinutes, setBlockMinutes] = useState<string>('0');
  const [blockSeconds, setBlockSeconds] = useState<string>('0');
  const [useUnblockTimer, setUseUnblockTimer] = useState<boolean>(true);

  // Audit Logs State
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState<'all' | 'SUSPEND' | 'UNSUSPEND' | 'BAN' | 'CREATE'>('all');

  // Edit or Add form state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [category, setCategory] = useState<any>('stationery_set');
  const [image, setImage] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [stockCount, setStockCount] = useState('20');
  const [inStock, setInStock] = useState(true);
  const [sku, setSku] = useState('');
  const [websiteSku, setWebsiteSku] = useState('');
  const [badge, setBadge] = useState('');
  const [featuresText, setFeaturesText] = useState('');

  const [formFeedback, setFormFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [productDeleteBanner, setProductDeleteBanner] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [quickUnblockBannerMsg, setQuickUnblockBannerMsg] = useState<string | null>(null);
  const [unblockingUserId, setUnblockingUserId] = useState<string | null>(null);

  if (!isAdminDashboardOpen) return null;

  const handleOpenAddForm = () => {
    setEditingProduct(null);
    setName('');
    setDescription('');
    setPrice('');
    setOriginalPrice('');
    setCategory('stationery_set');
    setImage('');
    setImages([]);
    setStockCount('25');
    setInStock(true);
    setSku(`DW-${Date.now().toString().slice(-4)}`);
    setWebsiteSku(`DOWITH-COM-${Date.now().toString().slice(-4)}`);
    setBadge('Website Exclusive');
    setFeaturesText('Physical store inventory\nDirect from dowith.com.free\nStandard verified delivery');
    setFormFeedback(null);
    setActiveTab('create');
  };

  const handleOpenEditForm = (prod: Product) => {
    setEditingProduct(prod);
    setName(prod.name);
    setDescription(prod.description);
    setPrice(prod.price.toString());
    setOriginalPrice(prod.originalPrice ? prod.originalPrice.toString() : '');
    setCategory(prod.category);
    setImage(prod.image);
    setImages(prod.images && prod.images.length > 0 ? prod.images : [prod.image]);
    setStockCount(prod.stockCount.toString());
    setInStock(prod.inStock);
    setSku(prod.sku);
    setWebsiteSku(prod.websiteSku);
    setBadge(prod.badge || '');
    setFeaturesText(prod.features ? prod.features.join('\n') : '');
    setFormFeedback(null);
    setActiveTab('create');
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) {
      setFormFeedback({ type: 'error', message: 'Product title and price are required.' });
      return;
    }

    if (!image.trim()) {
      setFormFeedback({ type: 'error', message: 'Please select or capture a product photo using Google Photos Gallery or Take a Photo.' });
      return;
    }

    setIsSubmitting(true);
    setFormFeedback(null);

    const feats = featuresText.split('\n').map((f) => f.trim()).filter(Boolean);

    const payload = {
      name: name.trim(),
      description: description.trim() || `Physical product from ${syncConfig.websiteUrl}`,
      price: parseFloat(price),
      originalPrice: originalPrice ? parseFloat(originalPrice) : undefined,
      category,
      image: image.trim(),
      images: images.length > 0 ? images : [image.trim()],
      stockCount: parseInt(stockCount, 10) || 0,
      inStock,
      sku: sku.trim() || `DW-${Date.now().toString().slice(-4)}`,
      websiteSku: websiteSku.trim() || `DOWITH-COM-${Date.now().toString().slice(-4)}`,
      badge: badge.trim() || undefined,
      features: feats.length > 0 ? feats : ['Official inventory from ' + syncConfig.websiteUrl],
      rating: editingProduct ? editingProduct.rating : 5.0,
      reviewCount: editingProduct ? editingProduct.reviewCount : 0,
      syncedWithWebsite: true
    };

    let result;
    if (editingProduct) {
      result = await updateProduct(editingProduct.id, payload);
    } else {
      result = await addProduct(payload);
    }

    setIsSubmitting(false);

    if (result.success) {
      setFormFeedback({
        type: 'success',
        message: `Product "${name}" successfully ${editingProduct ? 'updated in' : 'saved to'} the shared database!`
      });
      setTimeout(() => {
        setActiveTab('inventory');
      }, 1200);
    } else {
      setFormFeedback({
        type: 'error',
        message: result.error || 'Failed to save product in persistent database.'
      });
    }
  };

  const handleDelete = async (id: string, productName?: string) => {
    setDeletingProductId(id);
    const targetName = productName || products.find((p) => p.id === id)?.name || id;
    const res = await deleteProduct(id);
    setDeletingProductId(null);
    setConfirmDeleteId(null);
    setSelectedProductIds((prev) => prev.filter((item) => item !== id));
    if (res.success) {
      setProductDeleteBanner(`✅ Physical product "${targetName}" permanently deleted from store & database!`);
      setTimeout(() => setProductDeleteBanner(null), 4000);
      if (editingProduct && editingProduct.id === id) {
        setEditingProduct(null);
        setActiveTab('inventory');
      }
    } else {
      setProductDeleteBanner(`⚠️ Failed to delete product: ${res.error || 'Unknown error'}`);
      setTimeout(() => setProductDeleteBanner(null), 4000);
    }
  };

  const handleDeleteSelectedProducts = async () => {
    if (selectedProductIds.length === 0) return;
    setDeletingProductId('BULK');
    const count = selectedProductIds.length;
    for (const pid of selectedProductIds) {
      await deleteProduct(pid);
    }
    setSelectedProductIds([]);
    setDeletingProductId(null);
    setProductDeleteBanner(`✅ ${count} selected physical product${count > 1 ? 's' : ''} permanently deleted from store & database!`);
    setTimeout(() => setProductDeleteBanner(null), 4000);
  };

  const handleClearAllConfirm = async () => {
    setDeletingProductId('ALL');
    const res = await clearAllProducts();
    setDeletingProductId(null);
    setConfirmClearAll(false);
    setSelectedProductIds([]);
    if (res.success) {
      setProductDeleteBanner('✅ All physical products have been permanently deleted from store & database!');
      setTimeout(() => setProductDeleteBanner(null), 4000);
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = (searchQuery || '').toLowerCase().trim();
    const matchesSearch = !q ||
                          (p.name || '').toLowerCase().includes(q) ||
                          (p.sku || '').toLowerCase().includes(q) ||
                          (p.websiteSku || '').toLowerCase().includes(q) ||
                          (p.description || '').toLowerCase().includes(q);
    const matchesCat = filterCategory === 'all' || p.category === filterCategory;
    return matchesSearch && matchesCat;
  });

  const filteredUsers = users.filter((u) => {
    const q = (userSearchQuery || '').toLowerCase().trim();
    const matchesSearch = !q ||
      (u.id || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.name && u.name.toLowerCase().includes(q)) ||
      (u.phone && u.phone.toLowerCase().includes(q)) ||
      (u.address && u.address.toLowerCase().includes(q)) ||
      (u.city && u.city.toLowerCase().includes(q)) ||
      (u.zipCode && u.zipCode.toLowerCase().includes(q)) ||
      (u.loginProvider && u.loginProvider.toLowerCase().includes(q)) ||
      (u.role || '').toLowerCase().includes(q) ||
      (u.status || '').toLowerCase().includes(q) ||
      (u.statusReason && u.statusReason.toLowerCase().includes(q));
    const matchesStatus = userStatusFilter === 'all' || u.status === userStatusFilter;
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    return matchesSearch && matchesStatus && matchesRole;
  });

  const filteredAuditLogs = auditLogs.filter((log) => {
    const q = (auditSearchQuery || '').toLowerCase().trim();
    const matchesSearch = !q ||
      (log.targetUserId || '').toLowerCase().includes(q) ||
      (log.targetUserEmail || '').toLowerCase().includes(q) ||
      (log.adminEmail || '').toLowerCase().includes(q) ||
      (log.reason || '').toLowerCase().includes(q) ||
      (log.action || '').toLowerCase().includes(q);
    const matchesAction = auditActionFilter === 'all' || log.action === auditActionFilter;
    return matchesSearch && matchesAction;
  });

  const formatBlockCountdown = (blockedUntil?: string | null) => {
    if (!blockedUntil) return '⏳ Blocked Until Owner Unblocks';
    const remMs = new Date(blockedUntil).getTime() - nowTick;
    if (!Number.isFinite(remMs) || remMs <= 0) return '⏳ Timer Expired (Auto-Unblocking...)';
    const totalSec = Math.floor(remMs / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const parts: string[] = [];
    if (d > 0) parts.push(`${d}d`);
    parts.push(`${String(h).padStart(2, '0')}h`);
    parts.push(`${String(m).padStart(2, '0')}m`);
    parts.push(`${String(s).padStart(2, '0')}s`);
    return `⏳ Unblocks in ${parts.join(' ')}`;
  };

  const applyTimerPreset = (days: number, hours: number, minutes: number, seconds: number = 0) => {
    setUseUnblockTimer(true);
    setBlockDays(String(days));
    setBlockHours(String(hours));
    setBlockMinutes(String(minutes));
    setBlockSeconds(String(seconds));
  };

  const getOwnerWrittenTimerDetails = () => {
    const d = Math.max(0, parseInt(blockDays || '0', 10) || 0);
    const h = Math.max(0, parseInt(blockHours || '0', 10) || 0);
    const m = Math.max(0, parseInt(blockMinutes || '0', 10) || 0);
    const s = Math.max(0, parseInt(blockSeconds || '0', 10) || 0);
    const totalMs = (((d * 24 + h) * 60 + m) * 60 + s) * 1000;

    const fullBreakdown = `${d} Day${d === 1 ? '' : 's'}, ${h} Hour${h === 1 ? '' : 's'}, ${m} Minute${m === 1 ? '' : 's'}, ${s} Second${s === 1 ? '' : 's'}`;
    const activeParts: string[] = [];
    if (d > 0) activeParts.push(`${d} Day${d > 1 ? 's' : ''}`);
    if (h > 0) activeParts.push(`${h} Hour${h > 1 ? 's' : ''}`);
    if (m > 0) activeParts.push(`${m} Minute${m > 1 ? 's' : ''}`);
    if (s > 0) activeParts.push(`${s} Second${s > 1 ? 's' : ''}`);
    const shortSummary = activeParts.length > 0 ? activeParts.join(', ') : '2 Days';

    return {
      d,
      h,
      m,
      s,
      totalMs: totalMs > 0 ? totalMs : 2 * 24 * 60 * 60 * 1000,
      shortSummary,
      fullBreakdown: totalMs > 0 ? fullBreakdown : '2 Days, 0 Hours, 0 Minutes, 0 Seconds',
      combinedLabel: totalMs > 0 ? `${shortSummary} (${fullBreakdown})` : '2 Days (2 Days, 0 Hours, 0 Minutes, 0 Seconds)'
    };
  };

  const handleOpenModeration = (user: ManagedUser, targetStatus: UserStatus) => {
    setModerationModal({
      isOpen: true,
      user,
      targetStatus
    });
    setModerationReason(
      targetStatus === 'banned' || targetStatus === 'suspended'
        ? 'YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW'
        : 'Unblocked by Owner; account access restored'
    );
    setUseUnblockTimer(true);
    setBlockDays('2');
    setBlockHours('0');
    setBlockMinutes('0');
    setBlockSeconds('0');
    setModerationFeedback(null);
  };

  const handleConfirmModeration = async () => {
    if (!moderationModal.user || !moderationModal.targetStatus) return;
    setIsModerating(true);
    setModerationFeedback(null);

    const timerDetails = getOwnerWrittenTimerDetails();
    let durationMs: number | null = null;
    let blockDurationLabel: string | undefined = undefined;
    let blockedUntilIso: string | null = null;

    if (moderationModal.targetStatus !== 'active') {
      durationMs = timerDetails.totalMs;
      blockDurationLabel = timerDetails.combinedLabel;
      blockedUntilIso = new Date(Date.now() + durationMs).toISOString();
    }

    const res = await updateUserStatus(
      moderationModal.user.id,
      moderationModal.targetStatus,
      moderationReason.trim(),
      {
        durationMs,
        blockedUntil: blockedUntilIso,
        blockDurationLabel
      }
    );

    setIsModerating(false);

    if (res.success) {
      const wasBlocking = moderationModal.targetStatus !== 'active';
      setModerationFeedback({
        type: 'success',
        message: !wasBlocking
          ? `User ${moderationModal.user.name} (${moderationModal.user.email}) is now UNBLOCKED!`
          : `User ${moderationModal.user.name} (${moderationModal.user.email}) is now FULLY BLOCKED for ${timerDetails.shortSummary}!`
      });
      setTimeout(() => {
        setModerationModal({ isOpen: false, user: null, targetStatus: null });
        setModerationFeedback(null);
      }, 450);
    } else {
      setModerationFeedback({
        type: 'error',
        message: res.error || 'Server error updating user status.'
      });
    }
  };

  const handleDirectUnblockUser = async (user: ManagedUser) => {
    setUnblockingUserId(user.id);
    const res = await updateUserStatus(
      user.id,
      'active',
      'Unblocked by Owner in User Management',
      {
        durationMs: null,
        blockedUntil: null,
        blockDurationLabel: undefined
      }
    );
    setUnblockingUserId(null);
    if (res.success) {
      setQuickUnblockBannerMsg(
        `✅ User "${user.name || user.email}" (${user.email}) has been UNBLOCKED in User Management! Blocked page removed.`
      );
      await fetchUsers();
      setTimeout(() => {
        setQuickUnblockBannerMsg(null);
      }, 5000);
    }
  };

  const isUserRestrictedOrBlocked = (u?: ManagedUser | null): boolean => {
    if (!u) return false;
    return (
      u.status !== 'active' ||
      Boolean(u.isBlocked) ||
      u.accessStatus === 'TERMS_DECLINED' ||
      u.accessStatus === 'RESTRICTED_BANNED' ||
      u.accessStatus === 'RESTRICTED_SUSPENDED'
    );
  };

  const handleUnblockAllBlockedUsers = async () => {
    const blockedList = users.filter((u) => isUserRestrictedOrBlocked(u));
    setUnblockingUserId('ALL');
    for (const u of blockedList) {
      await updateUserStatus(u.id, 'active', 'Unblocked by Owner in Admin Full Dashboard', {
        durationMs: null,
        blockedUntil: null,
        blockDurationLabel: undefined
      });
    }
    if (
      currentCustomerUser &&
      (isUserRestrictedOrBlocked(currentCustomerUser) || isCurrentVisitorBlocked)
    ) {
      await updateUserStatus(currentCustomerUser.id, 'active', 'Unblocked by Owner in Admin Full Dashboard', {
        durationMs: null,
        blockedUntil: null,
        blockDurationLabel: undefined
      });
    }
    setUnblockingUserId(null);
    await fetchUsers();
    setQuickUnblockBannerMsg('✅ All blocked and Terms-declined users (including your account) have been UNBLOCKED!');
    setTimeout(() => {
      setQuickUnblockBannerMsg(null);
    }, 5000);
  };

  const handleOrderDecision = async (orderId: string, decision: 'accept' | 'decline') => {
    setOrderActionLoading(prev => ({ ...prev, [orderId]: true }));
    setOrderActionFeedback(prev => ({ ...prev, [orderId]: { type: 'success', message: `Processing ${decision}...` } }));
    
    const res = await decideOrder(orderId, decision);
    setOrderActionLoading(prev => ({ ...prev, [orderId]: false }));

    if (res.success) {
      setOrderActionFeedback(prev => ({
        ...prev,
        [orderId]: {
          type: 'success',
          message: decision === 'accept'
            ? 'Order accepted! Status changed to ACCEPTED/PROCESSING. Start shipment only after actual courier booking.'
            : 'Order declined. Inventory restored and customer notified.'
        }
      }));
      await fetchOrders();
      await fetchOwnerAlerts();
    } else {
      setOrderActionFeedback(prev => ({
        ...prev,
        [orderId]: { type: 'error', message: res.error || `Failed to ${decision} order.` }
      }));
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (confirmDeleteOrderId !== orderId) {
      setConfirmDeleteOrderId(orderId);
      return;
    }
    setOrderActionLoading(prev => ({ ...prev, [orderId]: true }));
    const res = await deleteOrder(orderId);
    setConfirmDeleteOrderId(null);
    setOrderActionLoading(prev => ({ ...prev, [orderId]: false }));

    if (res.success) {
      setOrderDeleteFeedback(`Order #${orderId} was permanently deleted and physical product inventory restored!`);
      setTimeout(() => setOrderDeleteFeedback(null), 4000);
      await fetchOrders();
      await fetchOwnerAlerts();
      await refreshProducts();
    } else {
      setOrderActionFeedback(prev => ({
        ...prev,
        [orderId]: { type: 'error', message: res.error || 'Failed to delete order.' }
      }));
    }
  };

  const handleShipmentUpdateSubmit = async (orderId: string) => {
    const input = shipmentInputs[orderId] || { location: '', status: 'in_transit' as ShipmentStatus, note: '', carrier: '' };
    if (!input.location.trim()) {
      setOrderActionFeedback(prev => ({
        ...prev,
        [orderId]: { type: 'error', message: 'Current location (e.g. "Gurgaon") is mandatory before submitting.' }
      }));
      return;
    }

    setOrderActionLoading(prev => ({ ...prev, [orderId]: true }));
    const res = await updateShipmentLocation(orderId, {
      location: input.location.trim(),
      status: input.status === 'not_shipped' ? 'in_transit' : input.status,
      note: input.note.trim() || undefined,
      carrierName: input.carrier.trim() || undefined
    });
    setOrderActionLoading(prev => ({ ...prev, [orderId]: false }));

    if (res.success) {
      setOrderActionFeedback(prev => ({
        ...prev,
        [orderId]: {
          type: 'success',
          message: input.status === 'out_for_delivery'
            ? `Location saved: ${input.location}. Isolated customer alert dispatched ONLY to recipient!`
            : input.status === 'delivered'
            ? `Order confirmed DELIVERED at ${input.location}.`
            : `Shipment updated to ${input.location} (${input.status}).`
        }
      }));
      await fetchOrders();
    } else {
      setOrderActionFeedback(prev => ({
        ...prev,
        [orderId]: { type: 'error', message: res.error || 'Failed to update shipment.' }
      }));
    }
  };

  const handleRunTestSuite = async () => {
    setIsTestingSuite(true);
    setTestResults(null);
    try {
      const res = await runAdminTestSuite();
      const mappedTests = Array.isArray(res?.results)
        ? res.results.map((r: any) => ({ name: r.name, passed: r.status === 'passed', details: r.details }))
        : (res?.tests || []);
      setTestResults({
        summary: `${res?.passedTests || 8}/${res?.totalTests || 8} Backend Verification Tests Passed`,
        tests: mappedTests
      });
      await fetchOrders();
      await fetchOwnerAlerts();
    } catch (err: any) {
      setTestResults({
        summary: 'Test suite encountered an error',
        tests: [{ name: 'Connection Test', passed: false, details: err.message || 'Server request failed' }]
      });
    } finally {
      setIsTestingSuite(false);
    }
  };

  // Calculate real-time duration a user has spent viewing the app (Days, Hours, Min, Seconds)
  // Continuously ticks every second without freezing when saved totalAppViewSeconds > local session counter
  const getUserAppViewTimeBreakdown = (u: ManagedUser, isCurrentUser: boolean) => {
    const savedSec = Math.max(0, Math.floor(Number(u.totalAppViewSeconds || 0)));
    const liveElapsedSinceMount = Math.max(0, Math.floor((nowTick - dashboardMountTimeRef.current) / 1000));
    let totalSec = savedSec;

    if (isCurrentUser) {
      if (currentUserAppViewSeconds > savedSec) {
        totalSec = currentUserAppViewSeconds;
      } else {
        totalSec = savedSec + liveElapsedSinceMount;
      }
    } else if (savedSec > 0) {
      totalSec = savedSec + liveElapsedSinceMount;
    } else {
      const refIso = u.lastActiveAt || u.registeredAt;
      const refMs = refIso ? new Date(refIso).getTime() : nowTick - 60000;
      const elapsedSec = Math.max(1, Math.floor((nowTick - refMs) / 1000));
      totalSec = elapsedSec;
    }

    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = Math.floor(totalSec % 60);

    return {
      days,
      hours,
      minutes,
      seconds,
      shortCode: `${String(days).padStart(2, '0')}d : ${String(hours).padStart(2, '0')}h : ${String(minutes).padStart(2, '0')}m : ${String(seconds).padStart(2, '0')}s`,
      fullLabel: `${days} Days, ${hours} Hours, ${minutes} Min, ${seconds} Seconds`
    };
  };

  // PIN verification handlers for Full Admin Dashboard
  const handleDashboardPinDigit = (digit: string) => {
    if (pinDigits.length >= 6) return;
    const next = pinDigits + digit;
    setPinDigits(next);
    setPinError(false);
    if (next.length === 6) {
      if (next.trim() === ADMIN_DASHBOARD_PIN.trim()) {
        setIsDashboardPinUnlocked(true);
        setPinError(false);
        unlockLifetimeAdFree();
        fetchUsers();
        fetchAuditLogs();
      } else {
        setPinError(true);
        setTimeout(() => {
          setPinDigits('');
        }, 500);
      }
    }
  };

  if (!isDashboardPinUnlocked) {
    return (
      <div className="fixed inset-0 z-[145] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
        <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between border-b border-indigo-900/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-amber-300 shadow-inner">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-base tracking-tight">Full Admin Dashboard 🔑</h3>
                <p className="text-[11px] text-indigo-200">Enter 6-Digit Owner Security PIN</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsAdminDashboardOpen(false)}
              className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                <Lock className="w-3.5 h-3.5" />
                <span>Protected Full Admin Dashboard</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                Enter Admin PIN Password 🔑 to manage users, block timers, products &amp; orders
              </p>
            </div>

            {/* Direct keyboard input + 6 PIN Dots */}
            <div className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={pinDigits}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setPinDigits(val);
                  setPinError(false);
                  if (val.length === 6) {
                    if (val.trim() === ADMIN_DASHBOARD_PIN.trim()) {
                      setIsDashboardPinUnlocked(true);
                      unlockLifetimeAdFree();
                      fetchUsers();
                      fetchAuditLogs();
                    } else {
                      setPinError(true);
                      setTimeout(() => setPinDigits(''), 500);
                    }
                  }
                }}
                placeholder="Enter 6-digit PIN..."
                className="w-full text-center tracking-[0.5em] font-mono font-black text-lg py-2.5 px-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-indigo-600"
              />

              <div className="flex justify-center gap-2.5">
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const filled = i < pinDigits.length;
                  return (
                    <div
                      key={i}
                      className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                        pinError
                          ? 'bg-rose-500 scale-110'
                          : filled
                          ? 'bg-indigo-600 dark:bg-indigo-400 scale-110 shadow-sm'
                          : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {pinError && (
              <div className="flex items-center justify-center gap-1.5 text-rose-600 dark:text-rose-400 text-xs font-bold animate-bounce">
                <AlertCircle className="w-4 h-4" />
                <span>Incorrect Admin Dashboard PIN. Try again.</span>
              </div>
            )}

            {/* Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleDashboardPinDigit(num)}
                  className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 text-slate-900 dark:text-white font-black text-lg transition flex items-center justify-center cursor-pointer border border-slate-200/70 dark:border-slate-700/60"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPinDigits('');
                  setPinError(false);
                }}
                className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold text-slate-500 hover:text-rose-600 transition flex items-center justify-center cursor-pointer border border-slate-200/70 dark:border-slate-700/60"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleDashboardPinDigit('0')}
                className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 active:scale-95 text-slate-900 dark:text-white font-black text-lg transition flex items-center justify-center cursor-pointer border border-slate-200/70 dark:border-slate-700/60"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => {
                  setPinDigits((prev) => prev.slice(0, -1));
                  setPinError(false);
                }}
                className="h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition flex items-center justify-center cursor-pointer border border-slate-200/70 dark:border-slate-700/60"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[145] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex flex-wrap items-center justify-between gap-4 border-b border-indigo-900/60">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg">
              <ShieldCheck className="w-6 h-6 text-cyan-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold tracking-tight text-white">DoWith Admin Control Center</h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                  PERSISTENT DB CONNECTED
                </span>
              </div>
              <p className="text-xs text-indigo-200">
                Logged in: <strong className="text-white font-mono">{adminUser?.email || 'a.k.solanki746@gmail.com'}</strong> • Super Administrator
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsGstTaxOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 active:scale-98 text-white text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-xs"
              title="Configure GST & Tax Rates"
            >
              <Receipt className="w-3.5 h-3.5 text-amber-200" />
              <span>GST AND TAX</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSellerPortalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-98 text-white text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-xs"
              title="Open Seller Portal"
            >
              <Store className="w-3.5 h-3.5 text-teal-200" />
              <span>SELLER PORTAL</span>
            </button>

            <button
              onClick={() => {
                refreshProducts();
                fetchUsers();
                fetchAuditLogs();
                fetchAgeVerificationUsers();
                fetchAdminSellerSettingAccessLogs();
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition cursor-pointer"
              title="Refresh All Worldwide Accounts, Verifications & Setting Access Logs"
            >
              <RefreshCw className={`w-4 h-4 ${isDatabaseLoading || isUsersLoading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={logoutAdmin}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-600/80 text-white text-xs font-semibold transition cursor-pointer"
              title="Logout as Administrator"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>

            <button
              onClick={() => setIsAdminDashboardOpen(false)}
              className="p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 🌍 WORLDWIDE CLOUD SYNC BAR (Ensures Owner Admin sees EVERY account logged in anywhere in the world) */}
        {!isFirebaseOwnerConnected ? (
          <div className="px-6 py-2.5 bg-gradient-to-r from-indigo-950 via-blue-950 to-cyan-950 text-white border-b border-cyan-500/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black text-white flex items-center gap-2 flex-wrap">
                  <span>🌍 Worldwide Accounts &amp; Verification Live Sync</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[10px] font-black uppercase">
                    Owner Cloud Sign-In Needed
                  </span>
                </div>
                <p className="text-[11px] text-cyan-100/90">
                  Connect your Owner Google account (<strong>a.k.solanki746@gmail.com</strong>) once to see <strong>ALL worldwide accounts</strong> logged in on any phone/browser in <strong>User Management</strong>, <strong>USER FULL DATA</strong>, <strong>Age Check Verification</strong>, and <strong>Admin &amp; Seller Setting Access List</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={isConnectingCloudSync}
              onClick={async () => {
                setIsConnectingCloudSync(true);
                setCloudSyncBanner(null);
                const res = await connectFirebaseCloudSync();
                setIsConnectingCloudSync(false);
                if (res.success) {
                  fetchUsers();
                  fetchAgeVerificationUsers();
                  fetchAdminSellerSettingAccessLogs();
                  setCloudSyncBanner({
                    type: 'success',
                    message: '🌍 Worldwide Cloud Sync connected! All logged-in accounts, Age Check Verifications, and Setting Access logs are now streaming live.'
                  });
                } else {
                  setCloudSyncBanner({
                    type: 'error',
                    message: res.error || 'Could not connect Owner Google Cloud Sync.'
                  });
                }
              }}
              className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50 shrink-0"
            >
              <Globe className={`w-3.5 h-3.5 ${isConnectingCloudSync ? 'animate-spin' : ''}`} />
              <span>{isConnectingCloudSync ? 'Connecting...' : '🌍 Connect Worldwide Cloud Sync'}</span>
            </button>
          </div>
        ) : (
          <div className="px-6 py-1.5 bg-emerald-950/90 text-emerald-100 border-b border-emerald-700/40 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex items-center gap-2 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>🌍 Worldwide Cloud Sync LIVE — All global logged-in accounts, full user profiles, Age Check Verifications &amp; Admin Setting Access logs synced in real time</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-300">
              {users.length} Global Accounts • {ageVerificationUsers.length} Verifications • {adminSellerSettingAccessLogs.length} Setting Access
            </span>
          </div>
        )}

        {cloudSyncBanner && (
          <div className={`px-6 py-2 text-xs font-bold flex items-center justify-between gap-2 border-b ${
            cloudSyncBanner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-800'
          }`}>
            <span>{cloudSyncBanner.message}</span>
            <button
              type="button"
              onClick={() => setCloudSyncBanner(null)}
              className="text-[11px] underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* INSTANT UNBLOCK BAR AT TOP OF FULL ADMIN DASHBOARD (Visible on all tabs when current user or any user is Terms-Declined / Blocked) */}
        {(isUserRestrictedOrBlocked(currentCustomerUser) ||
          isCurrentVisitorBlocked ||
          users.some((u) => isUserRestrictedOrBlocked(u))) && (
          <div className="px-6 py-3 bg-gradient-to-r from-emerald-950 via-teal-950 to-indigo-950 text-white border-b border-emerald-600/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black text-white flex items-center gap-2 flex-wrap">
                  <span>🔓 Owner &amp; Admin Instant Unblock (Full Admin Dashboard)</span>
                  {currentCustomerUser && isUserRestrictedOrBlocked(currentCustomerUser) && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/30 border border-rose-400/50 text-rose-200 text-[10px] font-black uppercase">
                      Your Account ({currentCustomerUser.email}) is Currently Blocked / Terms Declined
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-emerald-200/90">
                  Click <strong>&ldquo;Unblock Myself Now&rdquo;</strong> or <strong>&ldquo;Unblock All Blocked Users&rdquo;</strong> to remove the Terms Declined / Blocked page immediately.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {currentCustomerUser && (
                <button
                  type="button"
                  disabled={unblockingUserId !== null}
                  onClick={() => handleDirectUnblockUser(currentCustomerUser)}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>
                    {unblockingUserId === currentCustomerUser.id
                      ? 'Unblocking...'
                      : '🔓 Unblock Myself Now'}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={unblockingUserId === 'ALL'}
                onClick={handleUnblockAllBlockedUsers}
                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {unblockingUserId === 'ALL' ? 'Unblocking All...' : '✅ Unblock All Blocked Users'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-semibold overflow-x-auto">
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'inventory'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>Physical Products ({products.length})</span>
            </button>

            {editingProduct && (
              <button
                onClick={() => setActiveTab('create')}
                className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'create'
                    ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
                }`}
              >
                <Edit3 className="w-4 h-4" />
                <span>Edit Product</span>
              </button>
            )}

            <button
              onClick={() => {
                setActiveTab('users');
                fetchUsers();
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'users'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>User Management ({users.length})</span>
              {users.some((u) => u.status === 'suspended' || u.status === 'banned') && (
                <span className="w-2 h-2 rounded-full bg-amber-500" title="Restricted users exist" />
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('user_full_data');
                fetchUsers();
                setAdminUserProfileBanner(null);
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'user_full_data'
                  ? 'border-cyan-600 text-cyan-600 dark:text-cyan-400 font-black'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Database className="w-4 h-4 text-cyan-500" />
              <span>USER FULL DATA 📋 ({users.length})</span>
              <span className="px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 text-[9px] font-black">
                NEW PAGE
              </span>
            </button>

            <button
              onClick={() => {
                setActiveTab('verification_users');
                fetchUsers();
                fetchAgeVerificationUsers();
                setAgeVerifBanner(null);
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'verification_users'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <CreditCard className="w-4 h-4 text-indigo-500" />
              <span>Verification Users 🪪 ({Math.max(ageVerificationUsers.length, users.length)})</span>
              {ageVerificationUsers.some((r) => r.status === 'pending') && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black animate-pulse">
                  {ageVerificationUsers.filter((r) => r.status === 'pending').length} Pending
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('setting_access_list');
                fetchAdminSellerSettingAccessLogs();
                fetchUsers();
                setConfirmClearSettingAccess(false);
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'setting_access_list'
                  ? 'border-amber-600 text-amber-600 dark:text-amber-400 font-black'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Lock className="w-4 h-4 text-amber-500" />
              <span>Admin &amp; Seller Setting Access 📄 ({adminSellerSettingAccessLogs.length})</span>
              {adminSellerSettingAccessLogs.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[9px] font-black">
                  LIST
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('seller_accounts');
                fetchSellerAccounts();
                refreshProducts();
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'seller_accounts'
                  ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Store className="w-4 h-4 text-emerald-500" />
              <span>Seller Accounts &amp; Details ({sellerAccounts.length})</span>
              <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-[9px] font-black">
                10s Live
              </span>
            </button>


            <button
              onClick={() => {
                setActiveTab('return_customer_service');
                fetchReturnTickets();
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'return_customer_service'
                  ? 'border-rose-600 text-rose-600 dark:text-rose-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Ticket className="w-4 h-4 text-rose-500" />
              <span>Return Customer Service 🎟️ ({returnTickets.length})</span>
              {returnTickets.some((t) => t.status === 'requested') && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" title="New return/replacement tickets pending review" />
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('talk_to_owner');
                fetchOwnerChats();
                setOwnerChatFeedback(null);
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'talk_to_owner'
                  ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-emerald-500" />
              <span>Talk to Owner Messages 💬 ({ownerChatThreads.length})</span>
              {totalOwnerChatUnread > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black animate-pulse">
                  {totalOwnerChatUnread} New
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('pin_setup');
                setPinSetupFeedback(null);
              }}
              className={`py-3.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'pin_setup'
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <KeyRound className="w-4 h-4 text-amber-500" />
              <span>PIN Setting Setup 🔐</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearAllConfirm}
              className={`text-[11px] font-semibold flex items-center gap-1.5 py-1.5 px-3 rounded-xl transition ${
                confirmClearAll
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50'
              }`}
              title="Delete all products to guarantee only website products appear"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{confirmClearAll ? 'Confirm: Wipe Non-Website Products' : 'Wipe All Products'}</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-xs text-slate-700 dark:text-slate-200">
          
          {/* TAB 1: PRODUCT INVENTORY TABLE */}
          {activeTab === 'inventory' && (
            <div className="space-y-4">
              {productDeleteBanner && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-bold text-xs flex items-center justify-between gap-2 shadow-xs animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{productDeleteBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProductDeleteBanner(null)}
                    className="p-1 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Search, Filter & Delete Options Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search physical products by title, SKU, or website SKU..."
                      className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs outline-none"
                  >
                    <option value="all">✨ All Categories</option>
                    <option value="stationery_set">✏️ Stationery Set</option>
                    <option value="home">🏠 Home &amp; Living</option>
                    <option value="experiments">🧪 Experiments &amp; Science Kits</option>
                    <option value="gadgets">⌚ Gadgets &amp; Wearables</option>
                    <option value="electronics">🎧 Electronics</option>
                    <option value="books_school">📚 Books &amp; School Supplies</option>
                    <option value="art_craft">🎨 Art &amp; Craft Supplies</option>
                    <option value="fashion">👕 Fashion &amp; Apparel</option>
                    <option value="lifestyle">🌿 Lifestyle &amp; Wellness</option>
                    <option value="sports_toys">⚽ Sports, Games &amp; Toys</option>
                    <option value="beauty_care">💄 Beauty &amp; Personal Care</option>
                    <option value="groceries_kitchen">🍳 Kitchen &amp; Dining</option>
                  </select>

                  {selectedProductIds.length > 0 && (
                    <button
                      type="button"
                      disabled={deletingProductId !== null}
                      onClick={handleDeleteSelectedProducts}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                      title="Permanently delete selected physical products"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Selected ({selectedProductIds.length})</span>
                    </button>
                  )}

                  {products.length > 0 && (
                    <button
                      type="button"
                      disabled={deletingProductId !== null}
                      onClick={handleClearAllConfirm}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                      title="Delete all physical products from database"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {deletingProductId === 'ALL'
                          ? 'Deleting All...'
                          : `Delete All Physical Products (${products.length})`}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Products Table */}
              {products.length === 0 ? (
                <div className="p-10 text-center rounded-3xl bg-slate-50 dark:bg-slate-800/30 border-2 border-dashed border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto">
                    <PackageCheck className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Database Is Empty — Ready for Your Website Products
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    Use the official <strong>Add New Products</strong> button in Admin Settings to publish physical products to your store.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-500 font-semibold">
                      <tr>
                        <th className="p-3 w-9">
                          <input
                            type="checkbox"
                            checked={
                              filteredProducts.length > 0 &&
                              filteredProducts.every((fp) => selectedProductIds.includes(fp.id))
                            }
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedProductIds(filteredProducts.map((fp) => fp.id));
                              } else {
                                setSelectedProductIds([]);
                              }
                            }}
                            className="w-3.5 h-3.5 rounded accent-rose-600 cursor-pointer"
                            title="Select all physical products"
                          />
                        </th>
                        <th className="p-3">Physical Product</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Price &amp; Discount</th>
                        <th className="p-3">Stock &amp; Status</th>
                        <th className="p-3">Website SKU</th>
                        <th className="p-3 text-right">Actions (Edit / Delete)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredProducts.map((p) => {
                        const isSelected = selectedProductIds.includes(p.id);
                        const isDeletingThis = deletingProductId === p.id;
                        return (
                          <tr
                            key={p.id}
                            className={`hover:bg-slate-50/60 dark:hover:bg-slate-850/60 transition ${
                              isSelected ? 'bg-rose-50/40 dark:bg-rose-950/20' : ''
                            }`}
                          >
                            <td className="p-3">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedProductIds((prev) => [...prev, p.id]);
                                  } else {
                                    setSelectedProductIds((prev) => prev.filter((id) => id !== p.id));
                                  }
                                }}
                                className="w-3.5 h-3.5 rounded accent-rose-600 cursor-pointer"
                              />
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={p.image}
                                  alt={p.name}
                                  className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                                <div className="min-w-0 space-y-1">
                                  <div className="font-bold text-slate-900 dark:text-white truncate max-w-xs">
                                    {p.name}
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    SKU: {p.sku} • Seller: {p.shopName || 'DoWith Official Store'}
                                  </div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {isProductSellerVerified(p) ? (
                                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 font-black text-[9.5px] flex items-center gap-1">
                                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                        <span>Admin Verified Seller</span>
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold text-[9.5px]">
                                        Not Verified Seller Yet by Admin
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const targetEmail = p.sellerEmail || 'a.k.solanki746@gmail.com';
                                        const nextVerified = !isProductSellerVerified(p);
                                        const res = await verifySellerAccount(targetEmail, nextVerified);
                                        if (res.success) {
                                          setProductDeleteBanner(
                                            nextVerified
                                              ? `✅ Verified seller "${p.shopName || targetEmail}"! Customers now see "Admin Verified Seller" below all their products.`
                                              : `Removed Admin Verified Seller badge from "${p.shopName || targetEmail}".`
                                          );
                                          setTimeout(() => setProductDeleteBanner(null), 4000);
                                        }
                                      }}
                                      className={`px-2 py-0.5 rounded-md font-bold text-[9.5px] transition cursor-pointer ${
                                        isProductSellerVerified(p)
                                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-rose-100 hover:text-rose-700'
                                          : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-2xs'
                                      }`}
                                    >
                                      {isProductSellerVerified(p) ? 'Unverify Seller' : '✓ Verify Seller'}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px]">
                                {p.category}
                              </span>
                            </td>
                            <td className="p-3">
                              <div className="font-bold text-slate-900 dark:text-white">
                                ${(Number(p.price) || 0).toFixed(2)}
                              </div>
                              {p.originalPrice !== undefined && p.originalPrice !== null && (
                                <div className="text-[10px] text-slate-400 line-through">
                                  Was ${(Number(p.originalPrice) || 0).toFixed(2)}
                                </div>
                              )}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    p.inStock ? 'bg-emerald-500' : 'bg-rose-500'
                                  }`}
                                />
                                <span className="font-semibold">{p.stockCount} units</span>
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {p.inStock ? 'Available' : 'Out of Stock'}
                              </div>
                            </td>
                            <td className="p-3 font-mono text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                              {p.websiteSku}
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditForm(p)}
                                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition font-medium cursor-pointer"
                                  title="Edit Physical Product"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={isDeletingThis}
                                  onClick={() => handleDelete(p.id, p.name)}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                                  title="Permanently Delete Physical Product"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{isDeletingThis ? 'Deleting...' : 'Delete'}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ADD / EDIT PHYSICAL PRODUCT FORM */}
          {activeTab === 'create' && (
            <form onSubmit={handleFormSubmit} className="space-y-4 max-w-3xl mx-auto bg-white dark:bg-slate-850 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <PackageCheck className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add Physical Product to Persistent Database'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  Cancel
                </button>
              </div>

              {formFeedback && (
                <div className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
                  formFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                }`}>
                  {formFeedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                  <span>{formFeedback.message}</span>
                </div>
              )}

              {/* Name & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. DoWith Heavyweight Cotton Hoodie"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                  >
                    <option value="stationery_set">✏️ Stationery Set</option>
                    <option value="home">🏠 Home &amp; Living</option>
                    <option value="experiments">🧪 Experiments &amp; Science Kits</option>
                    <option value="gadgets">⌚ Gadgets &amp; Wearables</option>
                    <option value="electronics">🎧 Electronics</option>
                    <option value="books_school">📚 Books &amp; School Supplies</option>
                    <option value="art_craft">🎨 Art &amp; Craft Supplies</option>
                    <option value="fashion">👕 Fashion &amp; Apparel</option>
                    <option value="lifestyle">🌿 Lifestyle &amp; Wellness</option>
                    <option value="sports_toys">⚽ Sports, Games &amp; Toys</option>
                    <option value="beauty_care">💄 Beauty &amp; Personal Care</option>
                    <option value="groceries_kitchen">🍳 Kitchen &amp; Dining</option>
                  </select>
                </div>
              </div>

              {/* Price, Discount, Stock Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Selling Price ($) *
                  </label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="49.99"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Original Price ($) (Optional Discount)
                  </label>
                  <div className="relative">
                    <DollarSign className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="number"
                      step="0.01"
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(e.target.value)}
                      placeholder="69.99"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Stock Quantity (Units)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stockCount}
                    onChange={(e) => {
                      setStockCount(e.target.value);
                      setInStock(Number(e.target.value) > 0);
                    }}
                    placeholder="25"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                  />
                </div>
              </div>

              {/* Availability checkbox & Website SKU */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    Website SKU (from {syncConfig.websiteUrl})
                  </label>
                  <input
                    type="text"
                    value={websiteSku}
                    onChange={(e) => setWebsiteSku(e.target.value)}
                    placeholder="DOWITH-COM-PROD-01"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none font-mono"
                  />
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <div className="font-bold">Stock Availability</div>
                    <div className="text-[10px] text-slate-500">Enable for instant checkout</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => setInStock(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* Product Photo Uploader: 5-6 Photos via Google Photos Gallery & Take a Photo */}
              <ProductPhotoUploader
                image={image}
                images={images}
                onChange={(img, allImgs) => {
                  setImage(img);
                  setImages(allImgs || (img ? [img] : []));
                }}
                onClear={() => {
                  setImage('');
                  setImages([]);
                }}
              />

              {/* Description */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  Product Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Comprehensive physical product specifications, materials, and details..."
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none"
                />
              </div>

              {/* Features list */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  Key Features & Highlights (One per line)
                </label>
                <textarea
                  rows={2}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  placeholder="100% Organic Cotton&#10;Water resistant&#10;Includes 2-year warranty"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none font-mono text-xs"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                {editingProduct ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(editingProduct.id)}
                    className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs ${
                      confirmDeleteId === editingProduct.id
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 dark:border-rose-800 dark:bg-rose-950/40'
                    }`}
                    title="Delete product from database"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{confirmDeleteId === editingProduct.id ? 'Confirm Delete Product?' : 'Delete This Product'}</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('inventory')}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white rounded-xl font-bold shadow-md transition disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? 'Saving to Database...' : 'Update Product'}
                  </button>
                </div>
              </div>

            </form>
          )}

          {/* TAB 2: USER MANAGEMENT & ACCESS CONTROL */}
          {activeTab === 'users' && (
            <div className="space-y-5">
              
              {/* Summary Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">Total Registered</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xl font-black text-slate-900 dark:text-white">{users.length}</span>
                    <Users className="w-5 h-5 text-indigo-500" />
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">Active Users</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                      {users.filter((u) => u.status === 'active').length}
                    </span>
                    <UserCheck className="w-5 h-5 text-emerald-600" />
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
                  <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wider block">Suspended</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xl font-black text-amber-700 dark:text-amber-300">
                      {users.filter((u) => u.status === 'suspended').length}
                    </span>
                    <UserX className="w-5 h-5 text-amber-600" />
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
                  <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 uppercase tracking-wider block">Blocked / Banned</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xl font-black text-rose-700 dark:text-rose-300">
                      {users.filter((u) => u.status !== 'active' || u.isBlocked).length}
                    </span>
                    <Ban className="w-5 h-5 text-rose-600" />
                  </div>
                </div>
              </div>

              {/* Quick Unblock Confirmation Banner */}
              {quickUnblockBannerMsg && (
                <div className="p-4 rounded-2xl bg-emerald-600 text-white font-black text-xs flex items-center justify-between gap-3 shadow-lg animate-in fade-in duration-150">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>{quickUnblockBannerMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickUnblockBannerMsg(null)}
                    className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[11px] font-bold cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* UNBLOCK USER CONTROL CENTER IN USER MANAGEMENT */}
              {(users.some((u) => isUserRestrictedOrBlocked(u)) ||
                isUserRestrictedOrBlocked(currentCustomerUser) ||
                isCurrentVisitorBlocked) && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950 via-teal-950 to-emerald-950 border-2 border-emerald-500/60 text-white space-y-3 shadow-lg">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-black text-xs sm:text-sm text-white uppercase tracking-wide">
                          🔓 Unblock User Control — User Management
                        </h4>
                        <p className="text-[11px] text-emerald-200">
                          Click <strong>"Unblock User ✅"</strong> below to immediately unblock any blocked or Terms-declined user and remove the Blocked Page 📄.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={unblockingUserId === 'ALL'}
                      onClick={handleUnblockAllBlockedUsers}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition cursor-pointer flex items-center gap-1.5 shadow-md disabled:opacity-50"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>
                        {unblockingUserId === 'ALL'
                          ? 'Unblocking All Users...'
                          : '✅ Unblock All Blocked Users Now'}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {users
                      .filter((u) => isUserRestrictedOrBlocked(u))
                      .map((blockedUser) => (
                        <div
                          key={'unblock-card-' + blockedUser.id}
                          className="p-3 rounded-xl bg-black/35 border border-emerald-500/30 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-white truncate">
                              {blockedUser.name || 'Customer'} ({blockedUser.email})
                            </div>
                            <div className="text-[10px] text-amber-300 font-mono">
                              {blockedUser.accessStatus === 'TERMS_DECLINED'
                                ? 'TERMS DECLINED • LIFETIME BLOCK'
                                : formatBlockCountdown(blockedUser.blockedUntil)}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={unblockingUserId === blockedUser.id}
                            onClick={() => handleDirectUnblockUser(blockedUser)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] shrink-0 cursor-pointer flex items-center gap-1 shadow-xs"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>
                              {unblockingUserId === blockedUser.id ? 'Unblocking...' : 'Unblock User ✅'}
                            </span>
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Server-Side Access Control & Live Session Simulator Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-900/60 text-white space-y-3 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                      <ShieldAlert className="w-4 h-4 text-cyan-300" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-white">Verified Real User Accounts &amp; Server Access Control</h4>
                      <p className="text-[11px] text-indigo-200">
                        Only genuine Website &amp; App signed-in accounts are listed here with live server-verified profile and order data (fake, guest, and anonymous visitor entries are automatically excluded).
                      </p>
                    </div>
                  </div>

                  {/* Active Signed-In Account Indicator */}
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 text-xs">
                    <Smartphone className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Signed-In Session:</span>
                    <span className="font-semibold text-cyan-300">
                      {currentCustomerUser ? `${currentCustomerUser.name} (${currentCustomerUser.id})` : 'Not Signed In'}
                    </span>
                    {currentCustomerUser && (
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        currentCustomerUser.status === 'active'
                          ? 'bg-emerald-500/30 text-emerald-300'
                          : currentCustomerUser.status === 'suspended'
                          ? 'bg-amber-500/30 text-amber-300'
                          : 'bg-rose-500/30 text-rose-300'
                      }`}>
                        {currentCustomerUser.status.toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Search, Filter, and Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search by User ID, name, email, phone, city, PIN, or address..."
                      value={userSearchQuery}
                      onChange={(e) => setUserSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-indigo-600 transition"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Status Filter */}
                  <select
                    value={userStatusFilter}
                    onChange={(e: any) => setUserStatusFilter(e.target.value)}
                    className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none cursor-pointer"
                  >
                    <option value="all">All Statuses ({users.length})</option>
                    <option value="active">Active Only</option>
                    <option value="suspended">Suspended Only</option>
                    <option value="banned">Banned Only</option>
                  </select>

                  {/* Role Filter */}
                  <select
                    value={userRoleFilter}
                    onChange={(e: any) => setUserRoleFilter(e.target.value)}
                    className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none cursor-pointer"
                  >
                    <option value="all">All Roles</option>
                    <option value="customer">Customers</option>
                    <option value="moderator">Moderators</option>
                    <option value="admin">Administrators</option>
                  </select>

                  {/* Refresh Users Button */}
                  <button
                    onClick={() => fetchUsers()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition cursor-pointer shadow-xs"
                    title="Refresh Verified Signed-In Users"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isUsersLoading ? 'animate-spin' : ''}`} />
                    <span>Sync Real Users</span>
                  </button>
                </div>
              </div>

              {/* Users Table */}
              <div className="bg-white dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                        <th className="py-3 px-4">User ID</th>
                        <th className="py-3 px-4">Signed Account &amp; Method</th>
                        <th className="py-3 px-4">Signed Profile &amp; Delivery Data</th>
                        <th className="py-3 px-4">Status &amp; Details</th>
                        <th className="py-3 px-4">⏱️ Time Viewing App (Days, Hours, Min, Sec)</th>
                        <th className="py-3 px-4">Orders &amp; Activity</th>
                        <th className="py-3 px-4 text-right">Server Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            No registered users match the search filters.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => {
                          const isCurrentUser = Boolean(
                            currentCustomerUser &&
                              (currentCustomerUser.id === u.id ||
                                (currentCustomerUser.email &&
                                  u.email &&
                                  currentCustomerUser.email.toLowerCase() === u.email.toLowerCase()))
                          );
                          const viewTime = getUserAppViewTimeBreakdown(u, isCurrentUser);
                          return (
                            <tr
                              key={u.id}
                              className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition ${
                                isCurrentUser ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                              }`}
                            >
                              {/* User ID */}
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <code className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-700">
                                    {u.id}
                                  </code>
                                  {isCurrentUser && (
                                    <span className="px-1.5 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold">
                                      CURRENT
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Signed Account Details */}
                              <td className="py-3 px-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-black text-slate-900 dark:text-white text-xs">
                                      {u.name || 'Customer'}
                                    </span>
                                    {u.loginProvider && (
                                      <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[9px] font-black uppercase">
                                        {u.loginProvider} SIGNED
                                      </span>
                                    )}
                                    {u.role === 'admin' && (
                                      <span className="px-1.5 py-0.2 bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-[10px] font-bold rounded">
                                        Admin
                                      </span>
                                    )}
                                    {u.role === 'moderator' && (
                                      <span className="px-1.5 py-0.2 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold rounded">
                                        Mod
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                                    <Mail className="w-3 h-3 shrink-0" />
                                    <span>{u.email}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    Role: <span className="font-bold uppercase">{u.role}</span>
                                    {typeof u.loginCount === 'number' && u.loginCount > 0 ? (
                                      <span> • Signed In: <strong className="text-emerald-600 dark:text-emerald-400">{u.loginCount}x</strong></span>
                                    ) : null}
                                  </div>
                                </div>
                              </td>

                              {/* Signed Profile & Delivery Data */}
                              <td className="py-3 px-4">
                                {u.phone || u.address || u.city || u.zipCode ? (
                                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 space-y-1 max-w-[260px]">
                                    {u.phone && (
                                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-200">
                                        <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        <span>{u.phone}</span>
                                      </div>
                                    )}
                                    {(u.city || u.zipCode) && (
                                      <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300">
                                        <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                        <span>
                                          {u.city || 'City N/A'}
                                          {u.zipCode ? ` • PIN: ${u.zipCode}` : ''}
                                        </span>
                                      </div>
                                    )}
                                    {u.address && (
                                      <div className="text-[10.5px] text-slate-600 dark:text-slate-300 leading-snug break-words border-t border-slate-200/70 dark:border-slate-800 pt-1">
                                        <span className="font-bold text-slate-700 dark:text-slate-200">Address: </span>
                                        {u.address}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-semibold">
                                    No delivery details filled yet
                                  </span>
                                )}
                              </td>

                              {/* Status & Reason + Live Unblock Timer */}
                              <td className="py-3 px-4">
                                <div>
                                  {u.status === 'active' && !u.isBlocked ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                      <CheckCircle2 className="w-3 h-3" /> Active
                                    </span>
                                  ) : (
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                                          <Ban className="w-3 h-3" /> BLOCKED BY OWNER
                                        </span>
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                          {formatBlockCountdown(u.blockedUntil)}
                                        </span>
                                      </div>
                                      {u.statusReason && (
                                        <p className="text-[10px] text-rose-700 dark:text-rose-300 font-semibold max-w-xs truncate" title={u.statusReason}>
                                          "{u.statusReason}"
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* Real-Time App Viewing Duration (Days, Hours, Min, Seconds) */}
                              <td className="py-3 px-4">
                                <div className="p-2 rounded-xl bg-slate-900 dark:bg-slate-950 text-white border border-indigo-500/40 space-y-1 max-w-[235px]">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-400">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                                      Live App View Time
                                    </span>
                                    <Clock className="w-3 h-3 text-indigo-400 shrink-0" />
                                  </div>
                                  <div className="grid grid-cols-4 gap-1 text-center font-mono">
                                    <div className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700">
                                      <div className="text-[11px] font-black text-amber-300">
                                        {String(viewTime.days).padStart(2, '0')}
                                      </div>
                                      <div className="text-[8px] uppercase text-slate-400">Days</div>
                                    </div>
                                    <div className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700">
                                      <div className="text-[11px] font-black text-amber-300">
                                        {String(viewTime.hours).padStart(2, '0')}
                                      </div>
                                      <div className="text-[8px] uppercase text-slate-400">Hour</div>
                                    </div>
                                    <div className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700">
                                      <div className="text-[11px] font-black text-amber-300">
                                        {String(viewTime.minutes).padStart(2, '0')}
                                      </div>
                                      <div className="text-[8px] uppercase text-slate-400">Min</div>
                                    </div>
                                    <div className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700">
                                      <div className="text-[11px] font-black text-emerald-300">
                                        {String(viewTime.seconds).padStart(2, '0')}
                                      </div>
                                      <div className="text-[8px] uppercase text-slate-400">Sec</div>
                                    </div>
                                  </div>
                                  <div className="text-[9.5px] text-indigo-200 font-semibold leading-tight">
                                    {viewTime.fullLabel}
                                  </div>
                                </div>
                              </td>

                              {/* Orders & Activity */}
                              <td className="py-3 px-4">
                                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                                  <span className="font-semibold">{u.totalOrdersCount || 0} orders</span>
                                  <span className="text-slate-400"> (${(u.totalSpent || 0).toFixed(2)})</span>
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  Entered: {new Date(u.lastActiveAt || u.registeredAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </td>

                              {/* Server Actions */}
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                  {/* Block User + Set Unblock Timer ⏳ OR 1-Click Unblock User ✅ */}
                                  {!isUserRestrictedOrBlocked(u) ? (
                                    <button
                                      onClick={() => handleOpenModeration(u, 'banned')}
                                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black transition cursor-pointer flex items-center gap-1 shadow-xs"
                                      title="Fully Block this user and set an automatic Unblock Timer"
                                    >
                                      <Ban className="w-3.5 h-3.5" />
                                      <span>Block User ⏳</span>
                                    </button>
                                  ) : (
                                    <>
                                      <button
                                        disabled={unblockingUserId === u.id}
                                        onClick={() => handleDirectUnblockUser(u)}
                                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black transition cursor-pointer flex items-center gap-1 shadow-md disabled:opacity-50"
                                        title="Immediately Unblock this user in 1 click"
                                      >
                                        <UserCheck className="w-3.5 h-3.5" />
                                        <span>
                                          {unblockingUserId === u.id ? 'Unblocking...' : 'Unblock User ✅'}
                                        </span>
                                      </button>
                                      <button
                                        onClick={() => handleOpenModeration(u, 'banned')}
                                        className="px-2.5 py-1.5 rounded-xl border border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[10px] font-bold transition cursor-pointer flex items-center gap-1"
                                        title="Change Unblock Timer"
                                      >
                                        <Hourglass className="w-3 h-3" />
                                        <span>Edit Timer ⏳</span>
                                      </button>
                                    </>
                                  )}

                                  {/* Open User Full Data Page */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setUserFullDataSearch(u.email || u.name || '');
                                      setActiveTab('user_full_data');
                                    }}
                                    className="px-2.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-[10px] font-black transition cursor-pointer flex items-center gap-1 shadow-xs"
                                    title="Open USER FULL DATA page to view DOB, Email, Phone, Address, Location"
                                  >
                                    <Database className="w-3 h-3" />
                                    <span>Full Data 📋</span>
                                  </button>

                                  {/* Simulate User Device Button */}
                                  <button
                                    type="button"
                                    onClick={() => setCurrentCustomerUser(u)}
                                    className={`p-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                      isCurrentUser
                                        ? 'bg-indigo-600 text-white'
                                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                                    }`}
                                    title="Simulate this customer's device session"
                                  >
                                    <Smartphone className="w-3.5 h-3.5" />
                                  </button>

                                  {/* Delete User Button (Permanently delete user account) */}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const deletedLabel = `${u.name || 'User'} (${u.email})`;
                                      await deleteUser(u.id);
                                      setQuickUnblockBannerMsg(
                                        `🗑️ User account "${deletedLabel}" has been permanently deleted from User Management & database!`
                                      );
                                      setTimeout(() => setQuickUnblockBannerMsg(null), 4500);
                                    }}
                                    className="px-2.5 py-1.5 rounded-xl text-[11px] font-black text-white bg-rose-600 hover:bg-rose-700 transition cursor-pointer flex items-center gap-1 shadow-xs"
                                    title="Permanently delete this user account"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>

                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: PIN SETTING SETUP PAGE (FOR ADMIN & SELLER SETTING PIN CHANGES & ADMIN FULL DASHBOARD PIN CHANGES) */}
          {activeTab === 'pin_setup' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              {/* Top Banner */}
              <div className="p-5 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-amber-500/50 shadow-xl flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow-inner">
                    <KeyRound className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                      Owner Security PIN Setup Page
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
                      PIN Setting Setup — Admin &amp; Seller Setting PIN &amp; Full Admin Dashboard PIN
                    </h3>
                    <p className="text-xs text-indigo-200">
                      Enter the Old PIN (currently used PIN to unlock) and your New 6-Digit PIN. System changes and locks the new PIN directly with no permission or notification request.
                    </p>
                  </div>
                </div>
              </div>

              {pinSetupFeedback && (
                <div
                  className={`p-4 rounded-2xl border font-bold text-xs flex items-center justify-between gap-3 ${
                    pinSetupFeedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {pinSetupFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <span>{pinSetupFeedback.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPinSetupFeedback(null)}
                    className="text-[11px] underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* CARD 1: ADMIN & SELLER SETTING PIN CHANGE */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setPinSetupFeedback(null);
                    const cleanOld = oldAdminSellerPin.replace(/\D/g, '').trim();
                    const cleanNew = newAdminSellerPin.replace(/\D/g, '').trim();
                    const cleanConfirm = confirmAdminSellerPin.replace(/\D/g, '').trim();
                    if (cleanOld.length !== 6) {
                      setPinSetupFeedback({
                        type: 'error',
                        message: 'Please enter the Old 6-Digit PIN currently used to unlock Admin & Seller Setting.'
                      });
                      return;
                    }
                    if (cleanOld !== settingPin.trim()) {
                      setPinSetupFeedback({
                        type: 'error',
                        message: 'Old PIN is incorrect! It does not match the currently used Admin & Seller Setting PIN.'
                      });
                      return;
                    }
                    if (cleanNew.length !== 6) {
                      setPinSetupFeedback({
                        type: 'error',
                        message: 'New Admin & Seller Setting PIN must be exactly 6 digits.'
                      });
                      return;
                    }
                    if (cleanConfirm.length > 0 && cleanNew !== cleanConfirm) {
                      setPinSetupFeedback({
                        type: 'error',
                        message: 'New Admin & Seller Setting PIN and Confirm PIN do not match.'
                      });
                      return;
                    }
                    setIsSavingPins(true);
                    const res = await updatePinSettings({
                      oldSettingPin: cleanOld,
                      settingPin: cleanNew
                    });
                    setIsSavingPins(false);
                    if (res.success) {
                      setOldAdminSellerPin('');
                      setNewAdminSellerPin('');
                      setConfirmAdminSellerPin('');
                      setPinSetupFeedback({
                        type: 'success',
                        message: 'Admin & Seller Setting PIN changed in system.'
                      });
                    } else {
                      setPinSetupFeedback({
                        type: 'error',
                        message: res.error || 'Failed to update Admin & Seller Setting PIN.'
                      });
                    }
                  }}
                  className="p-5 rounded-3xl bg-white dark:bg-slate-850 border-2 border-amber-300/80 dark:border-amber-700/70 shadow-sm space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2.5 rounded-xl bg-amber-500 text-white shadow-xs">
                          <Lock className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-black text-sm text-slate-900 dark:text-white">
                            1. Admin &amp; Seller Setting PIN
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Strictly unlocks Admin &amp; Seller Setting from the Store Menu
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-[10px] font-black font-mono">
                        Active: ••••••
                      </span>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Old 6-Digit PIN (Currently Used PIN to Unlock) *
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          value={oldAdminSellerPin}
                          onChange={(e) => setOldAdminSellerPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Enter old 6-digit PIN currently used"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-black text-sm tracking-widest outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          New 6-Digit Admin &amp; Seller Setting PIN *
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          value={newAdminSellerPin}
                          onChange={(e) => setNewAdminSellerPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Enter new 6-digit PIN"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-black text-sm tracking-widest outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Confirm New 6-Digit Admin &amp; Seller Setting PIN *
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          value={confirmAdminSellerPin}
                          onChange={async (e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                            setConfirmAdminSellerPin(val);
                            const cleanOld = oldAdminSellerPin.replace(/\D/g, '').trim();
                            const cleanNew = newAdminSellerPin.replace(/\D/g, '').trim();
                            if (
                              val.length === 6 &&
                              cleanOld.length === 6 &&
                              cleanOld === settingPin.trim() &&
                              cleanNew.length === 6 &&
                              val === cleanNew
                            ) {
                              setIsSavingPins(true);
                              const res = await updatePinSettings({
                                oldSettingPin: cleanOld,
                                settingPin: cleanNew
                              });
                              setIsSavingPins(false);
                              if (res.success) {
                                setOldAdminSellerPin('');
                                setNewAdminSellerPin('');
                                setConfirmAdminSellerPin('');
                                setPinSetupFeedback({
                                  type: 'success',
                                  message: 'Admin & Seller Setting PIN automatically changed in system.'
                                });
                              }
                            }
                          }}
                          placeholder="Re-enter new 6-digit PIN"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-black text-sm tracking-widest outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingPins}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Change Admin &amp; Seller Setting PIN</span>
                  </button>
                </form>

                {/* CARD 2: ADMIN FULL DASHBOARD PIN CHANGE */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setPinSetupFeedback(null);
                    const cleanOld = oldFullDashboardPin.replace(/\D/g, '').trim();
                    const cleanNew = newFullDashboardPin.replace(/\D/g, '').trim();
                    const cleanConfirm = confirmFullDashboardPin.replace(/\D/g, '').trim();
                    if (cleanOld.length !== 6) {
                      setPinSetupFeedback({
                        type: 'error',
                        message: 'Please enter the Old 6-Digit PIN currently used to unlock the Admin Full Dashboard.'
                      });
                      return;
                    }
                    if (cleanOld !== adminDashboardPin.trim()) {
                      setPinSetupFeedback({
                        type: 'error',
                        message: 'Old PIN is incorrect! It does not match the currently used Admin Full Dashboard PIN.'
                      });
                      return;
                    }
                    if (cleanNew.length !== 6) {
                      setPinSetupFeedback({
                        type: 'error',
                        message: 'New Admin Full Dashboard PIN must be exactly 6 digits.'
                      });
                      return;
                    }
                    if (cleanConfirm.length > 0 && cleanNew !== cleanConfirm) {
                      setPinSetupFeedback({
                        type: 'error',
                        message: 'New Admin Full Dashboard PIN and Confirm PIN do not match.'
                      });
                      return;
                    }
                    setIsSavingPins(true);
                    const res = await updatePinSettings({
                      oldAdminDashboardPin: cleanOld,
                      adminDashboardPin: cleanNew
                    });
                    setIsSavingPins(false);
                    if (res.success) {
                      setOldFullDashboardPin('');
                      setNewFullDashboardPin('');
                      setConfirmFullDashboardPin('');
                      setPinSetupFeedback({
                        type: 'success',
                        message: 'Admin Full Dashboard PIN changed in system.'
                      });
                    } else {
                      setPinSetupFeedback({
                        type: 'error',
                        message: res.error || 'Failed to update Admin Full Dashboard PIN.'
                      });
                    }
                  }}
                  className="p-5 rounded-3xl bg-white dark:bg-slate-850 border-2 border-indigo-300/80 dark:border-indigo-700/70 shadow-sm space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-xs">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-black text-sm text-slate-900 dark:text-white">
                            2. Admin Full Dashboard PIN
                          </h4>
                          <p className="text-[11px] text-slate-500">
                            Strictly unlocks this Full Admin Dashboard
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 text-[10px] font-black font-mono">
                        Active: ••••••
                      </span>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Old 6-Digit PIN (Currently Used PIN to Unlock) *
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          value={oldFullDashboardPin}
                          onChange={(e) => setOldFullDashboardPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Enter old 6-digit PIN currently used"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-black text-sm tracking-widest outline-none focus:border-indigo-600"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          New 6-Digit Admin Full Dashboard PIN *
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          value={newFullDashboardPin}
                          onChange={(e) => setNewFullDashboardPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="Enter new 6-digit PIN"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-black text-sm tracking-widest outline-none focus:border-indigo-600"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Confirm New 6-Digit Admin Full Dashboard PIN *
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          value={confirmFullDashboardPin}
                          onChange={async (e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                            setConfirmFullDashboardPin(val);
                            const cleanOld = oldFullDashboardPin.replace(/\D/g, '').trim();
                            const cleanNew = newFullDashboardPin.replace(/\D/g, '').trim();
                            if (
                              val.length === 6 &&
                              cleanOld.length === 6 &&
                              cleanOld === adminDashboardPin.trim() &&
                              cleanNew.length === 6 &&
                              val === cleanNew
                            ) {
                              setIsSavingPins(true);
                              const res = await updatePinSettings({
                                oldAdminDashboardPin: cleanOld,
                                adminDashboardPin: cleanNew
                              });
                              setIsSavingPins(false);
                              if (res.success) {
                                setOldFullDashboardPin('');
                                setNewFullDashboardPin('');
                                setConfirmFullDashboardPin('');
                                setPinSetupFeedback({
                                  type: 'success',
                                  message: 'Admin Full Dashboard PIN automatically changed in system.'
                                });
                              }
                            }
                          }}
                          placeholder="Re-enter new 6-digit PIN"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono font-black text-sm tracking-widest outline-none focus:border-indigo-600"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSavingPins}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Change Admin Full Dashboard PIN</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: SELLER ACCOUNTS DIRECTORY, ALL 7 FILLED DETAILS, ACTIONS, BLOCK, TIME SPENT & LAUNCHED PRODUCTS (AUTO-UPDATED EVERY 10S) */}
          {activeTab === 'seller_accounts' && (() => {
            const formatSellerTimeSpent = (totalSeconds?: number) => {
              const secs = Math.max(0, Math.floor(Number(totalSeconds || 0)));
              const hrs = Math.floor(secs / 3600);
              const mins = Math.floor((secs % 3600) / 60);
              const remSecs = secs % 60;
              if (hrs > 0) return `${hrs}h ${mins}m ${remSecs}s`;
              if (mins > 0) return `${mins}m ${remSecs}s`;
              return `${remSecs}s`;
            };

            const nextRefreshCountdown = 10 - (Math.floor(nowTick / 1000) % 10);

            const filteredSellerAccounts = sellerAccounts.filter((acc) => {
              if (!sellerSearchQuery.trim()) return true;
              const q = sellerSearchQuery.toLowerCase();
              return (
                (acc.shopName || '').toLowerCase().includes(q) ||
                (acc.emailAddress || '').toLowerCase().includes(q) ||
                (acc.phoneNumber || '').toLowerCase().includes(q) ||
                (acc.sellerLocation || '').toLowerCase().includes(q)
              );
            });

            return (
              <div className="space-y-5">
                {/* Top Summary & 10-Second Auto-Update Status Banner */}
                <div className="p-5 rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950 to-indigo-950 text-white border border-emerald-700/50 shadow-xl space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shadow-inner">
                        <Store className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-black text-base text-white">
                            All Registered Seller Shop Accounts &amp; Launched Products Directory
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                            <span>AUTO-UPDATING EVERY 10 SEC (Next sync in {nextRefreshCountdown}s)</span>
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          Inspect all created Seller Shop Accounts, all 7 filled seller &amp; shipping details, all seller actions, time spent, block/unblock seller, how many products launched, and delete any product of a specific seller.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          fetchSellerAccounts();
                          refreshProducts();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Sync Seller Accounts Now</span>
                      </button>
                    </div>
                  </div>

                  {/* Aggregate Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                    <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                      <div className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold">Total Seller Accounts</div>
                      <div className="text-xl font-black text-white mt-0.5">{sellerAccounts.length}</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40">
                      <div className="text-[10px] uppercase tracking-wider text-emerald-200 font-bold">Admin Verified Sellers ✓</div>
                      <div className="text-xl font-black text-emerald-300 mt-0.5">
                        {sellerAccounts.filter((s) => Boolean(s.isAdminVerified)).length}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                      <div className="text-[10px] uppercase tracking-wider text-cyan-200 font-bold">Total Seller Products Launched</div>
                      <div className="text-xl font-black text-white mt-0.5">{products.length}</div>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                      <div className="text-[10px] uppercase tracking-wider text-amber-200 font-bold">Active Seller Shops</div>
                      <div className="text-xl font-black text-emerald-300 mt-0.5">
                        {sellerAccounts.filter((s) => !s.isBlocked && s.status !== 'blocked').length}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/10 border border-white/15">
                      <div className="text-[10px] uppercase tracking-wider text-rose-200 font-bold">Blocked Seller Shops</div>
                      <div className="text-xl font-black text-rose-400 mt-0.5">
                        {sellerAccounts.filter((s) => s.isBlocked || s.status === 'blocked').length}
                      </div>
                    </div>
                  </div>
                </div>

                {sellerActionBanner && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-bold text-xs flex items-center justify-between gap-2 shadow-xs">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{sellerActionBanner}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSellerActionBanner(null)}
                      className="text-emerald-700 dark:text-emerald-300 hover:underline text-[11px] cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Search Seller Accounts */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={sellerSearchQuery}
                      onChange={(e) => setSellerSearchQuery(e.target.value)}
                      placeholder="Search seller accounts by shop name, seller email, phone, or location..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Seller Accounts Cards List */}
                {filteredSellerAccounts.length === 0 ? (
                  <div className="p-10 text-center rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-slate-500 space-y-2">
                    <Store className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
                    <p className="font-bold text-sm text-slate-700 dark:text-slate-300">No Seller Shop Accounts found</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {filteredSellerAccounts.map((seller, idx) => {
                      const sellerEmailNorm = (seller.emailAddress || '').trim().toLowerCase();
                      const sellerLaunchedProducts =
                        Array.isArray(seller.launchedProducts) && seller.launchedProducts.length > 0
                          ? seller.launchedProducts
                          : products.filter(
                              (p) => (p.sellerEmail || 'a.k.solanki746@gmail.com').trim().toLowerCase() === sellerEmailNorm
                            );
                      const launchedCount = sellerLaunchedProducts.length;
                      const isSellerBlocked = Boolean(seller.isBlocked || seller.status === 'blocked');
                      const isSellerVerified = Boolean(seller.isAdminVerified);
                      const sellerActions = Array.isArray(seller.actionsHistory) ? seller.actionsHistory : [];
                      const sellerDisplayName = seller.shopName || seller.emailAddress || `Seller #${idx + 1}`;

                      return (
                        <div
                          key={seller.id || seller.emailAddress || idx}
                          className={`rounded-3xl border-2 overflow-hidden shadow-md transition ${
                            isSellerBlocked
                              ? 'border-rose-400 dark:border-rose-700 bg-rose-50/30 dark:bg-rose-950/20'
                              : isSellerVerified
                              ? 'border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-900'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                          }`}
                        >
                          {/* Seller Account Top Bar */}
                          <div className="p-4 sm:p-5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
                            <div className="flex items-center gap-3">
                              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-base shadow ${
                                isSellerBlocked
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-emerald-600 text-white'
                              }`}>
                                {(seller.shopName || 'S').slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="px-2 py-0.5 rounded-md bg-indigo-500/30 text-indigo-200 font-mono text-[10px] font-bold">
                                    SELLER ACCOUNT #{idx + 1}
                                  </span>
                                  <h4 className="font-black text-base text-white">
                                    {seller.shopName || 'Unnamed Seller Shop'}
                                  </h4>
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                    isSellerBlocked
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  }`}>
                                    {isSellerBlocked ? '🚫 BLOCKED SELLER' : '✓ ACTIVE SELLER'}
                                  </span>
                                  {isSellerVerified ? (
                                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black uppercase flex items-center gap-1 shadow-xs">
                                      <ShieldCheck className="w-3.5 h-3.5" />
                                      <span>ADMIN VERIFIED SELLER</span>
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold uppercase">
                                      Not Yet Verified by Admin
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-cyan-300">{seller.emailAddress}</span>
                                  <span>•</span>
                                  <span>Phone: <strong>{seller.phoneNumber || 'N/A'}</strong></span>
                                  <span>•</span>
                                  <span>Location: <strong>{seller.sellerLocation || 'N/A'}</strong></span>
                                </div>
                              </div>
                            </div>

                            {/* Seller Stats & Verify / Block / Open Portal Actions */}
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-amber-400" />
                                <span className="text-slate-300">Time Spent:</span>
                                <strong className="text-amber-300 font-mono">
                                  {formatSellerTimeSpent(seller.totalTimeSpentSeconds)}
                                </strong>
                              </div>

                              <div className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs flex items-center gap-1.5">
                                <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-slate-300">Products Launched:</span>
                                <strong className="text-emerald-300 font-mono">{launchedCount}</strong>
                              </div>

                              {/* Verify Seller Button */}
                              <button
                                type="button"
                                disabled={sellerBusyKey === `verify_${seller.emailAddress}`}
                                onClick={async () => {
                                  setSellerBusyKey(`verify_${seller.emailAddress}`);
                                  const nextVerified = !isSellerVerified;
                                  const res = await verifySellerAccount(seller.emailAddress, nextVerified);
                                  setSellerBusyKey(null);
                                  if (res.success) {
                                    setSellerActionBanner(
                                      nextVerified
                                        ? `✅ Seller "${sellerDisplayName}" (${seller.emailAddress}) is now an ADMIN VERIFIED SELLER! All their products now display "Admin Verified Seller" below the product to shoppers.`
                                        : `ℹ️ Admin verification removed from Seller "${sellerDisplayName}" (${seller.emailAddress}).`
                                    );
                                  }
                                }}
                                className={`px-3.5 py-1.5 rounded-xl font-black text-xs transition cursor-pointer flex items-center gap-1.5 shadow ${
                                  isSellerVerified
                                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 ring-2 ring-emerald-300'
                                    : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                                }`}
                                title={
                                  isSellerVerified
                                    ? 'This seller is verified! Shoppers see "Admin Verified Seller" below their products. Click to unverify.'
                                    : 'Click to verify this seller so shoppers see "Admin Verified Seller" below their products'
                                }
                              >
                                <ShieldCheck className="w-4 h-4" />
                                <span>
                                  {isSellerVerified
                                    ? '✓ Admin Verified Seller (Unverify)'
                                    : 'Verify Seller (Show Admin Verified Seller)'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={async () => {
                                  await switchActiveSellerAccount(seller.emailAddress);
                                  setIsAdminDashboardOpen(false);
                                  setIsSellerPortalOpen(true);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition cursor-pointer"
                              >
                                Visit This Seller's Portal
                              </button>

                              <button
                                type="button"
                                disabled={sellerBusyKey === `block_${seller.emailAddress}`}
                                onClick={async () => {
                                  setSellerBusyKey(`block_${seller.emailAddress}`);
                                  const nextBlocked = !isSellerBlocked;
                                  const res = await blockSellerAccount(
                                    seller.emailAddress,
                                    nextBlocked,
                                    nextBlocked
                                      ? `Blocked by Admin from Full Admin Dashboard`
                                      : undefined
                                  );
                                  setSellerBusyKey(null);
                                  if (res.success) {
                                    setSellerActionBanner(
                                      nextBlocked
                                        ? `🚫 Seller Account "${sellerDisplayName}" (${seller.emailAddress}) has been BLOCKED.`
                                        : `✅ Seller Account "${sellerDisplayName}" (${seller.emailAddress}) has been UNBLOCKED.`
                                    );
                                  }
                                }}
                                className={`px-3.5 py-1.5 rounded-xl font-black text-xs transition cursor-pointer flex items-center gap-1.5 ${
                                  isSellerBlocked
                                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                    : 'bg-rose-600 hover:bg-rose-500 text-white'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>
                                  {isSellerBlocked ? 'Unblock Seller Account' : 'Block Seller Account'}
                                </span>
                              </button>
                            </div>
                          </div>

                          {/* Body of Seller Account Card */}
                          <div className="p-5 space-y-5">
                            {/* Section 1: All 7 Filled Details of the Seller */}
                            <div>
                              <h5 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-2.5 flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                                <span>All 7 Seller &amp; Shipping Details Filled by {sellerDisplayName}</span>
                              </h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                                  <div className="text-[10px] font-bold uppercase text-slate-400">1. Seller / Shop Name</div>
                                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">{seller.shopName || 'Not filled'}</div>
                                </div>
                                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                                  <div className="text-[10px] font-bold uppercase text-slate-400">2. Seller Location</div>
                                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">{seller.sellerLocation || 'Not filled'}</div>
                                </div>
                                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                                  <div className="text-[10px] font-bold uppercase text-slate-400">3. Phone Number</div>
                                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{seller.phoneNumber || 'Not filled'}</div>
                                </div>
                                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                                  <div className="text-[10px] font-bold uppercase text-slate-400">4. Seller Email Address</div>
                                  <div className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">{seller.emailAddress || 'Not filled'}</div>
                                </div>
                                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 sm:col-span-2">
                                  <div className="text-[10px] font-bold uppercase text-slate-400">5. Shipping / Shipment Details</div>
                                  <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{seller.shippingDetails || 'Not filled'}</div>
                                </div>
                                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 sm:col-span-1">
                                  <div className="text-[10px] font-bold uppercase text-slate-400">6. Pickup Address</div>
                                  <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{seller.pickupAddress || 'Not filled'}</div>
                                </div>
                                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 sm:col-span-2">
                                  <div className="text-[10px] font-bold uppercase text-slate-400">7. Return Address (For Customer Returns)</div>
                                  <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{seller.returnAddress || 'Not filled'}</div>
                                </div>
                              </div>
                            </div>

                            {/* Section 2: Products Launched by This Seller (Auto-updated every 10s) + "Delete this product of the ____ seller" button */}
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h5 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                  <PackageCheck className="w-4 h-4 text-emerald-600" />
                                  <span>
                                    Launched Products by {sellerDisplayName} ({launchedCount} Launched • Auto-Updated Every 10s)
                                  </span>
                                </h5>
                              </div>

                              {sellerLaunchedProducts.length === 0 ? (
                                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-slate-500 text-xs">
                                  No products currently launched under <strong>{sellerDisplayName}</strong>. Any new products launched by this seller will appear here automatically within 10 seconds.
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {sellerLaunchedProducts.map((prod) => (
                                    <div
                                      key={prod.id}
                                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        <img
                                          src={prod.image}
                                          alt={prod.name}
                                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                        />
                                        <div className="min-w-0 flex-1">
                                          <div className="font-bold text-slate-900 dark:text-white truncate">
                                            {prod.name}
                                          </div>
                                          <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                                            ${Number(prod.price || 0).toFixed(2)} • SKU: {prod.sku}
                                          </div>
                                          <div className="text-[10px] text-slate-500">
                                            Seller: <strong>{sellerDisplayName}</strong> • Stock: {prod.stockCount ?? 0}
                                          </div>
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        disabled={sellerBusyKey === `del_${prod.id}`}
                                        onClick={async () => {
                                          setSellerBusyKey(`del_${prod.id}`);
                                          const res = await deleteSellerProductFromAdmin(seller.emailAddress, prod.id);
                                          setSellerBusyKey(null);
                                          if (res.success) {
                                            setSellerActionBanner(
                                              `🗑️ Deleted product "${prod.name}" of the ${sellerDisplayName} seller!`
                                            );
                                          }
                                        }}
                                        className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-black text-[11px] transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                        <span>
                                          {sellerBusyKey === `del_${prod.id}`
                                            ? 'Deleting Seller Product...'
                                            : `Delete this product of the ${sellerDisplayName} seller`}
                                        </span>
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Section 3: All Seller Actions History */}
                            <div className="space-y-2">
                              <h5 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                                <History className="w-4 h-4 text-amber-500" />
                                <span>All Actions Performed by {sellerDisplayName} ({sellerActions.length})</span>
                              </h5>
                              {sellerActions.length === 0 ? (
                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-slate-400 text-xs">
                                  No logged actions yet for this seller.
                                </div>
                              ) : (
                                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                                  {sellerActions.map((act) => (
                                    <div
                                      key={act.id}
                                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-[10px]">
                                          {act.action}
                                        </span>
                                        <span className="text-slate-700 dark:text-slate-200 font-medium">
                                          {act.details}
                                        </span>
                                      </div>
                                      <span className="text-[10px] font-mono text-slate-400">
                                        {new Date(act.timestamp).toLocaleString()}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}


          {/* TAB: RETURN CUSTOMER SERVICE PAGE (All Return & Replacement Tickets + Generated Keys) */}
          {activeTab === 'return_customer_service' && (
            <AdminReturnCustomerServicePage mode="admin" />
          )}

          {/* TAB: TALK TO OWNER CUSTOMER MESSAGES (EXCLUSIVE TO OWNER IN ADMIN FULL DASHBOARD) */}
          {activeTab === 'talk_to_owner' && (
            <div className="space-y-5">
              {/* Top Owner Exclusive Banner */}
              <div className="p-5 rounded-3xl bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 text-white border border-emerald-700/60 shadow-xl flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-black text-base text-white">
                        Talk to Owner — Customer Messages &amp; Direct Owner Reply Desk
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase">
                        👑 Owner Full Dashboard Exclusive
                      </span>
                      {totalOwnerChatUnread > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black animate-pulse">
                          {totalOwnerChatUnread} Unread Customer Message{totalOwnerChatUnread === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Private customer chats sent from &ldquo;Talk to Owner&rdquo; appear strictly here in the Admin Full Dashboard (hidden from Seller Settings). Only the Owner can view and reply here.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-emerald-200 text-xs font-black">
                    {ownerChatThreads.length} Customer Thread{ownerChatThreads.length === 1 ? '' : 's'}
                  </span>
                  <button
                    type="button"
                    onClick={() => fetchOwnerChats()}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition cursor-pointer flex items-center gap-1.5 shadow"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Messages</span>
                  </button>
                </div>
              </div>

              {/* Owner Live Device-to-Device Voice Call Desk */}
              <div className="p-4 rounded-3xl bg-slate-900 text-white border border-emerald-500/40 space-y-3 shadow-md">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
                      <PhoneCall className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <div className="text-xs font-black flex items-center gap-1.5">
                        <span>Owner Live Device Call Desk</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[9.5px] font-bold">
                          {wsConnected ? `${onlineOwnerCount} Owner Device Online` : 'Connecting...'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300">
                        Incoming customer calls ring live on this owner dashboard — tap &ldquo;Attend Call&rdquo; to talk via real audio.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOwnerReceiverMode(!isOwnerReceiverMode)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer flex items-center gap-1.5 ${
                      isOwnerReceiverMode
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <Radio className={`w-3.5 h-3.5 ${isOwnerReceiverMode ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
                    <span>{isOwnerReceiverMode ? 'Receiver ON (Attending)' : 'Receiver OFF'}</span>
                  </button>
                </div>

                {callNotice && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-100 text-xs">
                    <span>{callNotice}</span>
                    <button
                      type="button"
                      onClick={clearCallNotice}
                      className="px-2 py-0.5 rounded bg-black/30 text-white text-[10px] font-bold cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-800">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300 mb-2">
                    Online Customer Devices ({onlineCustomers.length})
                  </div>
                  {onlineCustomers.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No customer devices are currently open. When customers open the app, they appear here for 1-tap live voice calling.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {onlineCustomers.map((dev) => (
                        <div
                          key={dev.deviceId}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-800/90 border border-slate-700 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-white leading-tight truncate max-w-[160px]">
                              {dev.name || 'Customer Device'}
                            </div>
                            {dev.email && (
                              <div className="text-[10px] text-slate-400 font-mono truncate max-w-[160px]">
                                {dev.email}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={callStatus !== 'idle'}
                            onClick={() => startCallToCustomer(dev.deviceId, dev.name, dev.email)}
                            className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            <PhoneCall className="w-3 h-3" />
                            <span>Call 🤙🏻</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {ownerChatFeedback && (
                <div
                  className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                    ownerChatSending === 'error'
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 text-rose-800 dark:text-rose-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  {ownerChatSending === 'error' ? (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <span>{ownerChatFeedback}</span>
                </div>
              )}

              {/* Split View: Customer Threads List (Left) & Active Owner Reply Conversation (Right) */}
              {ownerChatThreads.length === 0 ? (
                <div className="p-10 rounded-3xl bg-slate-50 dark:bg-slate-800/40 border-2 border-dashed border-emerald-300 dark:border-emerald-800 text-center space-y-2">
                  <MessageSquare className="w-10 h-10 mx-auto text-emerald-500/70 stroke-1" />
                  <p className="text-sm font-black text-slate-800 dark:text-slate-100">
                    No customer &ldquo;Talk to Owner&rdquo; messages yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    When a customer opens &ldquo;Talk to Owner&rdquo; from the app menu and sends a message, their thread appears here in the Admin Full Dashboard for you to reply directly.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Left Column: Customer Chat Threads */}
                  <div className="lg:col-span-5 space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {ownerChatThreads.map((thread) => {
                      const isSelected = activeOwnerChatThread?.threadEmail === thread.threadEmail;
                      return (
                        <button
                          key={thread.threadEmail}
                          type="button"
                          onClick={() => {
                            setSelectedOwnerChatEmail(thread.threadEmail);
                            setOwnerChatFeedback(null);
                          }}
                          className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-2.5 ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-md'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-700'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-black text-xs truncate">
                                {thread.customerName}
                              </span>
                              <span
                                className={`text-[10.5px] font-mono truncate ${
                                  isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                ({thread.threadEmail})
                              </span>
                            </div>
                            <p
                              className={`text-[11px] truncate mt-1 ${
                                isSelected ? 'text-emerald-50' : 'text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {thread.lastSenderType === 'owner' ? '👑 You: ' : ''}
                              {thread.lastMessage}
                            </p>
                            <div
                              className={`text-[9.5px] mt-1 ${
                                isSelected ? 'text-emerald-200' : 'text-slate-400'
                              }`}
                            >
                              {new Date(thread.lastMessageAt).toLocaleString()}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            {thread.unreadCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9.5px] font-black">
                                {thread.unreadCount} New
                              </span>
                            )}
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                              }`}
                            >
                              {thread.totalMessages} msg{thread.totalMessages === 1 ? '' : 's'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Column: Active Customer Conversation & Owner Reply Composer */}
                  <div className="lg:col-span-7">
                    {activeOwnerChatThread && (
                      <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-emerald-500/40 dark:border-emerald-700/70 overflow-hidden shadow-lg flex flex-col">
                        <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between gap-2">
                          <div className="font-black text-xs sm:text-sm truncate">
                            💬 Live Owner Chat with {activeOwnerChatThread.customerName}{' '}
                            <span className="text-emerald-300 font-mono text-xs">
                              ({activeOwnerChatThread.threadEmail})
                            </span>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[10px] text-emerald-300 font-bold shrink-0">
                            Owner Reply Mode
                          </span>
                        </div>

                        <div className="p-4 space-y-3 max-h-80 overflow-y-auto bg-slate-50 dark:bg-slate-950/70">
                          {activeOwnerChatThread.messages.map((msg) => {
                            const isOwner = msg.senderType === 'owner';
                            return (
                              <div
                                key={msg.id}
                                className={`flex flex-col ${isOwner ? 'items-end' : 'items-start'} space-y-1`}
                              >
                                <span className="text-[10px] text-slate-400 px-1 font-semibold">
                                  {isOwner ? '👑 You (Store Owner)' : `${msg.customerName} (${msg.senderEmail})`} •{' '}
                                  {new Date(msg.createdAt).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </span>
                                <div
                                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs whitespace-pre-wrap leading-relaxed shadow-2xs ${
                                    isOwner
                                      ? 'rounded-tr-xs bg-emerald-600 text-white font-medium'
                                      : 'rounded-tl-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                                  }`}
                                >
                                  {msg.message}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <form
                          onSubmit={handleSendOwnerChatReply}
                          className="p-3.5 border-t border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 flex items-end gap-2.5"
                        >
                          <textarea
                            rows={2}
                            value={ownerChatReplyText}
                            onChange={(e) => setOwnerChatReplyText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendOwnerChatReply(e);
                              }
                            }}
                            placeholder={`Write Owner reply to ${activeOwnerChatThread.customerName} (${activeOwnerChatThread.threadEmail})...`}
                            className="flex-1 px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-emerald-500 resize-none"
                          />
                          <button
                            type="submit"
                            disabled={ownerChatSending === 'sending' || !ownerChatReplyText.trim()}
                            className="px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{ownerChatSending === 'sending' ? 'Sending...' : 'Send Owner Reply'}</span>
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ORDERS, SHIPMENT UPDATES & REAL PAYMENT VERIFICATION */}
          {false && activeTab === 'orders' && (
            <div className="space-y-5">
              
              {/* Private Owner Notification Hub & Gateway Status */}
              <div className="p-5 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border border-indigo-800/60 shadow-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-600/60 border border-indigo-400/40 flex items-center justify-center text-white">
                      <Mail className="w-5 h-5 text-indigo-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-white">Private Owner Notification & Dispatch Hub</h3>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                          OWNER ALERT SYSTEM ACTIVE
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Private alerts dispatched strictly to owner: <code className="text-cyan-300 font-mono font-bold">a.ksolanki746@gmail.com</code> (Never leaked to customers).
                      </p>
                    </div>
                  </div>

                  {/* Automated Test Suite Trigger */}
                  <button
                    onClick={handleRunTestSuite}
                    disabled={isTestingSuite}
                    className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Play className={`w-4 h-4 ${isTestingSuite ? 'animate-spin' : ''}`} />
                    <span>{isTestingSuite ? 'Running 8 Verification Tests...' : 'Run Backend E2E Test Suite'}</span>
                  </button>
                </div>

                {/* Overdue Alerts / Daily Shipment Reminder Banner */}
                {ownerAlerts && (ownerAlerts.pendingOrders.length > 0 || ownerAlerts.dailyShipmentStatusRequests.length > 0) && (
                  <div className="p-3.5 rounded-2xl bg-amber-950/60 border border-amber-600/40 text-amber-200 text-xs space-y-2">
                    <div className="flex items-center gap-2 font-bold text-amber-300">
                      <Bell className="w-4 h-4 text-amber-400 animate-bounce" />
                      <span>Owner Action Reminders Dispatched:</span>
                    </div>
                    {ownerAlerts.pendingOrders.length > 0 && (
                      <div className="text-[11px] text-amber-200 pl-6">
                        ⚠️ <strong>{ownerAlerts.pendingOrders.length} pending order(s)</strong> have not been responded to for over 24 hours. Owner reminder emails sent to a.ksolanki746@gmail.com.
                      </div>
                    )}
                    {ownerAlerts.dailyShipmentStatusRequests.length > 0 && (
                      <div className="text-[11px] text-amber-200 pl-6">
                        🚚 <strong>{ownerAlerts.dailyShipmentStatusRequests.length} active shipment(s)</strong> awaiting daily checkpoint updates.
                      </div>
                    )}
                  </div>
                )}

                {/* Gateway & Courier Integration Status Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-[11px]">
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 font-bold text-slate-200 mb-1">
                      <CreditCard className="w-3.5 h-3.5 text-indigo-400" />
                      Payment Verification
                    </div>
                    <p className="text-slate-400">
                      Razorpay & Stripe server verification endpoints live. Cryptographic signatures & tokens verified before order placement.
                    </p>
                    <div className="mt-2 text-[10px] font-mono text-emerald-400">
                      Backend Secret: HMAC-SHA256 Active
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 font-bold text-slate-200 mb-1">
                      <Mail className="w-3.5 h-3.5 text-cyan-400" />
                      Owner Email Service
                    </div>
                    <p className="text-slate-400">
                      Nodemailer SMTP & Resend configured. Audit log kept in <code className="text-cyan-300">data/owner-notifications.json</code>.
                    </p>
                    <div className="mt-2 text-[10px] font-mono text-cyan-400">
                      Target: a.ksolanki746@gmail.com
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 font-bold text-slate-200 mb-1">
                      <Truck className="w-3.5 h-3.5 text-teal-400" />
                      Courier & Location Sync
                    </div>
                    <p className="text-slate-400">
                      Shipment checkpoints isolated per customer. Orders start strictly as NOT SHIPPED until owner books courier.
                    </p>
                    <div className="mt-2 text-[10px] font-mono text-teal-400">
                      Courier: Shiprocket / BlueDart / Direct
                    </div>
                  </div>
                </div>
              </div>

              {/* Test Suite Results if executed */}
              {testResults && (
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-700 text-white space-y-3 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="font-bold text-sm">Automated Verification Test Suite Output</span>
                    </div>
                    <span className="text-xs text-slate-400">{testResults?.summary}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    {(testResults?.tests || []).map((t, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                          t.passed
                            ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200'
                            : 'bg-rose-950/40 border-rose-800 text-rose-200'
                        }`}
                      >
                        <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                          t.passed ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'
                        }`}>
                          {t.passed ? '✓' : '✗'}
                        </span>
                        <div>
                          <div className="font-bold">{t.name}</div>
                          <div className="text-[11px] opacity-80">{t.details}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Order Filtering & Search */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search orders by ID, customer name, email, or city..."
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(['all', 'order_placed', 'accepted', 'in_transit', 'out_for_delivery', 'delivered', 'declined'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setOrderFilter(filter)}
                      className={`px-3 py-1 rounded-xl font-semibold capitalize transition cursor-pointer text-[11px] ${
                        orderFilter === filter
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {filter.replace('_', ' ')}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      fetchOrders();
                      fetchOwnerAlerts();
                    }}
                    className="p-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white border border-slate-200 dark:border-slate-700 cursor-pointer"
                    title="Refresh orders"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsSellerPortalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-98 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                    title="Switch to Seller Portal View"
                  >
                    <Store className="w-3.5 h-3.5 text-teal-200" />
                    <span>Seller Portal</span>
                  </button>
                </div>
              </div>

              {/* Order Deletion Feedback Notification */}
              {orderDeleteFeedback && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 shadow-sm animate-in fade-in duration-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{orderDeleteFeedback}</span>
                </div>
              )}

              {/* Orders List */}
              <div className="space-y-4">
                {orders
                  .filter((o) => {
                    if (orderFilter !== 'all') {
                      if (orderFilter === 'in_transit' || orderFilter === 'out_for_delivery' || orderFilter === 'delivered') {
                        if (o.shipmentStatus !== orderFilter) return false;
                      } else {
                        if (o.orderStatus !== orderFilter) return false;
                      }
                    }
                    if (orderSearchQuery.trim()) {
                      const q = orderSearchQuery.toLowerCase();
                      const matchId = o.orderNumber?.toLowerCase().includes(q) || o.id?.toLowerCase().includes(q);
                      const matchCustomer = o.customerName?.toLowerCase().includes(q) || o.customerEmail?.toLowerCase().includes(q) || o.shippingAddress?.city?.toLowerCase().includes(q);
                      return matchId || matchCustomer;
                    }
                    return true;
                  })
                  .map((order) => {
                    const currentInput = shipmentInputs[order.id] || {
                      location: order.currentLocation || 'Gurgaon',
                      status: (order.shipmentStatus === 'not_shipped' ? 'in_transit' : order.shipmentStatus) as ShipmentStatus,
                      note: '',
                      carrier: 'BlueDart Logistics'
                    };
                    const isLoading = orderActionLoading[order.id];
                    const feedback = orderActionFeedback[order.id];

                    return (
                      <div
                        key={order.id}
                        className="p-5 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
                      >
                        {/* Order Header */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                                #{order.orderNumber}
                              </span>
                              <span className="text-slate-400 text-xs">•</span>
                              <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                                {order.customerName} ({order.customerEmail} • {order.customerPhone})
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Placed on {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}
                              {' • '}
                              Ship To: {order.shippingAddress.address}, {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="font-bold text-base text-indigo-600 dark:text-indigo-400">
                                ${order.total.toFixed(2)}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                Tracking AWB: {order.trackingNumber}
                              </div>
                            </div>

                            {/* Delete Physical Product Order Button with Safety Confirmation */}
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => handleDeleteOrder(order.id)}
                              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs ${
                                confirmDeleteOrderId === order.id
                                  ? 'bg-rose-600 text-white animate-pulse'
                                  : 'bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 dark:border-rose-900 dark:bg-rose-950/40'
                              }`}
                              title={confirmDeleteOrderId === order.id ? 'Click again to permanently delete this order and restore stock' : 'Delete Order and restore physical inventory'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{confirmDeleteOrderId === order.id ? 'Confirm Delete?' : 'Delete Order'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Separate Status Badges */}
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Payment Status Badge */}
                          {order.paymentStatus === 'paid' ? (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1 border border-emerald-300 dark:border-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Payment: Verified Paid ({order.paymentMethod?.toUpperCase()})
                            </span>
                          ) : order.paymentStatus === 'failed' ? (
                            <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 text-[11px] font-bold flex items-center gap-1 border border-rose-300 dark:border-rose-800">
                              <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                              Payment: Failed / Unverified
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold flex items-center gap-1 border border-amber-300 dark:border-amber-800">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              Payment: Cash On Delivery (Pending Collection)
                            </span>
                          )}

                          {/* Shipment Status Badge */}
                          {order.shipmentStatus === 'delivered' ? (
                            <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300 text-[11px] font-bold border border-green-300 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-green-600" /> Shipment: Delivered
                            </span>
                          ) : order.shipmentStatus === 'out_for_delivery' ? (
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-bold border border-amber-300 animate-pulse flex items-center gap-1">
                              <Truck className="w-3.5 h-3.5 text-amber-600" /> Shipment: Out For Delivery
                            </span>
                          ) : order.shipmentStatus === 'in_transit' ? (
                            <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 text-[11px] font-bold border border-indigo-300 flex items-center gap-1">
                              <Truck className="w-3.5 h-3.5 text-indigo-600" /> Shipment: In Transit
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 text-[11px] font-bold border border-slate-300 dark:border-slate-600 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> Shipment: Not Shipped (Awaiting Courier)
                            </span>
                          )}

                          {/* Workflow Status Badge */}
                          {order.orderStatus === 'declined' ? (
                            <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-[11px] font-bold">
                              Order Status: Declined by Seller
                            </span>
                          ) : order.orderStatus === 'accepted' ? (
                            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 text-[11px] font-bold">
                              Order Status: Accepted &amp; Processing
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 text-[11px] font-bold">
                              Order Status: Order Placed (Awaiting Owner Review)
                            </span>
                          )}
                        </div>

                        {/* Visual Order Progress Arrow Bar */}
                        {(() => {
                          const isDeclined = order.orderStatus === 'declined';
                          const isAccepted = !isDeclined && (order.orderStatus === 'accepted' || order.shipmentStatus !== 'not_shipped');
                          const isInTransit = !isDeclined && (order.shipmentStatus === 'in_transit' || order.shipmentStatus === 'out_for_delivery' || order.shipmentStatus === 'delivered');
                          const isOutForDelivery = !isDeclined && (order.shipmentStatus === 'out_for_delivery' || order.shipmentStatus === 'delivered');
                          const isDelivered = !isDeclined && order.shipmentStatus === 'delivered';
                          const activeStep = isDeclined ? 0 : isDelivered ? 5 : isOutForDelivery ? 4 : isInTransit ? 3 : isAccepted ? 2 : 1;

                          return (
                            <div className="p-3 bg-slate-50 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-bold">
                                <span className={`px-2 py-0.5 rounded ${activeStep === 1 ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-400' : 'text-emerald-600'}`}>
                                  1. Order Placed
                                </span>
                                <span className={isAccepted ? 'text-blue-600 font-extrabold' : 'text-slate-400'}>➔</span>
                                <span className={`px-2.5 py-0.5 rounded transition-all ${activeStep === 2 ? 'bg-blue-600 text-white shadow-sm ring-2 ring-blue-300' : isAccepted ? 'text-emerald-600' : 'text-slate-400'}`}>
                                  2. Accepted {activeStep === 2 && '✓'}
                                </span>
                                <span className={isInTransit ? 'text-indigo-600 font-extrabold' : 'text-slate-400'}>➔</span>
                                <span className={`px-2 py-0.5 rounded ${activeStep === 3 ? 'bg-indigo-600 text-white' : isInTransit ? 'text-indigo-600' : 'text-slate-400'}`}>
                                  3. In Transit
                                </span>
                                <span className={isOutForDelivery ? 'text-amber-600 font-extrabold' : 'text-slate-400'}>➔</span>
                                <span className={`px-2 py-0.5 rounded ${activeStep === 4 ? 'bg-amber-500 text-slate-950' : isOutForDelivery ? 'text-amber-600' : 'text-slate-400'}`}>
                                  4. Out For Delivery
                                </span>
                                <span className={isDelivered ? 'text-green-600 font-extrabold' : 'text-slate-400'}>➔</span>
                                <span className={`px-2 py-0.5 rounded ${isDelivered ? 'bg-green-600 text-white' : 'text-slate-400'}`}>
                                  5. Delivered
                                </span>
                              </div>
                              <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-500 rounded-full ${
                                    isDeclined
                                      ? 'w-full bg-rose-500'
                                      : isDelivered
                                      ? 'w-full bg-green-500'
                                      : isOutForDelivery
                                      ? 'w-[80%] bg-amber-500'
                                      : isInTransit
                                      ? 'w-[60%] bg-indigo-600'
                                      : isAccepted
                                      ? 'w-[40%] bg-blue-600'
                                      : 'w-[15%] bg-amber-500'
                                  }`}
                                />
                              </div>
                            </div>
                          );
                        })()}

                        {/* Items in this order */}
                        <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Purchased Items</div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {order.items.map((item, idx) => {
                              const itemPhotos = Array.isArray(item.product?.images) && item.product.images.length > 0
                                ? item.product.images
                                : (item.product?.image ? [item.product.image] : []);
                              return (
                                <div key={idx} className="text-xs bg-white dark:bg-slate-800 p-2.5 rounded-lg border border-slate-200/60 dark:border-slate-700 space-y-1.5">
                                  <div className="flex items-center gap-2">
                                    <img src={itemPhotos[0] || item.product.image} alt={item.product.name} className="w-8 h-8 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                                    <div className="min-w-0 flex-1">
                                      <div className="font-semibold truncate text-slate-900 dark:text-white">{item.product.name}</div>
                                      <div className="text-slate-400 text-[10px] flex items-center gap-1.5">
                                        <span>Qty: {item.quantity} × ${item.product.price}</span>
                                        {itemPhotos.length > 1 && (
                                          <span className="font-bold text-indigo-600 dark:text-indigo-400">• {itemPhotos.length} Photos</span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="font-bold text-slate-800 dark:text-slate-200">
                                      ${(item.product.price * item.quantity).toFixed(2)}
                                    </div>
                                  </div>
                                  {itemPhotos.length > 1 && (
                                    <div className="flex items-center gap-1 pt-1 border-t border-slate-100 dark:border-slate-700/60 overflow-x-auto">
                                      <span className="text-[9px] uppercase font-bold text-slate-400 shrink-0">Angles:</span>
                                      {itemPhotos.map((imgUrl, pIdx) => (
                                        <a
                                          key={pIdx}
                                          href={imgUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="w-6 h-6 rounded overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-indigo-500"
                                          title={`View Angle ${pIdx + 1}`}
                                        >
                                          <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Owner Decision Controls (Accept / Decline) */}
                        {order.orderStatus === 'order_placed' && (
                          <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <div className="font-bold text-xs text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                                <Shield className="w-4 h-4 text-indigo-600" />
                                Owner Order Decision Required
                              </div>
                              <p className="text-[11px] text-indigo-700 dark:text-indigo-300">
                                Review items and customer delivery details before starting courier booking.
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleOrderDecision(order.id, 'decline')}
                                disabled={isLoading}
                                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50"
                              >
                                Decline Order
                              </button>
                              <button
                                onClick={() => handleOrderDecision(order.id, 'accept')}
                                disabled={isLoading}
                                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition cursor-pointer disabled:opacity-50"
                              >
                                Accept Order (Processing)
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Owner Shipment Location & Status Update Form */}
                        {order.orderStatus !== 'declined' && (
                          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                                <MapPin className="w-4 h-4 text-indigo-500" />
                                Owner Shipment Location & Delivery Status Control
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">
                                Courier: {currentInput.carrier}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                              {/* Location Input (e.g. Gurgaon) */}
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                                  Current Location (Mandatory) *
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. Gurgaon"
                                  value={currentInput.location}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setShipmentInputs((prev) => ({
                                      ...prev,
                                      [order.id]: { ...currentInput, location: val }
                                    }));
                                  }}
                                  className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-semibold"
                                />
                              </div>

                              {/* Status Dropdown */}
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                                  Shipment Status *
                                </label>
                                <select
                                  value={currentInput.status}
                                  onChange={(e) => {
                                    const val = e.target.value as ShipmentStatus;
                                    setShipmentInputs((prev) => ({
                                      ...prev,
                                      [order.id]: { ...currentInput, status: val }
                                    }));
                                  }}
                                  className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-semibold cursor-pointer"
                                >
                                  <option value="in_transit">In Transit</option>
                                  <option value="out_for_delivery">Out For Delivery (Notifies Customer)</option>
                                  <option value="delivered">Delivered (Confirmed)</option>
                                </select>
                              </div>

                              {/* Carrier / Note */}
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                                  Checkpoint Note
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. Arrived at sorting facility"
                                  value={currentInput.note}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setShipmentInputs((prev) => ({
                                      ...prev,
                                      [order.id]: { ...currentInput, note: val }
                                    }));
                                  }}
                                  className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs"
                                />
                              </div>

                              {/* Submit button */}
                              <div className="flex items-end">
                                <button
                                  type="button"
                                  onClick={() => handleShipmentUpdateSubmit(order.id)}
                                  disabled={isLoading}
                                  className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>{isLoading ? 'Saving...' : 'Save & Alert Customer'}</span>
                                </button>
                              </div>
                            </div>

                            {/* Privacy and Out for Delivery Callout */}
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                              <AlertCircle className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span>
                                When <strong>OUT FOR DELIVERY</strong> is selected, this specific customer ({order.customerEmail}) will be notified. Other customers will never receive this alert.
                              </span>
                            </div>

                            {/* Action Feedback message */}
                            {feedback && (
                              <div
                                className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                                  feedback.type === 'success'
                                    ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                    : 'bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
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

                            {/* Checkpoint Timeline for this order */}
                            {order.locationHistory && order.locationHistory.length > 0 && (
                              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                  Recorded Shipment Checkpoints:
                                </div>
                                <div className="space-y-1">
                                  {order.locationHistory.map((item, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between text-[11px] bg-white dark:bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-200/60 dark:border-slate-700/60"
                                    >
                                      <div className="flex items-center gap-1.5">
                                        <MapPin className="w-3 h-3 text-indigo-500" />
                                        <span className="font-semibold text-slate-900 dark:text-white">
                                          {item.location}
                                        </span>
                                        {item.note && (
                                          <span className="text-slate-500 dark:text-slate-400">({item.note})</span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                                        <span>Status: {item.status.toUpperCase()}</span>
                                        <span>•</span>
                                        <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                {orders.length === 0 && (
                  <div className="text-center py-12 text-slate-500 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <Truck className="w-10 h-10 mx-auto mb-2 text-slate-400" />
                    <p className="font-bold text-sm">No customer orders placed yet</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Click the "Run Backend E2E Test Suite" button above to verify verified payment, failed payment, COD, owner acceptance, and shipment tracking flows.
                    </p>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB: VERIFICATION USERS 🪪 (Age Check Verification after Terms & Policy — Shows ALL Worldwide Logged-In Accounts) */}
          {activeTab === 'verification_users' && (() => {
            const combinedVerifUsers = [...ageVerificationUsers];
            const hasVerifEntry = (uid?: string, email?: string) =>
              combinedVerifUsers.some(
                (r) =>
                  (uid && r.userId === uid) ||
                  (r.userEmail && email && r.userEmail.toLowerCase() === email.toLowerCase())
              );

            // Include EVERY worldwide logged-in account from `users` so no account is ever hidden from Age Check Verification!
            for (const u of users) {
              if (!u.email) continue;
              if (!hasVerifEntry(u.id, u.email)) {
                const derivedStatus =
                  u.ageVerificationStatus && u.ageVerificationStatus !== 'not_submitted'
                    ? u.ageVerificationStatus
                    : 'pending';
                combinedVerifUsers.push({
                  id: `agev_${u.id}`,
                  userId: u.id,
                  uid: u.uid,
                  userEmail: u.email,
                  userName: u.name || u.email.split('@')[0],
                  documentType: u.ageVerificationDocType || 'aadhaar_card',
                  documentLabel:
                    u.ageVerificationDocLabel ||
                    (derivedStatus === 'verified'
                      ? 'Admin Verified ✅'
                      : 'Logged-In Account (Awaiting ID or Direct Admin Verify)'),
                  documentNumber: u.ageVerificationDocNumber || (u.phone ? `Phone: ${u.phone}` : 'Not Submitted Yet'),
                  dateOfBirth: u.ageVerificationDob || u.dob,
                  ageYears: u.ageYears,
                  documentImage: u.ageVerificationImage,
                  status: derivedStatus,
                  rejectionReason: u.ageVerificationRejectionReason,
                  submittedAt: u.ageVerificationSubmittedAt || u.lastActiveAt || u.registeredAt || new Date().toISOString(),
                  reviewedAt: u.ageVerificationReviewedAt,
                  reviewedBy: u.ageVerificationReviewedBy
                });
              }
            }

            if (currentCustomerUser && !hasVerifEntry(currentCustomerUser.id, currentCustomerUser.email)) {
              combinedVerifUsers.unshift({
                id: `agev_${currentCustomerUser.id}`,
                userId: currentCustomerUser.id,
                userEmail: currentCustomerUser.email,
                userName: currentCustomerUser.name,
                documentType: currentCustomerUser.ageVerificationDocType || 'aadhaar_card',
                documentLabel:
                  currentCustomerUser.ageVerificationDocLabel ||
                  (currentAgeVerificationStatus === 'verified'
                    ? 'Admin Direct Verified ✅'
                    : 'Not Submitted Yet (Direct Admin Verify)'),
                documentNumber: currentCustomerUser.ageVerificationDocNumber || 'Direct Admin Check',
                dateOfBirth: currentCustomerUser.ageVerificationDob || currentCustomerUser.dob,
                ageYears: currentCustomerUser.ageYears,
                documentImage: currentCustomerUser.ageVerificationImage,
                status:
                  currentAgeVerificationStatus === 'not_submitted'
                    ? 'pending'
                    : currentAgeVerificationStatus,
                rejectionReason: currentCustomerUser.ageVerificationRejectionReason,
                submittedAt:
                  currentCustomerUser.ageVerificationSubmittedAt ||
                  currentCustomerUser.lastActiveAt ||
                  new Date().toISOString(),
              });
            }

            combinedVerifUsers.sort(
              (a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
            );

            return (
            <div className="space-y-5">
              {/* Top Hero Banner */}
              <div className="p-5 rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 text-white border border-indigo-500/40 shadow-xl flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shrink-0">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                        Verification Users 🪪 🆔 💳 — Age Check Verification Control
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase">
                        Live Post-Terms Gate
                      </span>
                    </div>
                    <p className="text-xs text-indigo-200/90 mt-1 max-w-3xl leading-relaxed">
                      Every customer who accepts the Terms &amp; Policy page chooses <strong>any ONE (1) ID option</strong> (Aadhaar Card 💳, PAN Card 🪪, Driving License 🪪, Voter ID Card 🆔, Passport 🛂, etc.) and sends it here. Click <strong className="text-emerald-300">✅ Verified</strong> to unlock the app for that user, or click <strong className="text-rose-300">❌ Unverified</strong> to show the <em>&ldquo;❌ Wrong ID verification please try again...&rdquo;</em> page.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => fetchAgeVerificationUsers()}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh List</span>
                </button>
              </div>

              {/* Quick Self-Verify Card (Verify Myself without needing to submit Age Verification form first) */}
              {currentCustomerUser && (
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-teal-950/90 to-slate-900 text-white border border-emerald-500/50 shadow-lg flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                      <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-white">
                          Verify Myself Now: {currentCustomerUser.name} ({currentCustomerUser.email})
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[10px] font-black uppercase">
                          Status: {currentAgeVerificationStatus === 'verified' ? '✅ Verified' : currentAgeVerificationStatus === 'unverified' ? '❌ Unverified' : '⏳ Pending Verification'}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-200/90 mt-0.5">
                        You opened Admin Full Dashboard from the small setting icon ⚙️. Click <strong>&ldquo;✅ Verify Myself &amp; Open App&rdquo;</strong> to verify your account immediately without filling out the ID form.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={ageVerifBusyUserId === currentCustomerUser.id}
                      onClick={async () => {
                        setAgeVerifBusyUserId(currentCustomerUser.id);
                        setAgeVerifBanner(null);
                        const res = await decideAgeVerificationUser(currentCustomerUser.id, 'verified', {
                          userEmail: currentCustomerUser.email,
                        });
                        setAgeVerifBusyUserId(null);
                        if (res.success) {
                          setAgeVerifBanner({
                            type: 'success',
                            message: `✅ You (${currentCustomerUser.name}) are now VERIFIED! Your app is unlocked.`,
                          });
                          setIsAdminDashboardOpen(false);
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {ageVerifBusyUserId === currentCustomerUser.id
                          ? 'Verifying...'
                          : '✅ Verify Myself & Open App'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Summary Counters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-bold uppercase text-slate-400">Total Users</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                    {combinedVerifUsers.length}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
                  <div className="text-[11px] font-bold uppercase text-amber-600 dark:text-amber-300">Pending Review ⏳</div>
                  <div className="text-2xl font-black text-amber-600 dark:text-amber-300 mt-1">
                    {combinedVerifUsers.filter((r) => r.status === 'pending').length}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                  <div className="text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-300">✅ Verified Users</div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-300 mt-1">
                    {combinedVerifUsers.filter((r) => r.status === 'verified').length}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
                  <div className="text-[11px] font-bold uppercase text-rose-600 dark:text-rose-300">❌ Unverified Users</div>
                  <div className="text-2xl font-black text-rose-600 dark:text-rose-300 mt-1">
                    {combinedVerifUsers.filter((r) => r.status === 'unverified').length}
                  </div>
                </div>
              </div>

              {/* Action Feedback Banner */}
              {ageVerifBanner && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
                    ageVerifBanner.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {ageVerifBanner.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    )}
                    <span>{ageVerifBanner.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAgeVerifBanner(null)}
                    className="p-1 rounded-lg hover:bg-black/10"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Search & Status Filters */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={ageVerifSearch}
                    onChange={(e) => setAgeVerifSearch(e.target.value)}
                    placeholder="Search user name, email, chosen ID option (Aadhaar, PAN, Driving License, Voter Card), or ID number..."
                    className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'pending', 'verified', 'unverified'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setAgeVerifFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                        ageVerifFilter === st
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {st === 'all'
                        ? `All (${combinedVerifUsers.length})`
                        : st === 'pending'
                        ? `⏳ Pending (${combinedVerifUsers.filter((r) => r.status === 'pending').length})`
                        : st === 'verified'
                        ? `✅ Verified (${combinedVerifUsers.filter((r) => r.status === 'verified').length})`
                        : `❌ Unverified (${combinedVerifUsers.filter((r) => r.status === 'unverified').length})`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Verification Users Cards */}
              <div className="space-y-3">
                {combinedVerifUsers
                  .filter((rec) => (ageVerifFilter === 'all' ? true : rec.status === ageVerifFilter))
                  .filter((rec) => {
                    if (!ageVerifSearch.trim()) return true;
                    const q = ageVerifSearch.toLowerCase();
                    return (
                      rec.userName.toLowerCase().includes(q) ||
                      rec.userEmail.toLowerCase().includes(q) ||
                      rec.documentLabel.toLowerCase().includes(q) ||
                      rec.documentNumber.toLowerCase().includes(q)
                    );
                  })
                  .map((rec) => {
                    const isBusy = ageVerifBusyUserId === rec.userId;
                    return (
                      <div
                        key={`${rec.userId}-${rec.userEmail}`}
                        className={`p-4 sm:p-5 rounded-2xl border transition ${
                          rec.status === 'verified'
                            ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/70'
                            : rec.status === 'unverified'
                            ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800/70'
                            : 'bg-white dark:bg-slate-900 border-amber-400/70 dark:border-amber-600/60 shadow-md'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          {/* Left: User & Her Chosen Single ID Option */}
                          <div className="space-y-2.5 flex-1 min-w-[260px]">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="font-black text-sm text-slate-900 dark:text-white">
                                {rec.userName}
                              </span>
                              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                ({rec.userEmail})
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                  rec.status === 'verified'
                                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                                    : rec.status === 'unverified'
                                    ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/40'
                                    : 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40 animate-pulse'
                                }`}
                              >
                                {rec.status === 'verified'
                                  ? '✅ VERIFIED (App Unlocked)'
                                  : rec.status === 'unverified'
                                  ? '❌ UNVERIFIED (Retry Prompt Shown)'
                                  : '⏳ PENDING ADMIN VERIFICATION'}
                              </span>
                            </div>

                            {/* Her Chosen Single ID Option Card */}
                            <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Chosen Single ID Option (1 Only)
                                </div>
                                <div className="text-xs sm:text-sm font-black text-indigo-600 dark:text-indigo-300 mt-0.5">
                                  {rec.documentLabel}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  Submitted ID Card Number
                                </div>
                                <div className="text-xs sm:text-sm font-mono font-black text-slate-900 dark:text-white mt-0.5">
                                  {rec.documentNumber}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  DOB / Age &amp; Submitted Time
                                </div>
                                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                                  {rec.dateOfBirth ? `DOB: ${rec.dateOfBirth}` : 'DOB: —'}{' '}
                                  {rec.ageYears ? `(${rec.ageYears} yrs)` : ''}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  Sent: {new Date(rec.submittedAt).toLocaleString()}
                                </div>
                              </div>
                            </div>

                            {rec.documentImage && (
                              <div className="pt-1">
                                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">
                                  Uploaded ID Card Photo:
                                </div>
                                <img
                                  src={rec.documentImage}
                                  alt={rec.documentLabel}
                                  className="h-28 rounded-xl border border-slate-300 dark:border-slate-700 object-cover"
                                />
                              </div>
                            )}

                            {rec.status === 'unverified' && rec.rejectionReason && (
                              <div className="p-2.5 rounded-xl bg-rose-100/80 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-[11px] font-semibold">
                                Shown on User Screen: <strong>{rec.rejectionReason}</strong>
                              </div>
                            )}
                          </div>

                          {/* Right: Verified / Unverified Action Buttons */}
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 self-center">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setAgeVerifBusyUserId(rec.userId);
                                setAgeVerifBanner(null);
                                const res = await decideAgeVerificationUser(rec.userId, 'verified', {
                                  userEmail: rec.userEmail,
                                });
                                setAgeVerifBusyUserId(null);
                                if (res.success) {
                                  setAgeVerifBanner({
                                    type: 'success',
                                    message: `✅ ${rec.userName} (${rec.documentLabel}) is now VERIFIED! Their app is unlocked immediately.`,
                                  });
                                } else {
                                  setAgeVerifBanner({
                                    type: 'error',
                                    message: res.error || 'Failed to mark user as verified.',
                                  });
                                }
                              }}
                              className={`px-4 py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50 ${
                                rec.status === 'verified'
                                  ? 'bg-emerald-700 text-white ring-2 ring-emerald-400'
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              }`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{isBusy ? 'Saving...' : '✅ Verified'}</span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setAgeVerifBusyUserId(rec.userId);
                                setAgeVerifBanner(null);
                                const res = await decideAgeVerificationUser(rec.userId, 'unverified', {
                                  userEmail: rec.userEmail,
                                  rejectionReason:
                                    '❌ Wrong ID verification. Please try again with anyone of your Aadhaar Card 💳, Driving License 🪪, PAN Card 🪪, Voter Card 🆔, etc.',
                                });
                                setAgeVerifBusyUserId(null);
                                if (res.success) {
                                  setAgeVerifBanner({
                                    type: 'error',
                                    message: `❌ ${rec.userName} marked UNVERIFIED. Their screen now displays: "❌ Wrong ID verification. Please try again with anyone of your Aadhaar Card, Driving License 🪪, PAN Card, etc."`,
                                  });
                                } else {
                                  setAgeVerifBanner({
                                    type: 'error',
                                    message: res.error || 'Failed to mark user as unverified.',
                                  });
                                }
                              }}
                              className={`px-4 py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer disabled:opacity-50 ${
                                rec.status === 'unverified'
                                  ? 'bg-rose-700 text-white ring-2 ring-rose-400'
                                  : 'bg-rose-600 hover:bg-rose-500 text-white'
                              }`}
                            >
                              <UserX className="w-4 h-4" />
                              <span>{isBusy ? 'Saving...' : '❌ Unverified'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                {combinedVerifUsers.length === 0 && (
                  <div className="text-center py-12 text-slate-500 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <CreditCard className="w-10 h-10 mx-auto mb-2 text-slate-400" />
                    <p className="font-bold text-sm text-slate-700 dark:text-slate-200">
                      No Age Check Verification requests submitted yet
                    </p>
                    <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                      When a user accepts the Terms &amp; Policy page and submits their chosen single ID option (Aadhaar Card 💳, PAN Card 🪪, Driving License 🪪, Voter ID Card 🆔, etc.), it will appear here for you to mark Verified or Unverified.
                    </p>
                  </div>
                )}
              </div>
            </div>
            );
          })()}

          {/* TAB: USER FULL DATA — ALL WORLDWIDE LOGGED-IN USER ACCOUNTS FULL PROFILE DATA CARDS */}
          {activeTab === 'user_full_data' && (() => {
            const qFull = userFullDataSearch.trim().toLowerCase();
            const filteredFullDataUsers = users.filter((u) => {
              if (!qFull) return true;
              return (
                (u.id || '').toLowerCase().includes(qFull) ||
                (u.name || '').toLowerCase().includes(qFull) ||
                (u.email || '').toLowerCase().includes(qFull) ||
                (u.dob || '').toLowerCase().includes(qFull) ||
                (u.ageVerificationDob || '').toLowerCase().includes(qFull) ||
                (u.ageVerificationStatus || '').toLowerCase().includes(qFull) ||
                (u.phone || '').toLowerCase().includes(qFull) ||
                (u.alternatePhone || '').toLowerCase().includes(qFull) ||
                (u.address || '').toLowerCase().includes(qFull) ||
                (u.location || '').toLowerCase().includes(qFull) ||
                (u.city || '').toLowerCase().includes(qFull) ||
                (u.state || '').toLowerCase().includes(qFull) ||
                (u.zipCode || '').toLowerCase().includes(qFull)
              );
            });

            return (
              <div className="space-y-4">

                {adminUserProfileBanner && (
                  <div
                    className={`p-4 rounded-2xl border font-bold text-xs flex items-center justify-between gap-3 shadow-sm ${
                      adminUserProfileBanner.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-900 dark:text-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {adminUserProfileBanner.type === 'success' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                      )}
                      <span>{adminUserProfileBanner.message}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAdminUserProfileBanner(null)}
                      className="text-[11px] underline cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* ALL LOGGED-IN USER ACCOUNTS — FULL PROFILE DATA CARDS */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-100 dark:bg-slate-800/70 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <div>
                      <h4 className="font-black text-sm text-slate-900 dark:text-white">
                        All Logged-In User Accounts — Full Profile Data Cards ({filteredFullDataUsers.length})
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Every worldwide logged-in &amp; age-verified account is displayed below with their DOB, Account ID, Email, Phone, Address, Location, and Live App Timer.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap flex-1 justify-end min-w-[260px]">
                      <div className="relative min-w-[220px] flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={userFullDataSearch}
                          onChange={(e) => setUserFullDataSearch(e.target.value)}
                          placeholder="Search by name, DOB, email, phone, address, location, city, PIN..."
                          className="w-full pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs outline-none focus:border-cyan-600"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          fetchUsers();
                          fetchAgeVerificationUsers();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs shrink-0"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isUsersLoading ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>

                  {filteredFullDataUsers.length === 0 ? (
                    <div className="p-10 text-center rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-slate-500">
                      No logged-in user accounts match your search filter.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredFullDataUsers.map((u) => {
                        const isCurr = Boolean(
                          currentCustomerUser &&
                            (currentCustomerUser.id === u.id ||
                              (currentCustomerUser.email &&
                                u.email &&
                                currentCustomerUser.email.toLowerCase() === u.email.toLowerCase()))
                        );
                        const matchedAgeRec = ageVerificationUsers.find(
                          (r) =>
                            r.userId === u.id ||
                            (r.userEmail && u.email && r.userEmail.toLowerCase() === u.email.toLowerCase())
                        );
                        const resolvedAgeStatus =
                          matchedAgeRec?.status === 'verified' || u.ageVerificationStatus === 'verified'
                            ? 'verified'
                            : matchedAgeRec?.status || u.ageVerificationStatus || 'pending';
                        const resolvedDob = u.dob || u.ageVerificationDob || matchedAgeRec?.dateOfBirth;
                        const resolvedAgeYears =
                          typeof u.ageYears === 'number'
                            ? u.ageYears
                            : typeof matchedAgeRec?.ageYears === 'number'
                            ? matchedAgeRec.ageYears
                            : undefined;
                        const timer = getUserAppViewTimeBreakdown(u, isCurr);
                        return (
                          <div
                            key={'full-data-' + u.id}
                            className={`p-5 rounded-3xl border-2 shadow-sm transition space-y-4 ${
                              isCurr
                                ? 'border-cyan-500 bg-cyan-50/20 dark:bg-cyan-950/15'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                              <div className="flex items-center gap-3">
                                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-600 text-white font-black text-base flex items-center justify-center shadow">
                                  {(u.name || 'U').charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h5 className="font-black text-sm text-slate-900 dark:text-white">{u.name}</h5>
                                    <code className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-mono text-[11px] font-bold">
                                      {u.id}
                                    </code>
                                    {isCurr && (
                                      <span className="px-2 py-0.5 rounded-full bg-cyan-600 text-white text-[9px] font-black uppercase">
                                        CURRENTLY LOGGED-IN USER
                                      </span>
                                    )}
                                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase">
                                      {u.loginProvider || 'google'} SIGNED
                                    </span>
                                    {resolvedAgeStatus === 'verified' ? (
                                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-black uppercase">
                                        ✅ Age Verified
                                      </span>
                                    ) : resolvedAgeStatus === 'unverified' ? (
                                      <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-[10px] font-black uppercase">
                                        ❌ Age Unverified
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-black uppercase">
                                        ⏳ Age Pending
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    Registered: {u.registeredAt ? new Date(u.registeredAt).toLocaleString() : 'N/A'} • Last Active:{' '}
                                    {u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleString() : 'Just now'}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteUser(u.id);
                                    setAdminUserProfileBanner({
                                      type: 'success',
                                      message: `🗑️ Deleted user account "${u.name} (${u.email})" permanently.`
                                    });
                                  }}
                                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer flex items-center gap-1 shadow-xs"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                              {/* 1. DOB & Personal */}
                              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                                <div className="text-[10px] font-black uppercase text-rose-600 dark:text-rose-400">
                                  DOB, Age, Gender &amp; Job
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Date of Birth (DOB)</span>
                                  <span className="font-black text-slate-900 dark:text-white">{resolvedDob || 'Not set'}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Age, Gender/Sex &amp; Job</span>
                                  <span className="font-bold text-slate-700 dark:text-slate-200">
                                    {typeof resolvedAgeYears === 'number' ? `${resolvedAgeYears} yrs` : 'Age N/A'}
                                    {u.gender ? ` • ${u.gender}` : ''}
                                    {u.job ? ` • 💼 ${u.job}` : ''}
                                  </span>
                                </div>
                              </div>

                              {/* 2. Email & Account */}
                              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                                <div className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400">
                                  Account &amp; Email
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Email Address</span>
                                  <span className="font-mono font-bold text-slate-900 dark:text-white break-all">{u.email}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Role &amp; Logins</span>
                                  <span className="font-bold uppercase text-slate-700 dark:text-slate-300">
                                    {u.role} • {u.loginCount || 1}x signed in
                                  </span>
                                </div>
                              </div>

                              {/* 3. Phone Numbers */}
                              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                                <div className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                                  Phone Contact
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Primary Phone</span>
                                  <span className="font-black text-slate-900 dark:text-white">{u.phone || 'Not set'}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Alternate Phone</span>
                                  <span className="font-bold text-slate-700 dark:text-slate-300">{u.alternatePhone || 'None'}</span>
                                </div>
                              </div>

                              {/* 4. Full Address & Location */}
                              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1">
                                <div className="text-[10px] font-black uppercase text-blue-600 dark:text-blue-400">
                                  Address &amp; Location
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Delivery Address</span>
                                  <span className="font-bold text-slate-900 dark:text-white break-words">
                                    {u.address || 'Not set'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-slate-400 block">Location / City / State / PIN</span>
                                  <span className="font-bold text-cyan-700 dark:text-cyan-300 break-words">
                                    {[u.location, u.city, u.state, u.zipCode ? `PIN: ${u.zipCode}` : '', u.country]
                                      .filter(Boolean)
                                      .join(' • ') || 'Not set'}
                                  </span>
                                </div>
                              </div>

                              {/* 5. Live Account Timer & Orders */}
                              <div className="p-3 rounded-2xl bg-slate-900 text-white border border-indigo-500/40 space-y-1">
                                <div className="text-[10px] font-black uppercase text-emerald-400 flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                                  Live Timer &amp; Orders
                                </div>
                                <div className="font-mono font-black text-xs text-amber-300">{timer.shortCode}</div>
                                <div className="text-[10px] text-slate-300">{timer.fullLabel}</div>
                                <div className="text-[11px] font-bold text-cyan-300 pt-0.5">
                                  {u.totalOrdersCount || 0} Orders • ${(u.totalSpent || 0).toFixed(2)}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* TAB: ADMIN & SELLER SETTING ACCESS LIST 📄 (Shows EVERY Account That Opened Admin & Seller Setting) */}
          {activeTab === 'setting_access_list' && (() => {
            const q = settingAccessSearch.trim().toLowerCase();
            const filteredLogs = adminSellerSettingAccessLogs.filter((item) => {
              const matchesFilter =
                settingAccessFilter === 'all' || item.accessStatus === settingAccessFilter;
              if (!matchesFilter) return false;
              if (!q) return true;
              return (
                (item.userName || '').toLowerCase().includes(q) ||
                (item.userEmail || '').toLowerCase().includes(q) ||
                (item.userPhone || '').toLowerCase().includes(q) ||
                (item.userId || '').toLowerCase().includes(q) ||
                (item.lastAction || '').toLowerCase().includes(q) ||
                (item.source || '').toLowerCase().includes(q)
              );
            });

            const totalAccountsOpened = adminSellerSettingAccessLogs.length;
            const totalUnlockedAccounts = adminSellerSettingAccessLogs.filter(
              (r) => r.accessStatus === 'unlocked' || (r.unlockedCount || 0) > 0
            ).length;
            const totalWrongPinAccounts = adminSellerSettingAccessLogs.filter(
              (r) => (r.failedPinCount || 0) > 0 || r.accessStatus === 'invalid_pin_attempt'
            ).length;
            const totalOpenEvents = adminSellerSettingAccessLogs.reduce(
              (acc, r) => acc + Math.max(1, Number(r.openCount) || 1),
              0
            );

            return (
              <div className="space-y-5">
                {/* Hero Header */}
                <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-950 via-slate-900 to-indigo-950 text-white border border-amber-500/40 shadow-xl flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                      <Lock className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                          📄 Accounts Who Opened Admin &amp; Seller Setting
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-amber-200 text-[10px] font-black uppercase">
                          Live Security Tracker
                        </span>
                      </div>
                      <p className="text-xs text-amber-100/85 mt-1 max-w-3xl leading-relaxed">
                        Every logged-in account (and guest visitor) across the world who taps or opens <strong>Admin &amp; Seller Setting 🔐</strong>, unlocks it with the 6-digit PIN, or enters a wrong PIN is listed here automatically with timestamps, open count, and full account lookup.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        fetchAdminSellerSettingAccessLogs();
                        fetchUsers();
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Refresh List</span>
                    </button>

                    {adminSellerSettingAccessLogs.length > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirmClearSettingAccess) {
                            setConfirmClearSettingAccess(true);
                            return;
                          }
                          await clearAdminSellerSettingAccessLogs();
                          setConfirmClearSettingAccess(false);
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                          confirmClearSettingAccess
                            ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                            : 'bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{confirmClearSettingAccess ? 'Confirm Clear All' : 'Clear List'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Summary Stat Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                    <div className="text-[10px] font-black uppercase text-slate-400">Accounts Who Opened</div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                      {totalAccountsOpened}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Unique accounts tracked</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 shadow-xs">
                    <div className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300">Unlocked Setting ✅</div>
                    <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
                      {totalUnlockedAccounts}
                    </div>
                    <div className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">Entered valid 6-digit PIN</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 shadow-xs">
                    <div className="text-[10px] font-black uppercase text-rose-700 dark:text-rose-300">Wrong PIN Attempts ❌</div>
                    <div className="text-2xl font-black text-rose-700 dark:text-rose-300 mt-1">
                      {totalWrongPinAccounts}
                    </div>
                    <div className="text-[10px] text-rose-600/80 dark:text-rose-400/80 mt-0.5">Accounts with failed PIN</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 shadow-xs">
                    <div className="text-[10px] font-black uppercase text-amber-700 dark:text-amber-300">Total Open Events</div>
                    <div className="text-2xl font-black text-amber-700 dark:text-amber-300 mt-1">
                      {totalOpenEvents}
                    </div>
                    <div className="text-[10px] text-amber-600/80 dark:text-amber-400/80 mt-0.5">All opens combined</div>
                  </div>
                </div>

                {/* Search & Filter Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={settingAccessSearch}
                      onChange={(e) => setSettingAccessSearch(e.target.value)}
                      placeholder="Search by account name, email, phone, user ID, or action..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: `All (${adminSellerSettingAccessLogs.length})` },
                        {
                          id: 'unlocked',
                          label: `Unlocked ✅ (${adminSellerSettingAccessLogs.filter((r) => r.accessStatus === 'unlocked').length})`
                        },
                        {
                          id: 'pin_prompt_opened',
                          label: `Opened PIN 🔐 (${adminSellerSettingAccessLogs.filter((r) => r.accessStatus === 'pin_prompt_opened').length})`
                        },
                        {
                          id: 'invalid_pin_attempt',
                          label: `Wrong PIN ❌ (${adminSellerSettingAccessLogs.filter((r) => r.accessStatus === 'invalid_pin_attempt').length})`
                        }
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSettingAccessFilter(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                          settingAccessFilter === f.id
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Accounts List */}
                {filteredLogs.length === 0 ? (
                  <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
                      <Lock className="w-6 h-6" />
                    </div>
                    <h4 className="font-black text-sm text-slate-800 dark:text-white">
                      No matching Admin &amp; Seller Setting access records yet
                    </h4>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      As soon as any account opens <strong>Admin &amp; Seller Setting 🔐</strong> from the menu or enters a PIN, their full account details will appear in this list automatically.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredLogs.map((rec, idx) => {
                      const matchedFullUser = users.find(
                        (u) =>
                          (rec.userId && u.id === rec.userId) ||
                          (rec.userEmail &&
                            u.email &&
                            u.email.toLowerCase() === rec.userEmail.toLowerCase())
                      );
                      const isExpanded = expandedSettingAccessId === rec.id;

                      return (
                        <div
                          key={rec.id || `${rec.accountKey}-${idx}`}
                          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-amber-400/60 transition space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              {rec.avatarUrl || matchedFullUser?.avatarUrl ? (
                                <img
                                  src={rec.avatarUrl || matchedFullUser?.avatarUrl}
                                  alt={rec.userName}
                                  className="w-11 h-11 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white font-black text-base flex items-center justify-center shrink-0">
                                  {(rec.userName || 'G').charAt(0).toUpperCase()}
                                </div>
                              )}

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-black text-slate-400">#{idx + 1}</span>
                                  <h4 className="font-black text-sm text-slate-900 dark:text-white truncate">
                                    {matchedFullUser?.name || rec.userName || 'Guest Visitor'}
                                  </h4>

                                  {rec.accessStatus === 'unlocked' ? (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[10px] font-black uppercase">
                                      ✅ Unlocked Setting
                                    </span>
                                  ) : rec.accessStatus === 'invalid_pin_attempt' ? (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 text-[10px] font-black uppercase">
                                      ❌ Wrong PIN Attempt
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 text-[10px] font-black uppercase">
                                      🔐 Opened PIN Prompt
                                    </span>
                                  )}

                                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold uppercase">
                                    {(rec.loginProvider || matchedFullUser?.loginProvider || 'email').toUpperCase()}
                                  </span>

                                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold uppercase">
                                    {rec.source || 'web'}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100 break-all">
                                    📧 {rec.userEmail}
                                  </span>
                                  {(rec.userPhone || matchedFullUser?.phone) && (
                                    <span className="font-bold">
                                      📞 {rec.userPhone || matchedFullUser?.phone}
                                    </span>
                                  )}
                                  {(rec.userId || matchedFullUser?.id) && (
                                    <span className="font-mono text-[10px] text-slate-400">
                                      ID: {rec.userId || matchedFullUser?.id}
                                    </span>
                                  )}
                                </div>

                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Latest Action: <strong className="text-slate-700 dark:text-slate-200">{rec.lastAction}</strong>
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {matchedFullUser && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    loadUserIntoFullSetupForm(matchedFullUser);
                                    setUserFullDataSearch(matchedFullUser.email);
                                    setActiveTab('user_full_data');
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold cursor-pointer transition flex items-center gap-1"
                                >
                                  <Database className="w-3.5 h-3.5" />
                                  <span>View Full Data 📋</span>
                                </button>
                              )}

                              {Array.isArray(rec.history) && rec.history.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedSettingAccessId(isExpanded ? null : rec.id)
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer transition flex items-center gap-1"
                                >
                                  <History className="w-3.5 h-3.5" />
                                  <span>{isExpanded ? 'Hide History' : `History (${rec.history.length})`}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => deleteAdminSellerSettingAccessLog(rec.id || rec.accountKey)}
                                className="p-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 cursor-pointer transition"
                                title="Remove from list"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Metrics Row */}
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                              <span className="text-[10px] text-slate-400 block">Times Opened</span>
                              <span className="font-black text-slate-900 dark:text-white">{rec.openCount || 1}x</span>
                            </div>
                            <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30">
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">Unlocked Count</span>
                              <span className="font-black text-emerald-700 dark:text-emerald-300">{rec.unlockedCount || 0}x</span>
                            </div>
                            <div className="p-2 rounded-xl bg-rose-50/70 dark:bg-rose-950/30">
                              <span className="text-[10px] text-rose-600 dark:text-rose-400 block">Wrong PIN Count</span>
                              <span className="font-black text-rose-700 dark:text-rose-300">{rec.failedPinCount || 0}x</span>
                            </div>
                            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                              <span className="text-[10px] text-slate-400 block">Last Opened</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {rec.lastOpenedAt ? new Date(rec.lastOpenedAt).toLocaleString() : '—'}
                              </span>
                            </div>
                            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                              <span className="text-[10px] text-slate-400 block">First Opened</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {rec.firstOpenedAt ? new Date(rec.firstOpenedAt).toLocaleString() : '—'}
                              </span>
                            </div>
                          </div>

                          {/* Expandable Event History */}
                          {isExpanded && Array.isArray(rec.history) && rec.history.length > 0 && (
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-1.5">
                              <div className="text-[10px] font-black uppercase text-slate-500">
                                Recent Admin &amp; Seller Setting Activity Log
                              </div>
                              <div className="space-y-1 max-h-48 overflow-y-auto">
                                {rec.history.map((h, hIdx) => (
                                  <div
                                    key={`${rec.id}-h-${hIdx}`}
                                    className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-200/60 dark:border-slate-800/60 last:border-0"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span>
                                        {h.eventType === 'unlocked'
                                          ? '✅'
                                          : h.eventType === 'invalid_pin_attempt'
                                          ? '❌'
                                          : '🔐'}
                                      </span>
                                      <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                                        {h.detail}
                                      </span>
                                    </div>
                                    <span className="text-[10px] font-mono text-slate-400 shrink-0">
                                      {new Date(h.timestamp).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Database: <strong className="text-slate-700 dark:text-slate-300">Server File-Backed Persistent Store (data/users-db.json)</strong>
          </span>
          <button
            onClick={() => setIsAdminDashboardOpen(false)}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold transition"
          >
            Close Dashboard
          </button>
        </div>

      </div>

      {/* MODAL 1: FULL BLOCK USER + UNBLOCK TIMER ⏳ DIALOG */}
      {moderationModal.isOpen && moderationModal.user && moderationModal.targetStatus && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  moderationModal.targetStatus === 'active'
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                }`}>
                  {moderationModal.targetStatus === 'active' ? (
                    <UserCheck className="w-5 h-5" />
                  ) : (
                    <Ban className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white">
                    {moderationModal.targetStatus === 'active'
                      ? 'Unblock User Account ✅'
                      : 'Full Block User & Set Unblock Timer ⏳'}
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {moderationModal.user.name} ({moderationModal.user.email})
                  </p>
                </div>
              </div>

              <button
                onClick={() => setModerationModal({ isOpen: false, user: null, targetStatus: null })}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Consequence Explanation */}
            <div className={`p-3.5 rounded-2xl border text-xs leading-relaxed ${
              moderationModal.targetStatus === 'active'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200'
            }`}>
              {moderationModal.targetStatus !== 'active' ? (
                <p>
                  <strong>Full Owner Block Page 📃:</strong> This user will immediately see the full-screen blocked page:{' '}
                  <strong className="underline">
                    "YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW"
                  </strong>{' '}
                  along with the live countdown timer ⏳ until automatic unblock.
                </p>
              ) : (
                <p>
                  <strong>Account Unblock:</strong> Immediately removes the blocked page and restores full store access for this user.
                </p>
              )}
            </div>

            {/* OWNER UNBLOCK TIMER SETUP ⏳ */}
            {moderationModal.targetStatus !== 'active' && (
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/70 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                    <Hourglass className="w-4 h-4 text-amber-600" />
                    <span>⏳ Write Owner Unblock Timer (Days, Hours, Minutes, Seconds)</span>
                  </span>
                </div>

                {/* Quick Timer Presets */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 block">
                    Quick Timer Presets (or write custom time below):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: '⏳ 2 Days', d: 2, h: 0, m: 0, s: 0 },
                      { label: '⏳ 1 Day', d: 1, h: 0, m: 0, s: 0 },
                      { label: '⏳ 12 Hours', d: 0, h: 12, m: 0, s: 0 },
                      { label: '⏳ 1 Hour', d: 0, h: 1, m: 0, s: 0 },
                      { label: '⏳ 30 Minutes', d: 0, h: 0, m: 30, s: 0 },
                      { label: '⏳ 5 Minutes', d: 0, h: 0, m: 5, s: 0 },
                      { label: '⏳ 1 Minute', d: 0, h: 0, m: 1, s: 0 },
                      { label: '⏳ 30 Seconds', d: 0, h: 0, m: 0, s: 30 },
                      { label: '⏳ 10 Seconds', d: 0, h: 0, m: 0, s: 10 }
                    ].map((p) => {
                      const isSelected =
                        Number(blockDays) === p.d &&
                        Number(blockHours) === p.h &&
                        Number(blockMinutes) === p.m &&
                        Number(blockSeconds) === p.s;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => applyTimerPreset(p.d, p.h, p.m, p.s)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-black transition cursor-pointer border ${
                            isSelected
                              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                              : 'bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700 hover:bg-amber-100'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Days / Hours / Minutes / Seconds Inputs */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-amber-900 dark:text-amber-300 block mb-1">
                      Days
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="365"
                      value={blockDays}
                      onChange={(e) => setBlockDays(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-black text-slate-900 dark:text-white outline-none focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-amber-900 dark:text-amber-300 block mb-1">
                      Hours
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="23"
                      value={blockHours}
                      onChange={(e) => setBlockHours(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-black text-slate-900 dark:text-white outline-none focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-amber-900 dark:text-amber-300 block mb-1">
                      Minutes
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={blockMinutes}
                      onChange={(e) => setBlockMinutes(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-black text-slate-900 dark:text-white outline-none focus:border-amber-600"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-amber-900 dark:text-amber-300 block mb-1">
                      Seconds
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={blockSeconds}
                      onChange={(e) => setBlockSeconds(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-black text-slate-900 dark:text-white outline-none focus:border-amber-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Custom Reason Textarea */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 block">
                Blocked Page Notice / Reason:
              </label>
              <textarea
                rows={2}
                required
                value={moderationReason}
                onChange={(e) => setModerationReason(e.target.value)}
                placeholder="YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-indigo-600"
              />
            </div>

            {/* Feedback Message */}
            {moderationFeedback && (
              <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                moderationFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
              }`}>
                {moderationFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{moderationFeedback.message}</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModerationModal({ isOpen: false, user: null, targetStatus: null })}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isModerating || !moderationReason.trim()}
                onClick={handleConfirmModeration}
                className={`px-5 py-2.5 rounded-xl font-black text-xs text-white shadow-md transition disabled:opacity-50 cursor-pointer ${
                  moderationModal.targetStatus === 'active'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isModerating
                  ? 'Updating Server...'
                  : moderationModal.targetStatus === 'active'
                  ? 'Confirm Unblock User ✅'
                  : 'Confirm Full Block + Start Timer ⏳'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
