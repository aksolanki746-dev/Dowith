export interface ProductReviewItem {
  id: string;
  productId: string;
  productName: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  rating: number;
  comment: string;
  createdAt: string;
  verifiedDelivered: boolean;
}

export type ProductCategory =
  | 'stationery_set'
  | 'home'
  | 'experiments'
  | 'gadgets'
  | 'electronics'
  | 'fashion'
  | 'lifestyle'
  | 'books_school'
  | 'art_craft'
  | 'sports_toys'
  | 'beauty_care'
  | 'groceries_kitchen';

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  image: string;
  badge?: string;
  description: string;
  features: string[];
  inStock: boolean;
  stockCount: number;
  stock?: number;
  syncedWithWebsite: boolean;
  websiteSku: string;
  sellerEmail?: string;
  shopName?: string;
  sellerLocation?: string;
  isAdminVerifiedSeller?: boolean;
  images?: string[];
  reviews?: ProductReviewItem[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
  addedFrom: 'web' | 'mobile_app' | 'shared_room';
  addedBy?: string;
  timestamp: number;
}

export type OrderStatus = 'order_placed' | 'accepted' | 'processing' | 'shipped' | 'out_for_delivery' | 'delivered' | 'declined' | 'completed';
export type PaymentStatus = 'paid' | 'pending' | 'failed';
export type ShipmentStatus = 'not_shipped' | 'in_transit' | 'out_for_delivery' | 'delivered';

export interface LocationHistoryItem {
  location: string;
  timestamp: string;
  status: ShipmentStatus;
  note?: string;
}

export interface CustomerNotificationItem {
  id: string;
  timestamp: string;
  orderId: string;
  orderNumber: string;
  title: string;
  message: string;
  read: boolean;
}

export interface OwnerNotificationItem {
  id: string;
  orderId: string;
  timestamp: string;
  recipient: string;
  subject: string;
  body: string;
  orderSummary: any;
  actionRequired: boolean;
}

export interface OrderTrackingChatMessage {
  id: string;
  orderId: string;
  orderNumber: string;
  senderRole: 'seller' | 'customer';
  senderName: string;
  senderEmail: string;
  message: string;
  location?: string;
  trackingNumber?: string;
  carrier?: string;
  statusUpdate?: string;
  timestamp: string;
}

export interface ReturnLocationCheckpoint {
  id?: string;
  location: string;
  status: string;
  note?: string;
  timestamp: string;
  updatedBy?: string;
}

export interface OrderReturnRequest {
  id: string;
  ticketNumber: string;
  accessKey: string;
  requestType: 'return' | 'replacement';
  orderId: string;
  orderNumber: string;
  productId?: string;
  productName: string;
  productImage?: string;
  productPrice?: number;
  productQuantity?: number;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  sellerEmail?: string;
  shopName?: string;
  sellerShopName?: string;
  qualityRating: number;
  reasons: string[];
  customerCareResponseIssue: 'none' | 'no_response' | 'bad_quality_response' | 'both';
  whyReturning: string;
  status: 'requested' | 'approved' | 'pickup_scheduled' | 'return_in_transit' | 'replacement_dispatched' | 'completed' | 'rejected';
  adminNotes?: string;
  returnStep?: 1 | 2 | 3 | 4 | 5;
  returnCurrentLocation?: string;
  sellerReturnAddress?: string;
  returnCarrier?: string;
  returnTrackingNumber?: string;
  sellerInformedAt?: string;
  returnLocationHistory?: ReturnLocationCheckpoint[];
  sentToSellerPortal?: boolean;
  sentToAdminDashboard?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  adminDiscount?: number;
  adminDiscountRate?: number;
  couponDiscount?: number;
  tax?: number;
  taxRate?: number;
  shipping: number;
  total: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
  shippingAddress: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
  };
  paymentMethod: 'google_pay' | 'card' | 'cod';
  paymentStatus: PaymentStatus;
  paymentDetails?: {
    gateway: string;
    paymentIntentId?: string;
    transactionId?: string;
    verifiedAt?: string;
  };
  orderStatus: OrderStatus;
  status: 'pending' | 'synced_to_web' | 'processing' | 'shipped' | 'delivered' | 'order_placed';
  shipmentStatus: ShipmentStatus;
  currentLocation?: string;
  locationHistory?: LocationHistoryItem[];
  trackingChatMessages?: OrderTrackingChatMessage[];
  carrier?: string;
  createdAt: string;
  syncedToWebsiteUrl: string;
  trackingNumber: string;
  couponCode?: string;
  shippingCompany?: string;
  shippingMethod?: 'standard' | 'express' | 'free';
  notifications?: CustomerNotificationItem[];
  ownerNotifiedAt?: string;
  ownerActionAt?: string;
  sellerDecisions?: {
    [sellerEmail: string]: {
      shopName?: string;
      status: 'pending' | 'accepted' | 'declined';
      decisionAt?: string;
      reason?: string;
      itemsCount?: number;
      sellerSubtotal?: number;
    };
  };
  sellerNotificationsSent?: Array<{
    sellerEmail: string;
    sentAt: string;
    itemsCount: number;
    sellerSubtotal: number;
  }>;
  declinedAt?: string;
  deliveredAt?: string;
  sellerSelectedStep?: 1 | 2 | 3 | 4 | 5;
  returnRequests?: OrderReturnRequest[];
  productReviews?: Record<string, ProductReviewItem>;
}

export interface SellerOrderItem {
  orderId: string;
  orderNumber: string;
  createdAt: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  shipmentStatus: ShipmentStatus;
  sellerSelectedStep?: 1 | 2 | 3 | 4 | 5;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  customerName?: string;
  customerEmail?: string;
  items: CartItem[];
  sellerSubtotal: number;
  sellerDecision: 'pending' | 'accepted' | 'declined';
  sellerDecisionAt?: string;
  declinedAt?: string;
  deliveredAt?: string;
  shippingCompany?: string;
  trackingNumber?: string;
  currentLocation?: string;
  locationHistory?: LocationHistoryItem[];
  trackingChatMessages?: OrderTrackingChatMessage[];
  estimatedDeliveryDate?: string;
  returnRequests?: OrderReturnRequest[];
  productReviews?: Record<string, ProductReviewItem>;
}

export interface CustomerFavouriteItem {
  productId: string;
  savedAt: string;
}

export interface TwoWaySyncLog {
  id: string;
  timestamp: string;
  direction: 'web_to_app' | 'app_to_web' | 'bidirectional';
  action: 'cart_update' | 'order_synced' | 'inventory_refresh' | 'wishlist_sync' | 'ping';
  detail: string;
  status: 'success' | 'pending' | 'syncing';
}

export interface TwoWayConnectionConfig {
  websiteUrl: string;
  connected: boolean;
  autoSync: boolean;
  syncIntervalSeconds: number;
  apiToken: string;
  webhookUrl: string;
  lastSyncTime: number | null;
  latencyMs: number;
  totalSyncedItems: number;
}

export interface CollaborativeMember {
  id: string;
  name: string;
  avatar: string;
  role: 'host' | 'shopper';
  device: 'Mobile App' | 'dowith.com.free (Web)';
  active: boolean;
}

export interface PlayStoreListingData {
  appName: string;
  shortDescription: string;
  fullDescription: string;
  packageName: string;
  versionName: string;
  versionCode: number;
  category: string;
  contactEmail: string;
  privacyPolicyUrl: string;
  targetSdk: number;
  websiteDomain: string;
  sha256Fingerprint: string;
}

export interface DatabaseStatus {
  databaseEngine: string;
  databaseFilePath: string;
  persistent: boolean;
  clientLocalStorageBypassed: boolean;
  totalProducts: number;
  connectedWebsite: string;
  recommendedCloudEngines: Array<{
    name: string;
    description: string;
    setupGuide: string;
  }>;
}

export interface AdminSession {
  email: string;
  role: string;
  permissions: string[];
}

export const CURRENT_TERMS_VERSION = '2026-11-29-v1';
export const CURRENT_TERMS_EFFECTIVE_DATE = '29 November 2026';

export type UserStatus = 'active' | 'suspended' | 'banned';
export type UserRole = 'customer' | 'moderator' | 'admin';
export type LoginProviderType = 'google' | 'facebook' | 'apple' | 'instagram' | 'email';

export type AccountAccessStatus =
  | 'ACTIVE'
  | 'TERMS_PENDING'
  | 'TERMS_DECLINED'
  | 'RESTRICTED_WARNING'
  | 'RESTRICTED_SUSPENDED'
  | 'RESTRICTED_BANNED';

export type ModerationCategory =
  | 'sexually_explicit'
  | 'pornography'
  | 'sexual_harassment'
  | 'abusive_language'
  | 'threats'
  | 'hate_speech'
  | 'violent_threats'
  | 'scam_fraud'
  | 'child_exploitation'
  | 'illegal_prohibited'
  | 'spam_misleading'
  | 'safe';

export type ModerationSeverity = 'none' | 'low' | 'medium' | 'high' | 'critical';

export type ModerationContentType =
  | 'product_title'
  | 'product_description'
  | 'product_image'
  | 'product_listing'
  | 'seller_notification'
  | 'customer_message'
  | 'uploaded_content';

export interface ModerationRecord {
  id: string;
  userId: string;
  uid?: string;
  userEmail: string;
  userName?: string;
  contentType: ModerationContentType;
  contentReference: string;
  contentPreview?: string;
  violationCategory: ModerationCategory;
  severity: ModerationSeverity;
  decision: 'approved' | 'rejected' | 'flagged_for_review';
  reason: string;
  moderationEngine?: 'gemini_contextual' | 'gemini_vision' | 'policy_fallback';
  accountActionTaken: 'none' | 'warning' | 'suspended' | 'banned';
  timestamp: string;
  reviewedByOwner?: boolean;
  ownerReviewNote?: string;
  reviewedAt?: string;
}

export interface ModerationAppeal {
  id: string;
  userId: string;
  uid?: string;
  userEmail: string;
  userName: string;
  violationId?: string;
  accessStatusAtAppeal: AccountAccessStatus;
  appealReason: string;
  status: 'pending' | 'approved_reinstated' | 'rejected';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  ownerResponse?: string;
}

export interface LoginHistoryShortcut {
  id: string;
  userId: string;
  name: string;
  email: string;
  dob?: string;
  ageYears?: number;
  gender?: string;
  job?: string;
  phone?: string;
  phoneOtpVerified?: boolean;
  verifiedPhoneNumber?: string;
  phoneVerifiedAt?: string;
  alternatePhone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  location?: string;
  provider: LoginProviderType;
  avatarUrl?: string;
  lastLoginAt: string;
  loginCount: number;
}

export type AgeVerificationDocumentType =
  | 'aadhaar_card'
  | 'pan_card'
  | 'driving_license'
  | 'voter_card'
  | 'passport'
  | 'school_college_id'
  | 'other_gov_id';

export type AgeVerificationStatus = 'not_submitted' | 'pending' | 'verified' | 'unverified';

export interface AgeVerificationRecord {
  id: string;
  userId: string;
  uid?: string;
  userEmail: string;
  userName: string;
  documentType: AgeVerificationDocumentType;
  documentLabel: string;
  documentNumber: string;
  dateOfBirth?: string;
  ageYears?: number;
  documentImage?: string;
  status: AgeVerificationStatus;
  rejectionReason?: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface ManagedUser {
  id: string;
  uid?: string;
  email: string;
  name: string;
  dob?: string;
  ageYears?: number;
  gender?: string;
  job?: string;
  phone?: string;
  phoneOtpVerified?: boolean;
  verifiedPhoneNumber?: string;
  phoneVerifiedAt?: string;
  alternatePhone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  location?: string;
  loginProvider?: LoginProviderType;
  avatarUrl?: string;
  loginCount?: number;
  role: UserRole;
  status: UserStatus;
  accessStatus?: AccountAccessStatus;
  termsAccepted?: boolean;
  termsVersion?: string;
  termsAcceptedAt?: string;
  termsDeclinedAt?: string;
  ageVerificationStatus?: AgeVerificationStatus;
  ageVerificationDocType?: AgeVerificationDocumentType;
  ageVerificationDocLabel?: string;
  ageVerificationDocNumber?: string;
  ageVerificationDob?: string;
  ageVerificationImage?: string;
  ageVerificationSubmittedAt?: string;
  ageVerificationReviewedAt?: string;
  ageVerificationReviewedBy?: string;
  ageVerificationRejectionReason?: string;
  violationCount?: number;
  lastViolationAt?: string;
  lastViolationCategory?: ModerationCategory;
  lastViolationId?: string;
  restrictionNotice?: string;
  statusReason?: string;
  statusUpdatedAt?: string;
  statusUpdatedBy?: string;
  registeredAt: string;
  lastActiveAt: string;
  totalOrdersCount: number;
  totalSpent: number;
  isBlocked?: boolean;
  blockedAt?: string;
  blockedUntil?: string | null;
  blockDurationLabel?: string;
  visitorId?: string;
  totalAppViewSeconds?: number;
}

export interface AdminAuditLog {
  id: string;
  timestamp: string;
  adminEmail: string;
  action: 'SUSPEND' | 'UNSUSPEND' | 'BAN' | 'CREATE' | 'STATUS_CHANGE' | 'TERMS_DECLINED' | 'MODERATION_RESTRICT' | 'OWNER_REINSTATE';
  targetUserId: string;
  targetUserEmail: string;
  reason: string;
  previousStatus: UserStatus;
  newStatus: UserStatus;
  ip?: string;
}

export interface GstTaxConfig {
  gstin: string;
  businessLegalName: string;
  stateName: string;
  stateCode: string;
  defaultRate: number;
  defaultDiscountRate?: number;
  taxInclusive: boolean;
  hsnCode: string;
  showTaxInvoiceBreakdown: boolean;
  taxType: 'intra_state' | 'inter_state';
}

export interface CouponCode {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number; // percentage (e.g. 20 for 20%) or fixed currency amount (e.g. 25 for $25)
  minOrderValue?: number; // minimum subtotal required to apply
  maxDiscount?: number; // max ceiling discount for percentage coupons
  category?: 'all' | ProductCategory;
  expiryDate?: string; // YYYY-MM-DD or empty
  isActive: boolean;
  usageCount: number;
  createdAt: string;
}

export interface ShippingCompany {
  id: string;
  name: string;
  code: string;
  serviceType: string;
  standardDays: string;
  expressDays: string;
  standardPrice: number;
  expressPrice: number;
  trackingUrlPattern: string; // e.g. https://www.bluedart.com/tracking?track={TRACK}
  isActive: boolean;
  isDefault: boolean;
  badge?: string;
  supportPhone?: string;
}

export interface ShippingConfig {
  selectedCompanyId: string;
  standardShippingPrice: number;
  expressShippingPrice: number;
  freeShippingThreshold: number;
  enableExpressShipping: boolean;
  originCity: string;
  originState: string;
  originPincode: string;
  companies: ShippingCompany[];
}

export interface SellerActionLogItem {
  id: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface SellerDetails {
  id?: string;
  shopName: string;
  sellerLocation: string;
  phoneNumber: string;
  emailAddress: string;
  shippingDetails: string;
  pickupAddress: string;
  returnAddress: string;
  isComplete: boolean;
  status?: 'active' | 'blocked';
  isBlocked?: boolean;
  blockedReason?: string;
  blockedAt?: string;
  blockedBy?: string;
  isAdminVerified?: boolean;
  verifiedAt?: string;
  verifiedBy?: string;
  createdAt?: string;
  updatedAt?: string;
  lastActiveAt?: string;
  totalTimeSpentSeconds?: number;
  launchedProductsCount?: number;
  launchedProducts?: Product[];
  actionsHistory?: SellerActionLogItem[];
}

export type SellerAccountRecord = SellerDetails;

export interface ShopFollowInfo {
  shopId: string;
  shopName: string;
  followerCount: number;
  isFollowing: boolean;
}

export type ComplaintIssueType =
  | 'damaged_product'
  | 'defective_item'
  | 'wrong_item'
  | 'missing_parts'
  | 'quality_issue'
  | 'counterfeit_fake'
  | 'delayed_delivery'
  | 'other';

export type ComplaintResolution = 'replacement' | 'refund' | 'repair' | 'investigation';

export type ComplaintStatus = 'open' | 'under_review' | 'in_progress' | 'resolved' | 'rejected';

export interface ProductComplaint {
  id: string;
  ticketNumber: string;
  productId?: string;
  productName: string;
  productSku?: string;
  productImage?: string;
  orderNumber?: string;
  complaintType: ComplaintIssueType;
  complaintTitle: string;
  description: string;
  desiredResolution: ComplaintResolution;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt?: string;
  resolutionNotes?: string;
  ownerAlertSent?: boolean;
}

export type NotificationTargetPage = 'inbox' | 'home' | 'orders' | 'cart' | 'coupons' | 'follow_shop';

export interface NotificationReplyItem {
  id: string;
  notificationId: string;
  userId?: string;
  userEmail: string;
  userName: string;
  visitorId?: string;
  message: string;
  replyNumber: 1 | 2;
  createdAt: string;
}

export interface UserNotificationItem {
  id: string;
  title: string;
  message: string;
  targetPage: NotificationTargetPage;
  recipientType: 'all' | 'selected';
  senderName: string;
  createdAt: string;
  updatedAt?: string;
  isEdited?: boolean;
  expiresAt?: string;
  isRead: boolean;
  readAt: string | null;
  userReplies?: NotificationReplyItem[];
  userReplyCount?: number;
  canReply?: boolean;
}

export interface NotificationDeliverySummary {
  totalTargetUsers: number;
  pushAttempted: number;
  pushDelivered: number;
  pushFailed: number;
  inAppDelivered: number;
  readCount: number;
}

export interface AdminSentNotificationRecord {
  id: string;
  title: string;
  message: string;
  targetPage?: NotificationTargetPage;
  recipientType: 'all' | 'selected';
  recipients: string[];
  senderName: string;
  senderEmail: string;
  createdAt: string;
  updatedAt?: string;
  isEdited?: boolean;
  expiresAt?: string;
  status: 'sending' | 'sent' | 'delivered_in_app_only' | 'partial_push' | 'failed';
  readBy: Record<string, string>;
  deliverySummary: NotificationDeliverySummary;
  replies?: NotificationReplyItem[];
}

export interface NotificationRecipientSummary {
  id: string;
  name: string;
  email: string;
  status: string;
  notificationsEnabled: boolean;
  hasPushSubscription: boolean;
  deviceCount: number;
}

export interface UserNotificationPreferences {
  identifier: string;
  userEmail?: string;
  userId?: string;
  enabled: boolean;
  announcements: boolean;
  orderUpdates: boolean;
  promotions: boolean;
  permissionPromptAnswered: boolean;
  updatedAt: string;
}

export type AdminSellerSettingAccessEventType =
  | 'pin_prompt_opened'
  | 'unlocked'
  | 'invalid_pin_attempt';

export interface AdminSellerSettingAccessHistoryItem {
  timestamp: string;
  eventType: AdminSellerSettingAccessEventType;
  detail: string;
  source?: string;
}

export interface AdminSellerSettingAccessRecord {
  id: string;
  accountKey: string;
  userId?: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  loginProvider?: string;
  avatarUrl?: string;
  accessStatus: AdminSellerSettingAccessEventType;
  lastAction: string;
  source: string;
  openCount: number;
  unlockedCount: number;
  failedPinCount: number;
  firstOpenedAt: string;
  lastOpenedAt: string;
  lastUnlockedAt?: string;
  ip?: string;
  history: AdminSellerSettingAccessHistoryItem[];
}
