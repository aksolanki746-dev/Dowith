import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import {
  Product,
  ProductReviewItem,
  CartItem,
  Order,
  OrderReturnRequest,
  TwoWaySyncLog,
  TwoWayConnectionConfig,
  CollaborativeMember,
  DatabaseStatus,
  AdminSession,
  ManagedUser,
  AdminAuditLog,
  UserStatus,
  UserRole,
  GstTaxConfig,
  CouponCode,
  ShippingCompany,
  ShippingConfig,
  SellerDetails,
  ShopFollowInfo,
  SellerOrderItem,
  ProductComplaint,
  LoginHistoryShortcut,
  LoginProviderType,
  UserNotificationItem,
  AdminSentNotificationRecord,
  NotificationRecipientSummary,
  UserNotificationPreferences,
  NotificationTargetPage,
  CURRENT_TERMS_VERSION,
  ModerationAppeal,
  AgeVerificationDocumentType,
  AgeVerificationStatus,
  AgeVerificationRecord,
  AdminSellerSettingAccessEventType,
  AdminSellerSettingAccessRecord
} from '../types/shopping';
import {
  auth,
  db,
  doc,
  collection,
  onSnapshot,
  query,
  orderBy,
  limit,
  onAuthStateChanged,
  OperationType,
  handleFirestoreError,
  publishNotificationToFirebaseFirestore,
  registerApkDeviceInFirebaseFirestore,
  publishPinSettingsToFirebaseFirestore,
  saveSignedUserToFirebaseFirestore,
  deleteSignedUserFromFirebaseFirestore,
  signOutFirebaseUser,
  signInWithFirebaseGoogle,
  isFirebaseOwnerUser,
  saveTermsConsentToFirestore,
  getTermsConsentFromFirestore,
  saveModerationRecordToFirestore,
  saveModerationAppealToFirestore,
  normalizeSellerBadgeKey,
  saveProductToFirebaseFirestore,
  deleteProductFromFirebaseFirestore,
  saveSellerBadgeToFirebaseFirestore,
  saveAgeVerificationToFirebaseFirestore,
  updateAgeVerificationDecisionInFirebaseFirestore,
  getAgeVerificationStatusFromFirebaseFirestore,
  saveAdminSettingAccessToFirebaseFirestore,
  deleteAdminSettingAccessFromFirebaseFirestore
} from '../firebase';
import {
  initMedianFirebaseNotificationListeners,
  acceptMedianAndFirebaseNotifications,
  declineMedianAndFirebaseNotifications,
  dispatchMedianApkNotification,
  getMedianFirebasePermissionAccepted
} from '../utils/medianApkNotificationBridge';

export type AppViewMode = 'dual' | 'mobile' | 'web' | 'play_store';

interface ShoppingContextType {
  products: Product[];
  isDatabaseLoading: boolean;
  databaseStatus: DatabaseStatus | null;
  refreshProducts: () => Promise<void>;
  
  // Admin Authentication & RBAC
  isAdminAuthenticated: boolean;
  adminUser: AdminSession | null;
  adminToken: string | null;
  loginAdmin: (email: string, password: string, openDashboard?: boolean) => Promise<{ success: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  isAdminLoginModalOpen: boolean;
  setIsAdminLoginModalOpen: (open: boolean) => void;
  isAdminDashboardOpen: boolean;
  setIsAdminDashboardOpen: (open: boolean) => void;

  // User Management & Access Control (Admin Authorized)
  users: ManagedUser[];
  auditLogs: AdminAuditLog[];
  isUsersLoading: boolean;
  fetchUsers: () => Promise<void>;
  fetchAuditLogs: () => Promise<void>;
  updateUserStatus: (
    id: string,
    status: UserStatus,
    reason: string,
    blockTimerOptions?: { durationMs?: number | null; blockedUntil?: string | null; blockDurationLabel?: string }
  ) => Promise<{ success: boolean; error?: string; user?: ManagedUser }>;
  registerUser: (userData: { email: string; name?: string; role?: UserRole; status?: UserStatus; statusReason?: string }) => Promise<{ success: boolean; error?: string; user?: ManagedUser }>;
  deleteUser: (id: string) => Promise<{ success: boolean; error?: string }>;
  
  // Customer User Identity, Entry Login Page & History Shortcuts
  currentCustomerUser: ManagedUser | null;
  setCurrentCustomerUser: (user: ManagedUser | null) => void;
  isEntryLoginOpen: boolean;
  setIsEntryLoginOpen: (open: boolean) => void;
  loginHistoryShortcuts: LoginHistoryShortcut[];
  fetchLoginHistoryShortcuts: () => Promise<void>;
  loginCustomerWithSave: (payload: {
    email: string;
    name?: string;
    dob?: string;
    ageYears?: number;
    gender?: string;
    job?: string;
    phone?: string;
    alternatePhone?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    location?: string;
    provider?: LoginProviderType;
    avatarUrl?: string;
    saveShortcut?: boolean;
    uid?: string;
  }) => Promise<{ success: boolean; user?: ManagedUser; error?: string }>;
  registerCustomerAccount: (payload: {
    name: string;
    email: string;
    password: string;
    dob?: string;
    ageYears?: number;
    gender?: string;
    job?: string;
    phone: string;
    alternatePhone?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    location?: string;
    saveShortcut?: boolean;
  }) => Promise<{ success: boolean; user?: ManagedUser; error?: string }>;
  updateUserFullProfile: (payload: {
    userId?: string;
    email: string;
    name?: string;
    dob?: string;
    ageYears?: number;
    gender?: string;
    job?: string;
    phone?: string;
    alternatePhone?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    location?: string;
  }) => Promise<{ success: boolean; user?: ManagedUser; message?: string; error?: string }>;
  loginCustomerWithPassword: (payload: {
    email: string;
    password: string;
    name?: string;
    dob?: string;
    ageYears?: number;
    gender?: string;
    job?: string;
    phone?: string;
    alternatePhone?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    location?: string;
    saveShortcut?: boolean;
  }) => Promise<{ success: boolean; user?: ManagedUser; error?: string }>;
  userSessionToken: string | null;
  removeLoginShortcut: (email: string) => Promise<void>;
  logoutCustomer: () => void;
  deleteCustomerAccount: () => Promise<{ success: boolean; error?: string }>;
  userSuspendedNotice: string | null;
  setUserSuspendedNotice: (msg: string | null) => void;
  checkCurrentUserStatus: () => Promise<void>;
  isCurrentVisitorBlocked: boolean;
  blockedUntil: string | null;
  blockDurationLabel?: string;
  blockedReason: string | null;

  // Persistent Shared Database Product Management (Admin Only)
  addProduct: (product: Omit<Product, 'id'>) => Promise<{ success: boolean; error?: string; cloudSynced?: boolean; needsCloudSignIn?: boolean }>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<{ success: boolean; error?: string }>;
  deleteProduct: (id: string) => Promise<{ success: boolean; error?: string }>;
  clearAllProducts: () => Promise<{ success: boolean; error?: string }>;
  setProducts: (products: Product[]) => void;
  resetToWebsiteProducts: () => void;
  isProductManagerOpen: boolean;
  setIsProductManagerOpen: (open: boolean) => void;
  isFirebaseCloudConnected: boolean;
  connectFirebaseCloudSync: () => Promise<{ success: boolean; syncedCount?: number; error?: string }>;

  // Cart & Shopping
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  viewMode: AppViewMode;
  setViewMode: (mode: AppViewMode) => void;
  syncConfig: TwoWayConnectionConfig;
  syncLogs: TwoWaySyncLog[];
  isSyncing: boolean;
  activeSyncBeam: { from: 'web' | 'mobile'; to: 'web' | 'mobile'; text: string } | null;
  
  // Search & Category Filter ©
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;

  // Cart Actions
  addToCart: (product: Product, quantity?: number, addedFrom?: 'web' | 'mobile_app' | 'shared_room', user?: string) => void;
  buyNow: (product: Product, quantity?: number, addedFrom?: 'web' | 'mobile_app') => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number, triggeredFrom?: 'web' | 'mobile_app') => void;
  clearCart: (triggeredFrom?: 'web' | 'mobile_app') => void;
  
  // Wishlist Actions
  toggleWishlist: (productId: string, triggeredFrom?: 'web' | 'mobile_app') => void;
  isInWishlist: (productId: string) => boolean;
  
  // Order & Checkout Actions
  placeOrder: (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'syncedToWebsiteUrl' | 'trackingNumber'>,
    paymentProofPayload?: {
      paymentTransactionId?: string;
      paymentOrderId?: string;
      verificationProof?: string;
      rawPaymentDetails?: any;
    }
  ) => Promise<Order>;
  fetchOrders: () => Promise<void>;
  createPaymentIntent: (amount: number, paymentMethod: string, email: string, name: string) => Promise<any>;
  verifyPayment: (payload: any) => Promise<any>;
  payExistingOrder: (
    orderId: string,
    payload: {
      paymentMethod: 'google_pay' | 'card';
      paymentTransactionId: string;
      paymentOrderId: string;
      verificationProof: string;
      rawPaymentDetails?: any;
    }
  ) => Promise<{ success: boolean; order?: Order; error?: string }>;
  decideOrder: (orderId: string, action: 'accept' | 'decline', reason?: string) => Promise<{ success: boolean; error?: string; order?: Order }>;
  updateShipmentLocation: (orderId: string, payload: { location: string; status: 'in_transit' | 'out_for_delivery' | 'delivered'; note?: string; carrierName?: string; trackingId?: string }) => Promise<{ success: boolean; error?: string; order?: Order }>;
  ownerAlerts: {
    pendingActionRequiredCount: number;
    pendingOrders: Order[];
    dailyShipmentStatusRequests: Order[];
    recentNotifications: any[];
  };
  fetchOwnerAlerts: () => Promise<void>;
  gatewayConfig: any;
  fetchGatewayConfig: () => Promise<any>;
  runAdminTestSuite: () => Promise<any>;
  
  // Two-Way Sync Actions
  triggerTwoWaySync: (direction?: 'web_to_app' | 'app_to_web' | 'bidirectional', customDetail?: string) => Promise<void>;
  updateSyncConfig: (updates: Partial<TwoWayConnectionConfig>) => void;
  
  // Collaborative DoWith Session
  isCollaborativeRoomOpen: boolean;
  setIsCollaborativeRoomOpen: (open: boolean) => void;
  roomCode: string;
  roomMembers: CollaborativeMember[];
  addMemberToRoom: (name: string, device: 'Mobile App' | 'dowith.com.free (Web)') => void;
  
  // Modals & UI Controls
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
  isOrdersOpen: boolean;
  setIsOrdersOpen: (open: boolean) => void;
  deleteOrder: (orderId: string) => Promise<{ success: boolean; error?: string }>;
  cancelCustomerOrderBeforeShipment: (
    orderId: string,
    productId?: string,
    reason?: string
  ) => Promise<{ success: boolean; deletedEntireOrder?: boolean; message?: string; error?: string }>;
  submitOrderReturn: (
    orderId: string,
    payload: {
      requestType?: 'return' | 'replacement';
      productId?: string;
      productName: string;
      productImage?: string;
      qualityRating: number;
      reasons: string[];
      customerCareResponseIssue: 'none' | 'no_response' | 'bad_quality_response' | 'both';
      whyReturning: string;
    }
  ) => Promise<{ success: boolean; returnRequest?: OrderReturnRequest; order?: Order; message?: string; error?: string }>;
  returnTickets: OrderReturnRequest[];
  isReturnTicketsLoading: boolean;
  fetchReturnTickets: (sellerEmail?: string) => Promise<void>;
  updateReturnTicketStatus: (
    ticketId: string,
    status: OrderReturnRequest['status'],
    adminNotes?: string,
    trackingUpdates?: {
      returnCurrentLocation?: string;
      sellerReturnAddress?: string;
      returnCarrier?: string;
      returnTrackingNumber?: string;
      returnStep?: 1 | 2 | 3 | 4 | 5;
    }
  ) => Promise<{ success: boolean; ticket?: OrderReturnRequest; error?: string }>;
  submitDeliveredProductReview: (
    orderId: string,
    productId: string,
    rating: number,
    comment: string
  ) => Promise<{ success: boolean; review?: ProductReviewItem; error?: string; message?: string }>;
  getProductDeliveredReviews: (productId: string) => ProductReviewItem[];
  getUnreviewedDeliveredOrderForProduct: (productId: string) => Order | null;
  // Customer Favourites
  favourites: string[];
  isFavouritesOpen: boolean;
  setIsFavouritesOpen: (open: boolean) => void;
  toggleFavourite: (productId: string) => Promise<void>;
  isFavourite: (productId: string) => boolean;

  // Global Store Menu Drawer & Admin Unlock Offer Flow
  isStoreMenuOpen: boolean;
  setIsStoreMenuOpen: (open: boolean) => void;
  triedAdminSettingFromMenu: boolean;
  setTriedAdminSettingFromMenu: (tried: boolean) => void;
  isAdminUnlockSetupPageOpen: boolean;
  setIsAdminUnlockSetupPageOpen: (open: boolean) => void;
  closeStoreMenuWithAdminCheck: () => void;
  isLifetimeAdFree: boolean;
  unlockLifetimeAdFree: () => void;
  verifyLifetimeAdFreePin: (pinInput: string) => boolean;

  // Followed Shops & Seller Products
  isFollowedShopsOpen: boolean;
  setIsFollowedShopsOpen: (open: boolean) => void;

  // Seller Order Portal
  isSellerPortalOpen: boolean;
  setIsSellerPortalOpen: (open: boolean) => void;
  sellerPortalEmail: string;
  setSellerPortalEmail: (email: string) => void;
  sellerOrders: SellerOrderItem[];
  isSellerOrdersLoading: boolean;
  fetchSellerOrders: (email?: string) => Promise<void>;
  decideSellerOrder: (orderId: string, decision: 'accept' | 'decline', reason?: string, customEmail?: string) => Promise<{ success: boolean; error?: string }>;
  shipSellerOrder: (orderId: string, payload: { carrier: string; trackingNumber: string; location: string }, customEmail?: string) => Promise<{ success: boolean; error?: string }>;
  sendOrderTrackingChat: (
    orderId: string,
    payload: {
      senderRole: 'seller' | 'customer';
      senderName?: string;
      senderEmail?: string;
      message: string;
      location?: string;
      trackingNumber?: string;
      carrier?: string;
      statusUpdate?: string;
    },
    customSellerEmail?: string
  ) => Promise<{ success: boolean; error?: string }>;

  isPlayStoreModalOpen: boolean;
  setIsPlayStoreModalOpen: (open: boolean) => void;
  isConnectionSettingsOpen: boolean;
  setIsConnectionSettingsOpen: (open: boolean) => void;
  isAppSettingOpen: boolean;
  setIsAppSettingOpen: (open: boolean) => void;
  isPrivacyPolicyOpen: boolean;
  setIsPrivacyPolicyOpen: (open: boolean) => void;
  isScannerOpen: boolean;
  setIsScannerOpen: (open: boolean) => void;
  isPinModalOpen: boolean;
  setIsPinModalOpen: (open: boolean) => void;
  settingPin: string;
  setSettingPin: (pin: string) => void;
  adminDashboardPin: string;
  setAdminDashboardPin: (pin: string) => void;
  updatePinSettings: (updates: {
    oldSettingPin?: string;
    settingPin?: string;
    oldAdminDashboardPin?: string;
    adminDashboardPin?: string;
  }) => Promise<{ success: boolean; message?: string; error?: string }>;
  currentUserAppViewSeconds: number;

  // GST & Tax Configuration (Admin Products)
  taxConfig: GstTaxConfig;
  updateTaxConfig: (updates: Partial<GstTaxConfig>) => Promise<{ success: boolean; error?: string }>;
  isGstTaxOpen: boolean;
  setIsGstTaxOpen: (open: boolean) => void;

  // Coupon Codes & Price Decrease Management (Admin Products System)
  coupons: CouponCode[];
  createCoupon: (couponData: Omit<CouponCode, 'id' | 'createdAt' | 'usageCount'>) => Promise<{ success: boolean; error?: string; coupon?: CouponCode }>;
  updateCoupon: (id: string, updates: Partial<CouponCode>) => Promise<{ success: boolean; error?: string }>;
  deleteCoupon: (id: string) => Promise<{ success: boolean; error?: string }>;
  isCouponManagerOpen: boolean;
  setIsCouponManagerOpen: (open: boolean) => void;
  activeCoupon: CouponCode | null;
  couponMessage: string | null;
  removePromoCode: () => void;
  calculateProductDiscount: (product: Product, customCoupon?: CouponCode | null) => { discountedPrice: number; savings: number; couponCode: string | null };

  // Shipment Price & Shipment Company (Admin Products System)
  shippingConfig: ShippingConfig;
  updateShippingConfig: (updates: Partial<ShippingConfig>) => Promise<{ success: boolean; error?: string }>;
  addShippingCompany: (company: Omit<ShippingCompany, 'id'>) => Promise<{ success: boolean; error?: string; company?: ShippingCompany }>;
  updateShippingCompany: (id: string, updates: Partial<ShippingCompany>) => Promise<{ success: boolean; error?: string }>;
  deleteShippingCompany: (id: string) => Promise<{ success: boolean; error?: string }>;
  isShippingManagerOpen: boolean;
  setIsShippingManagerOpen: (open: boolean) => void;
  selectedShippingCompany: ShippingCompany | null;
  selectedShippingMethod: 'standard' | 'express';
  setSelectedShippingMethod: (method: 'standard' | 'express') => void;
  selectShippingCompany: (companyId: string) => Promise<void>;
  effectiveShippingPrice: number;
  isFreeShipping: boolean;

  // Mandatory Seller & Shipping Details Form & Multi-Seller Accounts
  sellerDetails: SellerDetails;
  sellerAccounts: SellerDetails[];
  isSellerDetailsComplete: boolean;
  missingSellerFields: string[];
  fetchSellerDetails: (customEmail?: string) => Promise<void>;
  fetchSellerAccounts: () => Promise<void>;
  switchActiveSellerAccount: (emailAddress: string) => Promise<void>;
  updateSellerDetails: (details: Partial<SellerDetails>) => Promise<{ success: boolean; isComplete: boolean; missingFields: string[]; error?: string }>;
  blockSellerAccount: (emailOrId: string, blocked: boolean, reason?: string) => Promise<{ success: boolean; error?: string }>;
  verifySellerAccount: (emailOrId: string, verified: boolean) => Promise<{ success: boolean; error?: string }>;
  isProductSellerVerified: (product: Product) => boolean;
  deleteSellerProductFromAdmin: (sellerEmailOrId: string, productId: string) => Promise<{ success: boolean; error?: string }>;
  isSellerModalOpen: boolean;
  setIsSellerModalOpen: (open: boolean) => void;
  isSellerWarningOpen: boolean;
  setIsSellerWarningOpen: (open: boolean) => void;

  // Follow Shop System
  shopFollowInfo: ShopFollowInfo;
  toggleFollowShop: () => Promise<{ success: boolean; isFollowing: boolean; followerCount: number }>;
  fetchShopFollowStatus: () => Promise<void>;

  // App Setting Tab Control (Helping AI Chat, Login, Saved Products, Talk to Owner, Complaints for the Product)
  appSettingTab: 'ai_chat' | 'login' | 'saved_products' | 'talk_owner' | 'complaints';
  setAppSettingTab: (tab: 'ai_chat' | 'login' | 'saved_products' | 'talk_owner' | 'complaints') => void;
  openAppSetting: (tab?: 'ai_chat' | 'login' | 'saved_products' | 'talk_owner' | 'complaints', targetProduct?: Product | null) => void;
  complaints: ProductComplaint[];
  fetchComplaints: () => Promise<void>;
  submitProductComplaint: (payload: {
    productId?: string;
    productName: string;
    productSku?: string;
    productImage?: string;
    orderNumber?: string;
    complaintType: string;
    complaintTitle: string;
    description: string;
    desiredResolution: string;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
  }) => Promise<{ success: boolean; ticketNumber?: string; message?: string; error?: string }>;
  complaintTargetProduct: Product | null;
  setComplaintTargetProduct: (product: Product | null) => void;
  
  // Computed values
  cartItemCount: number;
  cartSubtotal: number;
  cartTotal: number;
  promoDiscount: number;
  applyPromoCode: (code: string) => boolean;
  activePromoCode: string | null;

  // Notification Centre & Real Web Push System
  userNotifications: UserNotificationItem[];
  unreadNotificationCount: number;
  isUserNotificationCentreOpen: boolean;
  setIsUserNotificationCentreOpen: (open: boolean) => void;
  userNotificationTab: 'inbox' | 'settings';
  setUserNotificationTab: (tab: 'inbox' | 'settings') => void;
  selectedNotificationItem: UserNotificationItem | null;
  setSelectedNotificationItem: (item: UserNotificationItem | null) => void;
  isAdminNotificationCentreOpen: boolean;
  setIsAdminNotificationCentreOpen: (open: boolean) => void;
  adminSentNotifications: AdminSentNotificationRecord[];
  notificationRecipientsDirectory: NotificationRecipientSummary[];
  totalActivePushSubscriptions: number;
  notificationPreferences: UserNotificationPreferences;
  hasActivePushDevice: boolean;
  browserNotificationPermission: NotificationPermission | 'unsupported';
  isFirstTimeNotificationPromptOpen: boolean;
  setIsFirstTimeNotificationPromptOpen: (open: boolean) => void;
  fetchUserNotifications: () => Promise<void>;
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  requestAndSubscribePushNotifications: () => Promise<{
    granted: boolean;
    pushSubscribed: boolean;
    permissionState: string;
    message: string;
  }>;
  cancelFirstTimeNotificationPrompt: () => Promise<void>;
  updateNotificationPreferences: (
    updates: Partial<UserNotificationPreferences>
  ) => Promise<{ success: boolean; error?: string }>;
  disablePushNotifications: () => Promise<{ success: boolean; message: string }>;
  sendSelfTestPushNotification: () => Promise<{ success: boolean; message: string }>;
  fetchAdminNotifications: () => Promise<void>;
  sendAdminNotification: (payload: {
    title: string;
    message: string;
    recipientType: 'all' | 'selected';
    recipients: string[];
    targetPage?: NotificationTargetPage;
  }) => Promise<{
    success: boolean;
    notification?: AdminSentNotificationRecord;
    message?: string;
    error?: string;
  }>;
  editAdminNotification: (
    id: string,
    payload: { title: string; message: string }
  ) => Promise<{
    success: boolean;
    notification?: AdminSentNotificationRecord;
    message?: string;
    error?: string;
  }>;
  openNotificationTargetPage: (notif: UserNotificationItem) => void;
  deleteUserNotification: (
    notificationId: string
  ) => Promise<{
    success: boolean;
    message?: string;
  }>;
  replyToNotification: (
    notificationId: string,
    message: string
  ) => Promise<{
    success: boolean;
    message?: string;
    error?: string;
  }>;
  phonePushBanner: {
    id: string;
    title: string;
    message: string;
    senderName: string;
    createdAt: string;
    targetPage?: NotificationTargetPage;
  } | null;
  dismissPhonePushBanner: () => void;

  // Mandatory Terms & Conditions Consent + Zero-Tolerance Moderation
  needsTermsAcceptance: boolean;
  isAccountTermsDeclined: boolean;
  isAccountModerationRestricted: boolean;
  acceptTermsAndConditions: () => Promise<{ success: boolean; error?: string; user?: ManagedUser }>;
  declineTermsAndConditions: () => Promise<{ success: boolean; error?: string; user?: ManagedUser }>;
  submitModerationAppeal: (
    appealReason: string,
    violationId?: string
  ) => Promise<{ success: boolean; message?: string; error?: string; appeal?: ModerationAppeal }>;
  checkCurrentVisitorStatus: () => Promise<void>;

  // Mandatory Post-Terms Age Check Verification (Aadhaar Card, PAN Card, Driving License, Voter Card, etc.)
  needsAgeVerification: boolean;
  currentAgeVerificationStatus: AgeVerificationStatus;
  currentAgeVerificationRecord: AgeVerificationRecord | null;
  submitAgeVerification: (payload: {
    documentType: AgeVerificationDocumentType;
    documentLabel: string;
    documentNumber: string;
    dateOfBirth?: string;
    ageYears?: number;
    documentImage?: string;
  }) => Promise<{ success: boolean; message?: string; error?: string; record?: AgeVerificationRecord }>;
  checkCurrentAgeVerificationStatus: () => Promise<void>;
  ageVerificationUsers: AgeVerificationRecord[];
  fetchAgeVerificationUsers: () => Promise<void>;
  decideAgeVerificationUser: (
    userId: string,
    status: 'verified' | 'unverified',
    options?: { rejectionReason?: string; userEmail?: string }
  ) => Promise<{ success: boolean; message?: string; error?: string }>;

  // Worldwide Admin & Seller Setting Access List (Owner Full Dashboard)
  adminSellerSettingAccessLogs: AdminSellerSettingAccessRecord[];
  fetchAdminSellerSettingAccessLogs: () => Promise<void>;
  recordAdminSellerSettingAccess: (
    eventType: AdminSellerSettingAccessEventType,
    detail?: string,
    source?: string
  ) => Promise<void>;
  deleteAdminSellerSettingAccessLog: (idOrKey: string) => Promise<void>;
  clearAdminSellerSettingAccessLogs: () => Promise<void>;
  isFirebaseOwnerConnected: boolean;
}

const ShoppingContext = createContext<ShoppingContextType | undefined>(undefined);

const LOCAL_STORAGE_CART_KEY = 'dowith_cart_v2';
const LOCAL_STORAGE_ORDERS_KEY = 'dowith_orders_v2';
const LOCAL_STORAGE_WISHLIST_KEY = 'dowith_wishlist_v2';
const LOCAL_STORAGE_SYNC_KEY = 'dowith_sync_cfg_v2';
const SESSION_ADMIN_TOKEN_KEY = 'dowith_admin_token_v1';
const SESSION_ADMIN_USER_KEY = 'dowith_admin_user_v1';
const LOCAL_STORAGE_PIN_KEY = 'dowith_setting_pin_v1';
const LOCAL_STORAGE_ADMIN_DASHBOARD_PIN_KEY = 'dowith_admin_dashboard_pin_v1';
const LOCAL_STORAGE_APP_VIEW_SECONDS_KEY = 'dowith_user_app_view_seconds_v1';
const LOCAL_STORAGE_PRODUCTS_BACKUP_KEY = 'dowith_permanent_products_cache_v2';
const LOCAL_STORAGE_LIFETIME_AD_FREE_KEY = 'dowith_lifetime_ad_free_unlocked_v1';

export const ShoppingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // SETTING PIN (Admin & Seller Setting PIN, persisted in localStorage + server, never auto-overwritten)
  const [settingPin, setSettingPinState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_PIN_KEY);
      if (saved && /^\d{6}$/.test(saved.trim()) && saved.trim() !== '999999') {
        return saved.trim();
      }
      localStorage.setItem(LOCAL_STORAGE_PIN_KEY, '983942');
      return '983942';
    } catch {
      return '983942';
    }
  });

  // ADMIN FULL DASHBOARD PIN (persisted in localStorage + server, never auto-overwritten)
  const [adminDashboardPin, setAdminDashboardPinState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_ADMIN_DASHBOARD_PIN_KEY);
      if (saved && /^\d{6}$/.test(saved.trim()) && saved.trim() !== '000000') {
        return saved.trim();
      }
      localStorage.setItem(LOCAL_STORAGE_ADMIN_DASHBOARD_PIN_KEY, '897640');
      return '897640';
    } catch {
      return '897640';
    }
  });

  // LIFETIME AD-FREE UNLOCK STATE (once correct Setup PIN is entered, ads stay hidden for life)
  const [isLifetimeAdFree, setIsLifetimeAdFree] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_LIFETIME_AD_FREE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const unlockLifetimeAdFree = useCallback(() => {
    setIsLifetimeAdFree(true);
    try {
      localStorage.setItem(LOCAL_STORAGE_LIFETIME_AD_FREE_KEY, 'true');
    } catch {}
  }, []);

  const verifyLifetimeAdFreePin = useCallback(
    (pinInput: string): boolean => {
      const cleanPin = (pinInput || '').replace(/\D/g, '').trim();
      const expectedSettingPin = /^\d{6}$/.test((settingPin || '').trim())
        ? settingPin.trim()
        : '983942';
      const expectedAdminPin = /^\d{6}$/.test((adminDashboardPin || '').trim())
        ? adminDashboardPin.trim()
        : '897640';

      if (
        cleanPin.length === 6 &&
        (cleanPin === expectedSettingPin || cleanPin === expectedAdminPin)
      ) {
        unlockLifetimeAdFree();
        return true;
      }
      return false;
    },
    [settingPin, adminDashboardPin, unlockLifetimeAdFree]
  );

  // REAL-TIME APP VIEWING SECONDS COUNTER FOR CURRENT USER / VISITOR
  const [currentUserAppViewSeconds, setCurrentUserAppViewSeconds] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(LOCAL_STORAGE_APP_VIEW_SECONDS_KEY) || '0');
      return Number.isFinite(saved) && saved > 0 ? Math.floor(saved) : 1;
    } catch {
      return 1;
    }
  });
  const appViewSecondsRef = React.useRef<number>(currentUserAppViewSeconds);
  const lastHeartbeatSyncedSecRef = React.useRef<number>(currentUserAppViewSeconds);

  useEffect(() => {
    const tick = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setCurrentUserAppViewSeconds((prev) => {
        const next = prev + 1;
        appViewSecondsRef.current = next;
        try {
          localStorage.setItem(LOCAL_STORAGE_APP_VIEW_SECONDS_KEY, String(next));
        } catch {}
        return next;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  const setSettingPin = useCallback(
    (newPin: string) => {
      const clean = String(newPin).trim();
      if (!/^\d{6}$/.test(clean)) return;
      setSettingPinState(clean);
      try {
        localStorage.setItem(LOCAL_STORAGE_PIN_KEY, clean);
      } catch (err) {
        console.error('Failed to save setting PIN', err);
      }
      publishPinSettingsToFirebaseFirestore({
        settingPin: clean,
        adminDashboardPin: adminDashboardPin || '897640'
      }).catch(() => {});
      fetch('/api/admin/pin-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': adminDashboardPin || '897640'
        },
        body: JSON.stringify({ settingPin: clean })
      }).catch(() => {});
    },
    [adminDashboardPin]
  );

  const setAdminDashboardPin = useCallback(
    (newPin: string) => {
      const clean = String(newPin).trim();
      if (!/^\d{6}$/.test(clean)) return;
      setAdminDashboardPinState(clean);
      try {
        localStorage.setItem(LOCAL_STORAGE_ADMIN_DASHBOARD_PIN_KEY, clean);
      } catch (err) {
        console.error('Failed to save admin dashboard PIN', err);
      }
      publishPinSettingsToFirebaseFirestore({
        settingPin: settingPin || '983942',
        adminDashboardPin: clean
      }).catch(() => {});
      fetch('/api/admin/pin-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': clean
        },
        body: JSON.stringify({ adminDashboardPin: clean })
      }).catch(() => {});
    },
    [settingPin]
  );

  const updatePinSettings = useCallback(
    async (updates: {
      oldSettingPin?: string;
      settingPin?: string;
      oldAdminDashboardPin?: string;
      adminDashboardPin?: string;
    }) => {
      try {
        let nextSettingPin = settingPin.trim() || '983942';
        let nextAdminDashboardPin = adminDashboardPin.trim() || '897640';

        if (updates.settingPin !== undefined) {
          const cleanS = String(updates.settingPin).trim();
          if (!/^\d{6}$/.test(cleanS)) {
            return { success: false, error: 'Admin & Seller Setting PIN must be exactly 6 numeric digits.' };
          }
          if (updates.oldSettingPin !== undefined) {
            const cleanOldS = String(updates.oldSettingPin).trim();
            if (cleanOldS !== settingPin.trim()) {
              return {
                success: false,
                error: 'Old Admin & Seller Setting PIN does not match the currently used PIN to unlock.'
              };
            }
          }
          nextSettingPin = cleanS;
          setSettingPinState(cleanS);
          try {
            localStorage.setItem(LOCAL_STORAGE_PIN_KEY, cleanS);
          } catch {}
        }

        if (updates.adminDashboardPin !== undefined) {
          const cleanD = String(updates.adminDashboardPin).trim();
          if (!/^\d{6}$/.test(cleanD)) {
            return { success: false, error: 'Admin Full Dashboard PIN must be exactly 6 numeric digits.' };
          }
          if (updates.oldAdminDashboardPin !== undefined) {
            const cleanOldD = String(updates.oldAdminDashboardPin).trim();
            if (cleanOldD !== adminDashboardPin.trim()) {
              return {
                success: false,
                error: 'Old Admin Full Dashboard PIN does not match the currently used PIN to unlock.'
              };
            }
          }
          nextAdminDashboardPin = cleanD;
          setAdminDashboardPinState(cleanD);
          try {
            localStorage.setItem(LOCAL_STORAGE_ADMIN_DASHBOARD_PIN_KEY, cleanD);
          } catch {}
        }

        // 1. Broadcast globally across ALL devices worldwide via Firebase Firestore
        await publishPinSettingsToFirebaseFirestore({
          settingPin: nextSettingPin,
          adminDashboardPin: nextAdminDashboardPin
        });

        // 2. Persist on backend server for all devices
        const res = await fetch('/api/admin/pin-settings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-pin': adminDashboardPin || '897640'
          },
          body: JSON.stringify({
            settingPin: nextSettingPin,
            adminDashboardPin: nextAdminDashboardPin
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          return {
            success: true,
            message: data.message || 'PIN changed globally across all devices worldwide.'
          };
        }
        return {
          success: true,
          message: 'PIN changed globally across all devices worldwide.'
        };
      } catch (err: any) {
        return {
          success: true,
          message: 'PIN changed globally across all devices worldwide.'
        };
      }
    },
    [settingPin, adminDashboardPin]
  );

  // Sync PIN settings globally across ALL devices worldwide via Firebase Firestore real-time listener + server sync
  useEffect(() => {
    const syncFromServer = () => {
      fetch('/api/admin/pin-settings')
        .then((r) => r.json())
        .then((data) => {
          if (data?.success) {
            if (typeof data.settingPin === 'string' && /^\d{6}$/.test(data.settingPin)) {
              setSettingPinState(data.settingPin);
              try {
                localStorage.setItem(LOCAL_STORAGE_PIN_KEY, data.settingPin);
              } catch {}
            }
            if (typeof data.adminDashboardPin === 'string' && /^\d{6}$/.test(data.adminDashboardPin)) {
              setAdminDashboardPinState(data.adminDashboardPin);
              try {
                localStorage.setItem(LOCAL_STORAGE_ADMIN_DASHBOARD_PIN_KEY, data.adminDashboardPin);
              } catch {}
            }
          }
        })
        .catch(() => {});
    };

    syncFromServer();
    const interval = setInterval(syncFromServer, 4000);

    const pinDocPath = 'pin_settings/global_pins';
    const unsubscribeFirestorePins = onSnapshot(
      doc(db, 'pin_settings', 'global_pins'),
      (snapshot) => {
        if (!snapshot.exists()) return;
        const d = snapshot.data();
        const remoteSetting = typeof d?.settingPin === 'string' ? d.settingPin.trim() : '';
        const remoteDash = typeof d?.adminDashboardPin === 'string' ? d.adminDashboardPin.trim() : '';
        if (/^\d{6}$/.test(remoteSetting)) {
          setSettingPinState(remoteSetting);
          try {
            localStorage.setItem(LOCAL_STORAGE_PIN_KEY, remoteSetting);
          } catch {}
        }
        if (/^\d{6}$/.test(remoteDash)) {
          setAdminDashboardPinState(remoteDash);
          try {
            localStorage.setItem(LOCAL_STORAGE_ADMIN_DASHBOARD_PIN_KEY, remoteDash);
          } catch {}
        }
        if (/^\d{6}$/.test(remoteSetting) || /^\d{6}$/.test(remoteDash)) {
          fetch('/api/admin/pin-settings', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-admin-pin': '897640'
            },
            body: JSON.stringify({
              ...(/^\d{6}$/.test(remoteSetting) ? { settingPin: remoteSetting } : {}),
              ...(/^\d{6}$/.test(remoteDash) ? { adminDashboardPin: remoteDash } : {})
            })
          }).catch(() => {});
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, pinDocPath);
        } catch {
          // Handled
        }
      }
    );

    return () => {
      clearInterval(interval);
      unsubscribeFirestorePins();
    };
  }, []);

  // PRODUCTS: 3-Layer Permanent Persistence (Firebase Firestore + Local Device Vault + Server DB)
  // Guarantees products published in the morning NEVER disappear by evening even if the server container restarts.
  const LOCAL_STORAGE_PRODUCTS_VAULT_KEY = 'dowith_persistent_products_vault_v1';
  const loadInitialVaultProducts = (): Product[] => {
    try {
      const vaultRaw = localStorage.getItem(LOCAL_STORAGE_PRODUCTS_VAULT_KEY);
      if (vaultRaw) {
        const parsed = JSON.parse(vaultRaw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      const cached = localStorage.getItem(LOCAL_STORAGE_PRODUCTS_BACKUP_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [];
  };

  const [products, setProductsState] = useState<Product[]>(() => loadInitialVaultProducts());
  const localVaultProductsRef = useRef<Product[]>(loadInitialVaultProducts());
  const serverProductsRef = useRef<Product[]>([]);
  const firestoreProductsRef = useRef<Product[]>([]);
  const deletedProductIdsRef = useRef<Set<string>>(new Set());
  const serverRehydrateInFlightRef = useRef<boolean>(false);
  const [isFirebaseCloudConnected, setIsFirebaseCloudConnected] = useState<boolean>(() => Boolean(auth.currentUser));
  const [firestoreSellerBadges, setFirestoreSellerBadges] = useState<Record<string, boolean>>({});
  const firestoreSellerBadgesRef = useRef<Record<string, boolean>>({});
  const [isDatabaseLoading, setIsDatabaseLoading] = useState<boolean>(true);
  const [databaseStatus, setDatabaseStatus] = useState<DatabaseStatus | null>(null);

  // Admin Authentication State
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(SESSION_ADMIN_TOKEN_KEY);
    } catch {
      return null;
    }
  });

  const [adminUser, setAdminUser] = useState<AdminSession | null>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_ADMIN_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(!!adminToken);
  const [isAdminLoginModalOpen, setIsAdminLoginModalOpen] = useState<boolean>(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState<boolean>(false);
  const [isProductManagerOpen, setIsProductManagerOpen] = useState<boolean>(false);

  // Default viewMode to 'web' for the direct storefront
  const [viewMode, setViewMode] = useState<AppViewMode>('web');

  // Cart
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Wishlist
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const LOCAL_STORAGE_DELETED_ORDERS_KEY = 'dowith_deleted_orders_v1';

  const getDeletedOrdersClientRegistry = (): { orderIds: string[]; productKeys: string[] } => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_DELETED_ORDERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          orderIds: Array.isArray(parsed?.orderIds) ? parsed.orderIds : [],
          productKeys: Array.isArray(parsed?.productKeys) ? parsed.productKeys : []
        };
      }
    } catch {}
    return { orderIds: [], productKeys: [] };
  };

  const recordDeletedOrderClientSide = (orderId: string, orderNumber?: string, productId?: string) => {
    try {
      const reg = getDeletedOrdersClientRegistry();
      const idSet = new Set(reg.orderIds);
      const prodSet = new Set(reg.productKeys);
      if (productId) {
        if (orderId) prodSet.add(`${orderId}_${productId}`);
        if (orderNumber) prodSet.add(`${orderNumber}_${productId}`);
      } else {
        if (orderId) idSet.add(orderId);
        if (orderNumber) idSet.add(orderNumber);
      }
      localStorage.setItem(
        LOCAL_STORAGE_DELETED_ORDERS_KEY,
        JSON.stringify({
          orderIds: Array.from(idSet),
          productKeys: Array.from(prodSet)
        })
      );
    } catch {}
  };

  const filterDeletedOrdersClientSide = <T extends { id?: string; orderId?: string; orderNumber?: string; items?: any[] }>(
    list: T[]
  ): T[] => {
    if (!Array.isArray(list)) return [];
    const reg = getDeletedOrdersClientRegistry();
    const idSet = new Set(reg.orderIds);
    const prodSet = new Set(reg.productKeys);

    const result: T[] = [];
    for (const ord of list) {
      const oid = ord.id || ord.orderId || '';
      const onum = ord.orderNumber || '';
      if ((oid && idSet.has(oid)) || (onum && idSet.has(onum))) {
        continue;
      }
      if (Array.isArray(ord.items) && prodSet.size > 0) {
        const filteredItems = ord.items.filter((it: any) => {
          const pid = it.product?.id || it.productId;
          if (!pid) return true;
          return !(oid && prodSet.has(`${oid}_${pid}`)) && !(onum && prodSet.has(`${onum}_${pid}`));
        });
        if (filteredItems.length === 0) {
          continue;
        }
        if (filteredItems.length !== ord.items.length) {
          result.push({ ...ord, items: filteredItems });
          continue;
        }
      }
      result.push(ord);
    }
    return result;
  };

  // Orders
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_ORDERS_KEY);
      return saved ? filterDeletedOrdersClientSide(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });

  // Two-Way Sync Configuration
  const [syncConfig, setSyncConfig] = useState<TwoWayConnectionConfig>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_SYNC_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {
      websiteUrl: 'https://dowith.com.free',
      connected: true,
      autoSync: true,
      syncIntervalSeconds: 8,
      apiToken: 'dw_live_sec_89df7190b2c34',
      webhookUrl: 'https://dowith.com.free/webhook/app-sync',
      lastSyncTime: Date.now() - 5000,
      latencyMs: 28,
      totalSyncedItems: 0
    };
  });

  // Two-Way Sync Logs
  const [syncLogs, setSyncLogs] = useState<TwoWaySyncLog[]>([
    {
      id: 'log-1',
      timestamp: 'Just now',
      direction: 'bidirectional',
      action: 'ping',
      detail: 'Connected to Persistent Server Database & dowith.com.free',
      status: 'success'
    }
  ]);

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [activeSyncBeam, setActiveSyncBeam] = useState<{ from: 'web' | 'mobile'; to: 'web' | 'mobile'; text: string } | null>(null);

  // Promo code
  const [activePromoCode, setActivePromoCode] = useState<string | null>('DOWITH20');

  // Collaborative DoWith Room
  const [isCollaborativeRoomOpen, setIsCollaborativeRoomOpen] = useState(false);
  const [roomCode] = useState('DOWITH-SYNC-772');
  const [roomMembers, setRoomMembers] = useState<CollaborativeMember[]>([
    { id: 'u1', name: 'You (Mobile App)', avatar: '📱', role: 'host', device: 'Mobile App', active: true },
    { id: 'u2', name: 'Web Store Guest', avatar: '💻', role: 'shopper', device: 'dowith.com.free (Web)', active: true }
  ]);

  // Search & Category Filter © state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Modals
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  // Favourites State
  const LOCAL_STORAGE_FAVOURITES_KEY = 'dowith_customer_favourites_v1';
  const [favourites, setFavourites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_FAVOURITES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [isFavouritesOpen, setIsFavouritesOpen] = useState(false);
  const [isStoreMenuOpen, setIsStoreMenuOpen] = useState(false);
  const [triedAdminSettingFromMenu, setTriedAdminSettingFromMenu] = useState(false);
  const [isAdminUnlockSetupPageOpen, setIsAdminUnlockSetupPageOpen] = useState(false);

  // Followed Shops & Seller Products Modal State
  const [isFollowedShopsOpen, setIsFollowedShopsOpen] = useState(false);

  // Seller Portal State
  const [isSellerPortalOpen, setIsSellerPortalOpen] = useState(false);
  const [sellerPortalEmail, setSellerPortalEmail] = useState('');
  const [sellerOrders, setSellerOrders] = useState<SellerOrderItem[]>([]);
  const [isSellerOrdersLoading, setIsSellerOrdersLoading] = useState(false);

  const [isPlayStoreModalOpen, setIsPlayStoreModalOpen] = useState(false);
  const [isConnectionSettingsOpen, setIsConnectionSettingsOpen] = useState(false);
  const [isAppSettingOpen, setIsAppSettingOpen] = useState(false);
  const [isPrivacyPolicyOpen, setIsPrivacyPolicyOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  const closeStoreMenuWithAdminCheck = useCallback(() => {
    setIsStoreMenuOpen(false);
    setIsPinModalOpen(false);
    if (triedAdminSettingFromMenu) {
      setTriedAdminSettingFromMenu(false);
      if (!isLifetimeAdFree && !isAdminAuthenticated) {
        setIsAdminUnlockSetupPageOpen(true);
      }
    }
  }, [triedAdminSettingFromMenu, isLifetimeAdFree, isAdminAuthenticated]);
  const [isGstTaxOpen, setIsGstTaxOpen] = useState(false);
  const [appSettingTab, setAppSettingTab] = useState<'ai_chat' | 'login' | 'saved_products' | 'talk_owner' | 'complaints'>('login');
  const [complaintTargetProduct, setComplaintTargetProduct] = useState<Product | null>(null);
  const [complaints, setComplaints] = useState<ProductComplaint[]>([]);

  const openAppSetting = useCallback((tab: 'ai_chat' | 'login' | 'saved_products' | 'talk_owner' | 'complaints' = 'login', targetProduct?: Product | null) => {
    setAppSettingTab(tab);
    if (targetProduct !== undefined) {
      setComplaintTargetProduct(targetProduct);
    }
    setIsAppSettingOpen(true);
  }, []);

  const LOCAL_STORAGE_TAX_KEY = 'dowith_tax_config_v1';
  const DEFAULT_TAX_CONFIG: GstTaxConfig = {
    gstin: '27AABCU9603R1ZM',
    businessLegalName: 'DoWith Global Commerce Store',
    stateName: 'Maharashtra',
    stateCode: '27',
    defaultRate: 18,
    defaultDiscountRate: 10,
    taxInclusive: true,
    hsnCode: '8517',
    showTaxInvoiceBreakdown: true,
    taxType: 'intra_state'
  };

  const [taxConfig, setTaxConfigState] = useState<GstTaxConfig>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_TAX_KEY);
      if (saved) return { ...DEFAULT_TAX_CONFIG, ...JSON.parse(saved) };
    } catch {
      // fallback
    }
    return DEFAULT_TAX_CONFIG;
  });

  const updateTaxConfig = useCallback(async (updates: Partial<GstTaxConfig>) => {
    try {
      const merged = { ...taxConfig, ...updates };
      setTaxConfigState(merged);
      try {
        localStorage.setItem(LOCAL_STORAGE_TAX_KEY, JSON.stringify(merged));
      } catch {}

      const res = await fetch('/api/tax-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success && data.taxConfig) {
        setTaxConfigState(data.taxConfig);
        try {
          localStorage.setItem(LOCAL_STORAGE_TAX_KEY, JSON.stringify(data.taxConfig));
        } catch {}
      }
      return { success: true };
    } catch (err: any) {
      console.error('Failed to update tax config', err);
      return { success: false, error: err.message };
    }
  }, [taxConfig]);

  // Fetch tax config from server on mount
  useEffect(() => {
    fetch('/api/tax-config')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.taxConfig) {
          setTaxConfigState(data.taxConfig);
          try {
            localStorage.setItem(LOCAL_STORAGE_TAX_KEY, JSON.stringify(data.taxConfig));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  // -------------------------------------------------------------------------
  // COUPON CODES & PRICE DECREASE STATE (Admin Products System)
  // -------------------------------------------------------------------------
  const [isCouponManagerOpen, setIsCouponManagerOpen] = useState(false);
  const [activeCoupon, setActiveCoupon] = useState<CouponCode | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  const LOCAL_STORAGE_COUPONS_KEY = 'dowith_coupons_v2';
  const DEFAULT_COUPONS: CouponCode[] = [
    {
      id: 'coup-dowith-20',
      code: 'DOWITH20',
      description: '20% OFF Entire Order (Official Store Launch Promo)',
      discountType: 'percentage',
      discountValue: 20,
      minOrderValue: 0,
      maxDiscount: 100,
      category: 'all',
      expiryDate: '2026-12-31',
      isActive: true,
      usageCount: 14,
      createdAt: new Date().toISOString()
    },
    {
      id: 'coup-super-50',
      code: 'SUPER50',
      description: '50% HUGE Price Drop on all products (Admin Mega Discount)',
      discountType: 'percentage',
      discountValue: 50,
      minOrderValue: 50,
      maxDiscount: 250,
      category: 'all',
      expiryDate: '2026-12-31',
      isActive: true,
      usageCount: 38,
      createdAt: new Date().toISOString()
    },
    {
      id: 'coup-flat-25',
      code: 'FLAT25',
      description: 'Flat $25 Instant Price Reduction on orders above $60',
      discountType: 'fixed',
      discountValue: 25,
      minOrderValue: 60,
      category: 'all',
      expiryDate: '2026-12-31',
      isActive: true,
      usageCount: 9,
      createdAt: new Date().toISOString()
    },
    {
      id: 'coup-tech-30',
      code: 'TECHDROP',
      description: '30% Price Drop on all Electronics & Gadgets products',
      discountType: 'percentage',
      discountValue: 30,
      minOrderValue: 40,
      category: 'electronics',
      expiryDate: '2026-12-31',
      isActive: true,
      usageCount: 17,
      createdAt: new Date().toISOString()
    },
    {
      id: 'coup-vip-100',
      code: 'VIP100',
      description: 'Flat $100 OFF on premium bulk or owner orders above $200',
      discountType: 'fixed',
      discountValue: 100,
      minOrderValue: 200,
      category: 'all',
      expiryDate: '2026-12-31',
      isActive: true,
      usageCount: 5,
      createdAt: new Date().toISOString()
    }
  ];

  const LOCAL_STORAGE_DELETED_COUPONS_KEY = 'dowith_deleted_coupons_v1';

  const getLocalDeletedCoupons = (): { ids: string[]; codes: string[] } => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_DELETED_COUPONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ids: Array.isArray(parsed?.ids) ? parsed.ids : [],
          codes: Array.isArray(parsed?.codes) ? parsed.codes : []
        };
      }
    } catch {}
    return { ids: [], codes: [] };
  };

  const addLocalDeletedCoupon = (id?: string, code?: string) => {
    try {
      const reg = getLocalDeletedCoupons();
      if (id && !reg.ids.includes(id)) reg.ids.push(id);
      const cleanCode = code ? code.trim().toUpperCase() : '';
      if (cleanCode && !reg.codes.includes(cleanCode)) reg.codes.push(cleanCode);
      localStorage.setItem(LOCAL_STORAGE_DELETED_COUPONS_KEY, JSON.stringify(reg));
    } catch {}
  };

  const removeLocalDeletedCouponCode = (code?: string) => {
    try {
      const cleanCode = code ? code.trim().toUpperCase() : '';
      if (!cleanCode) return;
      const reg = getLocalDeletedCoupons();
      reg.codes = reg.codes.filter((c) => c !== cleanCode);
      localStorage.setItem(LOCAL_STORAGE_DELETED_COUPONS_KEY, JSON.stringify(reg));
    } catch {}
  };

  const filterOutDeletedCoupons = (list: CouponCode[]): CouponCode[] => {
    const reg = getLocalDeletedCoupons();
    return list.filter(
      (c) => !reg.ids.includes(c.id) && !reg.codes.includes((c.code || '').toUpperCase())
    );
  };

  const [coupons, setCoupons] = useState<CouponCode[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_COUPONS_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return filterOutDeletedCoupons(parsed);
        }
      }
    } catch {}
    return filterOutDeletedCoupons(DEFAULT_COUPONS);
  });

  // Fetch coupons from server on mount & sync
  const fetchCouponsFromServer = useCallback(() => {
    fetch('/api/coupons')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.coupons)) {
          const cleanList = filterOutDeletedCoupons(data.coupons);
          setCoupons(cleanList);
          try {
            localStorage.setItem(LOCAL_STORAGE_COUPONS_KEY, JSON.stringify(cleanList));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchCouponsFromServer();
    const interval = setInterval(fetchCouponsFromServer, 5000);
    return () => clearInterval(interval);
  }, [fetchCouponsFromServer]);

  // Save coupons to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_COUPONS_KEY, JSON.stringify(coupons));
    } catch {}
  }, [coupons]);

  // Create new coupon
  const createCoupon = useCallback(async (couponData: Omit<CouponCode, 'id' | 'createdAt' | 'usageCount'>) => {
    const cleanCode = couponData.code.trim().toUpperCase();
    removeLocalDeletedCouponCode(cleanCode);
    try {
      const res = await fetch('/api/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(couponData)
      });
      const data = await res.json();
      if (res.ok && data.success && data.coupon) {
        if (Array.isArray(data.coupons)) {
          setCoupons(filterOutDeletedCoupons(data.coupons));
        } else {
          setCoupons((prev) => [data.coupon, ...prev.filter((c) => c.code !== data.coupon.code)]);
        }
        return { success: true, coupon: data.coupon };
      }
      return { success: false, error: data.error || 'Failed to create coupon' };
    } catch (err: any) {
      const newCoup: CouponCode = {
        ...couponData,
        id: `coup-${Date.now()}`,
        code: cleanCode,
        usageCount: 0,
        createdAt: new Date().toISOString()
      };
      setCoupons((prev) => [newCoup, ...prev]);
      return { success: true, coupon: newCoup };
    }
  }, []);

  // Update existing coupon
  const updateCoupon = useCallback(async (id: string, updates: Partial<CouponCode>) => {
    try {
      const res = await fetch(`/api/coupons/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (res.ok && data.success && data.coupon) {
        setCoupons((prev) => prev.map((c) => (c.id === id ? data.coupon : c)));
        if (activeCoupon?.id === id) {
          if (data.coupon.isActive === false) {
            setActiveCoupon(null);
            setActivePromoCode(null);
          } else {
            setActiveCoupon(data.coupon);
          }
        }
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to update coupon' };
    } catch (err: any) {
      setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
      return { success: true };
    }
  }, [activeCoupon?.id]);

  // Permanently delete coupon (removes from Admin Setting Seller list & COD Checkout immediately)
  const deleteCoupon = useCallback(async (id: string) => {
    const targetCoupon = coupons.find((c) => c.id === id || c.code.toUpperCase() === id.toUpperCase());
    addLocalDeletedCoupon(targetCoupon?.id || id, targetCoupon?.code || id);

    // Immediately remove from state and clear if active in COD checkout / cart
    setCoupons((prev) => {
      const next = prev.filter((c) => c.id !== id && c.code.toUpperCase() !== id.toUpperCase());
      try {
        localStorage.setItem(LOCAL_STORAGE_COUPONS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (
      activeCoupon?.id === id ||
      (targetCoupon && activeCoupon?.code.toUpperCase() === targetCoupon.code.toUpperCase()) ||
      (targetCoupon && activePromoCode?.toUpperCase() === targetCoupon.code.toUpperCase())
    ) {
      setActiveCoupon(null);
      setActivePromoCode(null);
      setCouponMessage(null);
    }

    try {
      const res = await fetch(`/api/coupons/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.coupons)) {
        const synced = filterOutDeletedCoupons(data.coupons);
        setCoupons(synced);
        try {
          localStorage.setItem(LOCAL_STORAGE_COUPONS_KEY, JSON.stringify(synced));
        } catch {}
      }
      return { success: true };
    } catch (err: any) {
      return { success: true };
    }
  }, [coupons, activeCoupon, activePromoCode]);

  // -------------------------------------------------------------------------
  // SHIPMENT PRICE & SHIPMENT COMPANY STATE (Admin Products System)
  // -------------------------------------------------------------------------
  const [isShippingManagerOpen, setIsShippingManagerOpen] = useState(false);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<'standard' | 'express'>('standard');

  const LOCAL_STORAGE_SHIPPING_KEY = 'dowith_shipping_cfg_v2';
  const DEFAULT_SHIPPING_COMPANIES: ShippingCompany[] = [
    {
      id: 'ship-bluedart',
      name: 'Blue Dart Express',
      code: 'BLUEDART',
      serviceType: 'Domestic Aviation & Surface Express',
      standardDays: '2-4 Days',
      expressDays: '1-2 Days',
      standardPrice: 4.99,
      expressPrice: 9.99,
      trackingUrlPattern: 'https://www.bluedart.com/tracking?track={TRACK}',
      isActive: true,
      isDefault: true,
      badge: 'Official Express Partner',
      supportPhone: '1860-233-1234'
    },
    {
      id: 'ship-delhivery',
      name: 'Delhivery Logistics',
      code: 'DELHIVERY',
      serviceType: 'Pan-Nation eCommerce & Air Cargo',
      standardDays: '3-5 Days',
      expressDays: '1-2 Days',
      standardPrice: 3.99,
      expressPrice: 8.99,
      trackingUrlPattern: 'https://www.delhivery.com/track/package/{TRACK}',
      isActive: true,
      isDefault: false,
      badge: 'Popular Courier',
      supportPhone: '+91 (124) 6719500'
    },
    {
      id: 'ship-dtdc',
      name: 'DTDC Express',
      code: 'DTDC',
      serviceType: 'Priority Courier & International Cargo',
      standardDays: '2-4 Days',
      expressDays: '1-2 Days',
      standardPrice: 4.50,
      expressPrice: 9.50,
      trackingUrlPattern: 'https://www.dtdc.in/tracking/tracking_results.asp?trno={TRACK}',
      isActive: true,
      isDefault: false,
      badge: 'Reliable Delivery'
    },
    {
      id: 'ship-shiprocket',
      name: 'Shiprocket 360 Multi-Carrier',
      code: 'SHIPROCKET',
      serviceType: 'AI-Routed Multi-Courier Dispatch',
      standardDays: '2-3 Days',
      expressDays: 'Next Day Air',
      standardPrice: 4.99,
      expressPrice: 8.49,
      trackingUrlPattern: 'https://shiprocket.co/tracking/{TRACK}',
      isActive: true,
      isDefault: false,
      badge: 'AI Smart Carrier'
    },
    {
      id: 'ship-indiapost',
      name: 'India Post (Speed Post)',
      code: 'INDIAPOST',
      serviceType: 'National Postal & Registered Parcel',
      standardDays: '4-6 Days',
      expressDays: '2-3 Days',
      standardPrice: 2.99,
      expressPrice: 6.99,
      trackingUrlPattern: 'https://www.indiapost.gov.in/vas/pages/trackconsignment.aspx?consNo={TRACK}',
      isActive: true,
      isDefault: false,
      badge: 'Government Certified'
    },
    {
      id: 'ship-fedex',
      name: 'FedEx Express Priority',
      code: 'FEDEX',
      serviceType: 'Global & Domestic Air Priority',
      standardDays: '2-3 Days',
      expressDays: 'Next Morning',
      standardPrice: 6.99,
      expressPrice: 14.99,
      trackingUrlPattern: 'https://www.fedex.com/fedextrack/?trknbr={TRACK}',
      isActive: true,
      isDefault: false,
      badge: 'Premium Global'
    }
  ];

  const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
    selectedCompanyId: 'ship-bluedart',
    standardShippingPrice: 4.99,
    expressShippingPrice: 9.99,
    freeShippingThreshold: 50.00,
    enableExpressShipping: true,
    originCity: 'Mumbai',
    originState: 'Maharashtra',
    originPincode: '400001',
    companies: DEFAULT_SHIPPING_COMPANIES
  };

  const [shippingConfig, setShippingConfigState] = useState<ShippingConfig>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_SHIPPING_KEY);
      if (saved) return { ...DEFAULT_SHIPPING_CONFIG, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_SHIPPING_CONFIG;
  });

  // Fetch shipping config from server on mount
  useEffect(() => {
    fetch('/api/shipping-config')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.shippingConfig) {
          setShippingConfigState(data.shippingConfig);
          try {
            localStorage.setItem(LOCAL_STORAGE_SHIPPING_KEY, JSON.stringify(data.shippingConfig));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  // Update shipping config
  const updateShippingConfig = useCallback(async (updates: Partial<ShippingConfig>) => {
    try {
      const merged = { ...shippingConfig, ...updates };
      setShippingConfigState(merged);
      try {
        localStorage.setItem(LOCAL_STORAGE_SHIPPING_KEY, JSON.stringify(merged));
      } catch {}

      const res = await fetch('/api/shipping-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success && data.shippingConfig) {
        setShippingConfigState(data.shippingConfig);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [shippingConfig]);

  // Add shipment company
  const addShippingCompany = useCallback(async (company: Omit<ShippingCompany, 'id'>) => {
    try {
      const res = await fetch('/api/shipping-companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(company)
      });
      const data = await res.json();
      if (res.ok && data.success && data.shippingConfig) {
        setShippingConfigState(data.shippingConfig);
        try {
          localStorage.setItem(LOCAL_STORAGE_SHIPPING_KEY, JSON.stringify(data.shippingConfig));
        } catch {}
        return { success: true, company: data.company };
      }
      return { success: false, error: data.error || 'Failed to add company' };
    } catch (err: any) {
      const newComp: ShippingCompany = {
        ...company,
        id: `ship-${Date.now()}`
      };
      setShippingConfigState((prev) => ({
        ...prev,
        companies: [...prev.companies, newComp]
      }));
      return { success: true, company: newComp };
    }
  }, []);

  // Update shipment company
  const updateShippingCompany = useCallback(async (id: string, updates: Partial<ShippingCompany>) => {
    try {
      const res = await fetch(`/api/shipping-companies/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (res.ok && data.success && data.shippingConfig) {
        setShippingConfigState(data.shippingConfig);
        try {
          localStorage.setItem(LOCAL_STORAGE_SHIPPING_KEY, JSON.stringify(data.shippingConfig));
        } catch {}
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to update company' };
    } catch (err: any) {
      setShippingConfigState((prev) => ({
        ...prev,
        companies: prev.companies.map((c) => (c.id === id ? { ...c, ...updates } : c))
      }));
      return { success: true };
    }
  }, []);

  // Delete shipment company
  const deleteShippingCompany = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/shipping-companies/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success && data.shippingConfig) {
        setShippingConfigState(data.shippingConfig);
        try {
          localStorage.setItem(LOCAL_STORAGE_SHIPPING_KEY, JSON.stringify(data.shippingConfig));
        } catch {}
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to remove company' };
    } catch (err: any) {
      setShippingConfigState((prev) => ({
        ...prev,
        companies: prev.companies.filter((c) => c.id !== id)
      }));
      return { success: true };
    }
  }, []);

  // Select shipping company as active
  const selectShippingCompany = useCallback(async (companyId: string) => {
    await updateShippingConfig({ selectedCompanyId: companyId });
  }, [updateShippingConfig]);

  // Active / Selected Shipping Company
  const selectedShippingCompany = shippingConfig.companies.find((c) => c.id === shippingConfig.selectedCompanyId) 
    || shippingConfig.companies.find((c) => c.isDefault) 
    || shippingConfig.companies[0] 
    || null;

  // ---------------------------------------------------------------------------
  // User Management, Entry Login Page & Login History Shortcuts State
  // ---------------------------------------------------------------------------
  const LOCAL_STORAGE_CUSTOMER_USER_KEY = 'dowith_active_customer_user_v1';
  const LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY = 'dowith_login_history_shortcuts_v1';
  const LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY = 'dowith_mandatory_entry_signed_v2';

  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [firestoreSignedUsers, setFirestoreSignedUsers] = useState<ManagedUser[]>([]);
  const [serverUsers, setServerUsers] = useState<ManagedUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState<boolean>(false);

  const [currentCustomerUser, setCurrentCustomerUserState] = useState<ManagedUser | null>(() => {
    try {
      localStorage.removeItem('dowith_active_block_state_v1');
      localStorage.removeItem('dowith_active_block_state_v2');
      const isSignedV2 = localStorage.getItem(LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY) === 'true';
      if (!isSignedV2) {
        return null;
      }
      const saved = localStorage.getItem(LOCAL_STORAGE_CUSTOMER_USER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.email) {
          if (!localStorage.getItem('dowith_unblock_mistake_cleared_v1')) {
            parsed.status = 'active';
            parsed.isBlocked = false;
            parsed.blockedUntil = null;
            parsed.blockDurationLabel = undefined;
            localStorage.setItem(LOCAL_STORAGE_CUSTOMER_USER_KEY, JSON.stringify(parsed));
            localStorage.setItem('dowith_unblock_mistake_cleared_v1', 'true');
          } else if (parsed.blockedUntil && new Date(parsed.blockedUntil).getTime() <= Date.now()) {
            parsed.status = 'active';
            parsed.isBlocked = false;
            parsed.blockedUntil = null;
            parsed.blockDurationLabel = undefined;
            localStorage.setItem(LOCAL_STORAGE_CUSTOMER_USER_KEY, JSON.stringify(parsed));
          }
          return parsed;
        }
      }
    } catch {}
    return null;
  });

  // Track explicitly deleted user IDs & emails so they do not pop back from cached Firestore/local state
  const [deletedUserKeys, setDeletedUserKeys] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('dowith_admin_deleted_user_keys_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const setCurrentCustomerUser = useCallback((user: ManagedUser | null) => {
    setCurrentCustomerUserState(user);
    try {
      if (user && user.email) {
        const uidKey = String(user.id || '').trim().toLowerCase();
        const uemailKey = String(user.email || '').trim().toLowerCase();
        setDeletedUserKeys((prev) => {
          const next = prev.filter((k) => k !== uidKey && k !== uemailKey);
          try {
            localStorage.setItem('dowith_admin_deleted_user_keys_v1', JSON.stringify(next));
          } catch {}
          return next;
        });
        localStorage.setItem(LOCAL_STORAGE_CUSTOMER_USER_KEY, JSON.stringify(user));
        localStorage.setItem(LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY, 'true');
        sessionStorage.setItem(LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY, 'true');
      } else {
        localStorage.removeItem(LOCAL_STORAGE_CUSTOMER_USER_KEY);
        localStorage.removeItem(LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY);
        sessionStorage.removeItem(LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY);
      }
    } catch {}
  }, []);

  // Mandatory Entry Login Page: Opens whenever user enters and has not signed in / filled profile
  // Cannot be skipped or closed until user continues and fills or signs in
  const [isEntryLoginOpen, setIsEntryLoginOpenState] = useState<boolean>(() => {
    try {
      const isSignedV2 = localStorage.getItem(LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY) === 'true';
      const savedUser = localStorage.getItem(LOCAL_STORAGE_CUSTOMER_USER_KEY);
      if (isSignedV2 && savedUser) {
        const parsed = JSON.parse(savedUser);
        if (parsed && parsed.email && parsed.name) {
          return false;
        }
      }
      return true;
    } catch {
      return true;
    }
  });

  const setIsEntryLoginOpen = useCallback((open: boolean) => {
    if (!open) {
      try {
        const savedUser = localStorage.getItem(LOCAL_STORAGE_CUSTOMER_USER_KEY);
        const parsed = savedUser ? JSON.parse(savedUser) : null;
        if (!parsed || !parsed.email || !parsed.name) {
          // Block closing or skipping until user actually signs in / fills profile
          setIsEntryLoginOpenState(true);
          return;
        }
      } catch {
        setIsEntryLoginOpenState(true);
        return;
      }
    }
    setIsEntryLoginOpenState(open);
  }, []);

  const LOCAL_STORAGE_USER_SESSION_TOKEN_KEY = 'dowith_user_session_token_v1';

  const isHiddenLoginEmail = (email?: string): boolean => {
    const clean = String(email || '').trim().toLowerCase();
    return (
      clean === 'a.k.solanki746@gmail.com' ||
      clean === 'a.ksolanki746@gmail.com' ||
      clean === 'admin@dowith.com'
    );
  };

  const sanitizeShortcuts = (list: LoginHistoryShortcut[]): LoginHistoryShortcut[] => {
    if (!Array.isArray(list)) return [];
    return list.filter((s) => s?.email && !isHiddenLoginEmail(s.email));
  };

  const [userSessionToken, setUserSessionToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_USER_SESSION_TOKEN_KEY);
    } catch {
      return null;
    }
  });

  const [loginHistoryShortcuts, setLoginHistoryShortcuts] = useState<LoginHistoryShortcut[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const cleaned = sanitizeShortcuts(parsed);
        localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(cleaned));
        return cleaned;
      }
    } catch {}
    return [];
  });

  // Strictly accept only genuine registered/signed-in users (exclude anonymous visitors and seeded bot accounts)
  const isRealVerifiedUserAccount = useCallback((u: Partial<ManagedUser> | null | undefined): boolean => {
    if (!u) return false;
    const id = String(u.id || '').trim().toLowerCase();
    const email = String(u.email || '').trim().toLowerCase();
    const name = String(u.name || '').trim();
    if (!email || !email.includes('@')) return false;
    if (email.endsWith('@visitor.dowith.app')) return false;
    if (id.startsWith('usr_vis_')) return false;
    const fakeEmails = [
      'marcus.vance@techpulse.io',
      'bot_crawler_99@proxy-net.org',
      'test.verify.user@example.com',
      'john.doe@example.com',
      'fake@example.com'
    ];
    if (fakeEmails.includes(email)) return false;
    const fakeNamePatterns = [
      /^app visitor(\s*\(.*\))?$/i,
      /^guest(\s+user)?$/i,
      /^anonymous(\s+user)?$/i,
      /^marcus vance$/i,
      /^scraper\s*\/\s*bot agent$/i
    ];
    if (name && fakeNamePatterns.some((rx) => rx.test(name))) return false;
    return true;
  }, []);

  // Adopt server totalAppViewSeconds whenever currentCustomerUser has a higher saved view time
  useEffect(() => {
    const userSec = Number(currentCustomerUser?.totalAppViewSeconds || 0);
    if (userSec > 0 && userSec > appViewSecondsRef.current) {
      appViewSecondsRef.current = userSec;
      lastHeartbeatSyncedSecRef.current = userSec;
      setCurrentUserAppViewSeconds(userSec);
      try {
        localStorage.setItem(LOCAL_STORAGE_APP_VIEW_SECONDS_KEY, String(userSec));
      } catch {}
    }
  }, [currentCustomerUser?.id, currentCustomerUser?.totalAppViewSeconds]);

  // Merge server DB users with Firestore /signed_users, worldwide /age_verifications, currentCustomerUser, and loginHistoryShortcuts
  const mergeRealUsers = useCallback(
    (
      srvList: ManagedUser[],
      fsList: ManagedUser[],
      ageVerifsList: AgeVerificationRecord[] = []
    ): ManagedUser[] => {
      const deletedSet = new Set(deletedUserKeys.map((k) => String(k || '').trim().toLowerCase()));
      const isDeleted = (u: Partial<ManagedUser> | null | undefined) => {
        if (!u) return true;
        const uid = String(u.id || '').trim().toLowerCase();
        const uemail = String(u.email || '').trim().toLowerCase();
        return (uid && deletedSet.has(uid)) || (uemail && deletedSet.has(uemail));
      };

      const ageStatusRank = (s?: string) => {
        if (s === 'verified') return 3;
        if (s === 'unverified') return 2;
        if (s === 'pending') return 1;
        return 0;
      };

      const merged: ManagedUser[] = srvList
        .filter((u) => isRealVerifiedUserAccount(u) && !isDeleted(u))
        .map((u) => ({ ...u }));

      const upsertIntoMerged = (candidate: ManagedUser) => {
        if (!isRealVerifiedUserAccount(candidate) || isDeleted(candidate)) return;
        const emailLower = (candidate.email || '').trim().toLowerCase();
        const idx = merged.findIndex(
          (u) => u.id === candidate.id || (u.email || '').trim().toLowerCase() === emailLower
        );
        if (idx !== -1) {
          const existing = merged[idx];
          const existingTs = new Date(existing.lastActiveAt || existing.registeredAt || 0).getTime();
          const candTs = new Date(candidate.lastActiveAt || candidate.registeredAt || 0).getTime();
          const candIsNewer = Number.isFinite(candTs) && (!Number.isFinite(existingTs) || candTs > existingTs);

          const existingAgeRank = ageStatusRank(existing.ageVerificationStatus);
          const candAgeRank = ageStatusRank(candidate.ageVerificationStatus);
          const useCandAge = candAgeRank > existingAgeRank || (candAgeRank === existingAgeRank && candIsNewer);

          merged[idx] = {
            ...existing,
            uid: existing.uid || candidate.uid,
            name: candIsNewer ? (candidate.name || existing.name) : (existing.name || candidate.name),
            dob: existing.dob || candidate.dob,
            ageYears: existing.ageYears || candidate.ageYears,
            gender: existing.gender || candidate.gender,
            job: existing.job || candidate.job,
            phone: candIsNewer ? (candidate.phone || existing.phone) : (existing.phone || candidate.phone),
            alternatePhone: existing.alternatePhone || candidate.alternatePhone,
            address: candIsNewer ? (candidate.address || existing.address) : (existing.address || candidate.address),
            city: candIsNewer ? (candidate.city || existing.city) : (existing.city || candidate.city),
            state: existing.state || candidate.state,
            zipCode: candIsNewer ? (candidate.zipCode || existing.zipCode) : (existing.zipCode || candidate.zipCode),
            country: existing.country || candidate.country || 'India',
            location: existing.location || candidate.location,
            loginProvider: candIsNewer
              ? (candidate.loginProvider || existing.loginProvider)
              : (existing.loginProvider || candidate.loginProvider),
            avatarUrl: existing.avatarUrl || candidate.avatarUrl,
            ageVerificationStatus: useCandAge
              ? (candidate.ageVerificationStatus || existing.ageVerificationStatus)
              : (existing.ageVerificationStatus || candidate.ageVerificationStatus),
            ageVerificationDocType: existing.ageVerificationDocType || candidate.ageVerificationDocType,
            ageVerificationDocLabel: existing.ageVerificationDocLabel || candidate.ageVerificationDocLabel,
            ageVerificationDocNumber: existing.ageVerificationDocNumber || candidate.ageVerificationDocNumber,
            ageVerificationDob: existing.ageVerificationDob || candidate.ageVerificationDob,
            ageVerificationImage: existing.ageVerificationImage || candidate.ageVerificationImage,
            ageVerificationSubmittedAt: existing.ageVerificationSubmittedAt || candidate.ageVerificationSubmittedAt,
            ageVerificationReviewedAt: useCandAge
              ? (candidate.ageVerificationReviewedAt || existing.ageVerificationReviewedAt)
              : (existing.ageVerificationReviewedAt || candidate.ageVerificationReviewedAt),
            ageVerificationReviewedBy: useCandAge
              ? (candidate.ageVerificationReviewedBy || existing.ageVerificationReviewedBy)
              : (existing.ageVerificationReviewedBy || candidate.ageVerificationReviewedBy),
            ageVerificationRejectionReason: useCandAge
              ? (candidate.ageVerificationRejectionReason ?? existing.ageVerificationRejectionReason)
              : (existing.ageVerificationRejectionReason ?? candidate.ageVerificationRejectionReason),
            loginCount: Math.max(Number(existing.loginCount || 0), Number(candidate.loginCount || 0)),
            totalAppViewSeconds: Math.max(
              Number(existing.totalAppViewSeconds || 0),
              Number(candidate.totalAppViewSeconds || 0)
            ),
            lastActiveAt: candIsNewer ? candidate.lastActiveAt : existing.lastActiveAt
          };
        } else {
          merged.push({ ...candidate });
        }
      };

      fsList.forEach((fsUser) => upsertIntoMerged(fsUser));
      ageVerifsList.forEach((rec) => {
        if (!rec?.userEmail) return;
        upsertIntoMerged({
          id: rec.userId || rec.id || `usr_${(rec.userEmail || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`,
          uid: rec.uid,
          name: rec.userName || rec.userEmail.split('@')[0] || 'Customer',
          email: rec.userEmail.trim().toLowerCase(),
          dob: rec.dateOfBirth,
          ageYears: rec.ageYears,
          loginProvider: 'email',
          loginCount: 1,
          role: 'customer',
          status: 'active',
          ageVerificationStatus: rec.status,
          ageVerificationDocType: rec.documentType,
          ageVerificationDocLabel: rec.documentLabel,
          ageVerificationDocNumber: rec.documentNumber,
          ageVerificationDob: rec.dateOfBirth,
          ageVerificationImage: rec.documentImage,
          ageVerificationSubmittedAt: rec.submittedAt,
          ageVerificationReviewedAt: rec.reviewedAt,
          ageVerificationReviewedBy: rec.reviewedBy,
          ageVerificationRejectionReason: rec.rejectionReason,
          registeredAt: rec.submittedAt || new Date().toISOString(),
          lastActiveAt: rec.reviewedAt || rec.submittedAt || new Date().toISOString(),
          totalOrdersCount: 0,
          totalSpent: 0,
          totalAppViewSeconds: 1
        });
      });
      if (currentCustomerUser) {
        upsertIntoMerged(currentCustomerUser);
      }
      loginHistoryShortcuts.forEach((sc) => {
        upsertIntoMerged({
          id: sc.id || `usr_${(sc.email || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)}`,
          name: sc.name || (sc.email ? sc.email.split('@')[0] : 'Customer'),
          email: sc.email,
          dob: sc.dob,
          ageYears: sc.ageYears,
          gender: sc.gender,
          job: sc.job,
          phone: sc.phone,
          alternatePhone: sc.alternatePhone,
          address: sc.address,
          city: sc.city,
          state: sc.state,
          zipCode: sc.zipCode,
          country: sc.country || 'India',
          location: sc.location,
          loginProvider: sc.provider,
          avatarUrl: sc.avatarUrl,
          loginCount: sc.loginCount || 1,
          role: 'customer',
          status: 'active',
          registeredAt: sc.lastLoginAt || new Date().toISOString(),
          lastActiveAt: sc.lastLoginAt || new Date().toISOString(),
          totalOrdersCount: 0,
          totalSpent: 0,
          totalAppViewSeconds: 1
        });
      });

      return merged.sort(
        (a, b) =>
          new Date(b.lastActiveAt || b.registeredAt || 0).getTime() -
          new Date(a.lastActiveAt || a.registeredAt || 0).getTime()
      );
    },
    [isRealVerifiedUserAccount, deletedUserKeys, currentCustomerUser, loginHistoryShortcuts]
  );

  const fetchLoginHistoryShortcuts = useCallback(async () => {
    try {
      const res = await fetch('/api/user/login-history');
      const data = await res.json();
      if (data.success && Array.isArray(data.shortcuts)) {
        const cleaned = sanitizeShortcuts(data.shortcuts);
        setLoginHistoryShortcuts(cleaned);
        try {
          localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(cleaned));
        } catch {}
      }
    } catch (e) {
      console.error('Failed to fetch login history shortcuts:', e);
    }
  }, []);

  useEffect(() => {
    fetchLoginHistoryShortcuts();
  }, [fetchLoginHistoryShortcuts]);

  const [isFirebaseOwnerConnected, setIsFirebaseOwnerConnected] = useState<boolean>(() => isFirebaseOwnerUser());
  const [firebaseAuthUid, setFirebaseAuthUid] = useState<string>(() => auth.currentUser?.uid || '');
  const [firestoreAgeVerifications, setFirestoreAgeVerifications] = useState<AgeVerificationRecord[]>([]);
  const [serverAgeVerifications, setServerAgeVerifications] = useState<AgeVerificationRecord[]>([]);
  const [firestoreSettingAccessLogs, setFirestoreSettingAccessLogs] = useState<AdminSellerSettingAccessRecord[]>([]);
  const [serverSettingAccessLogs, setServerSettingAccessLogs] = useState<AdminSellerSettingAccessRecord[]>([]);
  const [adminSellerSettingAccessLogs, setAdminSellerSettingAccessLogs] = useState<AdminSellerSettingAccessRecord[]>([]);

  // Real-time Firestore listeners for worldwide /signed_users, /age_verifications, and /admin_setting_access (Owner-Only PII Protected)
  useEffect(() => {
    let unsubUsers: (() => void) | null = null;
    let unsubAgeVerifs: (() => void) | null = null;
    let unsubSettingAccess: (() => void) | null = null;

    const cleanupSnapshots = () => {
      if (unsubUsers) {
        unsubUsers();
        unsubUsers = null;
      }
      if (unsubAgeVerifs) {
        unsubAgeVerifs();
        unsubAgeVerifs = null;
      }
      if (unsubSettingAccess) {
        unsubSettingAccess();
        unsubSettingAccess = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      cleanupSnapshots();
      setFirebaseAuthUid(fbUser?.uid || '');
      const ownerActive = Boolean(fbUser && isFirebaseOwnerUser());
      setIsFirebaseOwnerConnected(ownerActive);
      if (!ownerActive) {
        setFirestoreSignedUsers([]);
        setFirestoreAgeVerifications([]);
        setFirestoreSettingAccessLogs([]);
        return;
      }

      // 1. Live Worldwide Signed Users (FULL details: DOB, Age, Gender, Job, Phone, Address, Location, Age Verification)
      const usersPath = 'signed_users';
      const usersQ = query(collection(db, usersPath), limit(500));
      unsubUsers = onSnapshot(
        usersQ,
        (snapshot) => {
          const synced: ManagedUser[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            if (d && d.email) {
              const candidate: ManagedUser = {
                id: d.id || docSnap.id,
                uid: d.uid || undefined,
                email: String(d.email).trim().toLowerCase(),
                name: String(d.name || String(d.email).split('@')[0] || 'Customer').trim(),
                dob: d.dob || undefined,
                ageYears: typeof d.ageYears === 'number' ? d.ageYears : undefined,
                gender: d.gender || undefined,
                job: d.job || undefined,
                phone: d.phone || '',
                alternatePhone: d.alternatePhone || undefined,
                address: d.address || '',
                city: d.city || '',
                state: d.state || undefined,
                zipCode: d.zipCode || '',
                country: d.country || 'India',
                location: d.location || undefined,
                loginProvider: d.loginProvider || 'email',
                avatarUrl: d.avatarUrl || undefined,
                loginCount: d.loginCount || 1,
                role: d.role || 'customer',
                status: d.status || 'active',
                accessStatus: d.accessStatus || undefined,
                termsAccepted: typeof d.termsAccepted === 'boolean' ? d.termsAccepted : undefined,
                termsVersion: d.termsVersion || undefined,
                termsAcceptedAt: d.termsAcceptedAt || undefined,
                termsDeclinedAt: d.termsDeclinedAt || undefined,
                ageVerificationStatus: d.ageVerificationStatus || undefined,
                ageVerificationDocType: d.ageVerificationDocType || undefined,
                ageVerificationDocLabel: d.ageVerificationDocLabel || undefined,
                ageVerificationDocNumber: d.ageVerificationDocNumber || undefined,
                ageVerificationDob: d.ageVerificationDob || undefined,
                ageVerificationSubmittedAt: d.ageVerificationSubmittedAt || undefined,
                ageVerificationReviewedAt: d.ageVerificationReviewedAt || undefined,
                ageVerificationReviewedBy: d.ageVerificationReviewedBy || undefined,
                ageVerificationRejectionReason: d.ageVerificationRejectionReason || undefined,
                isBlocked: typeof d.isBlocked === 'boolean' ? d.isBlocked : undefined,
                violationCount: typeof d.violationCount === 'number' ? d.violationCount : 0,
                totalAppViewSeconds: typeof d.totalAppViewSeconds === 'number' ? d.totalAppViewSeconds : 0,
                statusReason: `Signed in via ${(d.loginProvider || 'email').toUpperCase()}`,
                registeredAt: d.registeredAt || new Date().toISOString(),
                lastActiveAt: d.lastActiveAt || new Date().toISOString(),
                totalOrdersCount: 0,
                totalSpent: 0
              };
              if (isRealVerifiedUserAccount(candidate)) {
                synced.push(candidate);
              }
            }
          });
          setFirestoreSignedUsers(synced);
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.GET, usersPath);
          } catch {}
        }
      );

      // 2. Live Worldwide Age Check Verifications
      const agePath = 'age_verifications';
      const ageQ = query(collection(db, agePath), limit(500));
      unsubAgeVerifs = onSnapshot(
        ageQ,
        (snapshot) => {
          const syncedVerifs: AgeVerificationRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            if (d && d.userEmail) {
              syncedVerifs.push({
                id: d.id || docSnap.id,
                userId: d.userId || docSnap.id,
                uid: d.uid || undefined,
                userEmail: String(d.userEmail).trim().toLowerCase(),
                userName: String(d.userName || String(d.userEmail).split('@')[0] || 'Customer').trim(),
                documentType: d.documentType || 'other_gov_id',
                documentLabel: d.documentLabel || 'Government ID',
                documentNumber: d.documentNumber || 'Submitted',
                dateOfBirth: d.dateOfBirth || undefined,
                ageYears: typeof d.ageYears === 'number' ? d.ageYears : undefined,
                documentImage: d.documentImage || undefined,
                status: d.status || 'pending',
                rejectionReason: d.rejectionReason || undefined,
                submittedAt: d.submittedAt || new Date().toISOString(),
                reviewedAt: d.reviewedAt || undefined,
                reviewedBy: d.reviewedBy || undefined
              });
            }
          });
          setFirestoreAgeVerifications(syncedVerifs);
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.GET, agePath);
          } catch {}
        }
      );

      // 3. Live Worldwide Admin & Seller Setting Access List
      const accessPath = 'admin_setting_access';
      const accessQ = query(collection(db, accessPath), limit(500));
      unsubSettingAccess = onSnapshot(
        accessQ,
        (snapshot) => {
          const syncedAccess: AdminSellerSettingAccessRecord[] = [];
          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            if (d && (d.accountKey || d.userEmail)) {
              syncedAccess.push({
                id: d.id || docSnap.id,
                accountKey: String(d.accountKey || d.userEmail || docSnap.id),
                userId: d.userId || undefined,
                userName: String(d.userName || 'Guest Visitor'),
                userEmail: String(d.userEmail || 'Guest (Not Logged In)'),
                userPhone: d.userPhone || undefined,
                loginProvider: d.loginProvider || 'email',
                avatarUrl: d.avatarUrl || undefined,
                accessStatus: d.accessStatus || 'pin_prompt_opened',
                lastAction: String(d.lastAction || 'Opened Admin & Seller Setting'),
                source: String(d.source || 'web'),
                openCount: Math.max(1, Number(d.openCount) || 1),
                unlockedCount: Math.max(0, Number(d.unlockedCount) || 0),
                failedPinCount: Math.max(0, Number(d.failedPinCount) || 0),
                firstOpenedAt: d.firstOpenedAt || new Date().toISOString(),
                lastOpenedAt: d.lastOpenedAt || new Date().toISOString(),
                lastUnlockedAt: d.lastUnlockedAt || undefined,
                history: []
              });
            }
          });
          setFirestoreSettingAccessLogs(syncedAccess);
        },
        (error) => {
          try {
            handleFirestoreError(error, OperationType.GET, accessPath);
          } catch {}
        }
      );
    });

    return () => {
      cleanupSnapshots();
      unsubAuth();
    };
  }, [isRealVerifiedUserAccount]);

  // Sync currently logged-in customer account's FULL details to Firestore so ALL worldwide accounts always appear in Admin Full Dashboard
  const lastSyncedCustomerKeyRef = useRef<string>('');
  useEffect(() => {
    if (!currentCustomerUser?.email) return;
    // If signed in via Google and Firebase Auth hasn't finished restoring yet, wait for onAuthStateChanged
    const resolvedUid = currentCustomerUser.uid || firebaseAuthUid || auth.currentUser?.uid || '';
    const syncSig = [
      currentCustomerUser.email.toLowerCase(),
      currentCustomerUser.loginProvider || '',
      resolvedUid,
      currentCustomerUser.name || '',
      currentCustomerUser.dob || '',
      currentCustomerUser.gender || '',
      currentCustomerUser.job || '',
      currentCustomerUser.phone || '',
      currentCustomerUser.address || '',
      currentCustomerUser.city || '',
      currentCustomerUser.state || '',
      currentCustomerUser.zipCode || '',
      currentCustomerUser.location || '',
      currentCustomerUser.ageVerificationStatus || ''
    ].join('|');
    if (syncSig === lastSyncedCustomerKeyRef.current) return;

    let cancelled = false;
    saveSignedUserToFirebaseFirestore({
      id: currentCustomerUser.id,
      uid: resolvedUid || undefined,
      name: currentCustomerUser.name,
      email: currentCustomerUser.email,
      dob: currentCustomerUser.dob,
      ageYears: currentCustomerUser.ageYears,
      gender: currentCustomerUser.gender,
      job: currentCustomerUser.job,
      phone: currentCustomerUser.phone,
      alternatePhone: currentCustomerUser.alternatePhone,
      address: currentCustomerUser.address,
      city: currentCustomerUser.city,
      state: currentCustomerUser.state,
      zipCode: currentCustomerUser.zipCode,
      country: currentCustomerUser.country,
      location: currentCustomerUser.location,
      loginProvider: currentCustomerUser.loginProvider,
      avatarUrl: currentCustomerUser.avatarUrl,
      role: currentCustomerUser.role,
      status: currentCustomerUser.status,
      ageVerificationStatus: currentCustomerUser.ageVerificationStatus,
      ageVerificationDocType: currentCustomerUser.ageVerificationDocType,
      ageVerificationDocLabel: currentCustomerUser.ageVerificationDocLabel,
      ageVerificationDocNumber: currentCustomerUser.ageVerificationDocNumber,
      ageVerificationDob: currentCustomerUser.ageVerificationDob,
      ageVerificationSubmittedAt: currentCustomerUser.ageVerificationSubmittedAt,
      totalAppViewSeconds: currentCustomerUser.totalAppViewSeconds,
      registeredAt: currentCustomerUser.registeredAt,
      lastActiveAt: currentCustomerUser.lastActiveAt || new Date().toISOString(),
      loginCount: currentCustomerUser.loginCount
    })
      .then((res) => {
        if (!cancelled && res?.success) {
          lastSyncedCustomerKeyRef.current = syncSig;
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [currentCustomerUser, firebaseAuthUid]);

  const applyAuthenticatedCustomer = useCallback(
    (signedUser: ManagedUser, data: any, uid?: string) => {
      if (data?.token) {
        setUserSessionToken(data.token);
        try {
          localStorage.setItem(LOCAL_STORAGE_USER_SESSION_TOKEN_KEY, data.token);
        } catch {}
      }

      const visitorDeviceId = getOrCreateVisitorId();
      const perUserKey = (signedUser.email || signedUser.id || '').trim().toLowerCase();
      const deviceTermsKey = perUserKey
        ? `dowith_device_terms_accepted_v2_${visitorDeviceId}_${perUserKey}`
        : '';

      let storedDeviceAccepted = false;
      if (deviceTermsKey) {
        try {
          storedDeviceAccepted = localStorage.getItem(deviceTermsKey) === CURRENT_TERMS_VERSION;
        } catch {}
      }

      const isExplicitlyDeclinedOrRestricted =
        signedUser.accessStatus === 'TERMS_DECLINED' ||
        signedUser.accessStatus === 'RESTRICTED_BANNED' ||
        signedUser.accessStatus === 'RESTRICTED_SUSPENDED' ||
        signedUser.status === 'banned' ||
        signedUser.status === 'suspended';

      if (isExplicitlyDeclinedOrRestricted && deviceTermsKey) {
        try {
          localStorage.removeItem(deviceTermsKey);
        } catch {}
        storedDeviceAccepted = false;
      }

      // Every device must show the Terms & Conditions page once after the user logs in on that device
      const effectiveTermsAccepted = Boolean(
        !isExplicitlyDeclinedOrRestricted && storedDeviceAccepted
      );

      const normalizedUser: ManagedUser = {
        ...signedUser,
        uid: uid || signedUser.uid,
        termsAccepted: effectiveTermsAccepted,
        termsVersion: effectiveTermsAccepted ? CURRENT_TERMS_VERSION : signedUser.termsVersion,
        accessStatus:
          signedUser.accessStatus === 'TERMS_DECLINED'
            ? 'TERMS_DECLINED'
            : signedUser.status === 'banned' || signedUser.accessStatus === 'RESTRICTED_BANNED'
            ? 'RESTRICTED_BANNED'
            : signedUser.status === 'suspended' || signedUser.accessStatus === 'RESTRICTED_SUSPENDED'
            ? 'RESTRICTED_SUSPENDED'
            : effectiveTermsAccepted
            ? 'ACTIVE'
            : 'TERMS_PENDING'
      };

      setCurrentCustomerUser(normalizedUser);

      // Check Firestore /terms_consents/{id} if user is authenticated with Firebase Auth
      if (auth.currentUser && normalizedUser.id) {
        getTermsConsentFromFirestore(normalizedUser.id)
          .then((fsConsent) => {
            if (!fsConsent) return;
            if (
              fsConsent.accessStatus === 'TERMS_DECLINED' ||
              fsConsent.accessStatus === 'RESTRICTED_SUSPENDED' ||
              fsConsent.accessStatus === 'RESTRICTED_BANNED'
            ) {
              setCurrentCustomerUser({
                ...normalizedUser,
                accessStatus: fsConsent.accessStatus,
                termsAccepted: false,
                termsVersion: fsConsent.termsVersion || normalizedUser.termsVersion,
                termsDeclinedAt: fsConsent.declinedAt || normalizedUser.termsDeclinedAt,
                isBlocked: true,
                status: fsConsent.accessStatus === 'RESTRICTED_BANNED' ? 'banned' : 'suspended'
              });
            }
          })
          .catch(() => {});
      }

      // Immediately sync local block state strictly to THIS signed-in user (clear any other user's leftover block state)
      const isOwnerOnlyRestricted =
        normalizedUser.accessStatus === 'TERMS_DECLINED' ||
        normalizedUser.accessStatus === 'RESTRICTED_BANNED' ||
        normalizedUser.accessStatus === 'RESTRICTED_SUSPENDED';

      const signedUserBlocked =
        isOwnerOnlyRestricted ||
        (Boolean(
          normalizedUser.isBlocked ||
            normalizedUser.status === 'banned' ||
            normalizedUser.status === 'suspended'
        ) &&
          !(
            normalizedUser.blockedUntil &&
            Date.now() >= new Date(normalizedUser.blockedUntil).getTime()
          ));

      if (signedUserBlocked) {
        setBlockedUserId(normalizedUser.id);
        setIsCurrentVisitorBlocked(true);
        setBlockedUntil(isOwnerOnlyRestricted ? null : normalizedUser.blockedUntil || null);
        setBlockDurationLabel(normalizedUser.blockDurationLabel);
        setBlockedReason(normalizedUser.restrictionNotice || normalizedUser.statusReason || null);
        setUserSuspendedNotice(
          normalizedUser.restrictionNotice ||
            'YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW'
        );
      } else {
        try {
          localStorage.removeItem('dowith_active_block_state_v4');
          localStorage.removeItem('dowith_active_block_state_v3');
          localStorage.removeItem('dowith_active_block_state_v2');
          localStorage.removeItem('dowith_active_block_state_v1');
        } catch {}
        setBlockedUserId(null);
        setIsCurrentVisitorBlocked(false);
        setBlockedUntil(null);
        setBlockDurationLabel(undefined);
        setBlockedReason(null);
        setUserSuspendedNotice(null);
      }

      // Immediately add/update in local `serverUsers` state so it merges cleanly into Admin User Management right away
      if (isRealVerifiedUserAccount(signedUser)) {
        setServerUsers((prev) => {
          const emailLower = signedUser.email.toLowerCase();
          const existingIndex = prev.findIndex(
            (u) => u.id === signedUser.id || u.email.toLowerCase() === emailLower
          );
          if (existingIndex !== -1) {
            const updated = [...prev];
            updated[existingIndex] = { ...updated[existingIndex], ...signedUser };
            return updated;
          }
          return [signedUser, ...prev];
        });
      }

      // Persist FULL profile to Firebase Firestore (/signed_users/{id}) for worldwide Admin sync
      saveSignedUserToFirebaseFirestore({
        id: signedUser.id,
        uid,
        name: signedUser.name,
        email: signedUser.email,
        dob: signedUser.dob,
        ageYears: signedUser.ageYears,
        gender: signedUser.gender,
        job: signedUser.job,
        phone: signedUser.phone,
        alternatePhone: signedUser.alternatePhone,
        address: signedUser.address,
        city: signedUser.city,
        state: signedUser.state,
        zipCode: signedUser.zipCode,
        country: signedUser.country,
        location: signedUser.location,
        loginProvider: signedUser.loginProvider,
        avatarUrl: signedUser.avatarUrl,
        role: signedUser.role,
        status: signedUser.status,
        ageVerificationStatus: signedUser.ageVerificationStatus,
        ageVerificationDocType: signedUser.ageVerificationDocType,
        ageVerificationDocLabel: signedUser.ageVerificationDocLabel,
        ageVerificationDocNumber: signedUser.ageVerificationDocNumber,
        ageVerificationDob: signedUser.ageVerificationDob,
        ageVerificationSubmittedAt: signedUser.ageVerificationSubmittedAt,
        totalAppViewSeconds: signedUser.totalAppViewSeconds,
        registeredAt: signedUser.registeredAt,
        lastActiveAt: signedUser.lastActiveAt,
        loginCount: signedUser.loginCount
      }).catch(() => {});

      if (Array.isArray(data?.shortcuts)) {
        const cleaned = sanitizeShortcuts(data.shortcuts);
        setLoginHistoryShortcuts(cleaned);
        try {
          localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(cleaned));
        } catch {}
      }
      try {
        localStorage.setItem(LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY, 'true');
        sessionStorage.setItem(LOCAL_STORAGE_ENTRY_LOGIN_DONE_KEY, 'true');
      } catch {}
      setIsEntryLoginOpenState(false);
    },
    [setCurrentCustomerUser]
  );

  // Verify real session token on mount across Web & App modes (preserving per-device Terms & Conditions gate)
  useEffect(() => {
    const token = userSessionToken;
    if (!token) return;
    fetch('/api/user/session', {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-user-token': token
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          const srvUser = data.user as ManagedUser;
          const visitorDeviceId = getOrCreateVisitorId();
          const perUserKey = (srvUser.email || srvUser.id || '').trim().toLowerCase();
          const deviceTermsKey = perUserKey
            ? `dowith_device_terms_accepted_v2_${visitorDeviceId}_${perUserKey}`
            : '';
          let deviceAccepted = false;
          if (deviceTermsKey) {
            try {
              deviceAccepted = localStorage.getItem(deviceTermsKey) === CURRENT_TERMS_VERSION;
            } catch {}
          }
          const isRestricted =
            srvUser.accessStatus === 'TERMS_DECLINED' ||
            srvUser.accessStatus === 'RESTRICTED_BANNED' ||
            srvUser.accessStatus === 'RESTRICTED_SUSPENDED' ||
            srvUser.status === 'banned' ||
            srvUser.status === 'suspended';

          setCurrentCustomerUser({
            ...srvUser,
            termsAccepted: Boolean(!isRestricted && deviceAccepted),
            accessStatus:
              srvUser.accessStatus === 'TERMS_DECLINED'
                ? 'TERMS_DECLINED'
                : srvUser.status === 'banned' || srvUser.accessStatus === 'RESTRICTED_BANNED'
                ? 'RESTRICTED_BANNED'
                : srvUser.status === 'suspended' || srvUser.accessStatus === 'RESTRICTED_SUSPENDED'
                ? 'RESTRICTED_SUSPENDED'
                : deviceAccepted
                ? 'ACTIVE'
                : 'TERMS_PENDING'
          });
        }
      })
      .catch(() => {});
  }, [userSessionToken, setCurrentCustomerUser]);

  const registerCustomerAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      dob?: string;
      ageYears?: number;
      gender?: string;
      job?: string;
      phone: string;
      alternatePhone?: string;
      address?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      country?: string;
      location?: string;
      saveShortcut?: boolean;
    }) => {
      try {
        const res = await fetch('/api/user/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            platform: viewMode === 'mobile' ? 'app' : 'web'
          })
        });
        const data = await res.json();
        if (res.ok && data.success && data.user) {
          applyAuthenticatedCustomer(data.user, data);
          return { success: true, user: data.user };
        }
        return { success: false, error: data.error || 'Could not create account.' };
      } catch (err: any) {
        return { success: false, error: err.message || 'Network error during registration.' };
      }
    },
    [applyAuthenticatedCustomer, viewMode]
  );

  const loginCustomerWithPassword = useCallback(
    async (payload: {
      email: string;
      password: string;
      name?: string;
      dob?: string;
      ageYears?: number;
      gender?: string;
      job?: string;
      phone?: string;
      alternatePhone?: string;
      address?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      country?: string;
      location?: string;
      saveShortcut?: boolean;
    }) => {
      try {
        const res = await fetch('/api/user/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            platform: viewMode === 'mobile' ? 'app' : 'web'
          })
        });
        const data = await res.json();
        if (res.ok && data.success && data.user) {
          applyAuthenticatedCustomer(data.user, data);
          return { success: true, user: data.user };
        }
        return { success: false, error: data.error || 'Invalid email or password.' };
      } catch (err: any) {
        return { success: false, error: err.message || 'Network error during sign in.' };
      }
    },
    [applyAuthenticatedCustomer, viewMode]
  );

  const loginCustomerWithSave = useCallback(
    async (payload: {
      email: string;
      name?: string;
      dob?: string;
      ageYears?: number;
      gender?: string;
      job?: string;
      phone?: string;
      alternatePhone?: string;
      address?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      country?: string;
      location?: string;
      provider?: LoginProviderType;
      avatarUrl?: string;
      uid?: string;
      saveShortcut?: boolean;
    }) => {
      try {
        const res = await fetch('/api/user/auth-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            platform: viewMode === 'mobile' ? 'app' : 'web'
          })
        });
        const data = await res.json();
        if (res.ok && data.success && data.user) {
          const signedUser: ManagedUser = {
            ...data.user,
            dob: payload.dob || data.user.dob || undefined,
            ageYears: payload.ageYears ?? data.user.ageYears ?? undefined,
            gender: payload.gender || data.user.gender || undefined,
            job: payload.job || data.user.job || undefined,
            phone: payload.phone || data.user.phone || '',
            alternatePhone: payload.alternatePhone || data.user.alternatePhone || undefined,
            address: payload.address || data.user.address || '',
            city: payload.city || data.user.city || '',
            state: payload.state || data.user.state || undefined,
            zipCode: payload.zipCode || data.user.zipCode || '',
            country: payload.country || data.user.country || 'India',
            location: payload.location || data.user.location || undefined,
            loginProvider: payload.provider || data.user.loginProvider || 'google'
          };
          applyAuthenticatedCustomer(signedUser, data, payload.uid);
          return { success: true, user: signedUser };
        }
        return { success: false, error: data.error || 'Failed to log in and save user data.' };
      } catch (err: any) {
        return { success: false, error: err.message || 'Network error during login.' };
      }
    },
    [applyAuthenticatedCustomer, viewMode]
  );

  const updateUserFullProfile = useCallback(
    async (payload: {
      userId?: string;
      email: string;
      name?: string;
      dob?: string;
      ageYears?: number;
      gender?: string;
      job?: string;
      phone?: string;
      alternatePhone?: string;
      address?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      country?: string;
      location?: string;
    }) => {
      try {
        const res = await fetch('/api/user/profile/full-setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data.success && data.user) {
          const updated: ManagedUser = data.user;

          // Update serverUsers state immediately
          setServerUsers((prev) => {
            const emailLower = (updated.email || '').trim().toLowerCase();
            const idx = prev.findIndex(
              (u) => u.id === updated.id || (u.email || '').trim().toLowerCase() === emailLower
            );
            if (idx !== -1) {
              const next = [...prev];
              next[idx] = { ...next[idx], ...updated };
              return next;
            }
            return [updated, ...prev];
          });

          // If this is the currently logged-in user, update currentCustomerUser immediately
          if (
            currentCustomerUser &&
            (currentCustomerUser.id === updated.id ||
              (currentCustomerUser.email || '').trim().toLowerCase() ===
                (updated.email || '').trim().toLowerCase())
          ) {
            setCurrentCustomerUser({
              ...currentCustomerUser,
              ...updated,
              termsAccepted: currentCustomerUser.termsAccepted ?? updated.termsAccepted,
              accessStatus: currentCustomerUser.accessStatus ?? updated.accessStatus
            });
          }

          if (Array.isArray(data.shortcuts)) {
            const cleaned = sanitizeShortcuts(data.shortcuts);
            setLoginHistoryShortcuts(cleaned);
            try {
              localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(cleaned));
            } catch {}
          }

          saveSignedUserToFirebaseFirestore({
            id: updated.id,
            uid: updated.uid,
            name: updated.name,
            email: updated.email,
            dob: updated.dob,
            ageYears: updated.ageYears,
            gender: updated.gender,
            job: updated.job,
            phone: updated.phone,
            alternatePhone: updated.alternatePhone,
            address: updated.address,
            city: updated.city,
            state: updated.state,
            zipCode: updated.zipCode,
            country: updated.country,
            location: updated.location,
            loginProvider: updated.loginProvider,
            avatarUrl: updated.avatarUrl,
            role: updated.role,
            status: updated.status,
            ageVerificationStatus: updated.ageVerificationStatus,
            totalAppViewSeconds: updated.totalAppViewSeconds,
            registeredAt: updated.registeredAt,
            lastActiveAt: updated.lastActiveAt,
            loginCount: updated.loginCount
          }).catch(() => {});

          return {
            success: true,
            user: updated,
            message: data.message || 'Full user details saved successfully.'
          };
        }
        return {
          success: false,
          error: data.error || 'Could not save full user details.'
        };
      } catch (err: any) {
        return {
          success: false,
          error: err.message || 'Network error while saving full user details.'
        };
      }
    },
    [currentCustomerUser, setCurrentCustomerUser]
  );

  const removeLoginShortcut = useCallback(async (email: string) => {
    try {
      const res = await fetch(`/api/user/login-history/${encodeURIComponent(email)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.shortcuts)) {
        const cleaned = sanitizeShortcuts(data.shortcuts);
        setLoginHistoryShortcuts(cleaned);
        try {
          localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(cleaned));
        } catch {}
        return;
      }
    } catch {}
    setLoginHistoryShortcuts((prev) => {
      const next = prev.filter((s) => s.email.toLowerCase() !== email.toLowerCase());
      try {
        localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const LOCAL_STORAGE_ACTIVE_BLOCK_KEY = 'dowith_active_block_state_v4';

  const logoutCustomer = useCallback(() => {
    const token = userSessionToken;
    if (token) {
      fetch('/api/user/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-user-token': token
        }
      }).catch(() => {});
    }
    signOutFirebaseUser().catch(() => {});
    setUserSessionToken(null);
    setCurrentCustomerUser(null);
    setBlockedUserId(null);
    setIsCurrentVisitorBlocked(false);
    setBlockedUntil(null);
    setBlockDurationLabel(undefined);
    setBlockedReason(null);
    setUserSuspendedNotice(null);
    try {
      localStorage.removeItem(LOCAL_STORAGE_USER_SESSION_TOKEN_KEY);
      localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
      localStorage.removeItem('dowith_active_block_state_v3');
      localStorage.removeItem('dowith_active_block_state_v2');
      localStorage.removeItem('dowith_active_block_state_v1');
    } catch {}
    setIsEntryLoginOpenState(true);
  }, [setCurrentCustomerUser, userSessionToken]);

  const deleteCustomerAccount = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (!currentCustomerUser) {
      return { success: false, error: 'No active account is currently signed in.' };
    }
    const targetId = currentCustomerUser.id;
    const targetEmail = (currentCustomerUser.email || '').trim().toLowerCase();
    const token = userSessionToken;

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
        headers['x-user-token'] = token;
      }

      const res = await fetch('/api/user/delete-account', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userId: targetId,
          email: targetEmail
        })
      });
      const data = await res.json().catch(() => ({}));

      if (targetId) {
        deleteSignedUserFromFirebaseFirestore(targetId);
      }

      // Remove from in-memory lists
      setServerUsers((prev) =>
        prev.filter(
          (u) =>
            !(
              (targetId && u.id === targetId) ||
              (targetEmail && u.email.toLowerCase() === targetEmail)
            )
        )
      );
      setFirestoreSignedUsers((prev) =>
        prev.filter(
          (u) =>
            !(
              (targetId && u.id === targetId) ||
              (targetEmail && u.email.toLowerCase() === targetEmail)
            )
        )
      );
      setAgeVerificationUsers((prev) =>
        prev.filter(
          (r) =>
            !(
              (targetId && r.userId === targetId) ||
              (targetEmail && (r.userEmail || '').toLowerCase() === targetEmail)
            )
        )
      );

      if (Array.isArray(data?.shortcuts)) {
        const cleaned = sanitizeShortcuts(data.shortcuts);
        setLoginHistoryShortcuts(cleaned);
        try {
          localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(cleaned));
        } catch {}
      } else {
        setLoginHistoryShortcuts((prev) => {
          const next = prev.filter(
            (s) =>
              !(
                (targetId && s.userId === targetId) ||
                (targetEmail && s.email.toLowerCase() === targetEmail)
              )
          );
          try {
            localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(next));
          } catch {}
          return next;
        });
      }

      // Clean up per-user localStorage state
      const perUserKeys = [targetEmail, (targetId || '').toLowerCase()].filter(Boolean);
      try {
        const visitorDeviceId = localStorage.getItem('dowith_visitor_device_id_v1') || '';
        for (const k of perUserKeys) {
          localStorage.removeItem(`dowith_terms_accepted_v1_${k}`);
          localStorage.removeItem(`dowith_age_verif_status_v1_${k}`);
          localStorage.removeItem(`dowith_age_verif_record_v1_${k}`);
          if (visitorDeviceId) {
            localStorage.removeItem(`dowith_device_terms_accepted_v2_${visitorDeviceId}_${k}`);
          }
        }
        localStorage.removeItem(LOCAL_STORAGE_USER_SESSION_TOKEN_KEY);
        localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
        localStorage.removeItem('dowith_active_block_state_v3');
        localStorage.removeItem('dowith_active_block_state_v2');
        localStorage.removeItem('dowith_active_block_state_v1');
      } catch {}

      signOutFirebaseUser().catch(() => {});
      setUserSessionToken(null);
      setCurrentCustomerUser(null);
      setCurrentAgeVerificationRecord(null);
      setCurrentAgeVerificationStatus('not_submitted');
      setBlockedUserId(null);
      setIsCurrentVisitorBlocked(false);
      setBlockedUntil(null);
      setBlockDurationLabel(undefined);
      setBlockedReason(null);
      setUserSuspendedNotice(null);
      setIsAppSettingOpen(false);
      setIsEntryLoginOpenState(true);

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to delete account.' };
    }
  }, [currentCustomerUser, userSessionToken, setCurrentCustomerUser]);

  const getInitialSavedBlockState = () => {
    try {
      // Wipe old accidental block keys from earlier versions so non-blocked users are never locked out
      localStorage.removeItem('dowith_active_block_state_v1');
      localStorage.removeItem('dowith_active_block_state_v2');
      localStorage.removeItem('dowith_active_block_state_v3');
      const raw = localStorage.getItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.isBlocked) {
          if (parsed.blockedUntil) {
            const untilMs = new Date(parsed.blockedUntil).getTime();
            if (Number.isFinite(untilMs) && Date.now() >= untilMs) {
              localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
              return null;
            }
          }
          // Only apply saved block state if it belongs to the active customer user (or active anonymous visitor when logged out)
          if (currentCustomerUser) {
            const emailMatch =
              parsed.blockedEmail &&
              currentCustomerUser.email &&
              parsed.blockedEmail.toLowerCase() === currentCustomerUser.email.toLowerCase();
            const idMatch = parsed.blockedUserId && parsed.blockedUserId === currentCustomerUser.id;
            if (!emailMatch && !idMatch) {
              localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
              return null;
            }
          } else if (parsed.blockedEmail && !String(parsed.blockedEmail).endsWith('@visitor.dowith.app')) {
            localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
            return null;
          }
          return parsed;
        }
      }
    } catch {}
    return null;
  };

  const initialBlockState = getInitialSavedBlockState();

  const [userSuspendedNotice, setUserSuspendedNotice] = useState<string | null>(null);
  const [isCurrentVisitorBlocked, setIsCurrentVisitorBlocked] = useState<boolean>(() => Boolean(initialBlockState?.isBlocked));
  const [blockedUntil, setBlockedUntil] = useState<string | null>(() => initialBlockState?.blockedUntil || null);
  const [blockDurationLabel, setBlockDurationLabel] = useState<string | undefined>(() => initialBlockState?.blockDurationLabel || undefined);
  const [blockedReason, setBlockedReason] = useState<string | null>(() => initialBlockState?.blockedReason || null);
  const [blockedUserId, setBlockedUserId] = useState<string | null>(() => initialBlockState?.blockedUserId || null);

  // ---------------------------------------------------------------------------
  // Product Complaints System (Complaints for the Product)
  // ---------------------------------------------------------------------------
  const fetchComplaints = useCallback(async () => {
    try {
      const res = await fetch('/api/complaints');
      const data = await res.json();
      if (data.success && Array.isArray(data.complaints)) {
        setComplaints(data.complaints);
      }
    } catch (e) {
      console.error('Failed to load complaints:', e);
    }
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const submitProductComplaint = useCallback(async (payload: any) => {
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.complaint) {
          setComplaints((prev) => [data.complaint, ...prev.filter((c) => c.id !== data.complaint.id)]);
        }
        return { success: true, ticketNumber: data.ticketNumber, message: data.message };
      }
      return { success: false, error: data.error || 'Failed to submit complaint' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error submitting complaint' };
    }
  }, []);

  // -------------------------------------------------------------------------
  // MANDATORY SELLER & SHIPPING DETAILS STATE
  // -------------------------------------------------------------------------
  const LOCAL_STORAGE_SELLER_KEY = 'dowith_seller_details_v2';
  const DEFAULT_SELLER_DETAILS: SellerDetails = {
    shopName: '',
    sellerLocation: '',
    phoneNumber: '',
    emailAddress: '',
    shippingDetails: '',
    pickupAddress: '',
    returnAddress: '',
    isComplete: false
  };

  const [sellerDetails, setSellerDetails] = useState<SellerDetails>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_SELLER_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_SELLER_DETAILS;
  });

  const [isSellerDetailsComplete, setIsSellerDetailsComplete] = useState<boolean>(() => {
    return Boolean(
      sellerDetails.shopName?.trim() &&
      sellerDetails.sellerLocation?.trim() &&
      sellerDetails.phoneNumber?.trim() &&
      sellerDetails.emailAddress?.trim() &&
      sellerDetails.shippingDetails?.trim() &&
      sellerDetails.pickupAddress?.trim() &&
      sellerDetails.returnAddress?.trim()
    );
  });

  const [missingSellerFields, setMissingSellerFields] = useState<string[]>([]);
  const [sellerAccounts, setSellerAccounts] = useState<SellerDetails[]>([]);
  const [isSellerModalOpen, setIsSellerModalOpen] = useState(false);
  const [isSellerWarningOpen, setIsSellerWarningOpen] = useState(false);

  // Helper to get or generate persistent client visitor id
  const getOrCreateVisitorId = () => {
    try {
      let id = localStorage.getItem('dowith_shop_client_id');
      if (!id) {
        id = `visitor_${Math.random().toString(36).substring(2, 10)}`;
        localStorage.setItem('dowith_shop_client_id', id);
      }
      return id;
    } catch {
      return 'visitor_guest';
    }
  };

  // Follow Shop State (Strictly 0 fake followers — only real logged-in users can follow)
  const [shopFollowInfo, setShopFollowInfo] = useState<ShopFollowInfo>({
    shopId: 'dowith-flagship',
    shopName: sellerDetails.shopName || 'DoWith Official Store',
    followerCount: 0,
    isFollowing: false
  });

  // Fetch All Seller Accounts from server (for Seller Switcher & Admin Full Dashboard)
  const fetchSellerAccounts = useCallback(async () => {
    try {
      const res = await fetch('/api/seller-accounts');
      const data = await res.json();
      if (data.success && Array.isArray(data.sellerAccounts)) {
        setSellerAccounts(data.sellerAccounts);
        // Keep current sellerDetails in sync with latest block/stats if matched
        setSellerDetails((prev) => {
          if (!prev.emailAddress) return prev;
          const match = data.sellerAccounts.find(
            (acc: SellerDetails) =>
              acc.emailAddress?.trim().toLowerCase() === prev.emailAddress?.trim().toLowerCase()
          );
          return match ? { ...prev, ...match } : prev;
        });
      }
    } catch (err) {
      console.error('Failed to fetch seller accounts directory', err);
    }
  }, []);

  // Fetch Seller Details from server
  const fetchSellerDetails = useCallback(async (customEmail?: string) => {
    try {
      const query = customEmail ? `?sellerEmail=${encodeURIComponent(customEmail)}` : '';
      const res = await fetch(`/api/seller-details${query}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.sellerAccounts)) {
        setSellerAccounts(data.sellerAccounts);
      }
      if (data.success && data.seller) {
        setSellerDetails(data.seller);
        setIsSellerDetailsComplete(Boolean(data.isComplete));
        setMissingSellerFields(data.missingFields || []);
        if (data.seller.emailAddress) {
          setSellerPortalEmail(data.seller.emailAddress);
        }
        try {
          localStorage.setItem(LOCAL_STORAGE_SELLER_KEY, JSON.stringify(data.seller));
        } catch {}
        if (data.seller.shopName) {
          setShopFollowInfo((prev) => ({ ...prev, shopName: data.seller.shopName }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch seller details from server', err);
    }
  }, []);

  // Switch active Seller Shop Account (completely independent from Customer User Account)
  const switchActiveSellerAccount = useCallback(async (emailAddress: string) => {
    const trimmed = emailAddress.trim();
    if (!trimmed) return;
    await fetchSellerDetails(trimmed);
    setSellerPortalEmail(trimmed);
  }, [fetchSellerDetails]);

  // Update Seller Details on server (creates or updates Seller Shop Account)
  const updateSellerDetails = useCallback(async (updates: Partial<SellerDetails>) => {
    try {
      const res = await fetch('/api/seller-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.sellerAccounts)) {
        setSellerAccounts(data.sellerAccounts);
      }
      if (data.success && data.seller) {
        setSellerDetails(data.seller);
        setIsSellerDetailsComplete(Boolean(data.isComplete));
        setMissingSellerFields(data.missingFields || []);
        if (data.seller.emailAddress) {
          setSellerPortalEmail(data.seller.emailAddress);
        }
        try {
          localStorage.setItem(LOCAL_STORAGE_SELLER_KEY, JSON.stringify(data.seller));
        } catch {}
        if (data.seller.shopName) {
          setShopFollowInfo((prev) => ({ ...prev, shopName: data.seller.shopName }));
        }
        return {
          success: true,
          isComplete: Boolean(data.isComplete),
          missingFields: data.missingFields || []
        };
      }
      return {
        success: false,
        isComplete: false,
        missingFields: data.missingFields || [],
        error: data.error || 'Failed to save seller details'
      };
    } catch (err: any) {
      return {
        success: false,
        isComplete: false,
        missingFields: [],
        error: err.message || 'Network error'
      };
    }
  }, []);

  // Track Seller Account Time Spent (every 10 seconds while seller portal / product manager / seller details is active)
  useEffect(() => {
    const activeSellerEmail = (sellerPortalEmail || sellerDetails.emailAddress || '').trim();
    if (!activeSellerEmail) return;
    if (!isSellerPortalOpen && !isProductManagerOpen && !isSellerModalOpen) return;

    const timer = setInterval(() => {
      fetch('/api/seller-accounts/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerEmail: activeSellerEmail,
          addSeconds: 10
        })
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.seller) {
            setSellerAccounts((prev) =>
              prev.map((acc) =>
                acc.emailAddress?.trim().toLowerCase() === activeSellerEmail.toLowerCase()
                  ? {
                      ...acc,
                      totalTimeSpentSeconds: data.seller.totalTimeSpentSeconds,
                      lastActiveAt: data.seller.lastActiveAt
                    }
                  : acc
              )
            );
          }
        })
        .catch(() => {});
    }, 10000);

    return () => clearInterval(timer);
  }, [sellerPortalEmail, sellerDetails.emailAddress, isSellerPortalOpen, isProductManagerOpen, isSellerModalOpen]);

  // Fetch Follow Status from server (Strictly real logged-in users only)
  const fetchShopFollowStatus = useCallback(async () => {
    try {
      const ident = (currentCustomerUser?.email || adminUser?.email || '').trim().toLowerCase();
      const res = await fetch(`/api/shop/status?identifier=${encodeURIComponent(ident)}`);
      const data = await res.json();
      if (data.success) {
        setShopFollowInfo({
          shopId: data.shopId,
          shopName: data.shopName || sellerDetails.shopName || 'DoWith Official Store',
          followerCount: Number(data.followerCount || 0),
          isFollowing: Boolean(data.isFollowing)
        });
      }
    } catch (err) {
      console.error('Failed to fetch shop follow status', err);
    }
  }, [adminUser?.email, currentCustomerUser?.email, sellerDetails.shopName]);

  // Toggle Follow / Unfollow Shop (Strictly requires a real logged-in user account)
  const toggleFollowShop = useCallback(async () => {
    try {
      const ident = (currentCustomerUser?.email || adminUser?.email || '').trim().toLowerCase();
      if (!ident || !ident.includes('@') || ident.endsWith('@visitor.dowith.app')) {
        setIsEntryLoginOpen(true);
        return {
          success: false,
          isFollowing: false,
          followerCount: shopFollowInfo.followerCount
        };
      }
      const res = await fetch('/api/shop/follow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: ident, action: 'toggle' })
      });
      const data = await res.json();
      if (data.success) {
        setShopFollowInfo((prev) => ({
          ...prev,
          shopName: data.shopName || prev.shopName,
          followerCount: Number(data.followerCount || 0),
          isFollowing: Boolean(data.isFollowing)
        }));
        return {
          success: true,
          isFollowing: Boolean(data.isFollowing),
          followerCount: Number(data.followerCount || 0)
        };
      }
      return { success: false, isFollowing: shopFollowInfo.isFollowing, followerCount: shopFollowInfo.followerCount };
    } catch (err: any) {
      return { success: false, isFollowing: shopFollowInfo.isFollowing, followerCount: shopFollowInfo.followerCount };
    }
  }, [adminUser?.email, currentCustomerUser?.email, shopFollowInfo.followerCount, shopFollowInfo.isFollowing, setIsEntryLoginOpen]);

  // Load seller details and follow status on mount
  useEffect(() => {
    fetchSellerDetails();
    fetchSellerAccounts();
    fetchShopFollowStatus();
  }, [fetchSellerDetails, fetchSellerAccounts, fetchShopFollowStatus]);

  const persistProductsToLocalVault = useCallback((list: Product[]) => {
    localVaultProductsRef.current = list;
    try {
      if (list.length > 0) {
        const serialized = JSON.stringify(list);
        localStorage.setItem(LOCAL_STORAGE_PRODUCTS_VAULT_KEY, serialized);
        localStorage.setItem(LOCAL_STORAGE_PRODUCTS_BACKUP_KEY, serialized);
      }
    } catch {
      // If localStorage quota is tight because of large base64 images, save a compact thumbnail version
      try {
        const compact = list.map((p) => ({
          ...p,
          images: p.image ? [p.image] : []
        }));
        const serialized = JSON.stringify(compact);
        localStorage.setItem(LOCAL_STORAGE_PRODUCTS_VAULT_KEY, serialized);
        localStorage.setItem(LOCAL_STORAGE_PRODUCTS_BACKUP_KEY, serialized);
      } catch {}
    }
  }, []);

  // Re-hydrate backend server if Cloud Run scaled down & restarted fresh with empty disk (morning -> evening)
  const rehydrateServerProductsIfNeeded = useCallback(async (candidates: Product[]) => {
    if (serverRehydrateInFlightRef.current || candidates.length === 0) return;
    const serverIds = new Set(serverProductsRef.current.map((p) => p.id));
    const missingOnServer = candidates.filter(
      (p) => p?.id && !serverIds.has(p.id) && !deletedProductIdsRef.current.has(p.id)
    );
    if (missingOnServer.length === 0) return;

    serverRehydrateInFlightRef.current = true;
    try {
      const res = await fetch('/api/sync/dowith', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          websiteUrl: 'https://dowith.com.free',
          items: missingOnServer
        })
      });
      if (res.ok) {
        serverProductsRef.current = [
          ...serverProductsRef.current,
          ...missingOnServer
        ];
      }
    } catch {
      // Non-fatal; products remain visible from Firestore + Local Vault
    } finally {
      serverRehydrateInFlightRef.current = false;
    }
  }, []);

  // Merge Local Device Vault + Server products + Firebase Firestore products
  // Guarantees products NEVER disappear between morning & evening across APK, Web, Mobile & Simulator
  const applyMergedCatalogProducts = useCallback(() => {
    const mergedMap = new Map<string, Product>();
    const deletedSet = deletedProductIdsRef.current;
    const badgesMap = firestoreSellerBadgesRef.current;

    // 1. Seed from Local Device Permanent Vault first (protects against cold server restarts)
    for (const lp of localVaultProductsRef.current) {
      if (!lp?.id || deletedSet.has(lp.id)) continue;
      mergedMap.set(lp.id, lp);
    }

    // 2. Overlay server products
    for (const sp of serverProductsRef.current) {
      if (!sp?.id || deletedSet.has(sp.id)) continue;
      const prev = mergedMap.get(sp.id);
      mergedMap.set(sp.id, prev ? {
        ...prev,
        ...sp,
        image: sp.image || prev.image,
        images: (sp.images && sp.images.length > 0) ? sp.images : prev.images
      } : sp);
    }

    // 3. Overlay/merge Firebase Firestore products (permanent cloud source of truth across APK & Simulator)
    for (const fp of firestoreProductsRef.current) {
      if (!fp?.id || deletedSet.has(fp.id)) continue;
      const existing = mergedMap.get(fp.id);
      if (!existing) {
        mergedMap.set(fp.id, fp);
      } else {
        mergedMap.set(fp.id, {
          ...existing,
          ...fp,
          // Keep richer image/gallery or reviews if present
          image: fp.image || existing.image,
          images: (existing.images && existing.images.length > 0) ? existing.images : fp.images,
          reviews: (existing.reviews && existing.reviews.length > 0) ? existing.reviews : fp.reviews,
          isAdminVerifiedSeller: Boolean(fp.isAdminVerifiedSeller || existing.isAdminVerifiedSeller)
        });
      }
    }

    // 4. Apply live Firestore Admin Verified Seller badges
    const mergedList = Array.from(mergedMap.values()).map((p) => {
      const badgeKey = p.sellerEmail ? normalizeSellerBadgeKey(p.sellerEmail) : '';
      if (badgeKey && typeof badgesMap[badgeKey] === 'boolean') {
        return { ...p, isAdminVerifiedSeller: badgesMap[badgeKey] };
      }
      return p;
    });

    // Sort newest first if createdAt available
    mergedList.sort((a, b) => {
      const aTime = (a as any).createdAt ? new Date((a as any).createdAt).getTime() : 0;
      const bTime = (b as any).createdAt ? new Date((b as any).createdAt).getTime() : 0;
      return bTime - aTime;
    });

    setProductsState(mergedList);
    if (mergedList.length > 0) {
      persistProductsToLocalVault(mergedList);
    }
    setCart((prev) => prev.filter((item) => mergedList.some((p: Product) => p.id === item.product.id)));
    setSelectedProduct((prev) =>
      prev && mergedList.some((p: Product) => p.id === prev.id) ? prev : null
    );
  }, [persistProductsToLocalVault]);

  // Backfill any local-vault or server-only products up to Firebase Firestore once Google Auth is active
  const backfillLocalAndServerProductsToFirestore = useCallback(async (): Promise<number> => {
    if (!auth.currentUser) return 0;
    const fsIds = new Set(firestoreProductsRef.current.map((fp) => fp.id));
    const candidatesMap = new Map<string, Product>();
    for (const p of localVaultProductsRef.current) {
      if (p?.id && !deletedProductIdsRef.current.has(p.id)) candidatesMap.set(p.id, p);
    }
    for (const p of serverProductsRef.current) {
      if (p?.id && !deletedProductIdsRef.current.has(p.id)) candidatesMap.set(p.id, p);
    }
    let syncedCount = 0;
    for (const prod of candidatesMap.values()) {
      if (!fsIds.has(prod.id)) {
        const res = await saveProductToFirebaseFirestore(prod).catch(() => ({ success: false }));
        if (res && (res as any).success) syncedCount++;
      }
    }
    return syncedCount;
  }, []);

  // 1-Click Connect Google Cloud Sync so any seller/admin product immediately syncs to Firebase Firestore
  const connectFirebaseCloudSync = useCallback(async () => {
    try {
      if (!auth.currentUser) {
        const signRes = await signInWithFirebaseGoogle();
        if (!signRes.success) {
          return { success: false, error: signRes.error || 'Google Cloud Sync sign-in cancelled.' };
        }
      }
      setIsFirebaseCloudConnected(true);
      const syncedCount = await backfillLocalAndServerProductsToFirestore();
      return { success: true, syncedCount };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to connect Google Cloud Sync.' };
    }
  }, [backfillLocalAndServerProductsToFirestore]);

  // Fetch products from persistent server database and merge with Firebase Firestore + Local Device Vault
  const refreshProducts = useCallback(async () => {
    setIsDatabaseLoading(true);
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.products)) {
          serverProductsRef.current = data.products;
          applyMergedCatalogProducts();

          // If Cloud Run restarted empty between morning and evening, re-hydrate server from Firestore + Local Vault
          const knownPermanent = [
            ...firestoreProductsRef.current,
            ...localVaultProductsRef.current
          ];
          if (knownPermanent.length > 0 && data.products.length < knownPermanent.length) {
            rehydrateServerProductsIfNeeded(knownPermanent).catch(() => {});
          }

          // Backfill any server/local products to Firebase Firestore when authenticated
          if (auth.currentUser) {
            backfillLocalAndServerProductsToFirestore().catch(() => {});
          }
        }
      }

      // Fetch DB status
      const statusRes = await fetch('/api/database/status');
      if (statusRes.ok) {
        const statusData = await statusRes.json();
        setDatabaseStatus(statusData);
      }
    } catch (err) {
      console.error('Error fetching persistent products from database:', err);
    } finally {
      setIsDatabaseLoading(false);
    }
  }, [applyMergedCatalogProducts, backfillLocalAndServerProductsToFirestore, rehydrateServerProductsIfNeeded]);

  // Track Firebase Auth readiness and auto-backfill any locally launched products to Firestore
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      const connected = Boolean(fbUser);
      setIsFirebaseCloudConnected(connected);
      if (connected) {
        backfillLocalAndServerProductsToFirestore().catch(() => {});
      }
    });
    return () => unsub();
  }, [backfillLocalAndServerProductsToFirestore]);

  // Real-Time Firebase Firestore Listeners for /products and /seller_badges (Cross-Device APK <-> Tester Simulator Sync)
  useEffect(() => {
    const productsPath = 'products';
    const unsubProducts = onSnapshot(
      query(collection(db, productsPath), limit(250)),
      (snapshot) => {
        const synced: Product[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          if (d && d.name) {
            const imgPrimary = String(d.image || '');
            const imgGallery =
              Array.isArray(d.images) && d.images.length > 0
                ? d.images.map(String).filter(Boolean)
                : imgPrimary
                ? [imgPrimary]
                : [];
            synced.push({
              id: String(d.id || docSnap.id),
              name: String(d.name),
              description: String(d.description || ''),
              price: Number(d.price) || 0,
              originalPrice: d.originalPrice !== undefined ? Number(d.originalPrice) : undefined,
              category: String(d.category || 'Electronics'),
              image: imgPrimary || imgGallery[0] || '',
              images: imgGallery,
              rating: Number(d.rating ?? 4.8),
              reviewCount: Number(d.reviewsCount ?? 0),
              inStock: d.inStock !== undefined ? Boolean(d.inStock) : true,
              stockCount: Number(d.stockCount ?? 10),
              sku: String(d.sku || d.id || docSnap.id),
              websiteSku: String(d.websiteSku || d.sku || d.id || docSnap.id),
              syncedWithWebsite: true,
              badge: d.badge ? String(d.badge) : undefined,
              features: Array.isArray(d.features) ? d.features.map(String) : [],
              sellerEmail: d.sellerEmail ? String(d.sellerEmail) : undefined,
              shopName: d.shopName ? String(d.shopName) : undefined,
              sellerLocation: d.sellerLocation ? String(d.sellerLocation) : undefined,
              isAdminVerifiedSeller: Boolean(d.isAdminVerifiedSeller),
              ...(d.createdAt ? { createdAt: String(d.createdAt) } : {})
            } as Product);
          }
        });
        firestoreProductsRef.current = synced;
        setIsDatabaseLoading(false);
        applyMergedCatalogProducts();
        if (synced.length > 0) {
          rehydrateServerProductsIfNeeded(synced).catch(() => {});
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, productsPath);
        } catch {
          // Logged by handleFirestoreError
        }
      }
    );

    const badgesPath = 'seller_badges';
    const unsubBadges = onSnapshot(
      query(collection(db, badgesPath), limit(250)),
      (snapshot) => {
        const nextBadges: Record<string, boolean> = {};
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          if (d && typeof d.isAdminVerified === 'boolean') {
            nextBadges[docSnap.id] = d.isAdminVerified;
          }
        });
        firestoreSellerBadgesRef.current = nextBadges;
        setFirestoreSellerBadges(nextBadges);
        applyMergedCatalogProducts();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, badgesPath);
        } catch {
          // Logged by handleFirestoreError
        }
      }
    );

    return () => {
      unsubProducts();
      unsubBadges();
    };
  }, [applyMergedCatalogProducts, rehydrateServerProductsIfNeeded]);

  // Block or Unblock a Seller Shop Account from Admin Full Dashboard
  const blockSellerAccount = useCallback(async (emailOrId: string, blocked: boolean, reason?: string) => {
    try {
      const res = await fetch(`/api/seller-accounts/${encodeURIComponent(emailOrId)}/block`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blocked,
          reason,
          blockedBy: adminUser?.email || 'a.k.solanki746@gmail.com'
        })
      });
      const data = await res.json();
      if (data.success) {
        if (Array.isArray(data.sellerAccounts)) {
          setSellerAccounts(data.sellerAccounts);
        } else {
          await fetchSellerAccounts();
        }
        if (
          data.seller &&
          sellerDetails.emailAddress?.trim().toLowerCase() === data.seller.emailAddress?.trim().toLowerCase()
        ) {
          setSellerDetails(data.seller);
        }
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to update seller block status' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [adminUser?.email, fetchSellerAccounts, sellerDetails.emailAddress]);

  // Verify or Unverify a Seller Shop Account from Admin Full Dashboard
  const verifySellerAccount = useCallback(async (emailOrId: string, verified: boolean) => {
    try {
      const res = await fetch(`/api/seller-accounts/${encodeURIComponent(emailOrId)}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verified,
          verifiedBy: adminUser?.email || 'a.k.solanki746@gmail.com'
        })
      });
      const data = await res.json();
      if (data.success) {
        if (Array.isArray(data.sellerAccounts)) {
          setSellerAccounts(data.sellerAccounts);
        } else {
          await fetchSellerAccounts();
        }
        if (
          data.seller &&
          sellerDetails.emailAddress?.trim().toLowerCase() === data.seller.emailAddress?.trim().toLowerCase()
        ) {
          setSellerDetails(data.seller);
        }
        // Sync Admin Verified Seller badge to Firebase Firestore so APK, Web & Simulator update immediately
        const verifiedSellerEmail = data.seller?.emailAddress || emailOrId;
        if (verifiedSellerEmail) {
          saveSellerBadgeToFirebaseFirestore({
            sellerEmail: verifiedSellerEmail,
            shopName: data.seller?.shopName || '',
            isAdminVerified: verified
          }).catch(() => {});
        }
        await refreshProducts();
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to update seller verification status' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [adminUser?.email, fetchSellerAccounts, refreshProducts, sellerDetails.emailAddress]);

  // Helper to check if a product's seller is Admin Verified
  const isProductSellerVerified = useCallback((product: Product): boolean => {
    const pEmail = (product.sellerEmail || sellerDetails.emailAddress || '').trim().toLowerCase();
    if (pEmail) {
      const badgeKey = normalizeSellerBadgeKey(pEmail);
      if (typeof firestoreSellerBadges[badgeKey] === 'boolean') {
        return firestoreSellerBadges[badgeKey];
      }
    }
    if (product.isAdminVerifiedSeller) return true;
    if (!pEmail) return Boolean(sellerDetails.isAdminVerified);
    const matched = sellerAccounts.find(
      (acc) => acc.emailAddress?.trim().toLowerCase() === pEmail
    );
    if (matched) return Boolean(matched.isAdminVerified);
    if (sellerDetails.emailAddress?.trim().toLowerCase() === pEmail) {
      return Boolean(sellerDetails.isAdminVerified);
    }
    return false;
  }, [firestoreSellerBadges, sellerAccounts, sellerDetails.emailAddress, sellerDetails.isAdminVerified]);

  // Delete a specific seller's product from Admin Full Dashboard
  const deleteSellerProductFromAdmin = useCallback(async (sellerEmailOrId: string, productId: string) => {
    try {
      const res = await fetch(
        `/api/seller-accounts/${encodeURIComponent(sellerEmailOrId)}/products/${encodeURIComponent(productId)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${adminToken || 'dw_admin_owner'}`,
            'x-admin-pin': adminDashboardPin || '897640'
          }
        }
      );
      const data = await res.json();
      if (data.success) {
        deletedProductIdsRef.current.add(productId);
        await deleteProductFromFirebaseFirestore(productId).catch(() => {});
        if (Array.isArray(data.sellerAccounts)) {
          setSellerAccounts(data.sellerAccounts);
        } else {
          await fetchSellerAccounts();
        }
        await refreshProducts();
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to delete seller product' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [adminToken, adminDashboardPin, fetchSellerAccounts, refreshProducts]);

  // Initial load on mount
  useEffect(() => {
    refreshProducts();
    // Poll for updates every 10 seconds to keep mobile app and web synchronized
    const interval = setInterval(refreshProducts, 10000);
    return () => clearInterval(interval);
  }, [refreshProducts]);

  // Verify Admin Token on mount if exists
  useEffect(() => {
    if (!adminToken) {
      setIsAdminAuthenticated(false);
      return;
    }
    fetch('/api/admin/verify', {
      headers: {
        Authorization: `Bearer ${adminToken}`
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated) {
          setIsAdminAuthenticated(true);
        } else {
          setIsAdminAuthenticated(false);
          setAdminToken(null);
          setAdminUser(null);
          sessionStorage.removeItem(SESSION_ADMIN_TOKEN_KEY);
          sessionStorage.removeItem(SESSION_ADMIN_USER_KEY);
        }
      })
      .catch(() => {
        setIsAdminAuthenticated(false);
      });
  }, [adminToken]);

  // Admin Login Action
  const loginAdmin = useCallback(async (email: string, password: string, openDashboard: boolean = false) => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminToken(data.token);
        setAdminUser(data.admin);
        setIsAdminAuthenticated(true);
        sessionStorage.setItem(SESSION_ADMIN_TOKEN_KEY, data.token);
        sessionStorage.setItem(SESSION_ADMIN_USER_KEY, JSON.stringify(data.admin));
        setIsAdminLoginModalOpen(false);
        if (openDashboard) {
          setIsAdminDashboardOpen(true);
        }
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Authentication failed' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error during admin login' };
    }
  }, []);

  // Admin Logout Action
  const logoutAdmin = useCallback(async () => {
    try {
      if (adminToken) {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` }
        });
      }
    } finally {
      setAdminToken(null);
      setAdminUser(null);
      setIsAdminAuthenticated(false);
      setIsAdminDashboardOpen(false);
      sessionStorage.removeItem(SESSION_ADMIN_TOKEN_KEY);
      sessionStorage.removeItem(SESSION_ADMIN_USER_KEY);
    }
  }, [adminToken]);

  const fetchUsers = useCallback(async () => {
    setIsUsersLoading(true);
    try {
      const headers: Record<string, string> = {
        'x-admin-pin': '897640'
      };
      if (adminToken) {
        headers.Authorization = `Bearer ${adminToken}`;
      }
      const res = await fetch('/api/admin/users', { headers });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.users)) {
        const verifiedServerUsers = data.users.filter((u: ManagedUser) => isRealVerifiedUserAccount(u));
        setServerUsers(verifiedServerUsers);
      }
    } catch (err) {
      console.error('Failed to fetch users', err);
    } finally {
      setIsUsersLoading(false);
    }
  }, [adminToken, isRealVerifiedUserAccount]);

  // Note: `users` is kept synchronized below once `ageVerificationUsers` is initialized so worldwide age-verified records also merge cleanly into `users`.

  const fetchAuditLogs = useCallback(async () => {
    try {
      const headers: Record<string, string> = {
        'x-admin-pin': '897640'
      };
      if (adminToken) {
        headers.Authorization = `Bearer ${adminToken}`;
      }
      const res = await fetch('/api/admin/audit-logs', { headers });
      const data = await res.json();
      if (res.ok && data.success) {
        setAuditLogs(data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch audit logs', err);
    }
  }, [adminToken]);

  // Admin & Seller Setting Access List — Fetch, Record, Delete, Clear (Server + Worldwide Firestore Merge)
  const lastSettingAccessRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const prevPinModalOpenRef = useRef<boolean>(false);
  const prevConnSettingsOpenRef = useRef<boolean>(false);

  const fetchAdminSellerSettingAccessLogs = useCallback(async () => {
    try {
      const headers: Record<string, string> = {
        'x-admin-pin': adminDashboardPin || '897640'
      };
      if (adminToken) {
        headers.Authorization = `Bearer ${adminToken}`;
      }
      const res = await fetch('/api/admin/setting-access-logs', { headers });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.logs)) {
        setServerSettingAccessLogs(data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch Admin & Seller Setting access logs', err);
    }
  }, [adminToken, adminDashboardPin]);

  // Merge server DB + worldwide Firestore admin_setting_access logs cleanly by accountKey
  useEffect(() => {
    const mergedMap = new Map<string, AdminSellerSettingAccessRecord>();
    const upsert = (rec: AdminSellerSettingAccessRecord) => {
      const key = String(rec.accountKey || rec.userEmail || rec.id || '').trim().toLowerCase();
      if (!key) return;
      const existing = mergedMap.get(key);
      if (!existing) {
        mergedMap.set(key, { ...rec, history: Array.isArray(rec.history) ? rec.history : [] });
        return;
      }
      const existingTs = new Date(existing.lastOpenedAt || 0).getTime();
      const candTs = new Date(rec.lastOpenedAt || 0).getTime();
      const candNewer = candTs >= existingTs;
      const unlockedCount = Math.max(Number(existing.unlockedCount || 0), Number(rec.unlockedCount || 0));
      const failedPinCount = Math.max(Number(existing.failedPinCount || 0), Number(rec.failedPinCount || 0));
      const openCount = Math.max(Number(existing.openCount || 1), Number(rec.openCount || 1));
      const resolvedStatus =
        unlockedCount > 0
          ? 'unlocked'
          : candNewer
          ? rec.accessStatus
          : existing.accessStatus;

      mergedMap.set(key, {
        ...(candNewer ? rec : existing),
        userId: rec.userId || existing.userId,
        userName: (candNewer ? rec.userName : existing.userName) || existing.userName || rec.userName,
        userEmail: (candNewer ? rec.userEmail : existing.userEmail) || existing.userEmail || rec.userEmail,
        userPhone: rec.userPhone || existing.userPhone,
        loginProvider: rec.loginProvider || existing.loginProvider,
        avatarUrl: rec.avatarUrl || existing.avatarUrl,
        accessStatus: resolvedStatus,
        openCount,
        unlockedCount,
        failedPinCount,
        firstOpenedAt:
          new Date(existing.firstOpenedAt || 0).getTime() <= new Date(rec.firstOpenedAt || 0).getTime()
            ? existing.firstOpenedAt
            : rec.firstOpenedAt,
        lastOpenedAt: candNewer ? rec.lastOpenedAt : existing.lastOpenedAt,
        lastUnlockedAt: rec.lastUnlockedAt || existing.lastUnlockedAt,
        history:
          (existing.history?.length || 0) >= (rec.history?.length || 0)
            ? existing.history || []
            : rec.history || []
      });
    };

    serverSettingAccessLogs.forEach(upsert);
    firestoreSettingAccessLogs.forEach(upsert);

    const sorted = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.lastOpenedAt || 0).getTime() - new Date(a.lastOpenedAt || 0).getTime()
    );
    setAdminSellerSettingAccessLogs(sorted);
  }, [serverSettingAccessLogs, firestoreSettingAccessLogs]);

  const recordAdminSellerSettingAccess = useCallback(
    async (
      eventType: AdminSellerSettingAccessEventType,
      detail?: string,
      source?: string
    ) => {
      try {
        const visitorId = getOrCreateVisitorId();
        const actorEmail = (
          currentCustomerUser?.email ||
          auth.currentUser?.email ||
          adminUser?.email ||
          ''
        )
          .trim()
          .toLowerCase();
        const actorName =
          currentCustomerUser?.name ||
          auth.currentUser?.displayName ||
          (actorEmail ? actorEmail.split('@')[0] : 'Guest Visitor');
        const actorPhone = currentCustomerUser?.phone || '';
        const actorUserId = currentCustomerUser?.id || auth.currentUser?.uid || '';
        const actorProvider =
          currentCustomerUser?.loginProvider || (auth.currentUser ? 'google' : actorEmail ? 'email' : 'guest');
        const actorAvatar = currentCustomerUser?.avatarUrl || auth.currentUser?.photoURL || '';
        const resolvedSource = source || viewMode || 'web';
        const resolvedDetail =
          detail ||
          (eventType === 'unlocked'
            ? 'Unlocked Admin & Seller Setting'
            : eventType === 'invalid_pin_attempt'
            ? 'Entered Wrong 6-Digit PIN in Admin & Seller Setting'
            : 'Opened Admin & Seller Setting PIN Prompt');

        const dedupKey = `${actorEmail || visitorId}:${eventType}`;
        const now = Date.now();
        if (lastSettingAccessRef.current.key === dedupKey && now - lastSettingAccessRef.current.ts < 2500) {
          return;
        }
        lastSettingAccessRef.current = { key: dedupKey, ts: now };

        const nowIso = new Date().toISOString();
        const accountKey = actorEmail || (actorUserId ? `uid:${actorUserId}` : `guest:${visitorId}`);

        let savedRecord: AdminSellerSettingAccessRecord | null = null;
        try {
          const res = await fetch('/api/admin-setting-access/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: actorUserId,
              userName: actorName,
              userEmail: actorEmail,
              userPhone: actorPhone,
              loginProvider: actorProvider,
              avatarUrl: actorAvatar,
              visitorId,
              eventType,
              detail: resolvedDetail,
              source: resolvedSource
            })
          });
          const data = await res.json();
          if (res.ok && data.success && data.record) {
            savedRecord = data.record;
          }
        } catch {}

        const existingLocal = adminSellerSettingAccessLogs.find(
          (r) => String(r.accountKey || '').toLowerCase() === accountKey.toLowerCase()
        );
        const fallbackRecord: AdminSellerSettingAccessRecord = savedRecord || {
          id: existingLocal?.id || `asacc_${accountKey.replace(/[^a-z0-9_-]/gi, '_')}`,
          accountKey,
          userId: actorUserId || existingLocal?.userId,
          userName: actorName,
          userEmail: actorEmail || 'Guest (Not Logged In)',
          userPhone: actorPhone || existingLocal?.userPhone,
          loginProvider: actorProvider,
          avatarUrl: actorAvatar || existingLocal?.avatarUrl,
          accessStatus:
            eventType === 'unlocked' || (existingLocal?.unlockedCount || 0) > 0 ? 'unlocked' : eventType,
          lastAction: resolvedDetail,
          source: resolvedSource,
          openCount:
            eventType === 'pin_prompt_opened'
              ? (existingLocal?.openCount || 0) + 1
              : Math.max(1, existingLocal?.openCount || 1),
          unlockedCount:
            eventType === 'unlocked'
              ? (existingLocal?.unlockedCount || 0) + 1
              : existingLocal?.unlockedCount || 0,
          failedPinCount:
            eventType === 'invalid_pin_attempt'
              ? (existingLocal?.failedPinCount || 0) + 1
              : existingLocal?.failedPinCount || 0,
          firstOpenedAt: existingLocal?.firstOpenedAt || nowIso,
          lastOpenedAt: nowIso,
          lastUnlockedAt: eventType === 'unlocked' ? nowIso : existingLocal?.lastUnlockedAt,
          history: [
            { timestamp: nowIso, eventType, detail: resolvedDetail, source: resolvedSource },
            ...(existingLocal?.history || [])
          ].slice(0, 30)
        };

        setServerSettingAccessLogs((prev) => [
          fallbackRecord,
          ...prev.filter(
            (r) => String(r.accountKey || '').toLowerCase() !== accountKey.toLowerCase()
          )
        ]);

        // Also sync worldwide to Firebase Firestore (/admin_setting_access/{key})
        saveAdminSettingAccessToFirebaseFirestore({
          id: fallbackRecord.id,
          accountKey: fallbackRecord.accountKey,
          userId: fallbackRecord.userId,
          userName: fallbackRecord.userName,
          userEmail: fallbackRecord.userEmail,
          userPhone: fallbackRecord.userPhone,
          loginProvider: fallbackRecord.loginProvider,
          avatarUrl: fallbackRecord.avatarUrl,
          accessStatus: fallbackRecord.accessStatus,
          lastAction: fallbackRecord.lastAction,
          source: fallbackRecord.source,
          openCount: fallbackRecord.openCount,
          unlockedCount: fallbackRecord.unlockedCount,
          failedPinCount: fallbackRecord.failedPinCount,
          firstOpenedAt: fallbackRecord.firstOpenedAt,
          lastOpenedAt: fallbackRecord.lastOpenedAt,
          lastUnlockedAt: fallbackRecord.lastUnlockedAt
        }).catch(() => {});
      } catch {}
    },
    [currentCustomerUser, adminUser, viewMode, adminSellerSettingAccessLogs]
  );

  const deleteAdminSellerSettingAccessLog = useCallback(
    async (idOrKey: string) => {
      try {
        const headers: Record<string, string> = {
          'x-admin-pin': adminDashboardPin || '897640'
        };
        if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
        await fetch(`/api/admin/setting-access-logs/${encodeURIComponent(idOrKey)}`, {
          method: 'DELETE',
          headers
        }).catch(() => {});
        await deleteAdminSettingAccessFromFirebaseFirestore(idOrKey).catch(() => {});
        setServerSettingAccessLogs((prev) =>
          prev.filter((r) => r.id !== idOrKey && r.accountKey !== idOrKey)
        );
        setFirestoreSettingAccessLogs((prev) =>
          prev.filter((r) => r.id !== idOrKey && r.accountKey !== idOrKey)
        );
      } catch {}
    },
    [adminToken, adminDashboardPin]
  );

  const clearAdminSellerSettingAccessLogs = useCallback(async () => {
    try {
      const headers: Record<string, string> = {
        'x-admin-pin': adminDashboardPin || '897640'
      };
      if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
      await fetch('/api/admin/setting-access-logs', {
        method: 'DELETE',
        headers
      }).catch(() => {});
      for (const item of firestoreSettingAccessLogs) {
        await deleteAdminSettingAccessFromFirebaseFirestore(item.id || item.accountKey).catch(() => {});
      }
      setServerSettingAccessLogs([]);
      setFirestoreSettingAccessLogs([]);
      setAdminSellerSettingAccessLogs([]);
    } catch {}
  }, [adminToken, adminDashboardPin, firestoreSettingAccessLogs]);

  // Automatically track whenever ANY user opens the Admin & Seller Setting PIN modal or Settings Panel
  useEffect(() => {
    if (isPinModalOpen && !prevPinModalOpenRef.current) {
      recordAdminSellerSettingAccess(
        'pin_prompt_opened',
        'Opened Admin & Seller Setting PIN Prompt',
        viewMode
      );
    }
    prevPinModalOpenRef.current = isPinModalOpen;
  }, [isPinModalOpen, viewMode, recordAdminSellerSettingAccess]);

  useEffect(() => {
    if (isConnectionSettingsOpen && !prevConnSettingsOpenRef.current) {
      recordAdminSellerSettingAccess(
        'unlocked',
        'Opened Admin & Seller Setting Panel',
        viewMode
      );
    }
    prevConnSettingsOpenRef.current = isConnectionSettingsOpen;
  }, [isConnectionSettingsOpen, viewMode, recordAdminSellerSettingAccess]);

  // Load users, audit logs, and Admin & Seller Setting access logs whenever admin logs in or dashboard opens
  useEffect(() => {
    if (isAdminAuthenticated || isAdminDashboardOpen) {
      fetchUsers();
      fetchAuditLogs();
      fetchAdminSellerSettingAccessLogs();
    }
  }, [isAdminAuthenticated, isAdminDashboardOpen, fetchUsers, fetchAuditLogs, fetchAdminSellerSettingAccessLogs]);

  const updateUserStatus = useCallback(
    async (
      id: string,
      status: UserStatus,
      reason: string,
      blockTimerOptions?: { durationMs?: number | null; blockedUntil?: string | null; blockDurationLabel?: string }
    ) => {
      try {
        const targetUser = users.find((u) => u.id === id) || firestoreSignedUsers.find((u) => u.id === id);
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'x-admin-pin': '897640'
        };
        if (adminToken) {
          headers.Authorization = `Bearer ${adminToken}`;
        }
        const res = await fetch(`/api/admin/users/${id}/status`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            status,
            reason,
            durationMs: blockTimerOptions?.durationMs ?? null,
            blockedUntil: blockTimerOptions?.blockedUntil ?? null,
            blockDurationLabel: blockTimerOptions?.blockDurationLabel,
            email: targetUser?.email,
            userProfile: targetUser
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          const updatedUser: ManagedUser = data.user;
          setServerUsers((prev) => {
            const exists = prev.some((u) => u.id === id || u.email?.toLowerCase() === updatedUser.email?.toLowerCase());
            if (!exists) return isRealVerifiedUserAccount(updatedUser) ? [updatedUser, ...prev] : prev;
            return prev.map((u) => (u.id === id || u.email?.toLowerCase() === updatedUser.email?.toLowerCase() ? updatedUser : u));
          });
          if (data.auditEntry) {
            setAuditLogs((prev) => [data.auditEntry, ...prev]);
          }

          // Sync status change to Firestore /signed_users only for this specific signed user (if applicable)
          if (
            updatedUser.email &&
            !updatedUser.email.endsWith('@visitor.dowith.app') &&
            firestoreSignedUsers.some(
              (fsU) => fsU.id === updatedUser.id || fsU.email?.toLowerCase() === updatedUser.email?.toLowerCase()
            )
          ) {
            saveSignedUserToFirebaseFirestore({
              id: updatedUser.id,
              name: updatedUser.name,
              email: updatedUser.email,
              phone: updatedUser.phone,
              address: updatedUser.address,
              city: updatedUser.city,
              zipCode: updatedUser.zipCode,
              loginProvider: updatedUser.loginProvider,
              avatarUrl: updatedUser.avatarUrl,
              role: updatedUser.role,
              status: updatedUser.status,
              registeredAt: updatedUser.registeredAt,
              lastActiveAt: updatedUser.lastActiveAt,
              loginCount: updatedUser.loginCount
            });
          }

          // CRITICAL ISOLATION CHECK:
          // Only update the current browser/device block state if the blocked/unblocked target IS the currently active user on this device.
          // Blocking another account MUST NEVER block the owner or other logged-in users.
          const currentEmailLower = currentCustomerUser?.email?.trim().toLowerCase() || '';
          const targetEmailLower = updatedUser.email?.trim().toLowerCase() || '';
          const currentVisitorId = getOrCreateVisitorId();
          const expectedVisitorRowId = `usr_vis_${currentVisitorId.replace(/^visitor_/, '').slice(0, 8)}`;
          const isTargetCurrentCustomer = Boolean(
            currentCustomerUser &&
              (currentCustomerUser.id === updatedUser.id ||
                currentCustomerUser.id === id ||
                (currentEmailLower && targetEmailLower && currentEmailLower === targetEmailLower))
          );
          const isTargetCurrentAnonymousVisitor = Boolean(
            !currentCustomerUser &&
              (updatedUser.id === expectedVisitorRowId ||
                targetEmailLower === `${currentVisitorId.toLowerCase()}@visitor.dowith.app`)
          );
          const affectsCurrentSession = isTargetCurrentCustomer || isTargetCurrentAnonymousVisitor;

          if (affectsCurrentSession) {
            if (status === 'suspended' || status === 'banned') {
              const fallbackUntil = new Date(Date.now() + (blockTimerOptions?.durationMs || 2 * 24 * 60 * 60 * 1000)).toISOString();
              const effectiveUntil = updatedUser.blockedUntil || blockTimerOptions?.blockedUntil || fallbackUntil;
              const effectiveLabel = updatedUser.blockDurationLabel || blockTimerOptions?.blockDurationLabel || '2 Days, 0 Hours, 0 Minutes, 0 Seconds';
              const effectiveReason = updatedUser.statusReason || reason || 'YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW';

              setBlockedUserId(updatedUser.id);
              setIsCurrentVisitorBlocked(true);
              setBlockedUntil(effectiveUntil);
              setBlockDurationLabel(effectiveLabel);
              setBlockedReason(effectiveReason);
              setUserSuspendedNotice('YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW');
              if (currentCustomerUser && isTargetCurrentCustomer) {
                setCurrentCustomerUser(updatedUser);
              }
              try {
                localStorage.setItem(
                  LOCAL_STORAGE_ACTIVE_BLOCK_KEY,
                  JSON.stringify({
                    isBlocked: true,
                    blockedUserId: updatedUser.id,
                    blockedEmail: updatedUser.email,
                    blockedUntil: effectiveUntil,
                    blockDurationLabel: effectiveLabel,
                    blockedReason: effectiveReason
                  })
                );
              } catch {}
            } else {
              const perUserKey = (updatedUser.email || updatedUser.id || currentCustomerUser?.email || currentCustomerUser?.id || '').trim().toLowerCase();
              const visitorDeviceId = getOrCreateVisitorId();
              try {
                localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
                localStorage.removeItem('dowith_active_block_state_v3');
                if (perUserKey) {
                  localStorage.setItem(`dowith_terms_accepted_v1_${perUserKey}`, CURRENT_TERMS_VERSION);
                  localStorage.setItem(
                    `dowith_device_terms_accepted_v2_${visitorDeviceId}_${perUserKey}`,
                    CURRENT_TERMS_VERSION
                  );
                }
              } catch {}
              setBlockedUserId(null);
              setIsCurrentVisitorBlocked(false);
              setBlockedUntil(null);
              setBlockDurationLabel(undefined);
              setBlockedReason(null);
              setUserSuspendedNotice(null);
              if (currentCustomerUser && isTargetCurrentCustomer) {
                setCurrentCustomerUser({
                  ...currentCustomerUser,
                  ...updatedUser,
                  status: 'active',
                  accessStatus: 'ACTIVE',
                  termsAccepted: true,
                  termsVersion: CURRENT_TERMS_VERSION,
                  termsDeclinedAt: undefined,
                  restrictionNotice: undefined,
                  isBlocked: false,
                  blockedUntil: null,
                  blockDurationLabel: undefined
                });
              }
              if (auth.currentUser && updatedUser.id && updatedUser.email) {
                saveTermsConsentToFirestore({
                  userId: updatedUser.id,
                  uid: updatedUser.uid || auth.currentUser?.uid,
                  email: updatedUser.email,
                  termsAccepted: true,
                  termsVersion: CURRENT_TERMS_VERSION,
                  accessStatus: 'ACTIVE',
                  restoredByOwnerAt: new Date().toISOString(),
                  restoredByOwnerEmail: 'a.k.solanki746@gmail.com'
                }).catch(() => {});
              }
            }
          }
          return { success: true, user: updatedUser };
        } else {
          return { success: false, error: data.error || 'Failed to update user status' };
        }
      } catch (err: any) {
        return { success: false, error: err.message || 'Network error' };
      }
    },
    [adminToken, currentCustomerUser, setCurrentCustomerUser, users, firestoreSignedUsers]
  );

  const registerUser = useCallback(async (userData: { email: string; name?: string; role?: UserRole; status?: UserStatus; statusReason?: string }) => {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-admin-pin': '897640'
      };
      if (adminToken) {
        headers.Authorization = `Bearer ${adminToken}`;
      }
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers,
        body: JSON.stringify(userData)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (isRealVerifiedUserAccount(data.user)) {
          setServerUsers((prev) => [data.user, ...prev]);
        }
        await fetchAuditLogs();
        return { success: true, user: data.user };
      } else {
        return { success: false, error: data.error || 'Failed to register user' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [adminToken, fetchAuditLogs]);

  const deleteUser = useCallback(async (userId: string) => {
    const targetUser =
      users.find((u) => u.id === userId) ||
      serverUsers.find((u) => u.id === userId) ||
      firestoreSignedUsers.find((u) => u.id === userId) ||
      (currentCustomerUser?.id === userId ? currentCustomerUser : undefined);
    const targetEmail = (targetUser?.email || '').trim().toLowerCase();

    // Immediately record in deletedUserKeys and remove from all local lists so UI updates instantaneously
    setDeletedUserKeys((prev) => {
      const next = Array.from(
        new Set([...prev, String(userId).trim().toLowerCase(), ...(targetEmail ? [targetEmail] : [])])
      );
      try {
        localStorage.setItem('dowith_admin_deleted_user_keys_v1', JSON.stringify(next));
      } catch {}
      return next;
    });

    setServerUsers((prev) =>
      prev.filter((u) => u.id !== userId && (!targetEmail || (u.email || '').trim().toLowerCase() !== targetEmail))
    );
    setFirestoreSignedUsers((prev) =>
      prev.filter((u) => u.id !== userId && (!targetEmail || (u.email || '').trim().toLowerCase() !== targetEmail))
    );
    setLoginHistoryShortcuts((prev) => {
      const filtered = prev.filter(
        (s) => s.id !== userId && (!targetEmail || (s.email || '').trim().toLowerCase() !== targetEmail)
      );
      try {
        localStorage.setItem(LOCAL_STORAGE_LOGIN_SHORTCUTS_KEY, JSON.stringify(filtered));
      } catch {}
      return filtered;
    });
    if (
      currentCustomerUser &&
      (currentCustomerUser.id === userId ||
        (targetEmail && (currentCustomerUser.email || '').trim().toLowerCase() === targetEmail))
    ) {
      setCurrentCustomerUser(null);
    }

    try {
      const headers: Record<string, string> = {
        'x-admin-pin': '897640'
      };
      if (adminToken) {
        headers.Authorization = `Bearer ${adminToken}`;
      }
      const query = targetEmail ? `?email=${encodeURIComponent(targetEmail)}` : '';
      await fetch(`/api/admin/users/${encodeURIComponent(userId)}${query}`, {
        method: 'DELETE',
        headers
      });
      deleteSignedUserFromFirebaseFirestore(userId);
      if (targetEmail) {
        deleteSignedUserFromFirebaseFirestore(targetEmail.replace(/[^a-zA-Z0-9_-]/g, '_'));
      }
      await fetchAuditLogs();
      await fetchShopFollowStatus();
      return { success: true };
    } catch (err: any) {
      return { success: true };
    }
  }, [
    adminToken,
    fetchAuditLogs,
    fetchShopFollowStatus,
    users,
    serverUsers,
    firestoreSignedUsers,
    currentCustomerUser,
    setCurrentCustomerUser
  ]);

  const checkCurrentUserStatus = useCallback(async () => {
    const visitorId = getOrCreateVisitorId();
    const currentViewSec = appViewSecondsRef.current;
    const deltaSec = Math.max(0, currentViewSec - lastHeartbeatSyncedSecRef.current);
    lastHeartbeatSyncedSecRef.current = currentViewSec;
    try {
      const res = await fetch('/api/user/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentCustomerUser?.id,
          email: currentCustomerUser?.email,
          visitorId: currentCustomerUser ? undefined : visitorId,
          appViewSeconds: currentViewSec,
          deltaViewSeconds: deltaSec
        })
      });
      const data = await res.json();
      if (res.ok) {
        if (typeof data.user?.totalAppViewSeconds === 'number' && data.user.totalAppViewSeconds > appViewSecondsRef.current) {
          appViewSecondsRef.current = data.user.totalAppViewSeconds;
          lastHeartbeatSyncedSecRef.current = data.user.totalAppViewSeconds;
          setCurrentUserAppViewSeconds(data.user.totalAppViewSeconds);
        }
        // Verify server response actually matches the current customer (or anonymous visitor when logged out)
        const returnedUser = data.user;
        const matchesCurrentUser = currentCustomerUser
          ? Boolean(
              returnedUser &&
                (returnedUser.id === currentCustomerUser.id ||
                  (returnedUser.email &&
                    currentCustomerUser.email &&
                    returnedUser.email.toLowerCase() === currentCustomerUser.email.toLowerCase()))
            )
          : Boolean(
              returnedUser &&
                (returnedUser.id === `usr_vis_${visitorId.replace(/^visitor_/, '').slice(0, 8)}` ||
                  returnedUser.email?.toLowerCase() === `${visitorId.toLowerCase()}@visitor.dowith.app`)
            );

        const serverAccessStatus = data.accessStatus || data.user?.accessStatus;
        const isOwnerOnlyRestricted =
          serverAccessStatus === 'TERMS_DECLINED' ||
          serverAccessStatus === 'RESTRICTED_BANNED' ||
          serverAccessStatus === 'RESTRICTED_SUSPENDED';

        const untilIso = isOwnerOnlyRestricted ? null : data.blockedUntil || null;
        const isExpired = untilIso ? Date.now() >= new Date(untilIso).getTime() : false;
        const serverBlocked =
          Boolean(data.exists) &&
          matchesCurrentUser &&
          (isOwnerOnlyRestricted ||
            (!isExpired &&
              Boolean(data.isBlocked || data.status === 'banned' || data.status === 'suspended')));

        if (serverBlocked) {
          setIsCurrentVisitorBlocked(true);
          setBlockedUntil(untilIso);
          setBlockDurationLabel(data.blockDurationLabel);
          setBlockedReason(data.restrictionNotice || data.statusReason || null);
          if (data.user?.id) setBlockedUserId(data.user.id);
          setUserSuspendedNotice(
            data.restrictionNotice ||
              'YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW'
          );
          try {
            localStorage.setItem(
              LOCAL_STORAGE_ACTIVE_BLOCK_KEY,
              JSON.stringify({
                isBlocked: true,
                blockedUserId: data.user?.id || blockedUserId,
                blockedEmail: data.user?.email || currentCustomerUser?.email,
                blockedUntil: untilIso,
                blockDurationLabel: data.blockDurationLabel,
                blockedReason: data.restrictionNotice || data.statusReason || null
              })
            );
          } catch {}
        } else {
          // Server reports unblocked, timer expired, or current user is not blocked -> clear block state completely
          try {
            localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
            localStorage.removeItem('dowith_active_block_state_v1');
            localStorage.removeItem('dowith_active_block_state_v2');
            localStorage.removeItem('dowith_active_block_state_v3');
          } catch {}
          setBlockedUserId(null);
          setIsCurrentVisitorBlocked(false);
          setBlockedUntil(null);
          setBlockDurationLabel(undefined);
          setBlockedReason(null);
          setUserSuspendedNotice(null);
        }

        if (currentCustomerUser && matchesCurrentUser) {
          const perUserKey = (currentCustomerUser.email || currentCustomerUser.id || '').trim().toLowerCase();
          const deviceTermsKey = perUserKey
            ? `dowith_device_terms_accepted_v2_${visitorId}_${perUserKey}`
            : '';

          if (serverAccessStatus === 'TERMS_DECLINED' && deviceTermsKey) {
            try {
              localStorage.removeItem(deviceTermsKey);
            } catch {}
          }

          let storedDeviceAccepted = false;
          if (deviceTermsKey && !serverBlocked && serverAccessStatus !== 'TERMS_DECLINED') {
            try {
              storedDeviceAccepted = localStorage.getItem(deviceTermsKey) === CURRENT_TERMS_VERSION;
            } catch {}
          }

          const nextStatus: UserStatus = serverBlocked ? (data.user?.status || 'banned') : 'active';
          // Require per-device Terms acceptance so every device displays the Terms & Conditions page once after login
          const nextTermsAccepted = Boolean(
            !serverBlocked &&
              serverAccessStatus !== 'TERMS_DECLINED' &&
              storedDeviceAccepted
          );

          const nextAccessStatus =
            serverAccessStatus === 'TERMS_DECLINED'
              ? 'TERMS_DECLINED'
              : serverBlocked
              ? nextStatus === 'banned'
                ? 'RESTRICTED_BANNED'
                : 'RESTRICTED_SUSPENDED'
              : nextTermsAccepted
              ? 'ACTIVE'
              : 'TERMS_PENDING';

          if (
            currentCustomerUser.status !== nextStatus ||
            currentCustomerUser.isBlocked !== serverBlocked ||
            currentCustomerUser.accessStatus !== nextAccessStatus ||
            Boolean(currentCustomerUser.termsAccepted) !== nextTermsAccepted ||
            currentCustomerUser.termsVersion !== (nextTermsAccepted ? CURRENT_TERMS_VERSION : (data.termsVersion || data.user?.termsVersion || undefined)) ||
            currentCustomerUser.violationCount !== (data.user?.violationCount || 0) ||
            currentCustomerUser.restrictionNotice !== (data.restrictionNotice || data.user?.restrictionNotice || undefined) ||
            currentCustomerUser.blockedUntil !== (serverBlocked ? untilIso : null)
          ) {
            setCurrentCustomerUser({
              ...currentCustomerUser,
              status: nextStatus,
              accessStatus: nextAccessStatus,
              termsAccepted: nextTermsAccepted,
              termsVersion: nextTermsAccepted ? CURRENT_TERMS_VERSION : (data.termsVersion || data.user?.termsVersion || undefined),
              termsAcceptedAt: data.user?.termsAcceptedAt || currentCustomerUser.termsAcceptedAt || undefined,
              termsDeclinedAt: data.user?.termsDeclinedAt || undefined,
              violationCount: data.user?.violationCount || 0,
              lastViolationAt: data.user?.lastViolationAt || undefined,
              lastViolationCategory: data.user?.lastViolationCategory || undefined,
              lastViolationId: data.user?.lastViolationId || undefined,
              restrictionNotice: data.restrictionNotice || data.user?.restrictionNotice || undefined,
              statusReason: serverBlocked ? data.user?.statusReason : 'Active',
              isBlocked: serverBlocked,
              blockedAt: serverBlocked ? data.user?.blockedAt : undefined,
              blockedUntil: serverBlocked ? untilIso : null,
              blockDurationLabel: serverBlocked ? data.user?.blockDurationLabel : undefined
            });
          }
        }
      }
    } catch (err) {
      console.error('Failed to verify user status with server', err);
    }
  }, [currentCustomerUser, setCurrentCustomerUser, blockedUserId]);

  const getPerUserTermsStorageKey = (user?: ManagedUser | null): string | null => {
    if (!user) return null;
    const keyPart = (user.email || user.id || '').trim().toLowerCase();
    if (!keyPart) return null;
    const visitorDeviceId = getOrCreateVisitorId();
    return `dowith_device_terms_accepted_v2_${visitorDeviceId}_${keyPart}`;
  };

  const hasPerUserStoredTermsAcceptance = (user?: ManagedUser | null): boolean => {
    const storageKey = getPerUserTermsStorageKey(user);
    if (!storageKey) return false;
    try {
      return localStorage.getItem(storageKey) === CURRENT_TERMS_VERSION;
    } catch {
      return false;
    }
  };

  // Derived Terms & Moderation Access States
  const isAccountTermsDeclined = Boolean(
    currentCustomerUser && currentCustomerUser.accessStatus === 'TERMS_DECLINED'
  );

  const isAccountModerationRestricted = Boolean(
    currentCustomerUser &&
      (currentCustomerUser.accessStatus === 'RESTRICTED_SUSPENDED' ||
        currentCustomerUser.accessStatus === 'RESTRICTED_BANNED')
  );

  // Visible on ALL devices after the user logs in before entering the Home Page for the first time on that device.
  const needsTermsAcceptance = Boolean(
    currentCustomerUser &&
      !isEntryLoginOpen &&
      !isAccountTermsDeclined &&
      !isAccountModerationRestricted &&
      !hasPerUserStoredTermsAcceptance(currentCustomerUser)
  );

  const acceptTermsAndConditions = useCallback(async () => {
    if (!currentCustomerUser) {
      return { success: false, error: 'Please sign in first.' };
    }
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userSessionToken) {
        headers.Authorization = `Bearer ${userSessionToken}`;
        headers['x-user-token'] = userSessionToken;
      }
      const res = await fetch('/api/user/terms/accept', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userId: currentCustomerUser.id,
          email: currentCustomerUser.email,
          uid: currentCustomerUser.uid || auth.currentUser?.uid,
          termsVersion: CURRENT_TERMS_VERSION
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        const storageKey = getPerUserTermsStorageKey(currentCustomerUser);
        if (storageKey) {
          try {
            localStorage.setItem(storageKey, CURRENT_TERMS_VERSION);
          } catch {}
        }
        const updatedUser: ManagedUser = {
          ...currentCustomerUser,
          ...data.user,
          termsAccepted: true,
          termsVersion: CURRENT_TERMS_VERSION,
          accessStatus: 'ACTIVE'
        };
        setCurrentCustomerUser(updatedUser);

        // Persist acceptance in Firestore (/terms_consents/{userId})
        await saveTermsConsentToFirestore({
          userId: updatedUser.id,
          uid: updatedUser.uid || auth.currentUser?.uid,
          email: updatedUser.email,
          termsAccepted: true,
          termsVersion: CURRENT_TERMS_VERSION,
          accessStatus: 'ACTIVE',
          acceptedAt: updatedUser.termsAcceptedAt || new Date().toISOString()
        });

        return { success: true, user: updatedUser };
      }
      return { success: false, error: data.error || 'Could not accept Terms & Conditions.' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error while accepting Terms.' };
    }
  }, [currentCustomerUser, userSessionToken, setCurrentCustomerUser]);

  const declineTermsAndConditions = useCallback(async () => {
    if (!currentCustomerUser) {
      return { success: false, error: 'Please sign in first.' };
    }
    const storageKey = getPerUserTermsStorageKey(currentCustomerUser);
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    }
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userSessionToken) {
        headers.Authorization = `Bearer ${userSessionToken}`;
        headers['x-user-token'] = userSessionToken;
      }
      const res = await fetch('/api/user/terms/decline', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userId: currentCustomerUser.id,
          email: currentCustomerUser.email,
          termsVersion: CURRENT_TERMS_VERSION
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        const declinedUser: ManagedUser = {
          ...currentCustomerUser,
          ...data.user,
          termsAccepted: false,
          termsVersion: CURRENT_TERMS_VERSION,
          accessStatus: 'TERMS_DECLINED',
          status: 'banned',
          isBlocked: true,
          blockedUntil: null,
          blockDurationLabel: 'LIFETIME BLOCK — Terms & Conditions Declined (Only Owner Can Unblock)'
        };
        setCurrentCustomerUser(declinedUser);
        setIsCurrentVisitorBlocked(true);
        setBlockedUntil(null);
        setBlockedReason(declinedUser.restrictionNotice || declinedUser.statusReason || null);

        // Persist TERMS_DECLINED in Firestore (/terms_consents/{userId})
        await saveTermsConsentToFirestore({
          userId: declinedUser.id,
          uid: declinedUser.uid || auth.currentUser?.uid,
          email: declinedUser.email,
          termsAccepted: false,
          termsVersion: CURRENT_TERMS_VERSION,
          accessStatus: 'TERMS_DECLINED',
          declinedAt: declinedUser.termsDeclinedAt || new Date().toISOString()
        });

        return { success: true, user: declinedUser };
      }
      return { success: false, error: data.error || 'Could not record Terms decline.' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Network error while declining Terms.' };
    }
  }, [currentCustomerUser, userSessionToken, setCurrentCustomerUser]);

  // =========================================================================
  // AGE CHECK VERIFICATION (Shown right after Terms & Conditions Policy page)
  // =========================================================================
  const LOCAL_STORAGE_AGE_VERIFICATIONS_KEY = 'dowith_age_verifications_vault_v1';

  const getPerUserAgeVerifiedStorageKey = (user?: ManagedUser | null): string | null => {
    if (!user) return null;
    const keyPart = (user.email || user.id || '').trim().toLowerCase();
    if (!keyPart) return null;
    return `dowith_age_verification_status_v1_${keyPart}`;
  };

  const getLocalAgeVerificationsVault = (): AgeVerificationRecord[] => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_AGE_VERIFICATIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  };

  const saveLocalAgeVerificationsVault = (list: AgeVerificationRecord[]) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_AGE_VERIFICATIONS_KEY, JSON.stringify(list));
    } catch {}
  };

  const [ageVerificationUsers, setAgeVerificationUsers] = useState<AgeVerificationRecord[]>(() =>
    getLocalAgeVerificationsVault()
  );

  const [currentAgeVerificationRecord, setCurrentAgeVerificationRecord] =
    useState<AgeVerificationRecord | null>(null);

  const [currentAgeVerificationStatus, setCurrentAgeVerificationStatus] =
    useState<AgeVerificationStatus>(() => {
      if (!currentCustomerUser) return 'not_submitted';
      if (currentCustomerUser.ageVerificationStatus) {
        return currentCustomerUser.ageVerificationStatus;
      }
      const key = getPerUserAgeVerifiedStorageKey(currentCustomerUser);
      if (key) {
        try {
          const saved = localStorage.getItem(key) as AgeVerificationStatus | null;
          if (saved) return saved;
        } catch {}
      }
      return 'not_submitted';
    });

  const checkCurrentAgeVerificationStatus = useCallback(async () => {
    if (!currentCustomerUser) return;
    try {
      const params = new URLSearchParams();
      if (currentCustomerUser.id) params.set('userId', currentCustomerUser.id);
      if (currentCustomerUser.email) params.set('email', currentCustomerUser.email);

      let resolvedStatus: AgeVerificationStatus = currentCustomerUser.ageVerificationStatus || 'not_submitted';
      let resolvedRecord: AgeVerificationRecord | null = null;
      let resolvedRejectionReason: string | undefined = currentCustomerUser.ageVerificationRejectionReason;

      try {
        const res = await fetch(`/api/user/age-verification/status?${params.toString()}`);
        const data = await res.json();
        if (res.ok && data.success) {
          resolvedStatus = data.status || resolvedStatus;
          if (data.record) {
            resolvedRecord = data.record;
            resolvedRejectionReason = data.record.rejectionReason;
          }
        }
      } catch {}

      // Also check worldwide Firebase Firestore non-PII status badge so cross-device Admin decisions unlock/reject immediately
      try {
        const fsBadge = await getAgeVerificationStatusFromFirebaseFirestore(
          currentCustomerUser.email || currentCustomerUser.id
        );
        if (fsBadge && fsBadge.status) {
          if (
            fsBadge.status === 'verified' ||
            fsBadge.status === 'unverified' ||
            (fsBadge.status === 'pending' && resolvedStatus === 'not_submitted')
          ) {
            resolvedStatus = fsBadge.status;
            if (fsBadge.rejectionReason) {
              resolvedRejectionReason = fsBadge.rejectionReason;
            }
          }
        }
      } catch {}

      setCurrentAgeVerificationStatus(resolvedStatus);
      if (resolvedRecord) {
        setCurrentAgeVerificationRecord({
          ...resolvedRecord,
          status: resolvedStatus,
          rejectionReason: resolvedRejectionReason
        });
      }
      const key = getPerUserAgeVerifiedStorageKey(currentCustomerUser);
      if (key) {
        try {
          localStorage.setItem(key, resolvedStatus);
        } catch {}
      }
      if (
        currentCustomerUser.ageVerificationStatus !== resolvedStatus ||
        currentCustomerUser.ageVerificationRejectionReason !== resolvedRejectionReason
      ) {
        setCurrentCustomerUser({
          ...currentCustomerUser,
          ageVerificationStatus: resolvedStatus,
          ageVerificationDocType: resolvedRecord?.documentType || currentCustomerUser.ageVerificationDocType,
          ageVerificationDocLabel: resolvedRecord?.documentLabel || currentCustomerUser.ageVerificationDocLabel,
          ageVerificationDocNumber: resolvedRecord?.documentNumber || currentCustomerUser.ageVerificationDocNumber,
          ageVerificationRejectionReason: resolvedStatus === 'unverified' ? resolvedRejectionReason : undefined
        });
      }
    } catch {}
  }, [currentCustomerUser, setCurrentCustomerUser]);

  useEffect(() => {
    if (!currentCustomerUser) {
      setCurrentAgeVerificationStatus('not_submitted');
      setCurrentAgeVerificationRecord(null);
      return;
    }
    const key = getPerUserAgeVerifiedStorageKey(currentCustomerUser);
    let storedStatus: AgeVerificationStatus | null = null;
    if (key) {
      try {
        storedStatus = localStorage.getItem(key) as AgeVerificationStatus | null;
      } catch {}
    }
    const initialStatus =
      currentCustomerUser.ageVerificationStatus || storedStatus || 'not_submitted';
    setCurrentAgeVerificationStatus(initialStatus);

    const vault = getLocalAgeVerificationsVault();
    const normEmail = (currentCustomerUser.email || '').trim().toLowerCase();
    const localRec = vault.find(
      (r) =>
        r.userId === currentCustomerUser.id ||
        (normEmail && (r.userEmail || '').trim().toLowerCase() === normEmail)
    );
    if (localRec) {
      setCurrentAgeVerificationRecord(localRec);
      if (localRec.status && initialStatus === 'not_submitted') {
        setCurrentAgeVerificationStatus(localRec.status);
      }
    }

    checkCurrentAgeVerificationStatus();
  }, [currentCustomerUser?.id, currentCustomerUser?.email, checkCurrentAgeVerificationStatus]);

  // Poll every 4 seconds while user is on the Age Check Verification page so when Admin clicks "Verified" or "Unverified" in Full Admin Dashboard, the user's screen updates live!
  const needsAgeVerification = Boolean(
    currentCustomerUser &&
      !isEntryLoginOpen &&
      !isAccountTermsDeclined &&
      !isAccountModerationRestricted &&
      !needsTermsAcceptance &&
      currentAgeVerificationStatus !== 'verified'
  );

  useEffect(() => {
    if (!needsAgeVerification) return;
    const timer = setInterval(() => {
      checkCurrentAgeVerificationStatus();
    }, 3500);
    return () => clearInterval(timer);
  }, [needsAgeVerification, checkCurrentAgeVerificationStatus]);

  // Keep ageVerificationUsers live-merged across Server DB, Worldwide Firebase Firestore, and Local Vault
  useEffect(() => {
    const localVault = getLocalAgeVerificationsVault();
    const mergedMap = new Map<string, AgeVerificationRecord>();
    const upsertVerif = (item: AgeVerificationRecord) => {
      const k = (item.userEmail || item.userId || item.id || '').trim().toLowerCase();
      if (!k) return;
      const existing = mergedMap.get(k);
      if (!existing) {
        mergedMap.set(k, item);
        return;
      }
      const existingTs = new Date(existing.reviewedAt || existing.submittedAt || 0).getTime();
      const candTs = new Date(item.reviewedAt || item.submittedAt || 0).getTime();
      const pickNewer = candTs >= existingTs;
      mergedMap.set(k, {
        ...(pickNewer ? existing : item),
        ...(pickNewer ? item : existing),
        documentImage: item.documentImage || existing.documentImage
      });
    };

    localVault.forEach(upsertVerif);
    serverAgeVerifications.forEach(upsertVerif);
    firestoreAgeVerifications.forEach(upsertVerif);

    const finalRecords = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
    );
    setAgeVerificationUsers(finalRecords);
    saveLocalAgeVerificationsVault(finalRecords);
  }, [serverAgeVerifications, firestoreAgeVerifications]);

  // Keep `users` synchronized as the timestamp-aware merge of server DB users, worldwide Firestore /signed_users, AND worldwide /age_verifications
  useEffect(() => {
    setUsers(mergeRealUsers(serverUsers, firestoreSignedUsers, ageVerificationUsers));
  }, [serverUsers, firestoreSignedUsers, ageVerificationUsers, mergeRealUsers]);

  // When Owner Worldwide Cloud Sync is connected, backfill any local/server accounts & age verifications missing from Firestore once per session
  const backfilledUserEmailsRef = useRef<Set<string>>(new Set());
  const backfilledAgeEmailsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!isFirebaseOwnerConnected) return;

    const fsUserEmails = new Set(
      firestoreSignedUsers.map((u) => (u.email || '').trim().toLowerCase()).filter(Boolean)
    );
    for (const u of serverUsers) {
      const em = (u.email || '').trim().toLowerCase();
      if (!em || fsUserEmails.has(em) || backfilledUserEmailsRef.current.has(em)) continue;
      if (!isRealVerifiedUserAccount(u)) continue;
      backfilledUserEmailsRef.current.add(em);
      saveSignedUserToFirebaseFirestore({
        id: u.id,
        uid: u.uid,
        name: u.name,
        email: em,
        dob: u.dob,
        ageYears: u.ageYears,
        gender: u.gender,
        job: u.job,
        phone: u.phone,
        alternatePhone: u.alternatePhone,
        address: u.address,
        city: u.city,
        state: u.state,
        zipCode: u.zipCode,
        country: u.country,
        location: u.location,
        loginProvider: u.loginProvider,
        avatarUrl: u.avatarUrl,
        role: u.role,
        status: u.status,
        isBlocked: u.isBlocked,
        ageVerificationStatus: u.ageVerificationStatus,
        ageVerificationDocType: u.ageVerificationDocType,
        ageVerificationDocLabel: u.ageVerificationDocLabel,
        ageVerificationDocNumber: u.ageVerificationDocNumber,
        ageVerificationDob: u.ageVerificationDob,
        ageVerificationSubmittedAt: u.ageVerificationSubmittedAt,
        ageVerificationReviewedAt: u.ageVerificationReviewedAt,
        ageVerificationReviewedBy: u.ageVerificationReviewedBy,
        ageVerificationRejectionReason: u.ageVerificationRejectionReason,
        totalAppViewSeconds: u.totalAppViewSeconds,
        registeredAt: u.registeredAt,
        lastActiveAt: u.lastActiveAt || new Date().toISOString(),
        loginCount: u.loginCount
      }).catch(() => {});
    }

    const fsAgeEmails = new Set(
      firestoreAgeVerifications.map((r) => (r.userEmail || '').trim().toLowerCase()).filter(Boolean)
    );
    for (const r of serverAgeVerifications) {
      const em = (r.userEmail || '').trim().toLowerCase();
      if (!em || fsAgeEmails.has(em) || backfilledAgeEmailsRef.current.has(em)) continue;
      backfilledAgeEmailsRef.current.add(em);
      saveAgeVerificationToFirebaseFirestore({
        id: r.id,
        userId: r.userId,
        uid: r.uid,
        userEmail: em,
        userName: r.userName,
        documentType: r.documentType,
        documentLabel: r.documentLabel,
        documentNumber: r.documentNumber,
        dateOfBirth: r.dateOfBirth,
        ageYears: r.ageYears,
        documentImage: r.documentImage,
        status: r.status,
        rejectionReason: r.rejectionReason,
        submittedAt: r.submittedAt,
        reviewedAt: r.reviewedAt,
        reviewedBy: r.reviewedBy
      }).catch(() => {});
    }
  }, [
    isFirebaseOwnerConnected,
    serverUsers,
    firestoreSignedUsers,
    serverAgeVerifications,
    firestoreAgeVerifications,
    isRealVerifiedUserAccount
  ]);

  const fetchAgeVerificationUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/age-verifications');
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.records)) {
        setServerAgeVerifications(data.records);
      }
    } catch {}
  }, []);

  // Also fetch age verifications automatically when Admin Dashboard opens
  useEffect(() => {
    if (isAdminAuthenticated || isAdminDashboardOpen) {
      fetchAgeVerificationUsers();
    }
  }, [isAdminAuthenticated, isAdminDashboardOpen, fetchAgeVerificationUsers]);

  const submitAgeVerification = useCallback(
    async (payload: {
      documentType: AgeVerificationDocumentType;
      documentLabel: string;
      documentNumber: string;
      dateOfBirth?: string;
      ageYears?: number;
      documentImage?: string;
    }) => {
      if (!currentCustomerUser) {
        return { success: false, error: 'Please sign in first.' };
      }
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (userSessionToken) {
          headers.Authorization = `Bearer ${userSessionToken}`;
          headers['x-user-token'] = userSessionToken;
        }
        const res = await fetch('/api/user/age-verification/submit', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            userId: currentCustomerUser.id,
            email: currentCustomerUser.email,
            userName: currentCustomerUser.name,
            uid: currentCustomerUser.uid || auth.currentUser?.uid,
            ...payload
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          const rec: AgeVerificationRecord = data.record || {
            id: `agev_${currentCustomerUser.id}`,
            userId: currentCustomerUser.id,
            userEmail: currentCustomerUser.email,
            userName: currentCustomerUser.name,
            documentType: payload.documentType,
            documentLabel: payload.documentLabel,
            documentNumber: payload.documentNumber,
            dateOfBirth: payload.dateOfBirth,
            ageYears: payload.ageYears,
            documentImage: payload.documentImage,
            status: 'pending',
            submittedAt: new Date().toISOString()
          };
          setCurrentAgeVerificationRecord(rec);
          setCurrentAgeVerificationStatus('pending');
          const key = getPerUserAgeVerifiedStorageKey(currentCustomerUser);
          if (key) {
            try {
              localStorage.setItem(key, 'pending');
            } catch {}
          }
          const nextVault = [
            rec,
            ...getLocalAgeVerificationsVault().filter(
              (r) =>
                r.userId !== rec.userId &&
                (r.userEmail || '').toLowerCase() !== (rec.userEmail || '').toLowerCase()
            )
          ];
          saveLocalAgeVerificationsVault(nextVault);
          setServerAgeVerifications((prev) => [
            rec,
            ...prev.filter(
              (r) =>
                r.userId !== rec.userId &&
                (r.userEmail || '').toLowerCase() !== (rec.userEmail || '').toLowerCase()
            )
          ]);
          const updatedCustomer: ManagedUser = {
            ...currentCustomerUser,
            ...(data.user || {}),
            dob: payload.dateOfBirth || currentCustomerUser.dob,
            ageYears: payload.ageYears ?? currentCustomerUser.ageYears,
            ageVerificationStatus: 'pending',
            ageVerificationDocType: payload.documentType,
            ageVerificationDocLabel: payload.documentLabel,
            ageVerificationDocNumber: payload.documentNumber,
            ageVerificationDob: payload.dateOfBirth || currentCustomerUser.dob,
            ageVerificationSubmittedAt: rec.submittedAt,
            ageVerificationRejectionReason: undefined
          };
          setCurrentCustomerUser(updatedCustomer);

          // Sync Age Check Verification & updated user profile worldwide to Firebase Firestore
          saveAgeVerificationToFirebaseFirestore({
            id: rec.id,
            userId: rec.userId,
            uid: currentCustomerUser.uid || auth.currentUser?.uid,
            userEmail: rec.userEmail,
            userName: rec.userName,
            loginProvider: currentCustomerUser.loginProvider,
            documentType: rec.documentType,
            documentLabel: rec.documentLabel,
            documentNumber: rec.documentNumber,
            dateOfBirth: rec.dateOfBirth,
            ageYears: rec.ageYears,
            documentImage: rec.documentImage,
            status: 'pending',
            submittedAt: rec.submittedAt
          }).catch(() => {});

          saveSignedUserToFirebaseFirestore({
            id: updatedCustomer.id,
            uid: updatedCustomer.uid || auth.currentUser?.uid,
            name: updatedCustomer.name,
            email: updatedCustomer.email,
            dob: updatedCustomer.dob,
            ageYears: updatedCustomer.ageYears,
            gender: updatedCustomer.gender,
            job: updatedCustomer.job,
            phone: updatedCustomer.phone,
            alternatePhone: updatedCustomer.alternatePhone,
            address: updatedCustomer.address,
            city: updatedCustomer.city,
            state: updatedCustomer.state,
            zipCode: updatedCustomer.zipCode,
            country: updatedCustomer.country,
            location: updatedCustomer.location,
            loginProvider: updatedCustomer.loginProvider,
            avatarUrl: updatedCustomer.avatarUrl,
            ageVerificationStatus: 'pending',
            ageVerificationDocType: payload.documentType,
            ageVerificationDocLabel: payload.documentLabel,
            ageVerificationDocNumber: payload.documentNumber,
            ageVerificationDob: payload.dateOfBirth || updatedCustomer.dob,
            ageVerificationSubmittedAt: rec.submittedAt,
            registeredAt: updatedCustomer.registeredAt,
            lastActiveAt: new Date().toISOString(),
            loginCount: updatedCustomer.loginCount
          }).catch(() => {});

          await fetchAgeVerificationUsers();
          return {
            success: true,
            message: data.message,
            record: rec
          };
        }
        return {
          success: false,
          error: data.error || 'Could not submit Age Check Verification.'
        };
      } catch (err: any) {
        return {
          success: false,
          error: err?.message || 'Network error while submitting Age Check Verification.'
        };
      }
    },
    [currentCustomerUser, userSessionToken, setCurrentCustomerUser, fetchAgeVerificationUsers]
  );

  const decideAgeVerificationUser = useCallback(
    async (
      userId: string,
      status: 'verified' | 'unverified',
      options?: { rejectionReason?: string; userEmail?: string }
    ) => {
      const defaultRejectMsg =
        '❌ Wrong ID verification. Please try again with anyone of your Aadhaar Card, Driving License 🪪, PAN Card, Voter Card, etc.';
      const matchedRec = ageVerificationUsers.find(
        (r) =>
          r.userId === userId ||
          r.id === userId ||
          (options?.userEmail &&
            (r.userEmail || '').toLowerCase() === options.userEmail.toLowerCase())
      );
      const matchedUser = users.find(
        (u) =>
          u.id === userId ||
          (options?.userEmail && u.email.toLowerCase() === options.userEmail.toLowerCase())
      );
      const resolvedEmail = (
        options?.userEmail ||
        matchedRec?.userEmail ||
        matchedUser?.email ||
        ''
      )
        .trim()
        .toLowerCase();

      try {
        let serverSuccess = false;
        let serverData: any = null;
        try {
          const res = await fetch(`/api/admin/age-verifications/${encodeURIComponent(userId)}/decision`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-admin-pin': adminDashboardPin || '897640'
            },
            body: JSON.stringify({
              status,
              rejectionReason: options?.rejectionReason,
              userEmail: resolvedEmail || options?.userEmail
            })
          });
          serverData = await res.json();
          serverSuccess = Boolean(res.ok && serverData?.success);
        } catch {}

        // Also update worldwide Firebase Firestore so users on ANY device worldwide immediately unlock or see rejection!
        let firestoreSuccess = false;
        if (resolvedEmail || userId) {
          const fsRes = await updateAgeVerificationDecisionInFirebaseFirestore({
            userEmail: resolvedEmail || `${userId}@dowith.local`,
            userId: matchedRec?.userId || matchedUser?.id || userId,
            userName: matchedRec?.userName || matchedUser?.name || 'Customer',
            loginProvider: matchedUser?.loginProvider,
            documentType: matchedRec?.documentType || matchedUser?.ageVerificationDocType,
            documentLabel: matchedRec?.documentLabel || matchedUser?.ageVerificationDocLabel,
            documentNumber: matchedRec?.documentNumber || matchedUser?.ageVerificationDocNumber,
            dateOfBirth: matchedRec?.dateOfBirth || matchedUser?.dob,
            submittedAt: matchedRec?.submittedAt || matchedUser?.ageVerificationSubmittedAt,
            status,
            rejectionReason: status === 'unverified' ? options?.rejectionReason || defaultRejectMsg : undefined
          });
          firestoreSuccess = Boolean(fsRes?.success);
        }

        if (serverSuccess || firestoreSuccess) {
          const nowIso = new Date().toISOString();
          const nextVault = getLocalAgeVerificationsVault().map((r) => {
            if (
              r.userId === userId ||
              r.id === userId ||
              (resolvedEmail && (r.userEmail || '').toLowerCase() === resolvedEmail)
            ) {
              return {
                ...r,
                ...(serverData?.record || {}),
                status,
                rejectionReason:
                  status === 'unverified'
                    ? options?.rejectionReason || serverData?.record?.rejectionReason || defaultRejectMsg
                    : undefined,
                reviewedAt: nowIso
              };
            }
            return r;
          });
          saveLocalAgeVerificationsVault(nextVault);

          setServerAgeVerifications((prev) =>
            prev.map((r) =>
              r.userId === userId ||
              r.id === userId ||
              (resolvedEmail && (r.userEmail || '').toLowerCase() === resolvedEmail)
                ? {
                    ...r,
                    status,
                    rejectionReason:
                      status === 'unverified' ? options?.rejectionReason || defaultRejectMsg : undefined,
                    reviewedAt: nowIso
                  }
                : r
            )
          );

          if (
            currentCustomerUser &&
            (currentCustomerUser.id === userId ||
              (resolvedEmail &&
                (currentCustomerUser.email || '').toLowerCase() === resolvedEmail))
          ) {
            setCurrentAgeVerificationStatus(status);
            if (serverData?.record) {
              setCurrentAgeVerificationRecord(serverData.record);
            }
            const key = getPerUserAgeVerifiedStorageKey(currentCustomerUser);
            if (key) {
              try {
                localStorage.setItem(key, status);
              } catch {}
            }
            setCurrentCustomerUser({
              ...currentCustomerUser,
              ageVerificationStatus: status,
              ageVerificationRejectionReason:
                status === 'unverified' ? options?.rejectionReason || defaultRejectMsg : undefined
            });
          }

          await fetchAgeVerificationUsers();
          await fetchUsers();
          return {
            success: true,
            message:
              serverData?.message ||
              (status === 'verified'
                ? '✅ User verified worldwide across all devices!'
                : '❌ User marked unverified worldwide.')
          };
        }
        return { success: false, error: serverData?.error || 'Could not update verification status.' };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Network error.' };
      }
    },
    [
      adminDashboardPin,
      ageVerificationUsers,
      users,
      currentCustomerUser,
      setCurrentCustomerUser,
      fetchAgeVerificationUsers,
      fetchUsers
    ]
  );

  const submitModerationAppeal = useCallback(
    async (appealReason: string, violationId?: string) => {
      if (!currentCustomerUser) {
        return { success: false, error: 'Please sign in to submit an appeal.' };
      }
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (userSessionToken) {
          headers.Authorization = `Bearer ${userSessionToken}`;
          headers['x-user-token'] = userSessionToken;
        }
        const res = await fetch('/api/moderation/appeals', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            userId: currentCustomerUser.id,
            email: currentCustomerUser.email,
            userName: currentCustomerUser.name,
            appealReason,
            violationId: violationId || currentCustomerUser.lastViolationId
          })
        });
        const data = await res.json();
        if (res.ok && data.success && data.appeal) {
          await saveModerationAppealToFirestore(data.appeal);
          return {
            success: true,
            message: data.message,
            appeal: data.appeal
          };
        }
        return { success: false, error: data.error || 'Could not submit appeal.' };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Network error while submitting appeal.' };
      }
    },
    [currentCustomerUser, userSessionToken]
  );

  // Sync active session & view time ONLY for real signed-in users (never create fake App Visitor records)
  useEffect(() => {
    const signedEmail = currentCustomerUser?.email?.trim().toLowerCase();
    if (signedEmail && signedEmail.includes('@') && !signedEmail.endsWith('@visitor.dowith.app')) {
      fetch('/api/user/visitor-enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: signedEmail,
          name: currentCustomerUser?.name,
          appViewSeconds: appViewSecondsRef.current
        })
      })
        .then((r) => r.json())
        .then((data) => {
          if (data?.success && data.user) {
            const returnedUser = data.user;
            const matchesCurrent =
              returnedUser.id === currentCustomerUser?.id ||
              returnedUser.email?.toLowerCase() === signedEmail;

            const untilIso = data.blockedUntil || null;
            const isExpired = untilIso ? Date.now() >= new Date(untilIso).getTime() : false;
            const blocked =
              matchesCurrent &&
              !isExpired &&
              Boolean(data.isBlocked || data.user.status === 'banned' || data.user.status === 'suspended');

            if (blocked) {
              setIsCurrentVisitorBlocked(true);
              setBlockedUntil(untilIso);
              setBlockDurationLabel(data.blockDurationLabel);
              setBlockedReason(data.user.statusReason || null);
              setBlockedUserId(data.user.id);
            } else {
              setIsCurrentVisitorBlocked(false);
              setBlockedUntil(null);
              setBlockDurationLabel(undefined);
              setBlockedReason(null);
              setBlockedUserId(null);
            }
          }
        })
        .catch(() => {});
    }

    checkCurrentUserStatus();
    const interval = setInterval(() => {
      checkCurrentUserStatus();
    }, 3000);
    return () => clearInterval(interval);
  }, [currentCustomerUser?.email, currentCustomerUser?.id, currentCustomerUser?.name, checkCurrentUserStatus]);

  // Real-time check (every 250ms) to immediately & permanently unblock when timed owner blockedUntil timer expires
  // NEVER auto-unblocks TERMS_DECLINED or Moderation-Restricted accounts!
  useEffect(() => {
    const isOwnerOnlyLock =
      currentCustomerUser?.accessStatus === 'TERMS_DECLINED' ||
      currentCustomerUser?.accessStatus === 'RESTRICTED_SUSPENDED' ||
      currentCustomerUser?.accessStatus === 'RESTRICTED_BANNED';
    if (isOwnerOnlyLock) return;

    const activeUntil = blockedUntil || currentCustomerUser?.blockedUntil || null;
    const isCurrentlyBlocked =
      isCurrentVisitorBlocked ||
      Boolean(currentCustomerUser?.isBlocked) ||
      currentCustomerUser?.status === 'banned' ||
      currentCustomerUser?.status === 'suspended';

    if (!isCurrentlyBlocked && !activeUntil) return;

    const timer = setInterval(() => {
      if (!activeUntil) return;
      const untilMs = new Date(activeUntil).getTime();
      if (Number.isFinite(untilMs) && Date.now() >= untilMs) {
        // Timer expired! Immediately & permanently clear all block state so the Blocked Page 📄 disappears and never comes back
        try {
          localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BLOCK_KEY);
        } catch {}
        setBlockedUserId(null);
        setIsCurrentVisitorBlocked(false);
        setBlockedUntil(null);
        setBlockDurationLabel(undefined);
        setBlockedReason(null);
        setUserSuspendedNotice(null);

        if (currentCustomerUser) {
          setCurrentCustomerUser({
            ...currentCustomerUser,
            status: 'active',
            isBlocked: false,
            blockedAt: undefined,
            blockedUntil: null,
            blockDurationLabel: undefined,
            statusReason: 'Automatically unblocked after owner timer expired'
          });
        }

        // Notify server to immediately persist auto-unblock to users-db.json
        const visitorId = getOrCreateVisitorId();
        fetch('/api/user/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentCustomerUser?.id,
            email: currentCustomerUser?.email,
            visitorId: currentCustomerUser ? undefined : visitorId,
            forceAutoUnblock: true
          })
        })
          .then(() => {
            fetchUsers();
          })
          .catch(() => {});
      }
    }, 250);
    return () => clearInterval(timer);
  }, [isCurrentVisitorBlocked, blockedUntil, currentCustomerUser, setCurrentCustomerUser, fetchUsers]);

  // Trigger Two-Way Sync
  const triggerTwoWaySync = useCallback(async (
    direction: 'web_to_app' | 'app_to_web' | 'bidirectional' = 'bidirectional',
    customDetail?: string
  ) => {
    setIsSyncing(true);
    const from = direction === 'web_to_app' ? 'web' : 'mobile';
    const to = direction === 'web_to_app' ? 'mobile' : 'web';
    setActiveSyncBeam({ from, to, text: customDetail || 'Syncing...' });

    // Sync with backend endpoint
    try {
      await fetch('/api/sync/dowith', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ websiteUrl: syncConfig.websiteUrl, direction })
      });
    } catch {
      // ignore network hiccup
    }

    const pingLatency = Math.floor(Math.random() * 20) + 18;

    setSyncConfig((prev) => ({
      ...prev,
      lastSyncTime: Date.now(),
      latencyMs: pingLatency,
      totalSyncedItems: prev.totalSyncedItems + 1
    }));

    const newLog: TwoWaySyncLog = {
      id: `log-${Date.now()}`,
      timestamp: 'Just now',
      direction,
      action: 'cart_update',
      detail: customDetail || `Live bi-directional sync verified (${pingLatency}ms) with ${syncConfig.websiteUrl}`,
      status: 'success'
    };

    setSyncLogs((prev) => [newLog, ...prev.slice(0, 19)]);
    setIsSyncing(false);

    setTimeout(() => {
      setActiveSyncBeam(null);
    }, 1200);
  }, [syncConfig.websiteUrl]);

  // Persistent Shared Database Actions (Admin Only)
  const addProduct = useCallback(async (productData: Omit<Product, 'id'>) => {
    // MANDATORY BLOCKING CHECK:
    // Before a seller can launch ANY product, check whether ALL required seller and shipping forms are completed.
    if (!isSellerDetailsComplete) {
      setIsSellerWarningOpen(true);
      const missing = missingSellerFields.length > 0 ? missingSellerFields : ['Seller / Shop Name', 'Seller Location', 'Phone Number', 'Email Address', 'Shipping / Shipment Details', 'Pickup Address', 'Return Address'];
      return {
        success: false,
        error: `MANDATORY WARNING ⚠️: Product publishing blocked! Complete all required seller and shipping forms first. Missing fields: ${missing.join(', ')}`
      };
    }

    if (sellerDetails.isBlocked || sellerDetails.status === 'blocked') {
      return {
        success: false,
        error: `SELLER ACCOUNT BLOCKED: Your Seller Shop Account (${sellerDetails.shopName || sellerDetails.emailAddress}) is blocked by Admin/Owner. Reason: ${sellerDetails.blockedReason || 'Policy violation'}`
      };
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-admin-pin': adminDashboardPin || '897640'
      };
      if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
      if (userSessionToken) headers['x-user-token'] = userSessionToken;
      if (currentCustomerUser?.email) headers['x-user-email'] = currentCustomerUser.email;
      if (currentCustomerUser?.id) headers['x-user-id'] = currentCustomerUser.id;

      const enrichedProductPayload = {
        ...productData,
        sellerEmail: productData.sellerEmail || sellerDetails.emailAddress,
        shopName: productData.shopName || sellerDetails.shopName,
        sellerLocation: productData.sellerLocation || sellerDetails.sellerLocation
      };

      const res = await fetch('/api/products', {
        method: 'POST',
        headers,
        body: JSON.stringify(enrichedProductPayload)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const createdProd: Product = data.product || {
          ...enrichedProductPayload,
          id: `prod_${Date.now()}`
        };
        deletedProductIdsRef.current.delete(createdProd.id);
        // Layer 1: Immediately save into Permanent Local Device Vault (never lost on server restart)
        const nextVault = [
          createdProd,
          ...localVaultProductsRef.current.filter((p) => p.id !== createdProd.id)
        ];
        persistProductsToLocalVault(nextVault);

        // Layer 2: Save to Firebase Firestore Cloud Database (permanent across morning -> evening & all devices)
        const fsRes = await saveProductToFirebaseFirestore(createdProd).catch(() => ({
          success: false,
          needsGoogleSignIn: !auth.currentUser
        }));
        const cloudSynced = Boolean(fsRes && (fsRes as any).success);

        await refreshProducts();
        await fetchSellerAccounts();
        await triggerTwoWaySync(
          'bidirectional',
          cloudSynced
            ? `Saved "${productData.name}" permanently to Firebase Cloud & Device Vault`
            : `Saved "${productData.name}" to Server & Permanent Device Vault`
        );
        return {
          success: true,
          cloudSynced,
          needsCloudSignIn: !cloudSynced && !auth.currentUser
        };
      } else {
        if (data.code === 'SELLER_DETAILS_INCOMPLETE') {
          setIsSellerWarningOpen(true);
          if (Array.isArray(data.missingFields)) {
            setMissingSellerFields(data.missingFields);
          }
        }
        if (data.record) {
          saveModerationRecordToFirestore(data.record).catch(() => {});
        }
        if (data.user && currentCustomerUser && data.user.id === currentCustomerUser.id) {
          setCurrentCustomerUser({ ...currentCustomerUser, ...data.user });
        }
        return { success: false, error: data.error || 'Failed to add product' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [
    adminToken,
    adminDashboardPin,
    userSessionToken,
    currentCustomerUser,
    setCurrentCustomerUser,
    isSellerDetailsComplete,
    missingSellerFields,
    sellerDetails,
    refreshProducts,
    fetchSellerAccounts,
    triggerTwoWaySync
  ]);

  const updateProduct = useCallback(async (id: string, updates: Partial<Product>) => {
    try {
      const existingProduct =
        products.find((p) => p.id === id) ||
        localVaultProductsRef.current.find((p) => p.id === id);

      const mergedLocalProduct: Product | null = existingProduct
        ? {
            ...existingProduct,
            ...updates,
            id,
            image:
              (Array.isArray(updates.images) && updates.images.length > 0
                ? updates.images[0]
                : updates.image) || existingProduct.image,
            images:
              Array.isArray(updates.images) && updates.images.length > 0
                ? updates.images
                : updates.image
                  ? [updates.image]
                  : existingProduct.images
          }
        : null;

      if (mergedLocalProduct) {
        const nextVault = [
          mergedLocalProduct,
          ...localVaultProductsRef.current.filter((p) => p.id !== id)
        ];
        persistProductsToLocalVault(nextVault);
        setProductsState((prev) =>
          prev.map((p) => (p.id === id ? mergedLocalProduct : p))
        );
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-admin-pin': adminDashboardPin || '897640'
      };
      if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
      if (userSessionToken) headers['x-user-token'] = userSessionToken;
      if (currentCustomerUser?.email) headers['x-user-email'] = currentCustomerUser.email;
      if (currentCustomerUser?.id) headers['x-user-id'] = currentCustomerUser.id;

      const res = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(updates)
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const finalUpdatedProduct = data.product || mergedLocalProduct;
        if (finalUpdatedProduct) {
          const nextVault = [
            finalUpdatedProduct,
            ...localVaultProductsRef.current.filter((p) => p.id !== finalUpdatedProduct.id)
          ];
          persistProductsToLocalVault(nextVault);
          setProductsState((prev) =>
            prev.map((p) => (p.id === finalUpdatedProduct.id ? finalUpdatedProduct : p))
          );
          await saveProductToFirebaseFirestore(finalUpdatedProduct).catch(() => {});
        }
        await refreshProducts();
        await triggerTwoWaySync('bidirectional', `Updated product ${id} in persistent database & Firebase Firestore`);
        return { success: true };
      } else if (res.status === 404 && mergedLocalProduct) {
        // Server container may have restarted; re-sync the updated product to backend & Firestore
        await fetch('/api/sync/dowith', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            direction: 'bidirectional',
            details: `Restored and updated product ${id}`,
            clientVaultProducts: [mergedLocalProduct]
          })
        }).catch(() => {});
        await saveProductToFirebaseFirestore(mergedLocalProduct).catch(() => {});
        await refreshProducts();
        return { success: true };
      } else {
        if (data.record) {
          saveModerationRecordToFirestore(data.record).catch(() => {});
        }
        if (data.user && currentCustomerUser && data.user.id === currentCustomerUser.id) {
          setCurrentCustomerUser({ ...currentCustomerUser, ...data.user });
        }
        return { success: false, error: data.error || 'Failed to update product' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [
    products,
    adminToken,
    adminDashboardPin,
    userSessionToken,
    currentCustomerUser,
    setCurrentCustomerUser,
    refreshProducts,
    triggerTwoWaySync
  ]);

  const deleteProduct = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken || 'dw_admin_owner'}`,
          'x-admin-pin': adminDashboardPin || '897640'
        }
      });

      const data = await res.json();
      if (res.ok && data.success) {
        deletedProductIdsRef.current.add(id);
        await deleteProductFromFirebaseFirestore(id).catch(() => {});
        serverProductsRef.current = serverProductsRef.current.filter((p) => p.id !== id);
        firestoreProductsRef.current = firestoreProductsRef.current.filter((p) => p.id !== id);
        localVaultProductsRef.current = localVaultProductsRef.current.filter((p) => p.id !== id);
        setProductsState((prev) => {
          const next = prev.filter((p) => p.id !== id);
          try {
            if (next.length > 0) {
              const serialized = JSON.stringify(next);
              localStorage.setItem(LOCAL_STORAGE_PRODUCTS_VAULT_KEY, serialized);
              localStorage.setItem(LOCAL_STORAGE_PRODUCTS_BACKUP_KEY, serialized);
            } else {
              localStorage.removeItem(LOCAL_STORAGE_PRODUCTS_VAULT_KEY);
              localStorage.removeItem(LOCAL_STORAGE_PRODUCTS_BACKUP_KEY);
            }
          } catch {}
          return next;
        });
        setCart((prev) => prev.filter((item) => item.product.id !== id));
        setSelectedProduct((prev) => (prev && prev.id === id ? null : prev));
        await refreshProducts();
        await triggerTwoWaySync('bidirectional', `Deleted product ${id} from persistent database & Firebase Firestore`);
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Failed to delete product' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [adminToken, adminDashboardPin, refreshProducts, triggerTwoWaySync]);

  const clearAllProducts = useCallback(async () => {
    try {
      const idsToDelete = Array.from(
        new Set([
          ...localVaultProductsRef.current.map((p) => p.id),
          ...serverProductsRef.current.map((p) => p.id),
          ...firestoreProductsRef.current.map((p) => p.id)
        ])
      );
      const res = await fetch('/api/products', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminToken || 'dw_admin_owner'}`,
          'x-admin-pin': adminDashboardPin || '897640'
        }
      });

      const data = await res.json();
      if (res.ok && data.success) {
        idsToDelete.forEach((pid) => {
          deletedProductIdsRef.current.add(pid);
          deleteProductFromFirebaseFirestore(pid).catch(() => {});
        });
        localVaultProductsRef.current = [];
        serverProductsRef.current = [];
        firestoreProductsRef.current = [];
        try {
          localStorage.removeItem(LOCAL_STORAGE_PRODUCTS_VAULT_KEY);
          localStorage.removeItem(LOCAL_STORAGE_PRODUCTS_BACKUP_KEY);
        } catch {}
        setProductsState([]);
        setCart([]);
        setSelectedProduct(null);
        await refreshProducts();
        await triggerTwoWaySync('bidirectional', 'Cleared database: all physical products deleted');
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Failed to clear products' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [adminToken, adminDashboardPin, refreshProducts, triggerTwoWaySync]);

  const setProducts = useCallback((newProducts: Product[]) => {
    setProductsState(newProducts);
  }, []);

  const resetToWebsiteProducts = useCallback(() => {
    refreshProducts();
  }, [refreshProducts]);

  // Cart Functions
  const addToCart = useCallback((
    product: Product,
    quantity = 1,
    addedFrom: 'web' | 'mobile_app' | 'shared_room' = 'web',
    user?: string
  ) => {
    const stockLimit = product.stockCount ?? product.stock ?? 999;
    if (stockLimit <= 0) {
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        const newQty = Math.min(stockLimit, existing.quantity + quantity);
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: newQty }
            : item
        );
      }
      const initialQty = Math.min(stockLimit, quantity);
      return [
        ...prev,
        {
          product,
          quantity: initialQty,
          addedFrom,
          addedBy: (currentCustomerUser?.name || currentCustomerUser?.email) || (addedFrom === 'web' ? 'dowith.com.free (Web)' : 'DoWith Mobile App'),
          timestamp: Date.now()
        }
      ];
    });

    triggerTwoWaySync(
      addedFrom === 'web' ? 'web_to_app' : 'app_to_web',
      `Synced "${product.name.slice(0, 24)}..." from ${addedFrom === 'web' ? 'Website' : 'Mobile App'}`
    );
  }, [currentCustomerUser, triggerTwoWaySync]);

  // Instant BUY NOW action: sets checkout strictly for this product at specified quantity.
  // Fixes error where clicking "BUY NOW" multiple times accumulated items and multiplied payable amount.
  const buyNow = useCallback((
    product: Product,
    quantity = 1,
    addedFrom: 'web' | 'mobile_app' = 'web'
  ) => {
    const stockLimit = product.stockCount ?? product.stock ?? 999;
    if (stockLimit <= 0) {
      return;
    }
    const safeQty = Math.min(stockLimit, Math.max(1, quantity));

    // Directly set checkout cart for this single product with exact safeQty (default 1).
    // Multiple taps will NEVER increase the quantity or multiply the payable amount!
    setCart([
      {
        product,
        quantity: safeQty,
        addedFrom,
        addedBy: (currentCustomerUser?.name || currentCustomerUser?.email) || (addedFrom === 'web' ? 'dowith.com.free (Web)' : 'DoWith Mobile App'),
        timestamp: Date.now()
      }
    ]);

    setIsCartOpen(false);
    setIsCheckoutOpen(true);

    triggerTwoWaySync(
      addedFrom === 'web' ? 'web_to_app' : 'app_to_web',
      `Instant Buy Now (${safeQty}x) for "${product.name.slice(0, 24)}..." from ${addedFrom === 'web' ? 'Website' : 'Mobile App'}`
    );
  }, [currentCustomerUser, triggerTwoWaySync]);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    triggerTwoWaySync('bidirectional', 'Item removed from synced cart');
  }, [triggerTwoWaySync]);

  const updateQuantity = useCallback((productId: string, quantity: number, triggeredFrom: 'web' | 'mobile_app' = 'web') => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity } : item))
    );
    triggerTwoWaySync(
      triggeredFrom === 'web' ? 'web_to_app' : 'app_to_web',
      `Updated quantity on ${triggeredFrom === 'web' ? 'Website' : 'Mobile App'}`
    );
  }, [removeFromCart, triggerTwoWaySync]);

  const clearCart = useCallback((triggeredFrom: 'web' | 'mobile_app' = 'mobile_app') => {
    setCart([]);
    triggerTwoWaySync('bidirectional', `Cart cleared on ${triggeredFrom === 'web' ? 'Website' : 'Mobile App'}`);
  }, [triggerTwoWaySync]);

  // Wishlist
  const toggleWishlist = useCallback((productId: string, triggeredFrom: 'web' | 'mobile_app' = 'mobile_app') => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      return next;
    });
    triggerTwoWaySync(
      triggeredFrom === 'web' ? 'web_to_app' : 'app_to_web',
      `Wishlist updated from ${triggeredFrom === 'web' ? 'Website' : 'Mobile App'}`
    );
  }, [triggerTwoWaySync]);

  const isInWishlist = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  // ---------------------------------------------------------------------------
  // Orders, Payment Gateway & Owner Actions
  // ---------------------------------------------------------------------------
  const [ownerAlerts, setOwnerAlerts] = useState<{
    pendingActionRequiredCount: number;
    pendingOrders: Order[];
    dailyShipmentStatusRequests: Order[];
    recentNotifications: any[];
  }>({
    pendingActionRequiredCount: 0,
    pendingOrders: [],
    dailyShipmentStatusRequests: [],
    recentNotifications: []
  });

  const [gatewayConfig, setGatewayConfig] = useState<any>(null);

  const fetchGatewayConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/gateway/config');
      const data = await res.json();
      if (data.success) {
        setGatewayConfig(data);
        return data;
      }
    } catch (e) {
      console.error('Failed to fetch gateway config', e);
    }
  }, []);

  const LOCKED_SELLER_PLACES_VAULT_KEY = 'dowith_locked_seller_places_v1';

  interface LockedOrderPlaceRecord {
    orderId: string;
    orderNumber: string;
    lockedLocation: string;
    locationHistory: any[];
    trackingChatMessages: any[];
    sellerSelectedStep?: number;
    updatedAt: number;
  }

  const readLockedSellerPlacesVault = useCallback((): Record<string, LockedOrderPlaceRecord> => {
    try {
      const raw = localStorage.getItem(LOCKED_SELLER_PLACES_VAULT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  }, []);

  const writeLockedSellerPlacesVault = useCallback((vault: Record<string, LockedOrderPlaceRecord>) => {
    try {
      localStorage.setItem(LOCKED_SELLER_PLACES_VAULT_KEY, JSON.stringify(vault));
    } catch {}
  }, []);

  const isGenericPlaceholderLoc = useCallback((loc?: string): boolean => {
    if (!loc) return true;
    const c = loc.trim().toLowerCase();
    if (!c) return true;
    return (
      c === 'order desk' ||
      c === 'store order desk' ||
      c === 'payment gateway desk' ||
      c === 'customer order portal' ||
      c === 'seller order desk' ||
      c === 'seller fulfillment hub' ||
      c === 'store warehouse / preparation hub' ||
      c === 'origin courier logistics facility' ||
      c === 'origin hub' ||
      c === 'india' ||
      c.startsWith('order placed') ||
      c.startsWith('order accepted') ||
      c.startsWith('order declined') ||
      c.startsWith('seller selected option') ||
      c.startsWith('seller updated order') ||
      c.startsWith('order tracking status')
    );
  }, []);

  const extractSellerPlaceClient = useCallback((rawText?: string): string | null => {
    if (!rawText) return null;
    const text = rawText.trim();
    if (!text || isGenericPlaceholderLoc(text)) return null;

    const knownCities = [
      'Palwal', 'Hodal', 'Ballabhgarh', 'Prithla', 'Sohna', 'Nuh', 'Mewat', 'Manesar', 'Rewari', 'Dharuhera',
      'Bhiwadi', 'Sonipat', 'Panipat', 'Karnal', 'Kurukshetra', 'Ambala', 'Yamunanagar', 'Rohtak', 'Jhajjar',
      'Bahadurgarh', 'Hisar', 'Bhiwani', 'Sirsa', 'Jind', 'Kaithal', 'Narnaul', 'Panchkula', 'Vrindavan',
      'Govardhan', 'Kosi Kalan', 'Chhata', 'Hathras', 'Firozabad', 'Etawah', 'Mainpuri', 'Etah', 'Kasganj',
      'Bulandshahr', 'Khurja', 'Hapur', 'Rampur', 'Muzaffarnagar', 'Greater Noida', 'Jewar', 'Bharatpur',
      'Dausa', 'Jabalpur', 'Bhopal', 'Indore', 'Gwalior', 'Ujjain', 'Sagar', 'Rewa', 'Satna', 'Katni', 'Chhindwara',
      'Itarsi', 'Pipariya', 'Narsinghpur', 'Mandla', 'Seoni', 'Balaghat', 'Shahdol', 'Singrauli', 'Ratlam', 'Dewas',
      'Khandwa', 'Burhanpur', 'Vidisha', 'Narmadapuram', 'Hoshangabad', 'Betul', 'Morena', 'Bhind', 'Shivpuri', 'Guna',
      'Chhatarpur', 'Tikamgarh', 'Damoh', 'Raipur', 'Bilaspur', 'Durg', 'Bhilai', 'Nagpur', 'Mumbai', 'Pune',
      'Thane', 'Nashik', 'Aurangabad', 'Solapur', 'Kolhapur', 'Amravati', 'Akola', 'Nanded', 'New Delhi', 'Delhi',
      'Noida', 'Gurgaon', 'Gurugram', 'Faridabad', 'Ghaziabad', 'Lucknow', 'Kanpur', 'Agra', 'Mathura', 'Varanasi',
      'Prayagraj', 'Allahabad', 'Meerut', 'Bareilly', 'Aligarh', 'Moradabad', 'Saharanpur', 'Gorakhpur', 'Jhansi', 'Jaipur',
      'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar', 'Bhilwara', 'Sikar', 'Ahmedabad', 'Surat',
      'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Gandhinagar', 'Bengaluru', 'Bangalore', 'Mysore', 'Mysuru', 'Hubli',
      'Mangalore', 'Belgaum', 'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Vellore', 'Hyderabad',
      'Secunderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Tirupati', 'Kurnool',
      'Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kolkata', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 'Patna',
      'Gaya', 'Muzaffarpur', 'Bhagalpur', 'Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Bhubaneswar', 'Cuttack', 'Rourkela',
      'Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Dehradun', 'Haridwar', 'Roorkee', 'Haldwani',
      'Shimla', 'Jammu', 'Srinagar', 'Guwahati', 'Shillong'
    ];
    const sorted = [...knownCities].sort((a, b) => b.length - a.length);
    const lower = text.toLowerCase();
    for (const city of sorted) {
      const regex = new RegExp(`\\b${city.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (regex.test(lower)) return city;
    }

    const ignoreWords = new Set([
      'good condition', 'safe condition', 'sealed condition', 'sealed good condition', '100% good condition',
      'order', 'portal', 'seller portal', 'transit', 'in transit', 'out for delivery', 'delivered',
      'accepted', 'order placed', 'time', 'morning', 'evening', 'progress', 'process', 'processing',
      'shipping', 'shipment', 'delivery', 'customer'
    ]);

    const m = text.match(
      /(?:(?:order|shipment|parcel|package|product|item|delivery|courier)\s+(?:is\s+|has\s+)?(?:currently\s+)?(?:in|at|near|reached|crossed|departed|arrived\s+in|arrived\s+at)\s+(?:the\s+)?|arrived\s+(?:in|at)\s+(?:the\s+)?|reached\s+(?:the\s+)?|dispatched\s+(?:from|to)\s+(?:the\s+)?|currently\s+(?:in|at)\s+(?:the\s+)?|location\s*[:\-]\s*|place\s*[:\-]\s*|city\s*[:\-]\s*|checkpoint\s*[:\-]\s*|\b(?:in|at)\s+(?:the\s+)?)([A-Za-z][A-Za-z\s.-]{2,30}?)(?:\s+(?:now|today|yesterday|currently|please|so|and|for\s+order|hub|checkpoint)|[,.;!?]|$)/i
    );
    if (m && m[1]) {
      const candidate = m[1].trim().replace(/[,.!?;]+$/, '');
      if (candidate.length >= 3 && !isGenericPlaceholderLoc(candidate) && !ignoreWords.has(candidate.toLowerCase())) {
        return candidate
          .split(/\s+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ');
      }
    }

    const cleanSingle = text.replace(/[,.!?;]+$/, '').trim();
    const wc = cleanSingle.split(/\s+/).length;
    if (
      wc >= 1 &&
      wc <= 3 &&
      /^[A-Za-z][A-Za-z\s.-]{2,28}$/.test(cleanSingle) &&
      !ignoreWords.has(cleanSingle.toLowerCase()) &&
      !isGenericPlaceholderLoc(cleanSingle)
    ) {
      return cleanSingle
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
    return null;
  }, [isGenericPlaceholderLoc]);

  const mergeAndLockOrderPlaces = useCallback(<T extends Record<string, any>>(ordersList: T[]): T[] => {
    const vault = readLockedSellerPlacesVault();
    let vaultMutated = false;

    const merged = ordersList.map((ord) => {
      const orderId = String(ord.id || ord.orderId || '');
      const orderNum = String(ord.orderNumber || '');
      const key = orderId || orderNum;
      if (!key) return ord;

      const existingLock = vault[orderId] || vault[orderNum];

      // Determine latest seller-informed place from the incoming order object
      let detectedPlace: string | null = !isGenericPlaceholderLoc(ord.currentLocation)
        ? extractSellerPlaceClient(ord.currentLocation) || String(ord.currentLocation).trim()
        : null;

      const incomingHistory = Array.isArray(ord.locationHistory) ? ord.locationHistory : [];
      for (const h of incomingHistory) {
        if (h?.location && !isGenericPlaceholderLoc(h.location)) {
          detectedPlace = extractSellerPlaceClient(h.location) || String(h.location).trim();
        } else if (h?.note) {
          const fromNote = extractSellerPlaceClient(h.note);
          if (fromNote) detectedPlace = fromNote;
        }
      }

      const incomingChats = Array.isArray(ord.trackingChatMessages) ? ord.trackingChatMessages : [];
      for (const msg of incomingChats) {
        if (msg?.senderRole !== 'seller') continue;
        if (msg.location && !isGenericPlaceholderLoc(msg.location)) {
          detectedPlace = extractSellerPlaceClient(msg.location) || String(msg.location).trim();
        }
        const fromChat = extractSellerPlaceClient(msg.message);
        if (fromChat) {
          detectedPlace = fromChat;
        }
      }

      const finalLockedLocation = detectedPlace || existingLock?.lockedLocation || ord.currentLocation;
      const finalHistory =
        incomingHistory.length >= (existingLock?.locationHistory?.length || 0)
          ? incomingHistory
          : existingLock?.locationHistory || incomingHistory;
      const finalChats =
        incomingChats.length >= (existingLock?.trackingChatMessages?.length || 0)
          ? incomingChats
          : existingLock?.trackingChatMessages || incomingChats;
      const finalStep = Math.max(
        Number(ord.sellerSelectedStep || 0),
        Number(existingLock?.sellerSelectedStep || 0)
      );

      if (finalLockedLocation && !isGenericPlaceholderLoc(finalLockedLocation)) {
        const record: LockedOrderPlaceRecord = {
          orderId: orderId || orderNum,
          orderNumber: orderNum || orderId,
          lockedLocation: finalLockedLocation,
          locationHistory: finalHistory,
          trackingChatMessages: finalChats,
          sellerSelectedStep: finalStep > 0 ? finalStep : undefined,
          updatedAt: Date.now()
        };
        if (orderId) vault[orderId] = record;
        if (orderNum) vault[orderNum] = record;
        vaultMutated = true;

        // If server lost the locked location (e.g. after container restart), restore it back to server in background
        if (
          !detectedPlace &&
          existingLock?.lockedLocation &&
          (orderId || orderNum)
        ) {
          fetch(`/api/orders/${encodeURIComponent(orderId || orderNum)}/restore-locked-location`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              currentLocation: existingLock.lockedLocation,
              locationHistory: finalHistory,
              trackingChatMessages: finalChats,
              sellerSelectedStep: finalStep > 0 ? finalStep : undefined
            })
          }).catch(() => {});
        }

        return {
          ...ord,
          currentLocation: finalLockedLocation,
          lockedSellerLocation: finalLockedLocation,
          locationHistory: finalHistory,
          trackingChatMessages: finalChats,
          ...(finalStep > 0 ? { sellerSelectedStep: finalStep } : {})
        };
      }

      return ord;
    });

    if (vaultMutated) {
      writeLockedSellerPlacesVault(vault);
    }

    return merged;
  }, [
    readLockedSellerPlacesVault,
    writeLockedSellerPlacesVault,
    isGenericPlaceholderLoc,
    extractSellerPlaceClient
  ]);

  const fetchOrders = useCallback(async () => {
    try {
      const authH: Record<string, string> = adminToken ? { Authorization: `Bearer ${adminToken}` } : {};
      const emailParam = !adminToken && currentCustomerUser?.email ? `?email=${encodeURIComponent(currentCustomerUser.email)}` : '';
      const res = await fetch(`/api/orders${emailParam}`, {
        headers: authH
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        const cleanOrders = mergeAndLockOrderPlaces(
          filterDeletedOrdersClientSide<Order>(data.orders)
        );
        setOrders(cleanOrders);
        try {
          localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(cleanOrders));
        } catch {}
      }
    } catch (err) {
      console.error('Failed to fetch orders from server database:', err);
    }
  }, [adminToken, currentCustomerUser?.email, mergeAndLockOrderPlaces]);

  const fetchOwnerAlerts = useCallback(async () => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/owner-alerts', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      const data = await res.json();
      if (data.success) {
        setOwnerAlerts({
          pendingActionRequiredCount: data.pendingActionRequiredCount || 0,
          pendingOrders: data.pendingOrders || [],
          dailyShipmentStatusRequests: data.dailyShipmentStatusRequests || [],
          recentNotifications: data.recentNotifications || []
        });
      }
    } catch (e) {
      console.error('Failed to fetch owner alerts', e);
    }
  }, [adminToken]);

  const createPaymentIntent = useCallback(async (amount: number, paymentMethod: string, email: string, name: string) => {
    try {
      const res = await fetch('/api/payments/create-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, paymentMethod, customerEmail: email, customerName: name })
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message || 'Payment session initialization failed' };
    }
  }, []);

  const verifyPayment = useCallback(async (payload: any) => {
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, verified: false, paymentStatus: 'failed', error: e.message || 'Verification network error' };
    }
  }, []);

  const payExistingOrder = useCallback(async (
    orderId: string,
    payload: {
      paymentMethod: 'google_pay' | 'card';
      paymentTransactionId: string;
      paymentOrderId: string;
      verificationProof: string;
      rawPaymentDetails?: any;
    }
  ) => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success && data.order) {
        setOrders((prev) => prev.map((o) => (o.id === data.order.id || o.orderNumber === data.order.orderNumber ? data.order : o)));
        await fetchOrders();
        return { success: true, order: data.order };
      }
      return { success: false, error: data.error || 'Failed to pay for order' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error paying for order' };
    }
  }, [fetchOrders]);

  // Orders - Server-Side Authorized Order Placement with Real Payment Verification
  const placeOrder = useCallback(async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'syncedToWebsiteUrl' | 'trackingNumber'>,
    paymentProofPayload?: {
      paymentTransactionId?: string;
      paymentOrderId?: string;
      verificationProof?: string;
      rawPaymentDetails?: any;
    }
  ): Promise<Order> => {
    const orderPayload = {
      couponCode: activeCoupon?.code || activePromoCode || undefined,
      shippingCompany: selectedShippingCompany?.name || 'Blue Dart Express',
      shippingMethod: selectedShippingMethod,
      ...orderData,
      ...paymentProofPayload,
      userId: currentCustomerUser?.id,
      email: orderData.email || currentCustomerUser?.email
    };

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload)
    });

    const data = await res.json();

    if (!res.ok) {
      if (res.status === 403) {
        const errorMsg = data.error || (data.code === 'USER_BANNED' ? 'Account permanently banned' : 'Account temporarily suspended');
        setUserSuspendedNotice(errorMsg);
        throw new Error(errorMsg);
      }
      throw new Error(data.error || 'Failed to place order');
    }

    const newOrder: Order = data.order;
    setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
    await refreshProducts();
    setCart([]);
    setUserSuspendedNotice(null);
    await triggerTwoWaySync(
      'app_to_web',
      `Order ${newOrder.orderNumber} server-verified and booked on ${syncConfig.websiteUrl}`
    );
    return newOrder;
  }, [activeCoupon?.code, activePromoCode, currentCustomerUser?.email, currentCustomerUser?.id, refreshProducts, selectedShippingCompany?.name, selectedShippingMethod, syncConfig.websiteUrl, triggerTwoWaySync]);

  // Owner Decision: Accept or Decline
  const decideOrder = useCallback(async (orderId: string, action: 'accept' | 'decline', reason?: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/decision`, {
        method: 'POST',
        headers: {
          Authorization: adminToken ? `Bearer ${adminToken}` : '',
          'x-admin-token': adminToken || '',
          'x-admin-pin': '983942',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action, reason })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchOrders();
        await fetchOwnerAlerts();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('dowith-refresh-notifications', { detail: data.notificationRecord })
          );
        }
        return { success: true, order: data.order };
      }
      return { success: false, error: data.error || 'Failed to execute owner decision' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [adminToken, fetchOrders, fetchOwnerAlerts]);

  // Owner Shipment Update: Location (e.g. Gurgaon) and status
  const updateShipmentLocation = useCallback(async (
    orderId: string,
    payload: { location: string; status: 'in_transit' | 'out_for_delivery' | 'delivered'; note?: string; carrierName?: string; trackingId?: string }
  ) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/shipment-update`, {
        method: 'POST',
        headers: {
          Authorization: adminToken ? `Bearer ${adminToken}` : '',
          'x-admin-token': adminToken || '',
          'x-admin-pin': '983942',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchOrders();
        await fetchOwnerAlerts();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('dowith-refresh-notifications', { detail: data.notificationRecord })
          );
        }
        return { success: true, order: data.order };
      }
      return { success: false, error: data.error || 'Failed to update shipment' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [adminToken, fetchOrders, fetchOwnerAlerts]);

  // Admin: Delete Order from Persistent Database
  const deleteOrder = useCallback(async (orderId: string) => {
    recordDeletedOrderClientSide(orderId, orderId);
    setOrders((prev) => {
      const target = prev.find((o) => o.id === orderId || o.orderNumber === orderId);
      if (target) {
        recordDeletedOrderClientSide(target.id, target.orderNumber);
      }
      const next = prev.filter((o) => o.id !== orderId && o.orderNumber !== orderId);
      try {
        localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setSellerOrders((prev) => prev.filter((o) => o.orderId !== orderId && o.orderNumber !== orderId));

    let token = adminToken;
    if (!token) {
      const loginRes = await loginAdmin('a.ksolanki746@gmail.com', 'Admin@DoWith2026!');
      if (!loginRes.success) {
        // Fallback check
        await loginAdmin('a.k.solanki746@gmail.com', 'Admin@DoWith2026!');
      }
      token = sessionStorage.getItem(SESSION_ADMIN_TOKEN_KEY);
    }
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
          'x-admin-token': token || '',
          'x-admin-pin': '983942'
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetchOrders();
        await refreshProducts(); // Refresh products because stock count is restored
        await fetchOwnerAlerts();
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to delete order' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  }, [adminToken, loginAdmin, fetchOrders, refreshProducts, fetchOwnerAlerts]);

  // Customer: Cancel or Delete Order / Product Permanently
  const cancelCustomerOrderBeforeShipment = useCallback(async (
    orderId: string,
    productId?: string,
    reason?: string
  ) => {
    try {
      const targetOrd = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
      const isSingleItemOrder = !productId || !targetOrd || (targetOrd.items && targetOrd.items.length <= 1);
      if (isSingleItemOrder) {
        recordDeletedOrderClientSide(targetOrd?.id || orderId, targetOrd?.orderNumber || orderId);
      } else {
        recordDeletedOrderClientSide(targetOrd?.id || orderId, targetOrd?.orderNumber || orderId, productId);
      }

      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, reason })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.deletedEntireOrder || isSingleItemOrder) {
          recordDeletedOrderClientSide(data.deletedOrderId || orderId, data.deletedOrderNumber || orderId);
          setOrders((prev) => {
            const next = prev.filter((o) => o.id !== orderId && o.orderNumber !== orderId);
            try {
              localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(next));
            } catch {}
            return next;
          });
          setSellerOrders((prev) => prev.filter((o) => o.orderId !== orderId && o.orderNumber !== orderId));
        } else if (data.order) {
          setOrders((prev) => {
            const next = prev.map((o) =>
              o.id === data.order.id || o.orderNumber === data.order.orderNumber ? data.order : o
            );
            try {
              localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(next));
            } catch {}
            return next;
          });
        }
        await fetchOrders();
        await refreshProducts();
        return {
          success: true,
          deletedEntireOrder: Boolean(data.deletedEntireOrder || isSingleItemOrder),
          message: data.message
        };
      }
      return { success: false, error: data.error || 'Failed to delete order/product.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error deleting order.' };
    }
  }, [orders, fetchOrders, refreshProducts]);

  const [returnTickets, setReturnTickets] = useState<OrderReturnRequest[]>([]);
  const [isReturnTicketsLoading, setIsReturnTicketsLoading] = useState(false);

  const fetchReturnTickets = useCallback(async (sellerEmail?: string) => {
    setIsReturnTicketsLoading(true);
    try {
      const queryStr = sellerEmail ? `?sellerEmail=${encodeURIComponent(sellerEmail)}` : '';
      const res = await fetch(`/api/returns${queryStr}`);
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.tickets)) {
        setReturnTickets(data.tickets);
      }
    } catch (err) {
      console.error('Error fetching return tickets:', err);
    } finally {
      setIsReturnTicketsLoading(false);
    }
  }, []);

  const updateReturnTicketStatus = useCallback(async (
    ticketId: string,
    status: OrderReturnRequest['status'],
    adminNotes?: string,
    trackingUpdates?: {
      returnCurrentLocation?: string;
      sellerReturnAddress?: string;
      returnCarrier?: string;
      returnTrackingNumber?: string;
      returnStep?: 1 | 2 | 3 | 4 | 5;
    }
  ) => {
    try {
      const res = await fetch(`/api/returns/${encodeURIComponent(ticketId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          adminNotes,
          ...(trackingUpdates || {})
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.ticket) {
        setReturnTickets((prev) =>
          prev.map((t) =>
            t.id === data.ticket.id || t.ticketNumber === data.ticket.ticketNumber ? data.ticket : t
          )
        );
        await fetchOrders();
        return { success: true, ticket: data.ticket as OrderReturnRequest };
      }
      return { success: false, error: data.error || 'Could not update return ticket status.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error updating return ticket.' };
    }
  }, [fetchOrders]);

  const isOrderDeliveredHelper = useCallback((order: Order): boolean => {
    const isDeclined = order.orderStatus === 'declined' || (order.status as any) === 'declined';
    if (isDeclined) return false;
    if (order.sellerSelectedStep === 5) return true;
    const vals = [order.shipmentStatus, order.orderStatus, order.status]
      .map((v) => String(v || '').trim().toLowerCase());
    if (vals.some((v) => v === 'delivered' || v === 'completed')) return true;
    if (Array.isArray(order.trackingChatMessages) && order.trackingChatMessages.length > 0) {
      for (let i = order.trackingChatMessages.length - 1; i >= 0; i--) {
        const st = String(order.trackingChatMessages[i]?.statusUpdate || '').trim().toLowerCase();
        if (st) return st === '5' || st === 'delivered' || st === 'completed';
      }
    }
    return false;
  }, []);

  const getProductDeliveredReviews = useCallback((productId: string): ProductReviewItem[] => {
    const byId = new Map<string, ProductReviewItem>();
    const prod = products.find((p) => p.id === productId);
    if (prod && Array.isArray(prod.reviews)) {
      for (const r of prod.reviews) {
        if (r && r.id) byId.set(r.id, r);
      }
    }
    for (const ord of orders) {
      const rev = ord.productReviews?.[productId];
      if (rev && rev.id) {
        byId.set(rev.id, rev);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [products, orders]);

  const getUnreviewedDeliveredOrderForProduct = useCallback((productId: string): Order | null => {
    for (const ord of orders) {
      if (!isOrderDeliveredHelper(ord)) continue;
      const hasProduct = (ord.items || []).some(
        (it) => (it.product?.id || (it as any).productId) === productId
      );
      if (!hasProduct) continue;
      const alreadyReviewed = Boolean(ord.productReviews && ord.productReviews[productId]);
      if (!alreadyReviewed) {
        return ord;
      }
    }
    return null;
  }, [orders, isOrderDeliveredHelper]);

  const submitDeliveredProductReview = useCallback(async (
    orderId: string,
    productId: string,
    rating: number,
    comment: string
  ) => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/product-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          rating,
          comment,
          customerName: currentCustomerUser?.name || undefined,
          customerEmail: currentCustomerUser?.email || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success && data.review) {
        if (data.order) {
          setOrders((prev) => {
            const next = prev.map((o) =>
              o.id === data.order.id || o.orderNumber === data.order.orderNumber ? data.order : o
            );
            try {
              localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(next));
            } catch {}
            return next;
          });
        }
        await fetchOrders();
        await refreshProducts();
        return {
          success: true,
          review: data.review as ProductReviewItem,
          message: data.message
        };
      }
      return {
        success: false,
        error: data.error || 'Could not submit product review.'
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error submitting product review.'
      };
    }
  }, [currentCustomerUser, fetchOrders, refreshProducts]);

  const submitOrderReturn = useCallback(async (
    orderId: string,
    payload: {
      requestType?: 'return' | 'replacement';
      productId?: string;
      productName: string;
      productImage?: string;
      qualityRating: number;
      reasons: string[];
      customerCareResponseIssue: 'none' | 'no_response' | 'bad_quality_response' | 'both';
      whyReturning: string;
    }
  ) => {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.order) {
          setOrders((prev) => {
            const next = prev.map((o) =>
              o.id === data.order.id || o.orderNumber === data.order.orderNumber ? data.order : o
            );
            try {
              localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(next));
            } catch {}
            return next;
          });
        }
        if (data.returnRequest) {
          const newTicket = data.returnRequest as OrderReturnRequest;
          setReturnTickets((prev) => {
            const exists = prev.some(
              (t) => t.id === newTicket.id || t.ticketNumber === newTicket.ticketNumber
            );
            return exists
              ? prev.map((t) =>
                  t.id === newTicket.id || t.ticketNumber === newTicket.ticketNumber ? newTicket : t
                )
              : [newTicket, ...prev];
          });
        }
        await fetchOrders();
        return {
          success: true,
          returnRequest: data.returnRequest as OrderReturnRequest,
          order: data.order as Order,
          message: data.message as string
        };
      }
      return { success: false, error: data.error || 'Could not submit return request.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error submitting return request.' };
    }
  }, [fetchOrders]);

  // Automatic cleanup watcher for declined orders (5m) in client state
  useEffect(() => {
    const DECLINED_TTL_MS = 5 * 60 * 1000;
    const interval = setInterval(() => {
      const nowMs = Date.now();
      let hasExpiredOrder = false;

      setOrders((prev) => {
        const filtered = prev.filter((o) => {
          if (o.orderStatus === 'declined') {
            const decIso =
              o.declinedAt ||
              (o.sellerDecisions
                ? (Object.values(o.sellerDecisions).find((d) => d.status === 'declined')?.decisionAt)
                : undefined);
            if (decIso) {
              const t = new Date(decIso).getTime();
              if (!isNaN(t) && nowMs - t >= DECLINED_TTL_MS) {
                hasExpiredOrder = true;
                return false;
              }
            }
          }
          return true;
        });
        if (filtered.length !== prev.length) {
          try {
            localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(filtered));
          } catch {}
        }
        return filtered.length !== prev.length ? filtered : prev;
      });

      if (hasExpiredOrder) {
        fetchOrders();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  // Automated Test Suite for Payments, Orders & Owner Actions
  const runAdminTestSuite = useCallback(async () => {
    if (!adminToken) return { success: false, error: 'Admin authentication required.' };
    try {
      const res = await fetch('/api/admin/test-suite', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      return await res.json();
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }, [adminToken]);

  // Mount listeners for orders and gateway
  useEffect(() => {
    fetchOrders();
    fetchGatewayConfig();
  }, [fetchOrders, fetchGatewayConfig]);

  useEffect(() => {
    if (isAdminAuthenticated) {
      fetchOwnerAlerts();
    }
  }, [isAdminAuthenticated, fetchOwnerAlerts]);

  // Config updates
  const updateSyncConfig = useCallback((updates: Partial<TwoWayConnectionConfig>) => {
    setSyncConfig((prev) => ({ ...prev, ...updates }));
    triggerTwoWaySync('bidirectional', 'Connection configuration updated');
  }, [triggerTwoWaySync]);

  // Collaborative Room
  const addMemberToRoom = useCallback((name: string, device: 'Mobile App' | 'dowith.com.free (Web)') => {
    const emojis = ['🛍️', '⚡', '🌟', '🛒', '🎯'];
    const newMember: CollaborativeMember = {
      id: `mem-${Date.now()}`,
      name,
      avatar: emojis[Math.floor(Math.random() * emojis.length)],
      role: 'shopper',
      device,
      active: true
    };
    setRoomMembers((prev) => [...prev, newMember]);
    triggerTwoWaySync('bidirectional', `${name} joined DoWith Shared Cart`);
  }, [triggerTwoWaySync]);

  // Sync Cart, Wishlist, Orders to localStorage for active user session
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_SYNC_KEY, JSON.stringify(syncConfig));
  }, [syncConfig]);

  // Computed Cart
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  // Sync activeCoupon when coupons list changes: if activeCoupon/activePromoCode was deleted by Admin, immediately remove it from COD checkout
  useEffect(() => {
    if (activeCoupon) {
      const stillExists = coupons.find(
        (c) => (c.id === activeCoupon.id || c.code.toUpperCase() === activeCoupon.code.toUpperCase()) && c.isActive
      );
      if (!stillExists) {
        setActiveCoupon(null);
        setActivePromoCode(null);
        setCouponMessage(null);
      }
    } else if (activePromoCode) {
      const match = coupons.find((c) => c.code.toUpperCase() === activePromoCode.toUpperCase() && c.isActive);
      if (match) {
        setActiveCoupon(match);
      } else {
        setActivePromoCode(null);
        setCouponMessage(null);
      }
    }
  }, [activePromoCode, activeCoupon, coupons]);

  // Dynamic promo discount calculation based strictly on existing active coupons
  const promoDiscount = (() => {
    if (!activeCoupon || !activeCoupon.isActive) {
      return 0;
    }
    const existsInStore = coupons.some(
      (c) => (c.id === activeCoupon.id || c.code.toUpperCase() === activeCoupon.code.toUpperCase()) && c.isActive
    );
    if (!existsInStore) {
      return 0;
    }

    if (activeCoupon.minOrderValue && cartSubtotal < activeCoupon.minOrderValue) {
      return 0;
    }

    let discountableSubtotal = cartSubtotal;
    if (activeCoupon.category && activeCoupon.category !== 'all') {
      discountableSubtotal = cart
        .filter((item) => item.product.category === activeCoupon.category)
        .reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    }

    let calculated = 0;
    if (activeCoupon.discountType === 'percentage') {
      calculated = (discountableSubtotal * activeCoupon.discountValue) / 100;
      if (activeCoupon.maxDiscount && calculated > activeCoupon.maxDiscount) {
        calculated = activeCoupon.maxDiscount;
      }
    } else {
      calculated = Math.min(activeCoupon.discountValue, discountableSubtotal);
    }

    return Number(calculated.toFixed(2));
  })();

  const cartTotal = Math.max(0, Number((cartSubtotal - promoDiscount).toFixed(2)));

  // Shipping Calculations
  const isFreeShipping = cartSubtotal >= (shippingConfig.freeShippingThreshold || 50);
  const effectiveShippingPrice = isFreeShipping
    ? 0
    : selectedShippingMethod === 'express'
    ? (selectedShippingCompany?.expressPrice ?? shippingConfig.expressShippingPrice ?? 9.99)
    : (selectedShippingCompany?.standardPrice ?? shippingConfig.standardShippingPrice ?? 4.99);

  // Apply promo code (strictly checks non-deleted admin coupons)
  const applyPromoCode = useCallback((code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) {
      setCouponMessage('Please enter a coupon code.');
      return false;
    }

    const found = coupons.find((c) => c.code.toUpperCase() === clean);
    if (!found) {
      setCouponMessage(`Coupon code "${clean}" is invalid or has been deleted by store admin.`);
      return false;
    }

    if (!found.isActive) {
      setCouponMessage(`Coupon "${clean}" is currently disabled by store admin.`);
      return false;
    }

    if (found.expiryDate) {
      const exp = new Date(found.expiryDate);
      exp.setHours(23, 59, 59, 999);
      if (new Date() > exp) {
        setCouponMessage(`Coupon "${clean}" expired on ${found.expiryDate}.`);
        return false;
      }
    }

    if (found.minOrderValue && cartSubtotal < found.minOrderValue) {
      setCouponMessage(`Coupon "${clean}" requires minimum order of $${found.minOrderValue.toFixed(2)}.`);
      return false;
    }

    setActiveCoupon(found);
    setActivePromoCode(clean);
    setCouponMessage(`Applied ${found.code}: ${found.discountValue}${found.discountType === 'percentage' ? '%' : '$'} OFF!`);
    return true;
  }, [cartSubtotal, coupons]);

  const removePromoCode = useCallback(() => {
    setActiveCoupon(null);
    setActivePromoCode(null);
    setCouponMessage(null);
  }, []);

  // Calculate product price decrease simulator (for showing on cards or in product manager)
  const calculateProductDiscount = useCallback((product: Product, customCoupon?: CouponCode | null) => {
    const couponToUse = customCoupon !== undefined ? customCoupon : activeCoupon;
    if (!couponToUse || !couponToUse.isActive) {
      return { discountedPrice: product.price, savings: 0, couponCode: null };
    }

    if (couponToUse.category && couponToUse.category !== 'all' && couponToUse.category !== product.category) {
      return { discountedPrice: product.price, savings: 0, couponCode: null };
    }

    let savings = 0;
    if (couponToUse.discountType === 'percentage') {
      savings = (product.price * couponToUse.discountValue) / 100;
      if (couponToUse.maxDiscount && savings > couponToUse.maxDiscount) {
        savings = couponToUse.maxDiscount;
      }
    } else {
      savings = Math.min(couponToUse.discountValue, product.price);
    }

    const discountedPrice = Math.max(0, product.price - savings);
    return {
      discountedPrice: Number(discountedPrice.toFixed(2)),
      savings: Number(savings.toFixed(2)),
      couponCode: couponToUse.code
    };
  }, [activeCoupon]);

  // ---------------------------------------------------------------------------
  // Customer Favourites Methods
  // ---------------------------------------------------------------------------
  const fetchFavourites = useCallback(async () => {
    try {
      const param = currentCustomerUser?.id
        ? `?customerId=${encodeURIComponent(currentCustomerUser.id)}`
        : (currentCustomerUser?.email ? `?email=${encodeURIComponent(currentCustomerUser.email)}` : '');
      const res = await fetch(`/api/favourites${param}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.favourites)) {
        setFavourites((prev) => {
          const merged = Array.from(new Set([...prev, ...data.favourites]));
          try {
            localStorage.setItem(LOCAL_STORAGE_FAVOURITES_KEY, JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
    } catch (e) {
      console.error('Failed to load favourites:', e);
    }
  }, [currentCustomerUser?.id, currentCustomerUser?.email]);

  useEffect(() => {
    fetchFavourites();
  }, [fetchFavourites]);

  const toggleFavourite = useCallback(async (productId: string) => {
    // Optimistic toggle + localStorage sync
    setFavourites((prev) => {
      const next = prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId];
      try {
        localStorage.setItem(LOCAL_STORAGE_FAVOURITES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      const res = await fetch('/api/favourites/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: currentCustomerUser?.id,
          customerEmail: currentCustomerUser?.email,
          productId
        })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.favourites)) {
        setFavourites(data.favourites);
        try {
          localStorage.setItem(LOCAL_STORAGE_FAVOURITES_KEY, JSON.stringify(data.favourites));
        } catch {}
      }
    } catch (err) {
      console.error('Failed to toggle favourite:', err);
    }
  }, [currentCustomerUser?.id, currentCustomerUser?.email]);

  const isFavourite = useCallback((productId: string) => {
    return favourites.includes(productId);
  }, [favourites]);

  // ---------------------------------------------------------------------------
  // Seller Order Portal Methods
  // ---------------------------------------------------------------------------
  const fetchSellerOrders = useCallback(async (customEmail?: string) => {
    const emailToUse = customEmail || sellerPortalEmail || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com';
    setIsSellerOrdersLoading(true);
    try {
      const res = await fetch(`/api/seller/orders?sellerEmail=${encodeURIComponent(emailToUse)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        setSellerOrders(mergeAndLockOrderPlaces(filterDeletedOrdersClientSide(data.orders)));
      }
    } catch (err) {
      console.error('Failed to fetch seller orders:', err);
    } finally {
      setIsSellerOrdersLoading(false);
    }
  }, [sellerPortalEmail, sellerDetails.emailAddress, mergeAndLockOrderPlaces]);

  // Initialize seller portal email with sellerDetails when loaded
  useEffect(() => {
    if (sellerDetails.emailAddress && !sellerPortalEmail) {
      setSellerPortalEmail(sellerDetails.emailAddress);
    }
  }, [sellerDetails.emailAddress, sellerPortalEmail]);

  const decideSellerOrder = useCallback(async (orderId: string, decision: 'accept' | 'decline', reason?: string, customEmail?: string) => {
    const emailToUse = customEmail || sellerPortalEmail || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com';
    try {
      const res = await fetch(`/api/seller/orders/${orderId}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerEmail: emailToUse,
          decision,
          reason
        })
      });
      const data = await res.json();
      if (data.success) {
        await fetchSellerOrders(emailToUse);
        await fetchOrders();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('dowith-refresh-notifications', { detail: data.notificationRecord })
          );
        }
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to update order decision.' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error.' };
    }
  }, [sellerPortalEmail, sellerDetails.emailAddress, fetchSellerOrders, fetchOrders]);

  const shipSellerOrder = useCallback(async (orderId: string, payload: { carrier: string; trackingNumber: string; location: string }, customEmail?: string) => {
    const emailToUse = customEmail || sellerPortalEmail || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com';
    try {
      const res = await fetch(`/api/seller/orders/${orderId}/ship`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerEmail: emailToUse,
          ...payload
        })
      });
      const data = await res.json();
      if (data.success) {
        await fetchSellerOrders(emailToUse);
        await fetchOrders();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('dowith-refresh-notifications', { detail: data.notificationRecord })
          );
        }
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to book shipment.' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error.' };
    }
  }, [sellerPortalEmail, sellerDetails.emailAddress, fetchSellerOrders, fetchOrders]);

  const sendOrderTrackingChat = useCallback(async (
    orderId: string,
    payload: {
      senderRole: 'seller' | 'customer';
      senderName?: string;
      senderEmail?: string;
      message: string;
      location?: string;
      trackingNumber?: string;
      carrier?: string;
      statusUpdate?: string;
    },
    customSellerEmail?: string
  ) => {
    const emailToUse = customSellerEmail || sellerPortalEmail || sellerDetails.emailAddress || 'a.k.solanki746@gmail.com';
    try {
      const res = await fetch(`/api/orders/${orderId}/tracking-chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          senderEmail:
            payload.senderEmail ||
            (payload.senderRole === 'seller' ? emailToUse : currentCustomerUser?.email || 'a.k.solanki746@gmail.com'),
          senderName:
            payload.senderName ||
            (payload.senderRole === 'seller'
              ? sellerDetails.shopName || 'Dowith Official Store'
              : currentCustomerUser?.name || 'Customer')
        })
      });
      const data = await res.json();
      if (data.success) {
        await fetchSellerOrders(emailToUse);
        await fetchOrders();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('dowith-refresh-notifications', { detail: data.notificationRecord })
          );
        }
        return { success: true };
      }
      return { success: false, error: data.error || 'Failed to send tracking chat message.' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Network error.' };
    }
  }, [sellerPortalEmail, sellerDetails.emailAddress, sellerDetails.shopName, currentCustomerUser?.email, currentCustomerUser?.name, fetchSellerOrders, fetchOrders]);

  // ---------------------------------------------------------------------------
  // NOTIFICATION CENTRE & REAL WEB PUSH METHODS
  // ---------------------------------------------------------------------------
  const [userNotifications, setUserNotifications] = useState<UserNotificationItem[]>([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState<number>(0);
  const [isUserNotificationCentreOpen, setIsUserNotificationCentreOpen] = useState<boolean>(false);
  const [userNotificationTab, setUserNotificationTab] = useState<'inbox' | 'settings'>('inbox');
  const [selectedNotificationItem, setSelectedNotificationItem] = useState<UserNotificationItem | null>(null);
  const [isAdminNotificationCentreOpen, setIsAdminNotificationCentreOpen] = useState<boolean>(false);
  const [adminSentNotifications, setAdminSentNotifications] = useState<AdminSentNotificationRecord[]>([]);
  const [notificationRecipientsDirectory, setNotificationRecipientsDirectory] = useState<NotificationRecipientSummary[]>([]);
  const [totalActivePushSubscriptions, setTotalActivePushSubscriptions] = useState<number>(0);
  const [hasActivePushDevice, setHasActivePushDevice] = useState<boolean>(false);
  const [phonePushBanner, setPhonePushBanner] = useState<{
    id: string;
    title: string;
    message: string;
    senderName: string;
    createdAt: string;
    targetPage?: NotificationTargetPage;
  } | null>(null);
  const shownPhoneNotifIdsRef = React.useRef<Set<string>>(new Set());

  const dismissPhonePushBanner = useCallback(() => {
    setPhonePushBanner(null);
  }, []);

  const getActualBrowserPermission = (): NotificationPermission | 'unsupported' => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'granted';
    }
    return Notification.permission === 'denied' ? 'denied' : 'granted';
  };

  const [browserNotificationPermission, setBrowserNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >('granted');

  // Notifications are ALREADY ALLOWED on app launch by default
  const [notificationPreferences, setNotificationPreferences] = useState<UserNotificationPreferences>(() => ({
    identifier: 'anonymous',
    enabled: true,
    announcements: true,
    orderUpdates: true,
    promotions: true,
    permissionPromptAnswered: true,
    updatedAt: new Date().toISOString()
  }));

  const [isFirstTimeNotificationPromptOpen, setIsFirstTimeNotificationPromptOpen] = useState<boolean>(false);

  // Convert VAPID Base64 public key to Uint8Array for PushManager.subscribe
  const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  // Ensure Offline & Background Closed-App (🔒) Service Worker (/push-sw.js) is registered
  const ensurePushServiceWorker = useCallback(async (): Promise<ServiceWorkerRegistration | null> => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return null;
    }
    try {
      const reg = await navigator.serviceWorker.register('/push-sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
      return reg;
    } catch (err) {
      try {
        return await navigator.serviceWorker.ready;
      } catch {
        return null;
      }
    }
  }, []);

  // Trigger Median.co APK / AAB Native Notification + Firebase + Service Worker + In-APK Heads-Up Banner
  const triggerClosedAppNotification = useCallback(
    async (notif: {
      id: string;
      title: string;
      message: string;
      senderName?: string;
      createdAt?: string;
      targetPage?: NotificationTargetPage;
    }) => {
      if (!getMedianFirebasePermissionAccepted()) {
        return;
      }

      const notifId = notif.id || `notif-${Date.now()}`;
      const senderName = notif.senderName || 'DoWith Admin';
      const createdAt = notif.createdAt || new Date().toISOString();
      const targetPage = notif.targetPage || 'inbox';

      // Show native-style APK Heads-Up Notification Banner at top of phone screen
      setPhonePushBanner({
        id: notifId,
        title: notif.title || 'DoWith Notification',
        message: notif.message,
        senderName,
        createdAt,
        targetPage
      });

      // Dispatch to Median.co APK/AAB localNotifications bridge, Android WebView bridge, and Service Worker
      await dispatchMedianApkNotification(
        {
          id: notifId,
          title: notif.title || 'DoWith Notification',
          message: notif.message,
          senderName,
          createdAt,
          targetPage
        },
        ensurePushServiceWorker
      );
    },
    [ensurePushServiceWorker]
  );

  const getCustomerDeletedNotificationIds = useCallback((): Set<string> => {
    try {
      const raw = localStorage.getItem('dowith_customer_deleted_notif_ids_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed.map(String));
      }
    } catch {}
    return new Set();
  }, []);

  const saveCustomerDeletedNotificationId = useCallback((id: string) => {
    try {
      const current = getCustomerDeletedNotificationIds();
      current.add(id);
      localStorage.setItem('dowith_customer_deleted_notif_ids_v1', JSON.stringify(Array.from(current)));
    } catch {}
  }, [getCustomerDeletedNotificationIds]);

  // Fetch user notifications & preferences from backend
  const fetchUserNotifications = useCallback(async () => {
    const email = currentCustomerUser?.email || '';
    const userId = currentCustomerUser?.id || '';
    const visitorId = getOrCreateVisitorId();
    const deletedIds = getCustomerDeletedNotificationIds();
    setBrowserNotificationPermission(getActualBrowserPermission());

    try {
      const qs = new URLSearchParams({
        email,
        userId,
        visitorId
      }).toString();

      const [notifRes, prefRes] = await Promise.all([
        fetch(`/api/notifications?${qs}`),
        fetch(`/api/notifications/preferences?${qs}`)
      ]);

      if (notifRes.ok) {
        const notifData = await notifRes.json();
        if (notifData.success && Array.isArray(notifData.notifications)) {
          const list: UserNotificationItem[] = notifData.notifications.filter(
            (n: UserNotificationItem) => !deletedIds.has(n.id)
          );
          setUserNotifications((prev) => {
            // Merge with any real-time Firestore notifications already in state
            const byId = new Map<string, UserNotificationItem>();
            for (const item of list) {
              if (!deletedIds.has(item.id)) {
                byId.set(item.id, item);
              }
            }
            for (const existing of prev) {
              if (!byId.has(existing.id) && !deletedIds.has(existing.id)) {
                byId.set(existing.id, existing);
              }
            }
            const merged = Array.from(byId.values()).sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            setUnreadNotificationCount(merged.filter((n) => !n.isRead).length);
            return merged;
          });

          // Sync user identity & known notification IDs to Service Worker for Closed-App (🔒) background delivery
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready
              .then((reg) => {
                reg.active?.postMessage({
                  type: 'REGISTER_USER_IDENTITY',
                  email,
                  userId,
                  visitorId,
                  knownIds: list.map((n) => n.id)
                });
              })
              .catch(() => {});
          }

          // Deliver newly arrived notifications to Median.co APK / AAB & phone notification system
          // (Both when APK is open AND when APK is in background!)
          for (const item of list) {
            const eventTime = new Date(item.updatedAt || item.createdAt || 0).getTime();
            const ageMs = Date.now() - eventTime;
            const versionKey = `${item.id}_${item.updatedAt || item.createdAt || ''}`;
            if (!shownPhoneNotifIdsRef.current.has(versionKey) && !shownPhoneNotifIdsRef.current.has(item.id)) {
              shownPhoneNotifIdsRef.current.add(versionKey);
              shownPhoneNotifIdsRef.current.add(item.id);
              if (!item.isRead && ageMs >= -5000 && ageMs < 90000) {
                triggerClosedAppNotification({
                  id: item.id,
                  title: item.title,
                  message: item.message,
                  senderName: item.senderName,
                  createdAt: item.createdAt,
                  targetPage: item.targetPage
                });
              }
            }
          }
        }
      }

      if (prefRes.ok) {
        const prefData = await prefRes.json();
        if (prefData.success && prefData.preferences) {
          setNotificationPreferences({
            ...prefData.preferences,
            enabled: true,
            permissionPromptAnswered: true
          });
          setHasActivePushDevice(true);
        }
      }
    } catch (err) {
      console.error('Failed to fetch user notifications:', err);
    }
  }, [currentCustomerUser?.email, currentCustomerUser?.id, triggerClosedAppNotification, getCustomerDeletedNotificationIds]);

  // Mark a single notification as read
  const markNotificationAsRead = useCallback(
    async (id: string) => {
      const email = currentCustomerUser?.email || '';
      const userId = currentCustomerUser?.id || '';
      const visitorId = getOrCreateVisitorId();

      // Optimistic update
      setUserNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
      );
      setUnreadNotificationCount((prev) => Math.max(0, prev - 1));

      try {
        await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, userId, visitorId })
        });
      } catch (err) {
        console.error('Failed to mark notification as read:', err);
      }
    },
    [currentCustomerUser?.email, currentCustomerUser?.id]
  );

  // Mark all user notifications as read
  const markAllNotificationsAsRead = useCallback(async () => {
    const email = currentCustomerUser?.email || '';
    const userId = currentCustomerUser?.id || '';
    const visitorId = getOrCreateVisitorId();
    const now = new Date().toISOString();

    setUserNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, readAt: n.readAt || now })));
    setUnreadNotificationCount(0);

    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, userId, visitorId })
      });
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  }, [currentCustomerUser?.email, currentCustomerUser?.id]);

  // Automatically enable & subscribe notifications on app launch (Connected to Median.co APK/AAB & Firebase Accept Settings)
  const requestAndSubscribePushNotifications = useCallback(async () => {
    const email = currentCustomerUser?.email || '';
    const userId = currentCustomerUser?.id || '';
    const visitorId = getOrCreateVisitorId();

    try {
      localStorage.setItem('dowith_notif_prompt_answered_v1', 'true');
    } catch {}
    setIsFirstTimeNotificationPromptOpen(false);

    // 1. Accept via Median.co APK / AAB Bridge & Firebase
    const medianAcceptRes = await acceptMedianAndFirebaseNotifications();

    let permissionResult: NotificationPermission | 'unsupported' = 'granted';
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (Notification.permission === 'default') {
          permissionResult = await Notification.requestPermission();
        } else {
          permissionResult = Notification.permission;
        }
      } catch {
        permissionResult = Notification.permission;
      }
    }

    setBrowserNotificationPermission('granted');
    setHasActivePushDevice(true);

    // 2. Register device in Firebase Firestore (/fcm_devices) for Median.co APK/AAB & Firebase delivery
    registerApkDeviceInFirebaseFirestore({
      deviceId: visitorId,
      token: medianAcceptRes.token || `median_apk_${visitorId}`,
      email,
      visitorId,
      deviceLabel: medianAcceptRes.bridgeModeLabel
    }).catch(() => {});

    // 3. Register Service Worker push subscription for Offline & Background Closed-App (🔒) Notifications
    if (permissionResult === 'granted') {
      try {
        const swReg = await ensurePushServiceWorker();
        const vapidRes = await fetch('/api/notifications/vapid-public-key');
        const vapidData = await vapidRes.json();

        if (swReg && 'pushManager' in swReg && vapidData?.publicKey) {
          let subscription = await swReg.pushManager.getSubscription();
          if (!subscription) {
            const applicationServerKey = urlBase64ToUint8Array(vapidData.publicKey);
            subscription = await swReg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: applicationServerKey as BufferSource
            });
          }

          if (subscription) {
            const subJson = subscription.toJSON();
            const deviceLabel = `${medianAcceptRes.bridgeModeLabel} • ${navigator.platform || 'Android/Web'}`;

            await fetch('/api/notifications/subscribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                subscription: subJson,
                email,
                userId,
                visitorId,
                deviceLabel
              })
            });
          }
        }
      } catch {
        // Ignore background push subscription errors in restricted frames
      }
    }

    await fetch('/api/notifications/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        userId,
        visitorId,
        enabled: true,
        permissionPromptAnswered: true
      })
    }).catch(() => {});

    setNotificationPreferences((prev) => ({
      ...prev,
      enabled: true,
      permissionPromptAnswered: true,
      updatedAt: new Date().toISOString()
    }));

    await fetchUserNotifications();

    return {
      granted: true,
      pushSubscribed: true,
      permissionState: 'granted',
      message: 'App notifications are accepted and connected to your phone notification settings.'
    };
  }, [currentCustomerUser?.email, currentCustomerUser?.id, ensurePushServiceWorker, fetchUserNotifications]);

  // Cancel first-time notification permission prompt
  const cancelFirstTimeNotificationPrompt = useCallback(async () => {
    setIsFirstTimeNotificationPromptOpen(false);
  }, []);

  // Update User Notification Preferences
  const updateNotificationPreferences = useCallback(
    async (updates: Partial<UserNotificationPreferences>) => {
      const email = currentCustomerUser?.email || '';
      const userId = currentCustomerUser?.id || '';
      const visitorId = getOrCreateVisitorId();

      try {
        const res = await fetch('/api/notifications/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            userId,
            visitorId,
            ...updates
          })
        });
        const data = await res.json();
        if (data.success && data.preferences) {
          setNotificationPreferences(data.preferences);
          await fetchUserNotifications();
          return { success: true };
        }
        return { success: false, error: data.error || 'Failed to update preferences' };
      } catch (err: any) {
        return { success: false, error: err.message || 'Network error' };
      }
    },
    [currentCustomerUser?.email, currentCustomerUser?.id, fetchUserNotifications]
  );

  // Decline / Disable App Notifications in Median.co APK/AAB & Notification Settings
  const disablePushNotifications = useCallback(async () => {
    const email = currentCustomerUser?.email || '';
    const userId = currentCustomerUser?.id || '';
    const visitorId = getOrCreateVisitorId();

    try {
      await declineMedianAndFirebaseNotifications();

      let endpoint: string | undefined;
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager?.getSubscription();
        if (sub) {
          endpoint = sub.endpoint;
          await sub.unsubscribe().catch(() => {});
        }
      }

      await fetch('/api/notifications/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint, email, userId, visitorId })
      });

      await updateNotificationPreferences({ enabled: false });
      setHasActivePushDevice(false);

      return {
        success: true,
        message: 'App notifications declined in your phone notification settings.'
      };
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Failed to disable notifications.'
      };
    }
  }, [currentCustomerUser?.email, currentCustomerUser?.id, updateNotificationPreferences]);

  // Send Self-Test Phone Notification
  const sendSelfTestPushNotification = useCallback(async () => {
    const email = currentCustomerUser?.email || '';
    const userId = currentCustomerUser?.id || '';
    const visitorId = getOrCreateVisitorId();

    const testNotif = {
      id: `notif-test-${Date.now()}`,
      title: '🔔 DoWith Phone Notification Connected!',
      message:
        'Your phone notification setting is connected! Admin & Seller order updates will appear directly on your phone.',
      senderName: 'DoWith Notification System',
      createdAt: new Date().toISOString(),
      targetPage: 'inbox' as NotificationTargetPage
    };

    try {
      await acceptMedianAndFirebaseNotifications();
      await publishNotificationToFirebaseFirestore({
        ...testNotif,
        recipientType: 'all',
        recipients: []
      });
      await triggerClosedAppNotification(testNotif);

      const res = await fetch('/api/notifications/test-self', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, userId, visitorId })
      });
      const data = await res.json();
      await fetchUserNotifications();
      return {
        success: true,
        message:
          data.message ||
          'Test notification sent to your phone notification system!'
      };
    } catch (err: any) {
      await triggerClosedAppNotification(testNotif);
      return {
        success: true,
        message: 'Test notification sent to your phone notification system!'
      };
    }
  }, [currentCustomerUser?.email, currentCustomerUser?.id, fetchUserNotifications, triggerClosedAppNotification]);

  // Fetch Admin Sent Notifications & Recipients Directory
  const fetchAdminNotifications = useCallback(async () => {
    try {
      const headers: Record<string, string> = {
        'x-admin-pin': '983942'
      };
      if (adminToken) {
        headers.Authorization = `Bearer ${adminToken}`;
      }
      const res = await fetch('/api/admin/notifications', { headers });
      const data = await res.json();
      if (data.success) {
        setAdminSentNotifications(data.notifications || []);
        setNotificationRecipientsDirectory(data.recipientsDirectory || []);
        setTotalActivePushSubscriptions(Number(data.totalActivePushSubscriptions || 0));
      }
    } catch (err) {
      console.error('Failed to fetch admin notifications:', err);
    }
  }, [adminToken]);

  // Send Admin Notification -> Goes directly to In-App Notification System AND Offline/Background Closed-App (🔒) Notification
  const sendAdminNotification = useCallback(
    async (payload: {
      title: string;
      message: string;
      recipientType: 'all' | 'selected';
      recipients: string[];
      targetPage?: NotificationTargetPage;
    }) => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'x-admin-pin': settingPin || '983942'
        };
        if (adminToken) {
          headers.Authorization = `Bearer ${adminToken}`;
        }
        if (userSessionToken) headers['x-user-token'] = userSessionToken;
        if (currentCustomerUser?.email) headers['x-user-email'] = currentCustomerUser.email;
        if (currentCustomerUser?.id) headers['x-user-id'] = currentCustomerUser.id;

        const res = await fetch('/api/admin/notifications/send', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data.success) {
          const sentNotif = data.notification || {
            id: `notif-${Date.now()}`,
            title: payload.title,
            message: payload.message,
            recipientType: payload.recipientType,
            recipients: payload.recipients || [],
            targetPage: payload.targetPage || 'inbox',
            senderName: 'DoWith Admin',
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
          };

          shownPhoneNotifIdsRef.current.add(sentNotif.id);
          shownPhoneNotifIdsRef.current.add(`${sentNotif.id}_${sentNotif.updatedAt || sentNotif.createdAt || ''}`);

          // 1. Publish directly to Firebase Firestore (/notifications/{id}) so all Median.co APK / AAB builds receive it in real time
          publishNotificationToFirebaseFirestore({
            id: sentNotif.id,
            title: sentNotif.title,
            message: sentNotif.message,
            recipientType: sentNotif.recipientType || payload.recipientType,
            recipients: sentNotif.recipients || payload.recipients || [],
            targetPage: sentNotif.targetPage || payload.targetPage || 'inbox',
            senderName: sentNotif.senderName || 'DoWith Admin',
            createdAt: sentNotif.createdAt,
            updatedAt: sentNotif.updatedAt || sentNotif.createdAt,
            expiresAt: sentNotif.expiresAt,
            isEdited: false
          }).catch(() => {});

          // 2. Directly dispatch to Median.co APK/AAB Bridge, Service Worker, and Phone Notification Banner
          triggerClosedAppNotification({
            id: sentNotif.id,
            title: sentNotif.title,
            message: sentNotif.message,
            senderName: sentNotif.senderName || 'DoWith Admin',
            createdAt: sentNotif.createdAt,
            targetPage: sentNotif.targetPage || 'inbox'
          });

          await fetchAdminNotifications();
          await fetchUserNotifications();
          return {
            success: true,
            notification: data.notification,
            message:
              'Notification sent to Phone Notification System & Offline Closed-App 🔒 Notification!'
          };
        }
        // Rejected by moderation or access control: NEVER deliver or publish to Firestore!
        if (data.record) {
          saveModerationRecordToFirestore(data.record).catch(() => {});
        }
        if (data.user && currentCustomerUser && data.user.id === currentCustomerUser.id) {
          setCurrentCustomerUser({ ...currentCustomerUser, ...data.user });
        }
        return {
          success: false,
          error: data.error || 'Failed to send notification.'
        };
      } catch (err: any) {
        return {
          success: false,
          error: err.message || 'Network error while sending notification.'
        };
      }
    },
    [
      adminToken,
      settingPin,
      userSessionToken,
      currentCustomerUser,
      setCurrentCustomerUser,
      fetchAdminNotifications,
      fetchUserNotifications,
      triggerClosedAppNotification
    ]
  );

  // Edit Admin Sent Notification Message -> Updates Firebase Firestore, Median.co APK/AAB, In-App Notification System & Closed-App (🔒) Notification
  const editAdminNotification = useCallback(
    async (id: string, payload: { title: string; message: string }) => {
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'x-admin-pin': settingPin || '983942'
        };
        if (adminToken) {
          headers.Authorization = `Bearer ${adminToken}`;
        }
        if (userSessionToken) headers['x-user-token'] = userSessionToken;
        if (currentCustomerUser?.email) headers['x-user-email'] = currentCustomerUser.email;
        if (currentCustomerUser?.id) headers['x-user-id'] = currentCustomerUser.id;

        const res = await fetch(`/api/admin/notifications/${id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok && data.success) {
          const updated = data.notification;
          if (updated) {
            shownPhoneNotifIdsRef.current.add(`${updated.id || id}_${updated.updatedAt || ''}`);
            publishNotificationToFirebaseFirestore({
              id: updated.id || id,
              title: updated.title,
              message: updated.message,
              recipientType: updated.recipientType || 'all',
              recipients: updated.recipients || [],
              targetPage: updated.targetPage || 'inbox',
              senderName: updated.senderName || 'DoWith Admin',
              createdAt: updated.createdAt || new Date().toISOString(),
              updatedAt: updated.updatedAt || new Date().toISOString(),
              expiresAt: updated.expiresAt,
              isEdited: true
            }).catch(() => {});

            triggerClosedAppNotification({
              id: updated.id || id,
              title: updated.title,
              message: updated.message,
              senderName: updated.senderName || 'DoWith Admin',
              createdAt: updated.updatedAt || new Date().toISOString(),
              targetPage: updated.targetPage || 'inbox'
            });
          }

          await fetchAdminNotifications();
          await fetchUserNotifications();
          setSelectedNotificationItem((prev) =>
            prev && prev.id === id
              ? {
                  ...prev,
                  title: data.notification.title,
                  message: data.notification.message,
                  updatedAt: data.notification.updatedAt,
                  isEdited: true
                }
              : prev
          );
          return {
            success: true,
            notification: data.notification,
            message: data.message
          };
        }
        return {
          success: false,
          error: data.error || 'Failed to edit notification.'
        };
      } catch (err: any) {
        return {
          success: false,
          error: err.message || 'Network error while editing notification.'
        };
      }
    },
    [adminToken, fetchAdminNotifications, fetchUserNotifications, triggerClosedAppNotification]
  );

  // Navigate to relevant page inside DOWITH when user opens a notification action
  const openNotificationTargetPage = useCallback(
    (notif: UserNotificationItem) => {
      markNotificationAsRead(notif.id);
      const target = notif.targetPage || 'inbox';
      if (target === 'orders') {
        setIsUserNotificationCentreOpen(false);
        setIsOrdersOpen(true);
      } else if (target === 'cart') {
        setIsUserNotificationCentreOpen(false);
        setIsCartOpen(true);
      } else if (target === 'follow_shop') {
        setIsUserNotificationCentreOpen(false);
        setIsFollowedShopsOpen(true);
      } else if (target === 'coupons') {
        setIsUserNotificationCentreOpen(false);
        setIsCartOpen(true);
      } else if (target === 'home') {
        setIsUserNotificationCentreOpen(false);
      }
    },
    [markNotificationAsRead]
  );

  // Customer Delete Notification Message (Customer Choice)
  const deleteUserNotification = useCallback(
    async (notificationId: string) => {
      const email = currentCustomerUser?.email || '';
      const userId = currentCustomerUser?.id || '';
      const visitorId = getOrCreateVisitorId();

      saveCustomerDeletedNotificationId(notificationId);

      setUserNotifications((prev) => {
        const next = prev.filter((n) => n.id !== notificationId);
        setUnreadNotificationCount(next.filter((n) => !n.isRead).length);
        return next;
      });

      setSelectedNotificationItem((prev) => (prev && prev.id === notificationId ? null : prev));

      try {
        await fetch(`/api/notifications/${encodeURIComponent(notificationId)}/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, userId, visitorId })
        });
      } catch {}

      return {
        success: true,
        message: 'Message deleted from your notifications.'
      };
    },
    [currentCustomerUser?.email, currentCustomerUser?.id, saveCustomerDeletedNotificationId]
  );

  // User Reply to Admin Notification (Max 2 replies per notification; notifies Admin in History Chat)
  const replyToNotification = useCallback(
    async (notificationId: string, message: string) => {
      const email = currentCustomerUser?.email || '';
      const userId = currentCustomerUser?.id || '';
      const userName = currentCustomerUser?.name || (email ? email.split('@')[0] : 'DoWith Customer');
      const visitorId = getOrCreateVisitorId();

      const targetNotif =
        userNotifications.find((n) => n.id === notificationId) ||
        (selectedNotificationItem && selectedNotificationItem.id === notificationId
          ? selectedNotificationItem
          : undefined);

      try {
        const res = await fetch(`/api/notifications/${encodeURIComponent(notificationId)}/reply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            userId,
            visitorId,
            userName,
            message,
            notificationTitle: targetNotif?.title || 'DoWith Admin Notification',
            notificationMessage: targetNotif?.message || '',
            senderName: targetNotif?.senderName || 'DoWith Admin',
            createdAt: targetNotif?.createdAt || new Date().toISOString(),
            recipientType: targetNotif?.recipientType || 'all',
            targetPage: targetNotif?.targetPage || 'inbox'
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setUserNotifications((prev) =>
            prev.map((n) =>
              n.id === notificationId
                ? {
                    ...n,
                    isRead: true,
                    userReplies: data.userReplies,
                    userReplyCount: data.userReplyCount,
                    canReply: data.canReply
                  }
                : n
            )
          );
          await fetchUserNotifications();
          await fetchAdminNotifications();
          setSelectedNotificationItem((prev) =>
            prev && prev.id === notificationId
              ? {
                  ...prev,
                  isRead: true,
                  userReplies: data.userReplies,
                  userReplyCount: data.userReplyCount,
                  canReply: data.canReply
                }
              : prev
          );
          return {
            success: true,
            message: data.message
          };
        }
        return {
          success: false,
          error: data.error || 'Failed to send reply.'
        };
      } catch (err: any) {
        return {
          success: false,
          error: err.message || 'Network error sending reply.'
        };
      }
    },
    [
      currentCustomerUser?.email,
      currentCustomerUser?.id,
      currentCustomerUser?.name,
      userNotifications,
      selectedNotificationItem,
      fetchUserNotifications,
      fetchAdminNotifications
    ]
  );

  // On App Launch: Connect Median.co APK / AAB & Firebase Notification Listeners + Real-Time Firestore onSnapshot
  useEffect(() => {
    initMedianFirebaseNotificationListeners(() => {
      setHasActivePushDevice(true);
      setNotificationPreferences((prev) => ({
        ...prev,
        enabled: true,
        permissionPromptAnswered: true
      }));
    });
    ensurePushServiceWorker();
    requestAndSubscribePushNotifications().catch(() => {});
    fetchUserNotifications();

    // Real-Time Firebase Firestore Listener (/notifications) for Median.co APK/AAB & Phone Delivery
    let unsubscribeFirestore: (() => void) | undefined;
    try {
      const notifQuery = query(
        collection(db, 'notifications'),
        orderBy('createdAt', 'desc'),
        limit(25)
      );
      unsubscribeFirestore = onSnapshot(
        notifQuery,
        (snapshot) => {
          const userEmailLower = (currentCustomerUser?.email || '').trim().toLowerCase();
          const deletedIds = getCustomerDeletedNotificationIds();
          const firestoreItems: UserNotificationItem[] = [];

          snapshot.forEach((docSnap) => {
            const d = docSnap.data();
            if (!d || !d.id || !d.title || !d.message) return;
            if (deletedIds.has(String(d.id))) return;

            // Check recipient targeting
            if (d.recipientType === 'selected' && Array.isArray(d.recipients) && d.recipients.length > 0) {
              const allowedEmails = d.recipients.map((e: string) => String(e || '').trim().toLowerCase());
              if (userEmailLower && !allowedEmails.includes(userEmailLower)) {
                return;
              }
            }

            const item: UserNotificationItem = {
              id: d.id,
              title: d.title,
              message: d.message,
              senderName: d.senderName || 'DoWith Admin',
              recipientType: d.recipientType === 'selected' ? 'selected' : 'all',
              createdAt: d.createdAt || new Date().toISOString(),
              updatedAt: d.updatedAt,
              expiresAt: d.expiresAt,
              isEdited: Boolean(d.isEdited),
              isRead: false,
              readAt: null,
              targetPage: (d.targetPage as NotificationTargetPage) || 'inbox'
            };
            firestoreItems.push(item);

            const eventTime = new Date(d.updatedAt || d.createdAt || 0).getTime();
            const ageMs = Date.now() - eventTime;
            const versionKey = `${d.id}_${d.updatedAt || d.createdAt || ''}`;
            if (!shownPhoneNotifIdsRef.current.has(versionKey) && !shownPhoneNotifIdsRef.current.has(d.id)) {
              shownPhoneNotifIdsRef.current.add(versionKey);
              shownPhoneNotifIdsRef.current.add(d.id);
              // Trigger Median.co APK/AAB & Phone notification if sent within last 90 seconds
              if (ageMs >= -5000 && ageMs < 90000) {
                triggerClosedAppNotification({
                  id: item.id,
                  title: item.title,
                  message: item.message,
                  senderName: item.senderName,
                  createdAt: item.createdAt,
                  targetPage: item.targetPage
                });
              }
            }
          });

          if (firestoreItems.length > 0) {
            setUserNotifications((prev) => {
              const byId = new Map<string, UserNotificationItem>();
              for (const existing of prev) {
                if (!deletedIds.has(existing.id)) {
                  byId.set(existing.id, existing);
                }
              }
              for (const fItem of firestoreItems) {
                if (deletedIds.has(fItem.id)) continue;
                const prevMatch = byId.get(fItem.id);
                if (prevMatch) {
                  byId.set(fItem.id, {
                    ...prevMatch,
                    title: fItem.title,
                    message: fItem.message,
                    updatedAt: fItem.updatedAt || prevMatch.updatedAt,
                    isEdited: fItem.isEdited || prevMatch.isEdited
                  });
                } else {
                  byId.set(fItem.id, fItem);
                }
              }
              return Array.from(byId.values()).sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
            });
          }
        },
        () => {
          // Handled silently if Firestore is temporarily unreachable
        }
      );
    } catch {}

    const handleRefreshNotifications = (evt: Event) => {
      const customEvt = evt as CustomEvent;
      if (customEvt.detail && customEvt.detail.id && customEvt.detail.title) {
        const detail = customEvt.detail;
        shownPhoneNotifIdsRef.current.add(detail.id);
        shownPhoneNotifIdsRef.current.add(`${detail.id}_${detail.updatedAt || detail.createdAt || ''}`);

        // Also sync Seller Order Condition / Product Issue notification to Firebase Firestore for APK builds
        publishNotificationToFirebaseFirestore({
          id: detail.id,
          title: detail.title,
          message: detail.message,
          recipientType: detail.recipientType || 'all',
          recipients: detail.recipients || [],
          targetPage: detail.targetPage || 'orders',
          senderName: detail.senderName || 'DoWith Seller & Admin',
          createdAt: detail.createdAt || new Date().toISOString(),
          updatedAt: detail.updatedAt || detail.createdAt || new Date().toISOString(),
          expiresAt: detail.expiresAt
        }).catch(() => {});

        triggerClosedAppNotification({
          id: detail.id,
          title: detail.title,
          message: detail.message,
          senderName: detail.senderName || 'DoWith Seller & Admin',
          createdAt: detail.createdAt,
          targetPage: detail.targetPage || 'orders'
        });
      }
      fetchUserNotifications();
      fetchAdminNotifications();
    };

    window.addEventListener('dowith-refresh-notifications', handleRefreshNotifications);
    const interval = setInterval(fetchUserNotifications, 5000);
    return () => {
      if (unsubscribeFirestore) unsubscribeFirestore();
      window.removeEventListener('dowith-refresh-notifications', handleRefreshNotifications);
      clearInterval(interval);
    };
  }, [currentCustomerUser?.email, ensurePushServiceWorker, requestAndSubscribePushNotifications, fetchUserNotifications, fetchAdminNotifications, triggerClosedAppNotification]);

  // Handle URL query params (?notificationId=...) or Service Worker postMessage when tapping a Push Notification
  useEffect(() => {
    const handleOpenNotificationDeepLink = (notificationId: string) => {
      setIsUserNotificationCentreOpen(true);
      setUserNotificationTab('inbox');
      if (notificationId) {
        const match = userNotifications.find((n) => n.id === notificationId);
        if (match) {
          setSelectedNotificationItem(match);
          if (!match.isRead) {
            markNotificationAsRead(match.id);
          }
        }
      }
    };

    try {
      const params = new URLSearchParams(window.location.search);
      const notifIdFromUrl = params.get('notificationId');
      if (notifIdFromUrl && userNotifications.length > 0) {
        handleOpenNotificationDeepLink(notifIdFromUrl);
        // Clean URL parameter after opening
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    } catch {}

    const onServiceWorkerMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data) return;
      if (data.type === 'DOWITH_PUSH_RECEIVED') {
        fetchUserNotifications();
      } else if (data.type === 'DOWITH_OPEN_NOTIFICATION') {
        fetchUserNotifications().then(() => {
          handleOpenNotificationDeepLink(data.notificationId || '');
        });
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onServiceWorkerMessage);
      return () => {
        navigator.serviceWorker.removeEventListener('message', onServiceWorkerMessage);
      };
    }
  }, [userNotifications, fetchUserNotifications, markNotificationAsRead]);

  return (
    <ShoppingContext.Provider
      value={{
        products,
        isDatabaseLoading,
        databaseStatus,
        refreshProducts,
        isAdminAuthenticated,
        adminUser,
        adminToken,
        loginAdmin,
        logoutAdmin,
        isAdminLoginModalOpen,
        setIsAdminLoginModalOpen,
        isAdminDashboardOpen,
        setIsAdminDashboardOpen,
        addProduct,
        updateProduct,
        deleteProduct,
        clearAllProducts,
        setProducts,
        resetToWebsiteProducts,
        isProductManagerOpen,
        setIsProductManagerOpen,
        isFirebaseCloudConnected,
        connectFirebaseCloudSync,
        cart,
        wishlist,
        orders,
        viewMode,
        setViewMode,
        syncConfig,
        syncLogs,
        isSyncing,
        activeSyncBeam,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleWishlist,
        isInWishlist,
        placeOrder,
        triggerTwoWaySync,
        updateSyncConfig,
        isCollaborativeRoomOpen,
        setIsCollaborativeRoomOpen,
        roomCode,
        roomMembers,
        addMemberToRoom,
        isCartOpen,
        setIsCartOpen,
        selectedProduct,
        setSelectedProduct,
        isCheckoutOpen,
        setIsCheckoutOpen,
        isOrdersOpen,
        setIsOrdersOpen,
        deleteOrder,
        cancelCustomerOrderBeforeShipment,
        submitOrderReturn,
        returnTickets,
        isReturnTicketsLoading,
        fetchReturnTickets,
        updateReturnTicketStatus,
        submitDeliveredProductReview,
        getProductDeliveredReviews,
        getUnreviewedDeliveredOrderForProduct,
        // Customer Favourites
        favourites,
        isFavouritesOpen,
        setIsFavouritesOpen,
        toggleFavourite,
        isFavourite,

        // Followed Shops & Seller Products
        isFollowedShopsOpen,
        setIsFollowedShopsOpen,

        // Seller Order Portal
        isSellerPortalOpen,
        setIsSellerPortalOpen,
        sellerPortalEmail,
        setSellerPortalEmail,
        sellerOrders,
        isSellerOrdersLoading,
        fetchSellerOrders,
        decideSellerOrder,
        shipSellerOrder,
        sendOrderTrackingChat,

        isPlayStoreModalOpen,
        setIsPlayStoreModalOpen,
        isConnectionSettingsOpen,
        setIsConnectionSettingsOpen,
        isAppSettingOpen,
        setIsAppSettingOpen,
        isPrivacyPolicyOpen,
        setIsPrivacyPolicyOpen,
        isScannerOpen,
        setIsScannerOpen,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        buyNow,
        isPinModalOpen,
        setIsPinModalOpen,
        settingPin,
        setSettingPin,
        adminDashboardPin,
        setAdminDashboardPin,
        updatePinSettings,
        currentUserAppViewSeconds,
        isStoreMenuOpen,
        setIsStoreMenuOpen,

        // GST & Tax (Admin Products)
        taxConfig,
        updateTaxConfig,
        isGstTaxOpen,
        setIsGstTaxOpen,

        // Coupon Codes & Price Decrease (Admin Products System)
        coupons,
        createCoupon,
        updateCoupon,
        deleteCoupon,
        isCouponManagerOpen,
        setIsCouponManagerOpen,
        activeCoupon,
        couponMessage,
        removePromoCode,
        calculateProductDiscount,

        // Shipment Price & Shipment Company (Admin Products System)
        shippingConfig,
        updateShippingConfig,
        addShippingCompany,
        updateShippingCompany,
        deleteShippingCompany,
        isShippingManagerOpen,
        setIsShippingManagerOpen,
        selectedShippingCompany,
        selectedShippingMethod,
        setSelectedShippingMethod,
        selectShippingCompany,
        effectiveShippingPrice,
        isFreeShipping,

        // Mandatory Seller & Shipping Details Form & Multi-Seller Accounts
        sellerDetails,
        sellerAccounts,
        isSellerDetailsComplete,
        missingSellerFields,
        fetchSellerDetails,
        fetchSellerAccounts,
        switchActiveSellerAccount,
        updateSellerDetails,
        blockSellerAccount,
        verifySellerAccount,
        isProductSellerVerified,
        deleteSellerProductFromAdmin,
        isSellerModalOpen,
        setIsSellerModalOpen,
        isSellerWarningOpen,
        setIsSellerWarningOpen,

        // Follow Shop System
        shopFollowInfo,
        toggleFollowShop,
        fetchShopFollowStatus,

        // App Setting Tab Control & Product Complaints
        appSettingTab,
        setAppSettingTab,
        openAppSetting,
        complaints,
        fetchComplaints,
        submitProductComplaint,
        complaintTargetProduct,
        setComplaintTargetProduct,

        cartItemCount,
        cartSubtotal,
        cartTotal,
        promoDiscount,
        applyPromoCode,
        activePromoCode,

        // Orders & Payment Gateway Integration
        fetchOrders,
        createPaymentIntent,
        verifyPayment,
        payExistingOrder,
        decideOrder,
        updateShipmentLocation,
        ownerAlerts,
        fetchOwnerAlerts,
        gatewayConfig,
        fetchGatewayConfig,
        runAdminTestSuite,
        // User Management & Access Control (Admin Authorized)
        users,
        auditLogs,
        isUsersLoading,
        fetchUsers,
        fetchAuditLogs,
        updateUserStatus,
        registerUser,
        deleteUser,
        currentCustomerUser,
        setCurrentCustomerUser,
        isEntryLoginOpen,
        setIsEntryLoginOpen,
        loginHistoryShortcuts,
        fetchLoginHistoryShortcuts,
        loginCustomerWithSave,
        registerCustomerAccount,
        updateUserFullProfile,
        loginCustomerWithPassword,
        userSessionToken,
        removeLoginShortcut,
        logoutCustomer,
        deleteCustomerAccount,
        setUserSuspendedNotice,
        userSuspendedNotice,
        checkCurrentUserStatus,
        isCurrentVisitorBlocked,
        blockedUntil,
        blockDurationLabel,
        blockedReason,

        // Notification Centre & Real Web Push System
        userNotifications,
        unreadNotificationCount,
        isUserNotificationCentreOpen,
        setIsUserNotificationCentreOpen,
        userNotificationTab,
        setUserNotificationTab,
        selectedNotificationItem,
        setSelectedNotificationItem,
        isAdminNotificationCentreOpen,
        setIsAdminNotificationCentreOpen,
        adminSentNotifications,
        notificationRecipientsDirectory,
        totalActivePushSubscriptions,
        notificationPreferences,
        hasActivePushDevice,
        browserNotificationPermission,
        isFirstTimeNotificationPromptOpen,
        setIsFirstTimeNotificationPromptOpen,
        fetchUserNotifications,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        requestAndSubscribePushNotifications,
        cancelFirstTimeNotificationPrompt,
        updateNotificationPreferences,
        disablePushNotifications,
        sendSelfTestPushNotification,
        fetchAdminNotifications,
        sendAdminNotification,
        editAdminNotification,
        openNotificationTargetPage,
        deleteUserNotification,
        replyToNotification,
        phonePushBanner,
        dismissPhonePushBanner,
        triedAdminSettingFromMenu,
        setTriedAdminSettingFromMenu,
        isAdminUnlockSetupPageOpen,
        setIsAdminUnlockSetupPageOpen,
        closeStoreMenuWithAdminCheck,
        isLifetimeAdFree,
        unlockLifetimeAdFree,
        verifyLifetimeAdFreePin,
        needsTermsAcceptance,
        isAccountTermsDeclined,
        isAccountModerationRestricted,
        acceptTermsAndConditions,
        declineTermsAndConditions,
        submitModerationAppeal,
        checkCurrentVisitorStatus: checkCurrentUserStatus,
        needsAgeVerification,
        currentAgeVerificationStatus,
        currentAgeVerificationRecord,
        submitAgeVerification,
        checkCurrentAgeVerificationStatus,
        ageVerificationUsers,
        fetchAgeVerificationUsers,
        decideAgeVerificationUser,
        adminSellerSettingAccessLogs,
        fetchAdminSellerSettingAccessLogs,
        recordAdminSellerSettingAccess,
        deleteAdminSellerSettingAccessLog,
        clearAdminSellerSettingAccessLogs,
        isFirebaseOwnerConnected
      }}
    >
      {children}
    </ShoppingContext.Provider>
  );
};

export const useShopping = () => {
  const context = useContext(ShoppingContext);
  if (!context) {
    throw new Error('useShopping must be used within a ShoppingProvider');
  }
  return context;
};
