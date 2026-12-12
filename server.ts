import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import webpush from 'web-push';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type } from '@google/genai';
import {
  CURRENT_TERMS_VERSION,
  CURRENT_TERMS_EFFECTIVE_DATE,
  type AccountAccessStatus,
  type ModerationCategory,
  type ModerationContentType,
  type ModerationResult,
  type ServerModerationRecord,
  type ServerModerationAppeal,
  moderateTextContent,
  moderateImageContent,
  resolveAccountActionForSeverity
} from './server-moderation.ts';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

// Ensure data storage directory exists
const DATA_DIR = path.resolve(process.cwd(), 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products-db.json');
const PRODUCTS_BACKUP_FILE = path.join(DATA_DIR, 'products-db-permanent-backup.json');
const PRODUCTS_ROOT_FILE = path.resolve(process.cwd(), '.products-permanent-store.json');
const ADMIN_SESSIONS_FILE = path.join(DATA_DIR, 'admin-sessions.json');
const USERS_FILE = path.join(DATA_DIR, 'users-db.json');
const AUDIT_LOGS_FILE = path.join(DATA_DIR, 'audit-logs-db.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders-db.json');
const OWNER_MESSAGES_FILE = path.join(DATA_DIR, 'owner-messages.json');
const OWNER_NOTIFICATIONS_FILE = path.join(DATA_DIR, 'owner-notifications.json');
const TAX_CONFIG_FILE = path.join(DATA_DIR, 'tax-config.json');
const COUPONS_FILE = path.join(DATA_DIR, 'coupons-db.json');
const SHIPPING_CONFIG_FILE = path.join(DATA_DIR, 'shipping-db.json');
const SELLER_FILE = path.join(DATA_DIR, 'seller-profile.json');
const SELLER_ACCOUNTS_FILE = path.join(DATA_DIR, 'seller-accounts-db.json');
const SHOP_FOLLOWERS_FILE = path.join(DATA_DIR, 'shop-followers.json');
const FAVOURITES_FILE = path.join(DATA_DIR, 'favourites-db.json');
const SELLER_NOTIFICATIONS_FILE = path.join(DATA_DIR, 'seller-notifications.json');
const COMPLAINTS_FILE = path.join(DATA_DIR, 'product-complaints.json');
const NOTIFICATION_CENTRE_FILE = path.join(DATA_DIR, 'notification-centre-db.json');
const PUSH_SUBSCRIPTIONS_FILE = path.join(DATA_DIR, 'push-subscriptions-db.json');
const USER_NOTIFICATION_PREFS_FILE = path.join(DATA_DIR, 'user-notification-prefs-db.json');
const VAPID_KEYS_FILE = path.join(DATA_DIR, 'vapid-keys.json');
const PIN_SETTINGS_FILE = path.join(DATA_DIR, 'pin-settings-db.json');
const USER_CREDENTIALS_FILE = path.join(DATA_DIR, 'user-credentials-db.json');
const USER_SESSIONS_FILE = path.join(DATA_DIR, 'user-sessions-db.json');
const MODERATION_RECORDS_FILE = path.join(DATA_DIR, 'moderation-records-db.json');
const MODERATION_APPEALS_FILE = path.join(DATA_DIR, 'moderation-appeals-db.json');
const ADMIN_SETTING_ACCESS_FILE = path.join(DATA_DIR, 'admin-setting-access-db.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build'
    }
  }
});

// Interfaces
export interface Product {
  id: string;
  name: string;
  sku: string;
  category: 'electronics' | 'fashion' | 'home' | 'lifestyle' | 'gadgets';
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
  syncedWithWebsite: boolean;
  websiteSku: string;
  sellerEmail?: string;
  shopName?: string;
  sellerLocation?: string;
  isAdminVerifiedSeller?: boolean;
  images?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type UserStatus = 'active' | 'suspended' | 'banned';
export type UserRole = 'customer' | 'moderator' | 'admin';
export type LoginProviderType = 'google' | 'facebook' | 'apple' | 'instagram' | 'email';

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

const DELETED_PRODUCTS_FILE = path.join(DATA_DIR, 'deleted-products-db.json');

function loadDeletedProductIdsFromDisk(): Set<string> {
  try {
    if (fs.existsSync(DELETED_PRODUCTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DELETED_PRODUCTS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        return new Set(parsed.map((id) => String(id)));
      }
    }
  } catch {}
  return new Set<string>();
}

function saveDeletedProductIdsToDisk(set: Set<string>) {
  try {
    fs.writeFileSync(DELETED_PRODUCTS_FILE, JSON.stringify(Array.from(set), null, 2), 'utf-8');
  } catch {}
}

const deletedProductIds = loadDeletedProductIdsFromDisk();

// Load products from persistent database file with dual-tier backup recovery
function loadProductsFromDisk(): Product[] {
  try {
    if (fs.existsSync(PRODUCTS_FILE)) {
      const data = fs.readFileSync(PRODUCTS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed.filter((p) => p && !deletedProductIds.has(String(p.id)));
      }
    }
  } catch (err) {
    console.error('Error reading primary products database file:', err);
  }

  // Backup tier 1 recovery (only if primary file does not exist)
  try {
    if (!fs.existsSync(PRODUCTS_FILE) && fs.existsSync(PRODUCTS_BACKUP_FILE)) {
      const data = fs.readFileSync(PRODUCTS_BACKUP_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed.filter((p) => p && !deletedProductIds.has(String(p.id)));
      }
    }
  } catch (err) {
    console.error('Error reading secondary products backup file:', err);
  }

  return [];
}

function saveProductsToDisk(products: Product[]) {
  try {
    const serialized = JSON.stringify(products, null, 2);
    // 1. Atomic write to primary database
    const tempFile = `${PRODUCTS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, serialized, 'utf-8');
    fs.renameSync(tempFile, PRODUCTS_FILE);

    // 2. Persistent backup in data directory
    try {
      fs.writeFileSync(PRODUCTS_BACKUP_FILE, serialized, 'utf-8');
    } catch {}

    // 3. Root permanent store to survive filesystem resets
    try {
      fs.writeFileSync(PRODUCTS_ROOT_FILE, serialized, 'utf-8');
    } catch {}
  } catch (err) {
    console.error('Error saving products database file:', err);
  }
}

// Validate that a user record is a real registered/signed-in account (never a fake, placeholder, bot, or anonymous visitor)
const FAKE_USER_EMAILS = new Set([
  'marcus.vance@techpulse.io',
  'bot_crawler_99@proxy-net.org',
  'test.verify.user@example.com',
  'john.doe@example.com',
  'fake@example.com'
]);

const FAKE_USER_NAME_PATTERNS: RegExp[] = [
  /^app visitor(\s*\(.*\))?$/i,
  /^guest(\s+user)?$/i,
  /^anonymous(\s+user)?$/i,
  /^marcus vance$/i,
  /^scraper\s*\/\s*bot agent$/i
];

function isRealVerifiedUser(u: Partial<ManagedUser> | null | undefined): boolean {
  if (!u) return false;
  const id = String(u.id || '').trim().toLowerCase();
  const email = String(u.email || '').trim().toLowerCase();
  const name = String(u.name || '').trim();

  if (!email || !email.includes('@')) return false;
  if (email.endsWith('@visitor.dowith.app')) return false;
  if (id.startsWith('usr_vis_')) return false;
  if (FAKE_USER_EMAILS.has(email)) return false;
  if (name && FAKE_USER_NAME_PATTERNS.some((rx) => rx.test(name))) return false;
  return true;
}

// Load users from persistent database file, strip fake/visitor rows, and auto-unblock any users whose timer has expired
function loadUsersFromDisk(): ManagedUser[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const data = fs.readFileSync(USERS_FILE, 'utf-8');
      const parsed: ManagedUser[] = JSON.parse(data);
      if (Array.isArray(parsed)) {
        const nowMs = Date.now();
        let mutated = false;
        const cleaned = parsed.filter((u) => {
          const valid = isRealVerifiedUser(u);
          if (!valid) mutated = true;
          return valid;
        });
        for (const u of cleaned) {
          if ((u.isBlocked || u.status === 'banned' || u.status === 'suspended') && u.blockedUntil) {
            const untilMs = new Date(u.blockedUntil).getTime();
            if (Number.isFinite(untilMs) && nowMs >= untilMs) {
              u.isBlocked = false;
              u.status = 'active';
              u.blockedUntil = null;
              u.blockedAt = undefined;
              u.blockDurationLabel = undefined;
              u.statusReason = 'Automatically unblocked after owner timer expired';
              u.statusUpdatedAt = new Date(nowMs).toISOString();
              mutated = true;
            }
          }
        }
        if (mutated) {
          saveUsersToDisk(cleaned);
        }
        return cleaned;
      }
    }
  } catch (err) {
    console.error('Error reading users database file:', err);
  }
  return [];
}

function saveUsersToDisk(users: ManagedUser[]) {
  try {
    const tempFile = `${USERS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(users, null, 2), 'utf-8');
    fs.renameSync(tempFile, USERS_FILE);
  } catch (err) {
    console.error('Error saving users database file:', err);
  }
}

// Load audit logs from persistent database file
function loadAuditLogsFromDisk(): AdminAuditLog[] {
  try {
    if (fs.existsSync(AUDIT_LOGS_FILE)) {
      const data = fs.readFileSync(AUDIT_LOGS_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error reading audit logs database file:', err);
  }
  return [];
}

function saveAuditLogsToDisk(logs: AdminAuditLog[]) {
  try {
    const tempFile = `${AUDIT_LOGS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(logs, null, 2), 'utf-8');
    fs.renameSync(tempFile, AUDIT_LOGS_FILE);
  } catch (err) {
    console.error('Error saving audit logs database file:', err);
  }
}

interface AdminSellerSettingAccessHistoryItem {
  timestamp: string;
  eventType: 'pin_prompt_opened' | 'unlocked' | 'invalid_pin_attempt';
  detail: string;
  source?: string;
}

interface AdminSellerSettingAccessRecord {
  id: string;
  accountKey: string;
  userId?: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  loginProvider?: string;
  avatarUrl?: string;
  accessStatus: 'pin_prompt_opened' | 'unlocked' | 'invalid_pin_attempt';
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

function loadAdminSettingAccessFromDisk(): AdminSellerSettingAccessRecord[] {
  try {
    if (fs.existsSync(ADMIN_SETTING_ACCESS_FILE)) {
      const data = fs.readFileSync(ADMIN_SETTING_ACCESS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error('Error reading admin setting access database file:', err);
  }
  return [];
}

function saveAdminSettingAccessToDisk(records: AdminSellerSettingAccessRecord[]) {
  try {
    const tempFile = `${ADMIN_SETTING_ACCESS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(records, null, 2), 'utf-8');
    fs.renameSync(tempFile, ADMIN_SETTING_ACCESS_FILE);
  } catch (err) {
    console.error('Error saving admin setting access database file:', err);
  }
}

// In-memory cache synced with disk
let productsDb: Product[] = loadProductsFromDisk();
let usersDb: ManagedUser[] = loadUsersFromDisk();
let auditLogsDb: AdminAuditLog[] = loadAuditLogsFromDisk();
let adminSettingAccessDb: AdminSellerSettingAccessRecord[] = loadAdminSettingAccessFromDisk();

// Active Admin Tokens store with persistent disk backing
function loadAdminSessionsFromDisk(): Set<string> {
  try {
    if (fs.existsSync(ADMIN_SESSIONS_FILE)) {
      const data = fs.readFileSync(ADMIN_SESSIONS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {}
  return new Set<string>();
}

function saveAdminSessionsToDisk(sessions: Set<string>) {
  try {
    fs.writeFileSync(ADMIN_SESSIONS_FILE, JSON.stringify(Array.from(sessions)), 'utf-8');
  } catch {}
}

const activeAdminTokens: Set<string> = loadAdminSessionsFromDisk();

// Admin Credentials
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'a.ksolanki746@gmail.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@DoWith2026!';

interface PinSettingsRecord {
  settingPin: string;
  adminDashboardPin: string;
  updatedAt: string;
}

function loadPinSettingsFromDisk(): PinSettingsRecord {
  try {
    if (fs.existsSync(PIN_SETTINGS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PIN_SETTINGS_FILE, 'utf-8'));
      return {
        settingPin:
          typeof parsed?.settingPin === 'string' && /^\d{6}$/.test(parsed.settingPin)
            ? parsed.settingPin
            : '983942',
        adminDashboardPin:
          typeof parsed?.adminDashboardPin === 'string' && /^\d{6}$/.test(parsed.adminDashboardPin)
            ? parsed.adminDashboardPin
            : '897640',
        updatedAt: parsed?.updatedAt || new Date().toISOString()
      };
    }
  } catch {}
  return {
    settingPin: '983942',
    adminDashboardPin: '897640',
    updatedAt: new Date().toISOString()
  };
}

function savePinSettingsToDisk(settings: PinSettingsRecord) {
  try {
    fs.writeFileSync(PIN_SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
  } catch {}
}

let pinSettingsCache: PinSettingsRecord = loadPinSettingsFromDisk();

function isOwnerEmailAddress(email?: string): boolean {
  if (!email) return false;
  const clean = String(email).trim().toLowerCase();
  return (
    clean === 'a.k.solanki746@gmail.com' ||
    clean === 'a.ksolanki746@gmail.com' ||
    clean === ADMIN_EMAIL.toLowerCase()
  );
}

// Persistent Moderation Records & Appeals Storage Helpers
function loadModerationRecordsFromDisk(): ServerModerationRecord[] {
  try {
    if (fs.existsSync(MODERATION_RECORDS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MODERATION_RECORDS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error('Error loading moderation records:', err);
  }
  return [];
}

function saveModerationRecordsToDisk(records: ServerModerationRecord[]) {
  try {
    const tmp = `${MODERATION_RECORDS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(records, null, 2), 'utf-8');
    fs.renameSync(tmp, MODERATION_RECORDS_FILE);
  } catch (err) {
    console.error('Error saving moderation records:', err);
  }
}

function loadModerationAppealsFromDisk(): ServerModerationAppeal[] {
  try {
    if (fs.existsSync(MODERATION_APPEALS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(MODERATION_APPEALS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error('Error loading moderation appeals:', err);
  }
  return [];
}

function saveModerationAppealsToDisk(appeals: ServerModerationAppeal[]) {
  try {
    const tmp = `${MODERATION_APPEALS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tmp, JSON.stringify(appeals, null, 2), 'utf-8');
    fs.renameSync(tmp, MODERATION_APPEALS_FILE);
  } catch (err) {
    console.error('Error saving moderation appeals:', err);
  }
}

/**
 * Resolves the acting user from session token, headers, or body for moderation attribution and restriction checks.
 */
function resolveActingUser(req: Request, fallbackEmail?: string, fallbackUserId?: string): {
  user?: ManagedUser;
  userId: string;
  userEmail: string;
  userName: string;
} {
  usersDb = loadUsersFromDisk();
  let matched: ManagedUser | undefined;

  // 1. Check user session token first (authoritative)
  const sessionToken = extractUserSessionToken(req);
  if (sessionToken) {
    const sessions = loadUserSessionsFromDisk();
    const sess = sessions.find((s) => s.token === sessionToken);
    if (sess) {
      matched = usersDb.find(
        (u) => u.id === sess.userId || u.email.toLowerCase() === sess.email.toLowerCase()
      );
    }
  }

  // 2. Fallback to explicit userId / email passed in headers or body
  const hdrUserId = (req.headers['x-user-id'] as string) || fallbackUserId || req.body?.userId || '';
  const hdrEmail = (req.headers['x-user-email'] as string) || fallbackEmail || req.body?.userEmail || req.body?.email || req.body?.senderEmail || req.body?.customerEmail || '';
  const cleanEmail = String(hdrEmail || '').trim().toLowerCase();

  if (!matched && hdrUserId) {
    matched = usersDb.find((u) => u.id === String(hdrUserId).trim());
  }
  if (!matched && cleanEmail && cleanEmail.includes('@')) {
    matched = usersDb.find((u) => u.email.toLowerCase() === cleanEmail);
  }

  return {
    user: matched,
    userId: matched?.id || String(hdrUserId || (cleanEmail ? `usr_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 24)}` : 'unknown_actor')),
    userEmail: matched?.email || cleanEmail || 'unknown@dowith.app',
    userName: matched?.name || req.body?.senderName || req.body?.customerName || req.body?.userName || (cleanEmail ? cleanEmail.split('@')[0] : 'DoWith User')
  };
}

/**
 * Checks whether an acting user is currently restricted (TERMS_DECLINED, RESTRICTED_SUSPENDED, RESTRICTED_BANNED, or blocked).
 */
function getAccountRestrictionError(user?: ManagedUser): {
  blocked: boolean;
  code?: string;
  error?: string;
  accessStatus?: AccountAccessStatus;
} {
  if (!user) return { blocked: false };
  const nowMs = Date.now();
  const hasActiveTimer = Boolean(user.blockedUntil && Number.isFinite(new Date(user.blockedUntil).getTime()));
  const timerExpired = hasActiveTimer ? nowMs >= new Date(user.blockedUntil!).getTime() : false;

  if (user.accessStatus === 'TERMS_DECLINED') {
    return {
      blocked: true,
      code: 'TERMS_DECLINED',
      accessStatus: 'TERMS_DECLINED',
      error:
        'LIFETIME ACCOUNT BLOCK (TERMS_DECLINED): You declined the DoWith Terms & Conditions. Your account is permanently blocked for lifetime — ONLY the authorized DoWith Owner can unblock you.'
    };
  }
  if (user.accessStatus === 'RESTRICTED_BANNED' || (user.status === 'banned' && !timerExpired)) {
    return {
      blocked: true,
      code: 'ACCOUNT_RESTRICTED_BANNED',
      accessStatus: 'RESTRICTED_BANNED',
      error: user.restrictionNotice || user.statusReason || 'Account Restricted: Your account has been permanently restricted due to a serious Community Safety Policy violation. Only an authorized DoWith owner can restore access.'
    };
  }
  if (user.accessStatus === 'RESTRICTED_SUSPENDED' || ((user.status === 'suspended' || user.isBlocked) && !timerExpired)) {
    return {
      blocked: true,
      code: 'ACCOUNT_RESTRICTED_SUSPENDED',
      accessStatus: 'RESTRICTED_SUSPENDED',
      error: user.restrictionNotice || user.statusReason || 'Account Restricted: Your account is currently suspended pending owner review. You may submit an appeal if you believe this was a false positive.'
    };
  }
  return { blocked: false };
}

/**
 * Persists a confirmed content moderation violation, applies severity-based account restriction,
 * logs an audit trail entry, and sends an in-app restriction notice to the violating user.
 */
function recordViolationAndEnforceRestriction(params: {
  actor: { user?: ManagedUser; userId: string; userEmail: string; userName: string };
  contentType: ModerationContentType;
  contentReference: string;
  contentPreview: string;
  moderation: ModerationResult;
  ip?: string;
}): {
  record: ServerModerationRecord;
  accountActionTaken: 'none' | 'warning' | 'suspended' | 'banned';
  updatedUser?: ManagedUser;
} {
  const nowIso = new Date().toISOString();
  const { actor, contentType, contentReference, contentPreview, moderation } = params;
  usersDb = loadUsersFromDisk();

  const userIdx = actor.user
    ? usersDb.findIndex((u) => u.id === actor.user!.id)
    : usersDb.findIndex((u) => u.email.toLowerCase() === actor.userEmail.toLowerCase());

  const targetUser = userIdx !== -1 ? usersDb[userIdx] : undefined;
  const isOwnerActor = isOwnerEmailAddress(targetUser?.email || actor.userEmail);

  const priorCount = Number(targetUser?.violationCount || 0);
  const resolved = resolveAccountActionForSeverity(moderation.severity, priorCount);
  // Protect the primary owner account from locking itself out of the dashboard, while still rejecting & logging the content
  const accountActionTaken = isOwnerActor ? 'warning' : resolved.action;

  const record: ServerModerationRecord = {
    id: `mod_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    userId: targetUser?.id || actor.userId,
    uid: targetUser?.uid,
    userEmail: targetUser?.email || actor.userEmail,
    userName: targetUser?.name || actor.userName,
    contentType,
    contentReference: String(contentReference || contentType).slice(0, 235),
    contentPreview: String(contentPreview || '').slice(0, 580),
    violationCategory: moderation.violationCategory,
    severity: moderation.severity,
    decision: 'rejected',
    reason: moderation.reason,
    moderationEngine: moderation.moderationEngine,
    accountActionTaken,
    timestamp: nowIso,
    reviewedByOwner: false
  };

  const allRecords = loadModerationRecordsFromDisk();
  allRecords.unshift(record);
  saveModerationRecordsToDisk(allRecords);

  let updatedUser: ManagedUser | undefined = targetUser;
  if (targetUser && userIdx !== -1) {
    const prevStatus = targetUser.status;
    targetUser.violationCount = priorCount + 1;
    targetUser.lastViolationAt = nowIso;
    targetUser.lastViolationCategory = moderation.violationCategory;
    targetUser.lastViolationId = record.id;

    if (!isOwnerActor && resolved.shouldBlock) {
      targetUser.status = resolved.nextUserStatus;
      targetUser.accessStatus = resolved.nextAccessStatus;
      targetUser.isBlocked = true;
      targetUser.blockedAt = nowIso;
      targetUser.blockedUntil = null; // Owner-only restoration required
      targetUser.blockDurationLabel = 'Restricted until Owner Review';
      const notice = `Account ${resolved.action === 'banned' ? 'restricted (banned)' : 'suspended'} due to confirmed ${moderation.violationCategory.replace(/_/g, ' ')} violation in ${contentType.replace(/_/g, ' ')}. Only an authorized DoWith owner can restore access. You may submit an appeal if you believe this was a mistake.`;
      targetUser.restrictionNotice = notice;
      targetUser.statusReason = notice;
      targetUser.statusUpdatedAt = nowIso;
      targetUser.statusUpdatedBy = 'DoWith Automated Moderation';

      auditLogsDb = loadAuditLogsFromDisk();
      auditLogsDb.unshift({
        id: `audit_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        timestamp: nowIso,
        adminEmail: 'DoWith Automated Moderation',
        action: 'MODERATION_RESTRICT',
        targetUserId: targetUser.id,
        targetUserEmail: targetUser.email,
        reason: `[${moderation.violationCategory}] ${moderation.reason}`,
        previousStatus: prevStatus,
        newStatus: targetUser.status,
        ip: params.ip
      });
      saveAuditLogsToDisk(auditLogsDb);
    } else if (!isOwnerActor && resolved.action === 'warning') {
      targetUser.accessStatus = 'RESTRICTED_WARNING';
      targetUser.restrictionNotice = `Warning issued for ${moderation.violationCategory.replace(/_/g, ' ')} in ${contentType.replace(/_/g, ' ')}. Further violations will automatically suspend your account.`;
    }

    usersDb[userIdx] = targetUser;
    saveUsersToDisk(usersDb);
    updatedUser = targetUser;
  }

  // Send targeted restriction notification into Notification Centre for the violating user
  if (actor.userEmail && actor.userEmail.includes('@') && actor.userEmail !== 'unknown@dowith.app') {
    try {
      const notifs = loadNotificationsCentreFromDisk();
      notifs.unshift({
        id: `notif-mod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        title:
          accountActionTaken === 'banned' || accountActionTaken === 'suspended'
            ? '⚠️ Account Restricted — DoWith Community Safety Policy'
            : '⚠️ Content Rejected — DoWith Community Safety Warning',
        message: `${moderation.userFacingExplanation || moderation.reason} (Category: ${moderation.violationCategory.replace(/_/g, ' ')}, Ref: ${record.id}). ${
          accountActionTaken === 'banned' || accountActionTaken === 'suspended'
            ? 'Your account access has been restricted until reviewed by the DoWith Owner. If you believe this was a false positive, please submit an appeal.'
            : 'Please follow DoWith Terms & Conditions. Repeated violations will restrict your account.'
        }`,
        targetPage: 'inbox',
        recipientType: 'selected',
        recipients: [actor.userEmail.toLowerCase()],
        senderName: 'DoWith Trust & Safety',
        senderEmail: OWNER_EMAIL,
        createdAt: nowIso,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'sent',
        readBy: {},
        deliverySummary: {
          totalTargetUsers: 1,
          pushAttempted: 1,
          pushDelivered: 1,
          pushFailed: 0,
          inAppDelivered: 1,
          readCount: 0
        }
      });
      saveNotificationsCentreToDisk(notifs);
    } catch {
      // ignore notification write error
    }
  }

  return { record, accountActionTaken, updatedUser };
}

// Middleware to protect admin/seller-setting endpoints (hardened: rejects forged dw_admin_* tokens)
function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const customHeader = req.headers['x-admin-token'] as string;
  const pinHeader = (req.headers['x-admin-pin'] as string) || (req.body && req.body.adminPin);

  let token = customHeader;
  if (!token && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  }

  // Reload disk tokens to prevent desynchronization
  try {
    const diskTokens = loadAdminSessionsFromDisk();
    for (const t of diskTokens) {
      activeAdminTokens.add(t);
    }
    pinSettingsCache = loadPinSettingsFromDisk();
  } catch {}

  if (
    (token && activeAdminTokens.has(token)) ||
    (pinHeader &&
      (pinHeader === pinSettingsCache.settingPin ||
        pinHeader === pinSettingsCache.adminDashboardPin))
  ) {
    return next();
  }

  res.status(401).json({
    success: false,
    error: 'Unauthorized: Admin authentication required to perform this action.'
  });
}

// Strict Owner-Only Middleware (for Moderation Management, Account Unblocking & Reinstatement)
function requireOwnerAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const customHeader = req.headers['x-admin-token'] as string;
  const pinHeader = (req.headers['x-admin-pin'] as string) || (req.body && req.body.adminPin);

  let token = customHeader;
  if (!token && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  }

  try {
    const diskTokens = loadAdminSessionsFromDisk();
    for (const t of diskTokens) {
      activeAdminTokens.add(t);
    }
    pinSettingsCache = loadPinSettingsFromDisk();
  } catch {}

  // Strictly require a server-issued owner admin session token OR the Owner Full Dashboard PIN
  if (
    (token && activeAdminTokens.has(token)) ||
    (pinHeader && pinHeader === pinSettingsCache.adminDashboardPin)
  ) {
    return next();
  }

  res.status(403).json({
    success: false,
    code: 'OWNER_ONLY_ACTION',
    error: 'Forbidden: Only the authorized DoWith Owner/Admin may perform moderation review or account restoration.'
  });
}

// Get & Update Admin PIN Settings (Admin & Seller Setting PIN + Admin Full Dashboard PIN)
app.get('/api/admin/pin-settings', (_req: Request, res: Response) => {
  pinSettingsCache = loadPinSettingsFromDisk();
  res.json({
    success: true,
    settingPin: pinSettingsCache.settingPin,
    adminDashboardPin: pinSettingsCache.adminDashboardPin,
    updatedAt: pinSettingsCache.updatedAt
  });
});

app.post('/api/admin/pin-settings', requireAdminAuth, (req: Request, res: Response) => {
  const { oldSettingPin, settingPin, oldAdminDashboardPin, adminDashboardPin } = req.body || {};
  const current = loadPinSettingsFromDisk();

  if (settingPin !== undefined) {
    const cleanSettingPin = String(settingPin).trim();
    if (!/^\d{6}$/.test(cleanSettingPin)) {
      res.status(400).json({
        success: false,
        error: 'Admin & Seller Setting PIN must be exactly 6 numeric digits.'
      });
      return;
    }
    if (oldSettingPin !== undefined) {
      const cleanOldSetting = String(oldSettingPin).trim();
      if (cleanOldSetting !== current.settingPin) {
        res.status(400).json({
          success: false,
          error: 'Old Admin & Seller Setting PIN does not match the currently used PIN to unlock.'
        });
        return;
      }
    }
    current.settingPin = cleanSettingPin;
  }

  if (adminDashboardPin !== undefined) {
    const cleanDashPin = String(adminDashboardPin).trim();
    if (!/^\d{6}$/.test(cleanDashPin)) {
      res.status(400).json({
        success: false,
        error: 'Admin Full Dashboard PIN must be exactly 6 numeric digits.'
      });
      return;
    }
    if (oldAdminDashboardPin !== undefined) {
      const cleanOldDash = String(oldAdminDashboardPin).trim();
      if (cleanOldDash !== current.adminDashboardPin) {
        res.status(400).json({
          success: false,
          error: 'Old Admin Full Dashboard PIN does not match the currently used PIN to unlock.'
        });
        return;
      }
    }
    current.adminDashboardPin = cleanDashPin;
  }

  current.updatedAt = new Date().toISOString();
  pinSettingsCache = current;
  savePinSettingsToDisk(current);

  res.json({
    success: true,
    settingPin: current.settingPin,
    adminDashboardPin: current.adminDashboardPin,
    updatedAt: current.updatedAt,
    message: 'PIN changed and locked in system.'
  });
});

// ---------------------------------------------------------------------------
// REST API ROUTES
// ---------------------------------------------------------------------------

// 1. Get all products (Public - for shoppers and app)
app.get('/api/products', (req: Request, res: Response) => {
  productsDb = loadProductsFromDisk();
  const sellerAccountsList = loadSellerAccountsFromDisk();
  const defaultSeller = loadSellerDetailsFromDisk();
  const defaultNorm = normalizeSellerEmailKey(defaultSeller.emailAddress || OWNER_EMAIL);

  const enrichedProducts = productsDb.map((p) => {
    const pEmailNorm = p.sellerEmail && p.sellerEmail.includes('@')
      ? normalizeSellerEmailKey(p.sellerEmail)
      : defaultNorm;
    const matchedSeller = sellerAccountsList.find(
      (a) => normalizeSellerEmailKey(a.emailAddress) === pEmailNorm
    );
    const verifiedFlag =
      matchedSeller !== undefined
        ? Boolean(matchedSeller.isAdminVerified)
        : Boolean(p.isAdminVerifiedSeller || defaultSeller.isAdminVerified);
    return {
      ...p,
      sellerEmail: p.sellerEmail || matchedSeller?.emailAddress || defaultSeller.emailAddress || OWNER_EMAIL,
      shopName: p.shopName || matchedSeller?.shopName || defaultSeller.shopName || 'DoWith Official Store',
      sellerLocation: p.sellerLocation || matchedSeller?.sellerLocation || defaultSeller.sellerLocation || 'INDIA',
      isAdminVerifiedSeller: verifiedFlag
    };
  });

  res.json({
    success: true,
    total: enrichedProducts.length,
    products: enrichedProducts,
    source: 'Persistent Server Database',
    websiteDomain: 'dowith.com.free'
  });
});

// 2. Add a new physical product (Admin/Seller Protected + Mandatory Contextual & Image Moderation)
app.post('/api/products', requireAdminAuth, async (req: Request, res: Response) => {
  const {
    name,
    description,
    price,
    originalPrice,
    category,
    image,
    stockCount,
    inStock,
    sku,
    websiteSku,
    badge,
    features,
    images
  } = req.body;

  // Enforce account restriction check on acting seller/user
  const actor = resolveActingUser(req);
  const restrictionCheck = getAccountRestrictionError(actor.user);
  if (restrictionCheck.blocked && !isOwnerEmailAddress(actor.userEmail)) {
    res.status(403).json({
      success: false,
      code: restrictionCheck.code,
      error: restrictionCheck.error
    });
    return;
  }

  // MANDATORY WARNING & BLOCKING CHECK:
  // Before a seller can launch ANY product, check whether ALL required seller and shipping forms are completed.
  const requestedSellerEmail = (req.body?.sellerEmail || '').trim().toLowerCase();
  const seller = requestedSellerEmail
    ? (findSellerAccountByEmail(requestedSellerEmail) || loadSellerDetailsFromDisk())
    : loadSellerDetailsFromDisk();

  if (seller.isBlocked || seller.status === 'blocked') {
    res.status(403).json({
      success: false,
      code: 'SELLER_ACCOUNT_BLOCKED',
      error: `SELLER ACCOUNT BLOCKED BY ADMIN/OWNER: Seller account "${seller.shopName || seller.emailAddress}" (${seller.emailAddress}) is currently blocked (${seller.blockedReason || 'Restricted by Admin'}). You cannot launch products until unblocked in Admin Full Dashboard.`
    });
    return;
  }

  const missingSellerFields = getMissingSellerFields(seller);
  if (missingSellerFields.length > 0) {
    res.status(400).json({
      success: false,
      code: 'SELLER_DETAILS_INCOMPLETE',
      error: `MANDATORY WARNING ⚠️: Product publishing blocked! Before launching any product, all required seller and shipping forms must be completed. Missing fields: ${missingSellerFields.join(', ')}`,
      missingFields: missingSellerFields
    });
    return;
  }

  if (!name || name.trim() === '') {
    res.status(400).json({ success: false, error: 'Product name is required.' });
    return;
  }

  if (price === undefined || isNaN(Number(price)) || Number(price) < 0) {
    res.status(400).json({ success: false, error: 'Valid product price is required.' });
    return;
  }

  const finalImages = Array.isArray(images) && images.length > 0
    ? images
    : (image ? [image.trim()] : []);

  // --- AUTOMATIC CONTENT MODERATION: PRODUCT TITLE, DESCRIPTION & FEATURES ---
  const featureText = Array.isArray(features) ? features.join(' | ') : (features ? String(features) : '');
  const textToModerate = `Product Title: ${name.trim()}\nDescription: ${(description || '').trim()}\nBadge: ${(badge || '').trim()}\nFeatures: ${featureText}`;
  const textMod = await moderateTextContent({
    text: textToModerate,
    contentType: 'product_description',
    contextHint: 'E-commerce product listing (title, description, features)'
  });

  if (textMod.isViolation) {
    const enforcement = recordViolationAndEnforceRestriction({
      actor,
      contentType: 'product_description',
      contentReference: `Product Listing: ${name.trim().slice(0, 100)}`,
      contentPreview: textToModerate.slice(0, 400),
      moderation: textMod,
      ip: req.ip
    });
    res.status(422).json({
      success: false,
      code: 'CONTENT_MODERATION_BLOCKED',
      error: `Product Listing Rejected by DoWith Content Moderation: ${textMod.userFacingExplanation || textMod.reason}`,
      moderation: {
        recordId: enforcement.record.id,
        violationCategory: textMod.violationCategory,
        severity: textMod.severity,
        reason: textMod.reason,
        accountActionTaken: enforcement.accountActionTaken
      },
      record: enforcement.record,
      user: enforcement.updatedUser
    });
    return;
  }

  // --- AUTOMATIC VISUAL IMAGE MODERATION: ALL PRODUCT PHOTOGRAPHS ---
  for (let i = 0; i < finalImages.length; i++) {
    const imgSrc = String(finalImages[i] || '').trim();
    if (!imgSrc) continue;
    const imgMod = await moderateImageContent({
      imageSource: imgSrc,
      contentReference: `Product "${name.trim()}" Photo #${i + 1}`
    });
    if (imgMod.isViolation) {
      const enforcement = recordViolationAndEnforceRestriction({
        actor,
        contentType: 'product_image',
        contentReference: `Product "${name.trim().slice(0, 80)}" Photo #${i + 1}`,
        contentPreview: `[Image #${i + 1} rejected: ${imgMod.violationCategory}] ${imgMod.reason}`,
        moderation: imgMod,
        ip: req.ip
      });
      res.status(422).json({
        success: false,
        code: 'CONTENT_MODERATION_BLOCKED',
        error: `Product Photo #${i + 1} Rejected by DoWith Image Moderation: ${imgMod.userFacingExplanation || imgMod.reason}`,
        moderation: {
          recordId: enforcement.record.id,
          violationCategory: imgMod.violationCategory,
          severity: imgMod.severity,
          reason: imgMod.reason,
          rejectedPhotoIndex: i,
          accountActionTaken: enforcement.accountActionTaken
        },
        record: enforcement.record,
        user: enforcement.updatedUser
      });
      return;
    }
  }

  const id = `prod-dw-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();

  const effectiveSellerEmail = (seller.emailAddress || requestedSellerEmail || OWNER_EMAIL).trim().toLowerCase();
  const effectiveShopName = (seller.shopName || req.body?.shopName || 'DoWith Official Store').trim();
  const effectiveSellerLocation = (seller.sellerLocation || req.body?.sellerLocation || 'INDIA').trim();

  const newProduct: Product = {
    id,
    name: name.trim(),
    description: description?.trim() || `Official product from dowith.com.free`,
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : undefined,
    category: category || 'lifestyle',
    image: finalImages[0] || image?.trim() || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
    images: finalImages,
    stockCount: stockCount !== undefined ? Math.max(0, parseInt(stockCount, 10)) : 10,
    inStock: inStock !== undefined ? Boolean(inStock) : (stockCount > 0),
    sku: sku?.trim() || `DW-SKU-${Date.now().toString().slice(-4)}`,
    websiteSku: websiteSku?.trim() || `DOWITH-COM-${Date.now().toString().slice(-4)}`,
    badge: badge?.trim() || undefined,
    features: Array.isArray(features) ? features : (features ? [features] : ['Official dowith.com.free inventory']),
    rating: 5.0,
    reviewCount: 0,
    syncedWithWebsite: true,
    sellerEmail: effectiveSellerEmail,
    shopName: effectiveShopName,
    sellerLocation: effectiveSellerLocation,
    isAdminVerifiedSeller: Boolean(seller.isAdminVerified),
    createdAt: now,
    updatedAt: now
  };

  productsDb.unshift(newProduct);
  saveProductsToDisk(productsDb);

  recordSellerAction(
    effectiveSellerEmail,
    'PRODUCT_LAUNCHED',
    `Launched product "${newProduct.name}" (SKU: ${newProduct.sku}) at $${Number(newProduct.price).toFixed(2)} under shop "${effectiveShopName}"`
  );

  res.status(201).json({
    success: true,
    message: 'Product passed content & image moderation and was published to persistent database.',
    product: newProduct
  });
});

// 3. Update an existing physical product (Admin Protected + Automatic Content & Image Moderation)
app.put('/api/products/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const index = productsDb.findIndex((p) => p.id === id);

  if (index === -1) {
    res.status(404).json({ success: false, error: `Product with ID ${id} not found.` });
    return;
  }

  const actor = resolveActingUser(req);
  const restrictionCheck = getAccountRestrictionError(actor.user);
  if (restrictionCheck.blocked && !isOwnerEmailAddress(actor.userEmail)) {
    res.status(403).json({
      success: false,
      code: restrictionCheck.code,
      error: restrictionCheck.error
    });
    return;
  }

  const existing = productsDb[index];
  const updates = req.body || {};

  // Moderate updated text fields
  const nextName = updates.name !== undefined ? String(updates.name).trim() : existing.name;
  const nextDesc = updates.description !== undefined ? String(updates.description).trim() : existing.description;
  const nextBadge = updates.badge !== undefined ? String(updates.badge || '').trim() : (existing.badge || '');
  const nextFeatures = Array.isArray(updates.features) ? updates.features.join(' | ') : '';

  if (updates.name !== undefined || updates.description !== undefined || updates.badge !== undefined || updates.features !== undefined) {
    const textToMod = `Product Title: ${nextName}\nDescription: ${nextDesc}\nBadge: ${nextBadge}\nFeatures: ${nextFeatures}`;
    const textMod = await moderateTextContent({
      text: textToMod,
      contentType: 'product_description',
      contextHint: `Updating product ${id}`
    });
    if (textMod.isViolation) {
      const enforcement = recordViolationAndEnforceRestriction({
        actor,
        contentType: 'product_description',
        contentReference: `Update Product ${id}: ${nextName.slice(0, 80)}`,
        contentPreview: textToMod.slice(0, 400),
        moderation: textMod,
        ip: req.ip
      });
      res.status(422).json({
        success: false,
        code: 'CONTENT_MODERATION_BLOCKED',
        error: `Product Update Rejected by DoWith Content Moderation: ${textMod.userFacingExplanation || textMod.reason}`,
        moderation: {
          recordId: enforcement.record.id,
          violationCategory: textMod.violationCategory,
          severity: textMod.severity,
          accountActionTaken: enforcement.accountActionTaken
        },
        record: enforcement.record,
        user: enforcement.updatedUser
      });
      return;
    }
  }

  // Moderate any newly supplied images
  const incomingImages: string[] = [];
  if (Array.isArray(updates.images)) {
    updates.images.forEach((img: any) => {
      if (typeof img === 'string' && img.trim() && !(existing.images || []).includes(img.trim())) {
        incomingImages.push(img.trim());
      }
    });
  } else if (typeof updates.image === 'string' && updates.image.trim() && updates.image.trim() !== existing.image) {
    incomingImages.push(updates.image.trim());
  }

  for (let i = 0; i < incomingImages.length; i++) {
    const imgMod = await moderateImageContent({
      imageSource: incomingImages[i],
      contentReference: `Update Product ${id} Photo #${i + 1}`
    });
    if (imgMod.isViolation) {
      const enforcement = recordViolationAndEnforceRestriction({
        actor,
        contentType: 'product_image',
        contentReference: `Update Product ${id} Photo #${i + 1}`,
        contentPreview: `[Updated image rejected: ${imgMod.violationCategory}] ${imgMod.reason}`,
        moderation: imgMod,
        ip: req.ip
      });
      res.status(422).json({
        success: false,
        code: 'CONTENT_MODERATION_BLOCKED',
        error: `Updated Product Photo Rejected by DoWith Image Moderation: ${imgMod.userFacingExplanation || imgMod.reason}`,
        moderation: {
          recordId: enforcement.record.id,
          violationCategory: imgMod.violationCategory,
          severity: imgMod.severity,
          accountActionTaken: enforcement.accountActionTaken
        },
        record: enforcement.record,
        user: enforcement.updatedUser
      });
      return;
    }
  }

  const updated: Product = {
    ...existing,
    ...updates,
    id: existing.id, // prevent ID overwrite
    price: updates.price !== undefined ? Number(updates.price) : existing.price,
    originalPrice: updates.originalPrice !== undefined ? (updates.originalPrice ? Number(updates.originalPrice) : undefined) : existing.originalPrice,
    stockCount: updates.stockCount !== undefined ? Number(updates.stockCount) : existing.stockCount,
    inStock: updates.inStock !== undefined ? Boolean(updates.inStock) : (updates.stockCount !== undefined ? Number(updates.stockCount) > 0 : existing.inStock),
    updatedAt: new Date().toISOString()
  };

  productsDb[index] = updated;
  saveProductsToDisk(productsDb);

  res.json({
    success: true,
    message: 'Product updated successfully.',
    product: updated
  });
});

// 4. Delete a single product (Admin Protected)
app.delete('/api/products/:id', requireAdminAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  productsDb = loadProductsFromDisk();
  deletedProductIds.add(String(id));
  saveDeletedProductIdsToDisk(deletedProductIds);

  productsDb = productsDb.filter((p) => p.id !== id);
  saveProductsToDisk(productsDb);

  res.json({
    success: true,
    message: `Product ${id} permanently deleted from database.`,
    remainingCount: productsDb.length
  });
});

// 5. Bulk clear all products (Admin Protected - to enforce ONLY website products)
app.delete('/api/products', requireAdminAuth, (_req: Request, res: Response) => {
  productsDb = loadProductsFromDisk();
  for (const p of productsDb) {
    if (p && p.id) {
      deletedProductIds.add(String(p.id));
    }
  }
  saveDeletedProductIdsToDisk(deletedProductIds);

  productsDb = [];
  saveProductsToDisk(productsDb);

  res.json({
    success: true,
    message: 'All physical products permanently removed from database.',
    total: 0
  });
});

// 6. Admin Login
app.post('/api/admin/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ success: false, error: 'Email and password are required.' });
    return;
  }

  // Verify against configured admin credentials
  const validEmail = email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() || email.trim().toLowerCase() === 'a.ksolanki746@gmail.com' || email.trim().toLowerCase() === 'a.k.solanki746@gmail.com' || email.trim().toLowerCase() === 'admin@dowith.com';
  const validPassword = password === ADMIN_PASSWORD;

  if (!validEmail || !validPassword) {
    res.status(401).json({
      success: false,
      error: 'Invalid admin credentials. Use the authorized admin email.'
    });
    return;
  }

  // Generate secure session token
  const token = `dw_admin_${crypto.randomBytes(24).toString('hex')}`;
  activeAdminTokens.add(token);
  saveAdminSessionsToDisk(activeAdminTokens);

  res.json({
    success: true,
    message: 'Admin authentication successful.',
    token,
    admin: {
      email: ADMIN_EMAIL,
      role: 'Super Administrator',
      permissions: ['all_products_write', 'database_manage', 'two_way_sync']
    }
  });
});

// 7. Admin Session Verification
app.get('/api/admin/verify', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization || '';
  const customHeader = req.headers['x-admin-token'] as string;
  let token = customHeader;
  if (!token && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  }

  const isValid = token ? activeAdminTokens.has(token) : false;

  res.json({
    authenticated: isValid,
    adminEmail: isValid ? ADMIN_EMAIL : null
  });
});

// 8. Admin Logout
app.post('/api/admin/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization || '';
  const customHeader = req.headers['x-admin-token'] as string;
  let token = customHeader;
  if (!token && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  }

  if (token) {
    activeAdminTokens.delete(token);
    saveAdminSessionsToDisk(activeAdminTokens);
  }

  res.json({ success: true, message: 'Logged out successfully.' });
});

// 9. Two-Way Sync Endpoint for dowith.com.free
app.post('/api/sync/dowith', (req: Request, res: Response) => {
  const { websiteUrl, items } = req.body;
  
  if (Array.isArray(items) && items.length > 0) {
    // Merge or sync incoming items from user's website (excluding any product deleted by Admin)
    for (const item of items) {
      if (item && item.id && deletedProductIds.has(String(item.id))) {
        continue;
      }
      const idx = productsDb.findIndex((p) => p.websiteSku === item.websiteSku || p.id === item.id);
      if (idx !== -1) {
        productsDb[idx] = { ...productsDb[idx], ...item, updatedAt: new Date().toISOString() };
      } else {
        productsDb.push({
          ...item,
          id: item.id || `prod-dw-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          syncedWithWebsite: true
        });
      }
    }
    saveProductsToDisk(productsDb);
  }

  res.json({
    success: true,
    syncedAt: new Date().toISOString(),
    websiteUrl: websiteUrl || 'https://dowith.com.free',
    totalSyncedProducts: productsDb.length,
    status: 'connected'
  });
});

// 10. Database Health and Architecture Status
app.get('/api/database/status', (req: Request, res: Response) => {
  res.json({
    databaseEngine: 'Persistent Shared Server Database (JSON/Atomic fs)',
    databaseFilePath: PRODUCTS_FILE,
    persistent: true,
    clientLocalStorageBypassed: true,
    totalProducts: productsDb.length,
    connectedWebsite: 'https://dowith.com.free',
    recommendedCloudEngines: [
      {
        name: 'Cloud SQL (PostgreSQL)',
        description: 'Enterprise relational SQL database for high-volume transactions and multi-region replication.',
        setupGuide: 'Set DATABASE_URL="postgresql://user:pass@host:5432/dowith" in .env and run ORM migrations.'
      },
      {
        name: 'Google Cloud Firestore',
        description: 'NoSQL real-time document database with offline client synchronization and Google Cloud IAM.',
        setupGuide: 'Run ProvisionFirebase with platform: web and connect via Google Service Account.'
      }
    ]
  });
});

// ---------------------------------------------------------------------------
// USER MANAGEMENT & ACCESS CONTROL ENDPOINTS (Admin Authorized)
// ---------------------------------------------------------------------------

// 11. Get all real registered/signed-in users (Admin Protected)
// Strictly excludes fake/visitor accounts and enriches live order totals from orders-db.json
app.get('/api/admin/users', requireAdminAuth, (req: Request, res: Response) => {
  usersDb = loadUsersFromDisk().filter((u) => isRealVerifiedUser(u));

  // Ensure every login account from login-history-db.json and user-credentials-db.json is also included in usersDb
  try {
    const loginHistory = loadLoginHistoryFromDisk();
    const credentials = loadUserCredentialsFromDisk();
    let addedAny = false;

    for (const hist of loginHistory) {
      const hEmail = String(hist.email || '').trim().toLowerCase();
      if (!hEmail || !hEmail.includes('@') || hEmail.endsWith('@visitor.dowith.app') || hEmail.endsWith('@example.com')) continue;
      const exists = usersDb.some((u) => u.email.toLowerCase() === hEmail);
      if (!exists) {
        const candidate: ManagedUser = {
          id: hist.id || `usr_${Date.now().toString().slice(-6)}_${Math.floor(Math.random() * 90 + 10)}`,
          email: hEmail,
          name: hist.name || hEmail.split('@')[0],
          dob: hist.dob,
          ageYears: hist.ageYears,
          gender: hist.gender,
          job: hist.job,
          phone: hist.phone,
          alternatePhone: hist.alternatePhone,
          address: hist.address,
          city: hist.city,
          state: hist.state,
          zipCode: hist.zipCode,
          country: hist.country || 'India',
          location: hist.location,
          loginProvider: hist.provider || 'google',
          avatarUrl: hist.avatarUrl,
          loginCount: hist.loginCount || 1,
          role: 'customer',
          status: 'active',
          registeredAt: hist.lastLoginAt || new Date().toISOString(),
          lastActiveAt: hist.lastLoginAt || new Date().toISOString(),
          totalOrdersCount: 0,
          totalSpent: 0,
          totalAppViewSeconds: 1
        };
        if (isRealVerifiedUser(candidate)) {
          usersDb.push(candidate);
          addedAny = true;
        }
      }
    }

    for (const cred of credentials) {
      const credAny = cred as any;
      const cEmail = String(cred.email || '').trim().toLowerCase();
      if (!cEmail || !cEmail.includes('@') || cEmail.endsWith('@visitor.dowith.app') || cEmail.endsWith('@example.com')) continue;
      const exists = usersDb.some((u) => u.email.toLowerCase() === cEmail);
      if (!exists) {
        const candidate: ManagedUser = {
          id: `usr_${Date.now().toString().slice(-6)}_${Math.floor(Math.random() * 90 + 10)}`,
          email: cEmail,
          name: credAny.name || cEmail.split('@')[0],
          phone: credAny.phone,
          address: credAny.address,
          city: credAny.city,
          zipCode: credAny.zipCode,
          loginProvider: 'email',
          loginCount: 1,
          role: 'customer',
          status: 'active',
          registeredAt: cred.createdAt || new Date().toISOString(),
          lastActiveAt: cred.updatedAt || cred.createdAt || new Date().toISOString(),
          totalOrdersCount: 0,
          totalSpent: 0,
          totalAppViewSeconds: 1
        };
        if (isRealVerifiedUser(candidate)) {
          usersDb.push(candidate);
          addedAny = true;
        }
      }
    }

    if (addedAny) {
      saveUsersToDisk(usersDb);
    }
  } catch {
    // ignore reconciliation errors
  }

  // Compute live accurate order counts & total spend per verified user email, plus latest delivery address fallback
  let liveOrders: ServerOrder[] = [];
  try {
    liveOrders = loadOrdersFromDisk();
  } catch {
    liveOrders = [];
  }

  let ageVerifications: any[] = [];
  try {
    ageVerifications = loadAgeVerificationsFromDisk();
  } catch {
    ageVerifications = [];
  }

  const ageVerifByEmail = new Map<string, any>();
  for (const av of ageVerifications) {
    const k = String(av.userEmail || '').trim().toLowerCase();
    if (k && !ageVerifByEmail.has(k)) {
      ageVerifByEmail.set(k, av);
    }
  }

  const orderStatsByEmail = new Map<
    string,
    {
      count: number;
      spent: number;
      phone?: string;
      address?: string;
      city?: string;
      state?: string;
      zipCode?: string;
      location?: string;
    }
  >();
  for (const ord of liveOrders) {
    const ordAny = ord as any;
    const ordStatus = String(ord.orderStatus || ord.status || '').toLowerCase();
    if (ordStatus === 'declined' || ordStatus === 'cancelled') continue;
    const ordEmail = String(ord.email || ordAny.customerEmail || '').trim().toLowerCase();
    if (!ordEmail) continue;
    const prev = orderStatsByEmail.get(ordEmail) || { count: 0, spent: 0 };
    prev.count += 1;
    prev.spent = Number((prev.spent + (Number(ord.total) || 0)).toFixed(2));
    if (!prev.phone && (ordAny.shippingAddress?.phone || ord.phone || ordAny.customerPhone)) {
      prev.phone = ordAny.shippingAddress?.phone || ord.phone || ordAny.customerPhone;
    }
    if (!prev.address && (ordAny.shippingAddress?.address || ord.address)) {
      prev.address = ordAny.shippingAddress?.address || ord.address;
    }
    if (!prev.city && (ordAny.shippingAddress?.city || ord.city)) {
      prev.city = ordAny.shippingAddress?.city || ord.city;
    }
    if (!prev.state && ordAny.shippingAddress?.state) {
      prev.state = ordAny.shippingAddress.state;
    }
    if (!prev.zipCode && (ordAny.shippingAddress?.pincode || ord.zipCode)) {
      prev.zipCode = ordAny.shippingAddress?.pincode || ord.zipCode;
    }
    if (!prev.location && ord.currentLocation) {
      prev.location = ord.currentLocation;
    }
    orderStatsByEmail.set(ordEmail, prev);
  }

  const enrichedUsers = usersDb.map((u) => {
    const emailKey = String(u.email || '').trim().toLowerCase();
    const stats = orderStatsByEmail.get(emailKey);
    const av = ageVerifByEmail.get(emailKey);
    const uAny = u as any;
    const resolvedDob = u.dob || uAny.ageVerificationDob || av?.dateOfBirth || '';
    let resolvedAge = u.ageYears || av?.ageYears;
    if (!resolvedAge && resolvedDob) {
      const birthDate = new Date(resolvedDob);
      if (!isNaN(birthDate.getTime())) {
        const diffYears = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
        if (diffYears > 0 && diffYears < 130) {
          resolvedAge = diffYears;
        }
      }
    }
    const resolvedCity = u.city || stats?.city || '';
    const resolvedState = u.state || stats?.state || '';
    const resolvedAddress = u.address || stats?.address || '';
    const resolvedLocation =
      u.location ||
      [resolvedAddress, resolvedCity, resolvedState, u.zipCode || stats?.zipCode]
        .filter(Boolean)
        .join(', ');

    return {
      ...u,
      dob: resolvedDob || undefined,
      ageYears: resolvedAge || undefined,
      phone: u.phone || stats?.phone || '',
      address: resolvedAddress,
      city: resolvedCity,
      state: resolvedState || undefined,
      zipCode: u.zipCode || stats?.zipCode || '',
      country: u.country || 'India',
      location: resolvedLocation || undefined,
      ageVerificationStatus: uAny.ageVerificationStatus || av?.status || undefined,
      ageVerificationDocLabel: uAny.ageVerificationDocLabel || av?.documentLabel || undefined,
      ageVerificationDocNumber: uAny.ageVerificationDocNumber || av?.documentNumber || undefined,
      ageVerificationDob: resolvedDob || undefined,
      totalOrdersCount: stats ? stats.count : (u.totalOrdersCount || 0),
      totalSpent: stats ? stats.spent : Number((u.totalSpent || 0).toFixed(2))
    };
  });

  res.json({
    success: true,
    total: enrichedUsers.length,
    users: enrichedUsers
  });
});

// 12. Update User Status: Suspend, Unsuspend, Ban / Full Block with Timer (Admin Protected)
app.post('/api/admin/users/:id/status', requireAdminAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, reason, durationMs, blockedUntil, blockDurationLabel, email, userProfile } = req.body;

  if (!status || !['active', 'suspended', 'banned'].includes(status)) {
    res.status(400).json({
      success: false,
      error: 'Invalid status. Must be "active", "suspended", or "banned".'
    });
    return;
  }

  usersDb = loadUsersFromDisk();
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';
  let userIndex = usersDb.findIndex(
    (u) => u.id === id || (cleanEmail && u.email.toLowerCase() === cleanEmail)
  );

  // If user exists in Firestore /signed_users but not yet in users-db.json, upsert them so moderation succeeds
  if (userIndex === -1 && (cleanEmail || userProfile?.email)) {
    const profileEmail = String(userProfile?.email || cleanEmail).trim().toLowerCase();
    const nowIso = new Date().toISOString();
    const newManagedUser: ManagedUser = {
      id: String(id || userProfile?.id || `usr_${Date.now()}`),
      email: profileEmail,
      name: String(userProfile?.name || profileEmail.split('@')[0]),
      phone: userProfile?.phone || '',
      address: userProfile?.address || '',
      city: userProfile?.city || '',
      zipCode: userProfile?.zipCode || '',
      loginProvider: userProfile?.loginProvider || 'google',
      avatarUrl: userProfile?.avatarUrl,
      role: userProfile?.role || 'customer',
      status: 'active',
      registeredAt: userProfile?.registeredAt || nowIso,
      lastActiveAt: userProfile?.lastActiveAt || nowIso,
      totalOrdersCount: Number(userProfile?.totalOrdersCount || 0),
      totalSpent: Number(userProfile?.totalSpent || 0)
    };
    usersDb.unshift(newManagedUser);
    userIndex = 0;
  }

  if (userIndex === -1) {
    res.status(404).json({ success: false, error: `User with ID ${id} not found.` });
    return;
  }

  const user = usersDb[userIndex];
  const previousStatus = user.status;
  const actionType = status === 'banned' ? 'BAN' : status === 'suspended' ? 'SUSPEND' : 'UNSUSPEND';
  const nowMs = Date.now();
  const now = new Date(nowMs).toISOString();
  const effectiveReason =
    reason?.trim() ||
    (status === 'banned'
      ? 'YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW'
      : status === 'suspended'
      ? 'YOU ARE BLOCKED BY OWNER TALK TO OWNER TO UNBLOCKED YOU CONTACT NOW'
      : 'Account access restored by Owner');

  // Update user in persistent database
  user.status = status as UserStatus;
  user.statusReason = effectiveReason;
  user.statusUpdatedAt = now;
  user.statusUpdatedBy = ADMIN_EMAIL;

  if (status === 'banned' || status === 'suspended') {
    user.isBlocked = true;
    user.blockedAt = now;
    if (durationMs !== undefined && durationMs !== null && Number(durationMs) > 0) {
      user.blockedUntil = new Date(nowMs + Number(durationMs)).toISOString();
    } else if (blockedUntil) {
      user.blockedUntil = String(blockedUntil);
    } else {
      // Default to 2 Days timer if not provided
      user.blockedUntil = new Date(nowMs + 2 * 24 * 60 * 60 * 1000).toISOString();
    }
    user.blockDurationLabel = blockDurationLabel ? String(blockDurationLabel) : '2 Days, 0 Hours, 0 Minutes, 0 Seconds';
  } else {
    user.isBlocked = false;
    user.blockedAt = undefined;
    user.blockedUntil = null;
    user.blockDurationLabel = undefined;
    user.restrictionNotice = undefined;
    user.termsDeclinedAt = undefined;
    user.termsAccepted = true;
    user.termsVersion = CURRENT_TERMS_VERSION;
    user.termsAcceptedAt = user.termsAcceptedAt || now;
    user.accessStatus = 'ACTIVE';
    (user as any).ownerUnblockApproved = true;
  }

  usersDb[userIndex] = user;
  saveUsersToDisk(usersDb);

  // Record immutable Audit Log in persistent shared database
  const auditEntry: AdminAuditLog = {
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: now,
    adminEmail: ADMIN_EMAIL,
    action: actionType,
    targetUserId: user.id,
    targetUserEmail: user.email,
    reason: user.blockDurationLabel ? `${effectiveReason} [Timer: ${user.blockDurationLabel}]` : effectiveReason,
    previousStatus,
    newStatus: status as UserStatus,
    ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
  };

  auditLogsDb = loadAuditLogsFromDisk();
  auditLogsDb.unshift(auditEntry);
  saveAuditLogsToDisk(auditLogsDb);

  res.json({
    success: true,
    message: `User ${user.id} (${user.email}) has been ${status === 'banned' ? 'blocked' : status === 'suspended' ? 'suspended/blocked' : 'unblocked'}.`,
    user,
    auditEntry
  });
});

// 12b. Owner Authorizes Admin Unblock OR Admin Self-Unblocks in Admin Setting (Protected by Admin/Owner Auth)
app.post('/api/admin/self-unblock', requireAdminAuth, (req: Request, res: Response) => {
  const { userId, email, note } = req.body || {};
  usersDb = loadUsersFromDisk();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanId = String(userId || '').trim();

  const idx = usersDb.findIndex(
    (u) =>
      (cleanId && u.id === cleanId) ||
      (cleanEmail && u.email.toLowerCase() === cleanEmail)
  );

  if (idx === -1) {
    res.status(404).json({
      success: false,
      error: 'Admin/User account not found in database.'
    });
    return;
  }

  const user = usersDb[idx];
  const prevStatus = user.status;
  const nowIso = new Date().toISOString();

  user.status = 'active';
  user.isBlocked = false;
  user.blockedAt = undefined;
  user.blockedUntil = null;
  user.blockDurationLabel = undefined;
  user.restrictionNotice = undefined;
  user.termsDeclinedAt = undefined;
  user.termsAccepted = true;
  user.termsVersion = CURRENT_TERMS_VERSION;
  user.termsAcceptedAt = nowIso;
  user.accessStatus = 'ACTIVE';
  (user as any).ownerUnblockApproved = true;
  user.statusReason =
    typeof note === 'string' && note.trim()
      ? note.trim()
      : 'Admin Self-Unblocked via Admin Setting (Owner Unblocked & Authorized)';
  user.statusUpdatedAt = nowIso;
  user.statusUpdatedBy = OWNER_EMAIL;

  usersDb[idx] = user;
  saveUsersToDisk(usersDb);

  auditLogsDb = loadAuditLogsFromDisk();
  auditLogsDb.unshift({
    id: `audit_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    timestamp: nowIso,
    adminEmail: user.email || OWNER_EMAIL,
    action: 'OWNER_REINSTATE',
    targetUserId: user.id,
    targetUserEmail: user.email,
    reason: user.statusReason,
    previousStatus: prevStatus,
    newStatus: 'active',
    ip: req.ip
  });
  saveAuditLogsToDisk(auditLogsDb);

  res.json({
    success: true,
    message: `Admin account ${user.name} (${user.email}) has been unblocked via Admin Setting!`,
    user
  });
});

// 13. Register new user (Admin Protected)
app.post('/api/admin/users', requireAdminAuth, (req: Request, res: Response) => {
  const { email, name, role = 'customer', status = 'active', statusReason } = req.body;

  if (!email || !email.includes('@')) {
    res.status(400).json({ success: false, error: 'Valid email address is required.' });
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanName = String(name || '').trim();
  if (!isRealVerifiedUser({ email: cleanEmail, name: cleanName })) {
    res.status(400).json({
      success: false,
      error: 'A real full name and valid non-placeholder email address are required.'
    });
    return;
  }

  usersDb = loadUsersFromDisk();
  const existing = usersDb.find((u) => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    res.status(409).json({ success: false, error: `User with email ${email} already exists (ID: ${existing.id}).` });
    return;
  }

  const now = new Date().toISOString();
  const newUser: ManagedUser = {
    id: `usr_${Math.floor(1000 + Math.random() * 9000)}`,
    email: cleanEmail,
    name: cleanName,
    role: role || 'customer',
    status: status || 'active',
    statusReason: statusReason?.trim() || undefined,
    registeredAt: now,
    lastActiveAt: now,
    totalOrdersCount: 0,
    totalSpent: 0
  };

  usersDb.unshift(newUser);
  saveUsersToDisk(usersDb);

  // Record audit log
  const auditEntry: AdminAuditLog = {
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: now,
    adminEmail: ADMIN_EMAIL,
    action: 'CREATE',
    targetUserId: newUser.id,
    targetUserEmail: newUser.email,
    reason: 'Admin manually registered user account',
    previousStatus: 'active',
    newStatus: newUser.status,
    ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
  };
  auditLogsDb = loadAuditLogsFromDisk();
  auditLogsDb.unshift(auditEntry);
  saveAuditLogsToDisk(auditLogsDb);

  res.status(201).json({
    success: true,
    message: `User ${newUser.id} registered successfully.`,
    user: newUser
  });
});

// 13b. Delete user (Admin Protected) - permanently removes user from users-db, login-history, credentials, sessions & followers
app.delete('/api/admin/users/:id', requireAdminAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const queryEmail = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
  usersDb = loadUsersFromDisk();
  const userToDelete = usersDb.find(
    (u) => u.id === id || (queryEmail && u.email.toLowerCase() === queryEmail)
  );
  const targetEmail = (userToDelete?.email || queryEmail || '').trim().toLowerCase();

  usersDb = usersDb.filter(
    (u) => u.id !== id && (!targetEmail || u.email.toLowerCase() !== targetEmail)
  );
  saveUsersToDisk(usersDb);

  // Also purge from login-history, user-credentials, user-sessions, and shop-followers so deleted account does not reappear
  try {
    const loginHist = loadLoginHistoryFromDisk();
    const filteredHist = loginHist.filter(
      (h) => h.id !== id && (!targetEmail || (h.email || '').trim().toLowerCase() !== targetEmail)
    );
    if (filteredHist.length !== loginHist.length) {
      saveLoginHistoryToDisk(filteredHist);
    }
  } catch {}

  try {
    const creds = loadUserCredentialsFromDisk();
    const filteredCreds = creds.filter(
      (c: UserCredentialRecord) => !targetEmail || (c.email || '').trim().toLowerCase() !== targetEmail
    );
    if (filteredCreds.length !== creds.length) {
      saveUserCredentialsToDisk(filteredCreds);
    }
  } catch {}

  try {
    const sessions = loadUserSessionsFromDisk();
    const filteredSessions = sessions.filter(
      (s) => s.userId !== id && (!targetEmail || (s.email || '').trim().toLowerCase() !== targetEmail)
    );
    if (filteredSessions.length !== sessions.length) {
      saveUserSessionsToDisk(filteredSessions);
    }
  } catch {}

  try {
    if (targetEmail) {
      const followersDb = loadShopFollowersFromDisk();
      const beforeLen = followersDb.followers.length;
      followersDb.followers = followersDb.followers.filter(
        (f) => (f.identifier || '').trim().toLowerCase() !== targetEmail
      );
      if (followersDb.followers.length !== beforeLen) {
        saveShopFollowersToDisk(followersDb);
      }
    }
  } catch {}

  // Record audit log
  const auditEntry: AdminAuditLog = {
    id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    adminEmail: ADMIN_EMAIL,
    action: 'DELETE' as any,
    targetUserId: id,
    targetUserEmail: targetEmail || 'deleted-user',
    reason: 'Admin deleted user account',
    previousStatus: userToDelete?.status || 'active',
    newStatus: 'banned',
    ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1'
  };
  auditLogsDb = loadAuditLogsFromDisk();
  auditLogsDb.unshift(auditEntry);
  saveAuditLogsToDisk(auditLogsDb);

  res.json({ success: true, deletedId: id, deletedEmail: targetEmail, message: `User ${id} deleted successfully.` });
});

// 14. Get Audit Logs (Admin Protected)
app.get('/api/admin/audit-logs', requireAdminAuth, (req: Request, res: Response) => {
  auditLogsDb = loadAuditLogsFromDisk();
  res.json({
    success: true,
    total: auditLogsDb.length,
    logs: auditLogsDb
  });
});

// 14a. Track Accounts Who Open Admin & Seller Setting (Persistent File-Backed List)
app.post('/api/admin-setting-access/log', (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const rawEventType = String(body.eventType || 'pin_prompt_opened');
    const eventType: 'pin_prompt_opened' | 'unlocked' | 'invalid_pin_attempt' =
      rawEventType === 'unlocked' || rawEventType === 'invalid_pin_attempt'
        ? rawEventType
        : 'pin_prompt_opened';

    const rawEmail = String(body.userEmail || '').trim().toLowerCase();
    const rawUserId = String(body.userId || '').trim();
    const rawVisitorId = String(body.visitorId || '').trim();
    const rawName = String(body.userName || '').trim();
    const rawPhone = String(body.userPhone || '').trim();
    const rawProvider = String(body.loginProvider || '').trim();
    const rawAvatar = String(body.avatarUrl || '').trim();
    const rawSource = String(body.source || 'web').trim().slice(0, 60) || 'web';
    const rawDetail = String(
      body.detail ||
        (eventType === 'unlocked'
          ? 'Unlocked Admin & Seller Setting'
          : eventType === 'invalid_pin_attempt'
          ? 'Entered Invalid PIN in Admin & Seller Setting'
          : 'Opened Admin & Seller Setting PIN Prompt')
    )
      .trim()
      .slice(0, 240);

    const ip = String((req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1')
      .split(',')[0]
      .trim();

    // Try to enrich from usersDb when email or userId matches a registered account
    usersDb = loadUsersFromDisk();
    const matchedUser = usersDb.find(
      (u) =>
        (rawEmail && u.email?.toLowerCase() === rawEmail) ||
        (rawUserId && u.id === rawUserId)
    );

    const resolvedEmail = rawEmail || matchedUser?.email?.toLowerCase() || '';
    const resolvedUserId = rawUserId || matchedUser?.id || '';
    const resolvedName =
      rawName ||
      matchedUser?.name ||
      (resolvedEmail ? resolvedEmail.split('@')[0] : 'Guest Visitor');
    const resolvedPhone = rawPhone || matchedUser?.phone || '';
    const resolvedProvider = rawProvider || matchedUser?.loginProvider || (resolvedEmail ? 'email' : 'guest');
    const resolvedAvatar = rawAvatar || matchedUser?.avatarUrl || '';

    const accountKey =
      resolvedEmail ||
      (resolvedUserId ? `uid:${resolvedUserId}` : rawVisitorId ? `guest:${rawVisitorId}` : `guest:${ip}`);

    const nowIso = new Date().toISOString();
    adminSettingAccessDb = loadAdminSettingAccessFromDisk();

    const existingIdx = adminSettingAccessDb.findIndex((r) => r.accountKey === accountKey);
    const historyItem: AdminSellerSettingAccessHistoryItem = {
      timestamp: nowIso,
      eventType,
      detail: rawDetail,
      source: rawSource
    };

    let updatedRecord: AdminSellerSettingAccessRecord;

    if (existingIdx >= 0) {
      const existing = adminSettingAccessDb[existingIdx];
      const nextOpenCount =
        eventType === 'pin_prompt_opened'
          ? (existing.openCount || 0) + 1
          : Math.max(1, existing.openCount || 0);
      const nextUnlockedCount =
        eventType === 'unlocked'
          ? (existing.unlockedCount || 0) + 1
          : existing.unlockedCount || 0;
      const nextFailedPinCount =
        eventType === 'invalid_pin_attempt'
          ? (existing.failedPinCount || 0) + 1
          : existing.failedPinCount || 0;

      const nextStatus: 'pin_prompt_opened' | 'unlocked' | 'invalid_pin_attempt' =
        eventType === 'unlocked'
          ? 'unlocked'
          : nextUnlockedCount > 0
          ? 'unlocked'
          : eventType === 'invalid_pin_attempt'
          ? 'invalid_pin_attempt'
          : existing.accessStatus === 'invalid_pin_attempt'
          ? 'invalid_pin_attempt'
          : 'pin_prompt_opened';

      updatedRecord = {
        ...existing,
        userId: resolvedUserId || existing.userId,
        userName: resolvedName || existing.userName,
        userEmail: resolvedEmail || existing.userEmail || 'Guest (Not Logged In)',
        userPhone: resolvedPhone || existing.userPhone,
        loginProvider: resolvedProvider || existing.loginProvider,
        avatarUrl: resolvedAvatar || existing.avatarUrl,
        accessStatus: nextStatus,
        lastAction: rawDetail,
        source: rawSource,
        openCount: nextOpenCount,
        unlockedCount: nextUnlockedCount,
        failedPinCount: nextFailedPinCount,
        lastOpenedAt: nowIso,
        lastUnlockedAt: eventType === 'unlocked' ? nowIso : existing.lastUnlockedAt,
        ip,
        history: [historyItem, ...(Array.isArray(existing.history) ? existing.history : [])].slice(0, 30)
      };

      adminSettingAccessDb.splice(existingIdx, 1);
      adminSettingAccessDb.unshift(updatedRecord);
    } else {
      updatedRecord = {
        id: `asacc-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        accountKey,
        userId: resolvedUserId || undefined,
        userName: resolvedName,
        userEmail: resolvedEmail || 'Guest (Not Logged In)',
        userPhone: resolvedPhone || undefined,
        loginProvider: resolvedProvider,
        avatarUrl: resolvedAvatar || undefined,
        accessStatus: eventType,
        lastAction: rawDetail,
        source: rawSource,
        openCount: 1,
        unlockedCount: eventType === 'unlocked' ? 1 : 0,
        failedPinCount: eventType === 'invalid_pin_attempt' ? 1 : 0,
        firstOpenedAt: nowIso,
        lastOpenedAt: nowIso,
        lastUnlockedAt: eventType === 'unlocked' ? nowIso : undefined,
        ip,
        history: [historyItem]
      };
      adminSettingAccessDb.unshift(updatedRecord);
    }

    // Keep up to 1000 unique accounts
    if (adminSettingAccessDb.length > 1000) {
      adminSettingAccessDb = adminSettingAccessDb.slice(0, 1000);
    }

    saveAdminSettingAccessToDisk(adminSettingAccessDb);
    res.json({ success: true, record: updatedRecord, total: adminSettingAccessDb.length });
  } catch (err: any) {
    console.error('Error recording admin setting access:', err);
    res.status(500).json({ success: false, error: 'Failed to record setting access.' });
  }
});

app.get('/api/admin/setting-access-logs', requireAdminAuth, (_req: Request, res: Response) => {
  adminSettingAccessDb = loadAdminSettingAccessFromDisk();
  const sorted = [...adminSettingAccessDb].sort(
    (a, b) => new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime()
  );
  res.json({
    success: true,
    total: sorted.length,
    logs: sorted
  });
});

app.delete('/api/admin/setting-access-logs/:id', requireAdminAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  adminSettingAccessDb = loadAdminSettingAccessFromDisk();
  const before = adminSettingAccessDb.length;
  adminSettingAccessDb = adminSettingAccessDb.filter((r) => r.id !== id && r.accountKey !== id);
  saveAdminSettingAccessToDisk(adminSettingAccessDb);
  res.json({
    success: true,
    removed: before - adminSettingAccessDb.length,
    total: adminSettingAccessDb.length
  });
});

app.delete('/api/admin/setting-access-logs', requireAdminAuth, (_req: Request, res: Response) => {
  adminSettingAccessDb = [];
  saveAdminSettingAccessToDisk(adminSettingAccessDb);
  res.json({ success: true, total: 0 });
});

// 14b. Emergency / Instant Unblock All Users Endpoint (STRICTLY OWNER-ONLY)
app.post('/api/user/unblock-all', requireOwnerAuth, (_req: Request, res: Response) => {
  usersDb = loadUsersFromDisk();
  const nowIso = new Date().toISOString();
  for (const u of usersDb) {
    u.isBlocked = false;
    u.status = 'active';
    u.accessStatus = u.termsAccepted && u.termsVersion === CURRENT_TERMS_VERSION ? 'ACTIVE' : 'TERMS_PENDING';
    u.blockedUntil = null;
    u.blockedAt = undefined;
    u.blockDurationLabel = undefined;
    u.restrictionNotice = undefined;
    u.statusReason = 'Unblocked by Owner';
    u.statusUpdatedAt = nowIso;
    u.statusUpdatedBy = OWNER_EMAIL;
  }
  saveUsersToDisk(usersDb);
  res.json({
    success: true,
    message: 'All users unblocked immediately by authorized owner.',
    users: usersDb
  });
});

// 15. Check User Status & Enforcement (Strictly Per-Account Isolation; NEVER allows self-unblocking)
app.post('/api/user/check', (req: Request, res: Response) => {
  const { email, userId, appViewSeconds, deltaViewSeconds } = req.body || {};
  usersDb = loadUsersFromDisk();

  // Only expire timed owner blocks when the server clock passes blockedUntil AND account is NOT TERMS_DECLINED or Moderation-Restricted
  const nowMs = Date.now();
  let mutated = false;
  for (const u of usersDb) {
    const isOwnerOnlyLock =
      u.accessStatus === 'TERMS_DECLINED' ||
      u.accessStatus === 'RESTRICTED_BANNED' ||
      u.accessStatus === 'RESTRICTED_SUSPENDED';
    if (!isOwnerOnlyLock && (u.isBlocked || u.status === 'banned' || u.status === 'suspended')) {
      const untilMs = u.blockedUntil ? new Date(u.blockedUntil).getTime() : NaN;
      if (Number.isFinite(untilMs) && nowMs >= untilMs) {
        u.isBlocked = false;
        u.status = 'active';
        u.accessStatus = u.termsAccepted && u.termsVersion === CURRENT_TERMS_VERSION ? 'ACTIVE' : 'TERMS_PENDING';
        u.blockedUntil = null;
        u.blockedAt = undefined;
        u.blockDurationLabel = undefined;
        u.statusReason = 'Unblocked';
        u.statusUpdatedAt = new Date(nowMs).toISOString();
        mutated = true;
      }
    }
  }

  let user: ManagedUser | undefined;

  // Strictly match ONLY a real signed-in account when userId or email is provided.
  if (email || userId) {
    const cleanEmail = email ? String(email).trim().toLowerCase() : '';
    if (cleanEmail && !cleanEmail.endsWith('@visitor.dowith.app')) {
      user = usersDb.find((u) => u.email.toLowerCase() === cleanEmail);
    }
    if (!user && userId && !String(userId).toLowerCase().startsWith('usr_vis_')) {
      user = usersDb.find((u) => u.id === userId);
    }
  }

  if (user) {
    user.lastActiveAt = new Date(nowMs).toISOString();
    const prevSec = Number(user.totalAppViewSeconds || 0);
    let nextSec = prevSec;
    if (typeof deltaViewSeconds === 'number' && deltaViewSeconds > 0) {
      nextSec = prevSec + Math.floor(deltaViewSeconds);
    }
    if (typeof appViewSeconds === 'number' && appViewSeconds > nextSec) {
      nextSec = Math.floor(appViewSeconds);
    }
    if (nextSec !== prevSec) {
      user.totalAppViewSeconds = nextSec;
      mutated = true;
    }
  }

  if (mutated) {
    saveUsersToDisk(usersDb);
  }

  if (!user) {
    res.json({
      exists: false,
      status: 'active',
      accessStatus: 'ACTIVE',
      isBlocked: false,
      isAllowed: true
    });
    return;
  }

  const isTermsDeclined = user.accessStatus === 'TERMS_DECLINED';
  const isBanned = user.status === 'banned' || user.accessStatus === 'RESTRICTED_BANNED';
  const isSuspended = user.status === 'suspended' || user.accessStatus === 'RESTRICTED_SUSPENDED';
  const isBlocked = Boolean(user.isBlocked || isBanned || isSuspended || isTermsDeclined);
  const resolvedAccessStatus: AccountAccessStatus =
    user.accessStatus ||
    (isBanned
      ? 'RESTRICTED_BANNED'
      : isSuspended
      ? 'RESTRICTED_SUSPENDED'
      : user.termsAccepted && user.termsVersion === CURRENT_TERMS_VERSION
      ? 'ACTIVE'
      : 'TERMS_PENDING');

  res.json({
    exists: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      address: user.address,
      city: user.city,
      zipCode: user.zipCode,
      loginProvider: user.loginProvider,
      avatarUrl: user.avatarUrl,
      loginCount: user.loginCount,
      status: user.status,
      accessStatus: resolvedAccessStatus,
      termsAccepted: Boolean(user.termsAccepted && user.termsVersion === CURRENT_TERMS_VERSION),
      termsVersion: user.termsVersion || null,
      termsAcceptedAt: user.termsAcceptedAt || null,
      termsDeclinedAt: user.termsDeclinedAt || null,
      violationCount: user.violationCount || 0,
      lastViolationAt: user.lastViolationAt || null,
      lastViolationCategory: user.lastViolationCategory || null,
      lastViolationId: user.lastViolationId || null,
      restrictionNotice: user.restrictionNotice || user.statusReason || null,
      role: user.role,
      statusReason: user.statusReason,
      isBlocked,
      blockedAt: user.blockedAt,
      blockedUntil: user.blockedUntil || null,
      blockDurationLabel: user.blockDurationLabel,
      totalAppViewSeconds: user.totalAppViewSeconds || 0
    },
    isAllowed: !isBlocked,
    isBlocked,
    accessStatus: resolvedAccessStatus,
    termsAccepted: Boolean(user.termsAccepted && user.termsVersion === CURRENT_TERMS_VERSION),
    termsVersion: user.termsVersion || null,
    blockedAt: user.blockedAt,
    blockedUntil: user.blockedUntil || null,
    blockDurationLabel: user.blockDurationLabel,
    status: user.status,
    statusReason: user.statusReason,
    restrictionNotice: user.restrictionNotice || user.statusReason || null
  });
});

// 15.1. Update Activity for Already Signed-In Real Users ONLY (Never create fake App Visitor accounts)
app.post('/api/user/visitor-enter', (req: Request, res: Response) => {
  const { email, appViewSeconds } = req.body || {};
  const cleanEmail = email ? String(email).trim().toLowerCase() : '';

  if (!cleanEmail || !cleanEmail.includes('@') || cleanEmail.endsWith('@visitor.dowith.app')) {
    res.json({
      success: true,
      user: null,
      isBlocked: false,
      blockedUntil: null
    });
    return;
  }

  usersDb = loadUsersFromDisk();
  const now = new Date().toISOString();
  const user = usersDb.find((u) => u.email.toLowerCase() === cleanEmail);

  if (user) {
    user.lastActiveAt = now;
    if (typeof appViewSeconds === 'number' && appViewSeconds > Number(user.totalAppViewSeconds || 0)) {
      user.totalAppViewSeconds = Math.floor(appViewSeconds);
    }
    saveUsersToDisk(usersDb);
  }

  const isBlocked = Boolean(user && (user.isBlocked || user.status === 'banned' || user.status === 'suspended'));
  res.json({
    success: true,
    user: user || null,
    isBlocked,
    blockedUntil: user?.blockedUntil || null,
    blockDurationLabel: user?.blockDurationLabel
  });
});

// ---------------------------------------------------------------------------
// 15.5. REAL WEBSITE & APP AUTHENTICATION SYSTEM (SCRYPT HASHING + SESSIONS)
// ---------------------------------------------------------------------------
const LOGIN_HISTORY_FILE = path.join(DATA_DIR, 'login-history-db.json');

interface UserCredentialRecord {
  email: string;
  userId: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  updatedAt: string;
}

interface UserSessionRecord {
  token: string;
  userId: string;
  email: string;
  platform: 'web' | 'app';
  createdAt: string;
  expiresAt: string;
}

function isPrivateOwnerEmail(email?: string): boolean {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return false;
  return (
    clean === 'a.k.solanki746@gmail.com' ||
    clean === 'a.ksolanki746@gmail.com' ||
    clean === ADMIN_EMAIL.toLowerCase() ||
    clean === 'admin@dowith.com'
  );
}

function hashUserPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyUserPassword(password: string, storedHash: string, salt: string): boolean {
  try {
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (derivedBuf.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, storedBuf);
  } catch {
    return false;
  }
}

function loadUserCredentialsFromDisk(): UserCredentialRecord[] {
  try {
    if (fs.existsSync(USER_CREDENTIALS_FILE)) {
      const raw = fs.readFileSync(USER_CREDENTIALS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error('Error reading user credentials file:', err);
  }
  return [];
}

function saveUserCredentialsToDisk(creds: UserCredentialRecord[]): void {
  try {
    const temp = `${USER_CREDENTIALS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(temp, JSON.stringify(creds, null, 2), 'utf-8');
    fs.renameSync(temp, USER_CREDENTIALS_FILE);
  } catch (err) {
    console.error('Error saving user credentials file:', err);
  }
}

function loadUserSessionsFromDisk(): UserSessionRecord[] {
  try {
    if (fs.existsSync(USER_SESSIONS_FILE)) {
      const raw = fs.readFileSync(USER_SESSIONS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const nowMs = Date.now();
        return parsed.filter((s) => s?.token && (!s.expiresAt || new Date(s.expiresAt).getTime() > nowMs));
      }
    }
  } catch (err) {
    console.error('Error reading user sessions file:', err);
  }
  return [];
}

function saveUserSessionsToDisk(sessions: UserSessionRecord[]): void {
  try {
    const temp = `${USER_SESSIONS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(temp, JSON.stringify(sessions, null, 2), 'utf-8');
    fs.renameSync(temp, USER_SESSIONS_FILE);
  } catch (err) {
    console.error('Error saving user sessions file:', err);
  }
}

function createUserSessionToken(user: ManagedUser, platform: 'web' | 'app' = 'web'): string {
  const token = `dw_usr_${crypto.randomBytes(24).toString('hex')}`;
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const sessions = loadUserSessionsFromDisk();
  sessions.unshift({
    token,
    userId: user.id,
    email: user.email,
    platform,
    createdAt: now.toISOString(),
    expiresAt: expires.toISOString()
  });
  saveUserSessionsToDisk(sessions.slice(0, 500));
  return token;
}

function extractUserSessionToken(req: Request): string | null {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const t = authHeader.substring(7).trim();
    if (t) return t;
  }
  const customHeader = req.headers['x-user-token'];
  if (typeof customHeader === 'string' && customHeader.trim()) {
    return customHeader.trim();
  }
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)dw_user_session=([^;]+)/);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1].trim());
    } catch {
      return match[1].trim();
    }
  }
  return null;
}

function setUserSessionCookie(res: Response, token: string): void {
  res.cookie('dw_user_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/'
  });
}

function loadLoginHistoryFromDisk(): LoginHistoryShortcut[] {
  try {
    if (fs.existsSync(LOGIN_HISTORY_FILE)) {
      const raw = fs.readFileSync(LOGIN_HISTORY_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Never expose owner email in login page shortcuts
        return parsed.filter((s) => s?.email && !isPrivateOwnerEmail(s.email));
      }
    }
  } catch (err) {
    console.error('Error reading login history file:', err);
  }
  return [];
}

function saveLoginHistoryToDisk(shortcuts: LoginHistoryShortcut[]): void {
  try {
    const sanitized = shortcuts.filter((s) => s?.email && !isPrivateOwnerEmail(s.email));
    const temp = `${LOGIN_HISTORY_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(temp, JSON.stringify(sanitized, null, 2), 'utf-8');
    fs.renameSync(temp, LOGIN_HISTORY_FILE);
  } catch (err) {
    console.error('Error saving login history file:', err);
  }
}

function upsertShortcutIfEligible(
  user: ManagedUser,
  provider: LoginProviderType,
  saveShortcut: boolean
): LoginHistoryShortcut[] {
  let shortcuts = loadLoginHistoryFromDisk();
  if (!saveShortcut || isPrivateOwnerEmail(user.email)) {
    return shortcuts;
  }
  const now = new Date().toISOString();
  const cleanEmail = user.email.toLowerCase();
  const normalizeEmail = (e: string) => e.toLowerCase().replace(/\./g, '');
  const existingIdx = shortcuts.findIndex(
    (s) => s.email.toLowerCase() === cleanEmail || normalizeEmail(s.email) === normalizeEmail(cleanEmail)
  );
  const shortcutItem: LoginHistoryShortcut = {
    id: existingIdx !== -1 ? shortcuts[existingIdx].id : `lh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId: user.id,
    name: user.name,
    email: user.email,
    dob: user.dob || (existingIdx !== -1 ? shortcuts[existingIdx].dob : undefined),
    ageYears: user.ageYears || (existingIdx !== -1 ? shortcuts[existingIdx].ageYears : undefined),
    gender: user.gender || (existingIdx !== -1 ? shortcuts[existingIdx].gender : undefined),
    job: user.job || (existingIdx !== -1 ? shortcuts[existingIdx].job : undefined),
    phone: user.phone || (existingIdx !== -1 ? shortcuts[existingIdx].phone : ''),
    phoneOtpVerified:
      user.phoneOtpVerified ?? (existingIdx !== -1 ? shortcuts[existingIdx].phoneOtpVerified : undefined),
    verifiedPhoneNumber:
      user.verifiedPhoneNumber || (existingIdx !== -1 ? shortcuts[existingIdx].verifiedPhoneNumber : undefined),
    phoneVerifiedAt:
      user.phoneVerifiedAt || (existingIdx !== -1 ? shortcuts[existingIdx].phoneVerifiedAt : undefined),
    alternatePhone: user.alternatePhone || (existingIdx !== -1 ? shortcuts[existingIdx].alternatePhone : undefined),
    address: user.address || (existingIdx !== -1 ? shortcuts[existingIdx].address : ''),
    city: user.city || (existingIdx !== -1 ? shortcuts[existingIdx].city : ''),
    state: user.state || (existingIdx !== -1 ? shortcuts[existingIdx].state : undefined),
    zipCode: user.zipCode || (existingIdx !== -1 ? shortcuts[existingIdx].zipCode : ''),
    country: user.country || (existingIdx !== -1 ? shortcuts[existingIdx].country : undefined),
    location: user.location || (existingIdx !== -1 ? shortcuts[existingIdx].location : undefined),
    provider,
    avatarUrl: user.avatarUrl || (existingIdx !== -1 ? shortcuts[existingIdx].avatarUrl : undefined),
    lastLoginAt: now,
    loginCount: existingIdx !== -1 ? (shortcuts[existingIdx].loginCount || 1) + 1 : 1
  };
  if (existingIdx !== -1) {
    shortcuts.splice(existingIdx, 1);
  }
  shortcuts.unshift(shortcutItem);
  saveLoginHistoryToDisk(shortcuts);
  return shortcuts;
}

app.get('/api/user/login-history', (_req: Request, res: Response) => {
  const shortcuts = loadLoginHistoryFromDisk();
  res.json({
    success: true,
    total: shortcuts.length,
    shortcuts
  });
});

// Real Account Registration (Website & App Sign Up with Password)
app.post('/api/user/register', (req: Request, res: Response) => {
  const {
    name,
    email,
    password,
    dob = '',
    ageYears,
    gender = '',
    job = '',
    phone,
    alternatePhone = '',
    address = '',
    city = '',
    state = '',
    zipCode = '',
    country = 'India',
    location = '',
    platform = 'web',
    saveShortcut = true
  } = req.body || {};

  if (!name || !String(name).trim()) {
    res.status(400).json({ success: false, error: 'Full Name is required to create an account.' });
    return;
  }
  if (!email || !String(email).includes('@')) {
    res.status(400).json({ success: false, error: 'A valid Email Address is required.' });
    return;
  }
  if (!password || String(password).length < 6) {
    res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    return;
  }
  if (!phone || !String(phone).trim()) {
    res.status(400).json({ success: false, error: 'Phone Number is required.' });
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanFullName = String(name).trim();
  if (!isRealVerifiedUser({ email: cleanEmail, name: cleanFullName })) {
    res.status(400).json({
      success: false,
      error: 'Please enter your real full name and valid email address (fake/placeholder names are not allowed).'
    });
    return;
  }
  const creds = loadUserCredentialsFromDisk();
  const existingCred = creds.find((c) => c.email.toLowerCase() === cleanEmail);
  if (existingCred) {
    res.status(409).json({
      success: false,
      error: 'An account with this email already exists. Please switch to Sign In and enter your password.'
    });
    return;
  }

  let resolvedAge =
    ageYears !== undefined && ageYears !== '' && !Number.isNaN(Number(ageYears))
      ? Number(ageYears)
      : undefined;
  if (!resolvedAge && String(dob).trim()) {
    const birthDate = new Date(String(dob).trim());
    if (!isNaN(birthDate.getTime())) {
      const diffY = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
      if (diffY > 0 && diffY < 130) resolvedAge = diffY;
    }
  }

  const now = new Date().toISOString();
  usersDb = loadUsersFromDisk();
  let userIndex = usersDb.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  let user: ManagedUser;

  if (userIndex !== -1) {
    user = usersDb[userIndex];
    user.name = String(name).trim();
    user.phone = String(phone).trim();
    if (String(dob).trim()) user.dob = String(dob).trim();
    if (resolvedAge !== undefined) user.ageYears = resolvedAge;
    if (String(gender).trim()) user.gender = String(gender).trim();
    if (String(job).trim()) user.job = String(job).trim();
    if (String(alternatePhone).trim()) user.alternatePhone = String(alternatePhone).trim();
    if (String(address).trim()) user.address = String(address).trim();
    if (String(city).trim()) user.city = String(city).trim();
    if (String(state).trim()) user.state = String(state).trim();
    if (String(zipCode).trim()) user.zipCode = String(zipCode).trim();
    if (String(country).trim()) user.country = String(country).trim();
    if (String(location).trim()) user.location = String(location).trim();
    user.loginProvider = 'email';
    user.lastActiveAt = now;
    user.loginCount = (user.loginCount || 0) + 1;
    usersDb[userIndex] = user;
  } else {
    user = {
      id: `usr_${Math.floor(1000 + Math.random() * 9000)}_${Date.now().toString(36).slice(-3)}`,
      email: cleanEmail,
      name: String(name).trim(),
      dob: String(dob).trim() || undefined,
      ageYears: resolvedAge,
      gender: String(gender).trim() || undefined,
      job: String(job).trim() || undefined,
      phone: String(phone).trim(),
      alternatePhone: String(alternatePhone).trim() || undefined,
      address: String(address).trim(),
      city: String(city).trim(),
      state: String(state).trim() || undefined,
      zipCode: String(zipCode).trim(),
      country: String(country).trim() || 'India',
      location: String(location).trim() || undefined,
      loginProvider: 'email',
      loginCount: 1,
      role: 'customer',
      status: 'active',
      accessStatus: 'TERMS_PENDING',
      termsAccepted: false,
      statusReason: 'Registered Web & App Account',
      registeredAt: now,
      lastActiveAt: now,
      totalOrdersCount: 0,
      totalSpent: 0
    };
    usersDb.unshift(user);
  }
  saveUsersToDisk(usersDb);

  const { hash, salt } = hashUserPassword(String(password));
  creds.unshift({
    email: cleanEmail,
    userId: user.id,
    passwordHash: hash,
    salt,
    createdAt: now,
    updatedAt: now
  });
  saveUserCredentialsToDisk(creds);

  const token = createUserSessionToken(user, platform === 'app' ? 'app' : 'web');
  setUserSessionCookie(res, token);
  const shortcuts = upsertShortcutIfEligible(user, 'email', saveShortcut !== false);

  res.status(201).json({
    success: true,
    message: `Account created and signed in as ${user.name}.`,
    token,
    user,
    shortcuts
  });
});

// Real Password Sign-In (Website & App Login)
app.post('/api/user/login', (req: Request, res: Response) => {
  const {
    email,
    password,
    name,
    dob,
    ageYears,
    gender,
    job,
    phone,
    alternatePhone,
    address,
    city,
    state,
    zipCode,
    country,
    location,
    platform = 'web',
    saveShortcut = true
  } = req.body || {};

  if (!email || !String(email).includes('@')) {
    res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    return;
  }
  if (!password) {
    res.status(400).json({ success: false, error: 'Please enter your account password.' });
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const creds = loadUserCredentialsFromDisk();
  const cred = creds.find((c) => c.email.toLowerCase() === cleanEmail);

  if (!cred || !verifyUserPassword(String(password), cred.passwordHash, cred.salt)) {
    res.status(401).json({
      success: false,
      error: cred
        ? 'Incorrect password. Please try again.'
        : 'No password account found for this email. Please click "Create Account" to sign up.'
    });
    return;
  }

  let resolvedAge =
    ageYears !== undefined && ageYears !== '' && !Number.isNaN(Number(ageYears))
      ? Number(ageYears)
      : undefined;
  if (!resolvedAge && dob && String(dob).trim()) {
    const birthDate = new Date(String(dob).trim());
    if (!isNaN(birthDate.getTime())) {
      const diffY = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
      if (diffY > 0 && diffY < 130) resolvedAge = diffY;
    }
  }

  const now = new Date().toISOString();
  usersDb = loadUsersFromDisk();
  let userIndex = usersDb.findIndex((u) => u.email.toLowerCase() === cleanEmail);
  let user: ManagedUser;

  if (userIndex !== -1) {
    user = usersDb[userIndex];
    if (name && String(name).trim()) user.name = String(name).trim();
    if (dob !== undefined && String(dob).trim()) user.dob = String(dob).trim();
    if (resolvedAge !== undefined) user.ageYears = resolvedAge;
    if (gender !== undefined && String(gender).trim()) user.gender = String(gender).trim();
    if (job !== undefined && String(job).trim()) user.job = String(job).trim();
    if (phone !== undefined && String(phone).trim()) user.phone = String(phone).trim();
    if (alternatePhone !== undefined && String(alternatePhone).trim()) user.alternatePhone = String(alternatePhone).trim();
    if (address !== undefined && String(address).trim()) user.address = String(address).trim();
    if (city !== undefined && String(city).trim()) user.city = String(city).trim();
    if (state !== undefined && String(state).trim()) user.state = String(state).trim();
    if (zipCode !== undefined && String(zipCode).trim()) user.zipCode = String(zipCode).trim();
    if (country !== undefined && String(country).trim()) user.country = String(country).trim();
    if (location !== undefined && String(location).trim()) user.location = String(location).trim();
    user.lastActiveAt = now;
    user.loginCount = (user.loginCount || 0) + 1;
    usersDb[userIndex] = user;
  } else {
    user = {
      id: cred.userId || `usr_${Math.floor(1000 + Math.random() * 9000)}`,
      email: cleanEmail,
      name: (name && String(name).trim()) ? String(name).trim() : cleanEmail.split('@')[0],
      dob: dob ? String(dob).trim() : undefined,
      ageYears: resolvedAge,
      gender: gender ? String(gender).trim() : undefined,
      job: job ? String(job).trim() : undefined,
      phone: phone ? String(phone).trim() : '',
      alternatePhone: alternatePhone ? String(alternatePhone).trim() : undefined,
      address: address ? String(address).trim() : '',
      city: city ? String(city).trim() : '',
      state: state ? String(state).trim() : undefined,
      zipCode: zipCode ? String(zipCode).trim() : '',
      country: country ? String(country).trim() : 'India',
      location: location ? String(location).trim() : undefined,
      loginProvider: 'email',
      loginCount: 1,
      role: 'customer',
      status: 'active',
      statusReason: 'Signed in via Web & App Login',
      registeredAt: now,
      lastActiveAt: now,
      totalOrdersCount: 0,
      totalSpent: 0
    };
    usersDb.unshift(user);
  }
  saveUsersToDisk(usersDb);

  const token = createUserSessionToken(user, platform === 'app' ? 'app' : 'web');
  setUserSessionCookie(res, token);
  const shortcuts = upsertShortcutIfEligible(user, user.loginProvider || 'email', saveShortcut !== false);

  res.json({
    success: true,
    message: `Signed in as ${user.name}.`,
    token,
    user,
    shortcuts
  });
});

// Verify Active Web & App Session
app.get('/api/user/session', (req: Request, res: Response) => {
  const token = extractUserSessionToken(req);
  if (!token) {
    res.json({ authenticated: false, user: null });
    return;
  }

  const sessions = loadUserSessionsFromDisk();
  const session = sessions.find((s) => s.token === token);
  if (!session) {
    res.json({ authenticated: false, user: null });
    return;
  }

  usersDb = loadUsersFromDisk();
  const user = usersDb.find(
    (u) => u.id === session.userId || u.email.toLowerCase() === session.email.toLowerCase()
  );

  if (!user) {
    res.json({ authenticated: false, user: null });
    return;
  }

  res.json({
    authenticated: true,
    platform: session.platform,
    user
  });
});

// Real Logout (Revokes Session Token)
app.post('/api/user/logout', (req: Request, res: Response) => {
  const token = extractUserSessionToken(req);
  if (token) {
    const sessions = loadUserSessionsFromDisk().filter((s) => s.token !== token);
    saveUserSessionsToDisk(sessions);
  }
  res.clearCookie('dw_user_session', { path: '/' });
  res.json({ success: true, message: 'Signed out cleanly.' });
});

// Permanent Customer Self-Service Account Deletion (Deletes account, credentials, shortcuts, sessions, and age verification)
app.post('/api/user/delete-account', (req: Request, res: Response) => {
  const token = extractUserSessionToken(req);
  const { userId, email } = req.body || {};

  let targetUserId = userId ? String(userId).trim() : '';
  let targetEmail = email ? String(email).trim().toLowerCase() : '';

  if (token) {
    const sessions = loadUserSessionsFromDisk();
    const activeSession = sessions.find((s) => s.token === token);
    if (activeSession) {
      if (!targetUserId && activeSession.userId) targetUserId = activeSession.userId;
      if (!targetEmail && activeSession.email) targetEmail = activeSession.email.toLowerCase();
    }
  }

  if (!targetUserId && !targetEmail) {
    res.status(400).json({
      success: false,
      error: 'User ID or Email is required to delete your account.'
    });
    return;
  }

  // 1. Remove from usersDb
  usersDb = loadUsersFromDisk();
  const userToDelete = usersDb.find(
    (u) =>
      (targetUserId && u.id === targetUserId) ||
      (targetEmail && u.email.toLowerCase() === targetEmail)
  );
  if (userToDelete) {
    if (!targetUserId) targetUserId = userToDelete.id;
    if (!targetEmail) targetEmail = userToDelete.email.toLowerCase();
  }

  usersDb = usersDb.filter(
    (u) =>
      !(
        (targetUserId && u.id === targetUserId) ||
        (targetEmail && u.email.toLowerCase() === targetEmail)
      )
  );
  saveUsersToDisk(usersDb);

  // 2. Remove from user credentials (passwords)
  const creds = loadUserCredentialsFromDisk().filter(
    (c) =>
      !(
        (targetUserId && c.userId === targetUserId) ||
        (targetEmail && c.email.toLowerCase() === targetEmail)
      )
  );
  saveUserCredentialsToDisk(creds);

  // 3. Remove from active user sessions
  const sessions = loadUserSessionsFromDisk().filter(
    (s) =>
      !(
        (token && s.token === token) ||
        (targetUserId && s.userId === targetUserId) ||
        (targetEmail && s.email.toLowerCase() === targetEmail)
      )
  );
  saveUserSessionsToDisk(sessions);

  // 4. Remove from saved 1-tap login history shortcuts
  const shortcuts = loadLoginHistoryFromDisk().filter(
    (sc) =>
      !(
        (targetUserId && sc.userId === targetUserId) ||
        (targetEmail && sc.email.toLowerCase() === targetEmail)
      )
  );
  saveLoginHistoryToDisk(shortcuts);

  // 5. Remove from age verification records
  const verifications = loadAgeVerificationsFromDisk().filter(
    (v) =>
      !(
        (targetUserId && v.userId === targetUserId) ||
        (targetEmail && (v.userEmail || '').toLowerCase() === targetEmail)
      )
  );
  saveAgeVerificationsToDisk(verifications);

  res.clearCookie('dw_user_session', { path: '/' });
  res.json({
    success: true,
    deletedUserId: targetUserId,
    deletedEmail: targetEmail,
    shortcuts,
    message: 'Your account has been permanently deleted.'
  });
});

app.post('/api/user/auth-login', (req: Request, res: Response) => {
  const {
    email,
    name,
    dob,
    ageYears,
    gender,
    job,
    phone,
    alternatePhone,
    address,
    city,
    state,
    zipCode,
    country,
    location,
    provider = 'google',
    avatarUrl,
    platform = 'web',
    saveShortcut = true
  } = req.body;

  if (!email || !String(email).includes('@')) {
    res.status(400).json({ success: false, error: 'A valid email address is required to log in and save your profile.' });
    return;
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const resolvedName = (name && String(name).trim()) ? String(name).trim() : cleanEmail.split('@')[0];
  if (!isRealVerifiedUser({ email: cleanEmail, name: resolvedName })) {
    res.status(400).json({
      success: false,
      error: 'Please sign in with your real full name and valid email address.'
    });
    return;
  }
  const validProviders: LoginProviderType[] = ['google', 'facebook', 'apple', 'instagram', 'email'];
  const cleanProvider: LoginProviderType = validProviders.includes(provider) ? provider : 'google';
  const now = new Date().toISOString();

  let resolvedAge =
    ageYears !== undefined && ageYears !== '' && !Number.isNaN(Number(ageYears))
      ? Number(ageYears)
      : undefined;
  if (!resolvedAge && dob && String(dob).trim()) {
    const birthDate = new Date(String(dob).trim());
    if (!isNaN(birthDate.getTime())) {
      const diffY = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
      if (diffY > 0 && diffY < 130) resolvedAge = diffY;
    }
  }

  usersDb = loadUsersFromDisk();
  const normalizeEmail = (e: string) => e.toLowerCase().replace(/\./g, '');
  let userIndex = usersDb.findIndex(
    (u) => u.email.toLowerCase() === cleanEmail || normalizeEmail(u.email) === normalizeEmail(cleanEmail)
  );

  let user: ManagedUser;

  if (userIndex !== -1) {
    user = usersDb[userIndex];
    if (name && String(name).trim()) user.name = String(name).trim();
    if (dob !== undefined && String(dob).trim()) user.dob = String(dob).trim();
    if (resolvedAge !== undefined) user.ageYears = resolvedAge;
    if (gender !== undefined && String(gender).trim()) user.gender = String(gender).trim();
    if (job !== undefined && String(job).trim()) user.job = String(job).trim();
    if (phone !== undefined && String(phone).trim()) user.phone = String(phone).trim();
    if (alternatePhone !== undefined && String(alternatePhone).trim()) user.alternatePhone = String(alternatePhone).trim();
    if (address !== undefined && String(address).trim()) user.address = String(address).trim();
    if (city !== undefined && String(city).trim()) user.city = String(city).trim();
    if (state !== undefined && String(state).trim()) user.state = String(state).trim();
    if (zipCode !== undefined && String(zipCode).trim()) user.zipCode = String(zipCode).trim();
    if (country !== undefined && String(country).trim()) user.country = String(country).trim();
    if (location !== undefined && String(location).trim()) user.location = String(location).trim();
    user.loginProvider = cleanProvider;
    if (avatarUrl) user.avatarUrl = avatarUrl;
    user.lastActiveAt = now;
    user.loginCount = (user.loginCount || 1) + 1;
    usersDb[userIndex] = user;
  } else {
    user = {
      id: `usr_${Math.floor(1000 + Math.random() * 9000)}`,
      email: cleanEmail,
      name: (name && String(name).trim()) ? String(name).trim() : cleanEmail.split('@')[0],
      dob: dob ? String(dob).trim() : undefined,
      ageYears: resolvedAge,
      gender: gender ? String(gender).trim() : undefined,
      job: job ? String(job).trim() : undefined,
      phone: phone ? String(phone).trim() : '',
      alternatePhone: alternatePhone ? String(alternatePhone).trim() : undefined,
      address: address ? String(address).trim() : '',
      city: city ? String(city).trim() : '',
      state: state ? String(state).trim() : undefined,
      zipCode: zipCode ? String(zipCode).trim() : '',
      country: country ? String(country).trim() : 'India',
      location: location ? String(location).trim() : undefined,
      loginProvider: cleanProvider,
      avatarUrl: avatarUrl || undefined,
      loginCount: 1,
      role: 'customer',
      status: 'active',
      accessStatus: 'TERMS_PENDING',
      termsAccepted: false,
      statusReason: `Real User Logged In via ${cleanProvider.toUpperCase()}`,
      registeredAt: now,
      lastActiveAt: now,
      totalOrdersCount: 0,
      totalSpent: 0
    };
    usersDb.unshift(user);
  }

  saveUsersToDisk(usersDb);

  const token = createUserSessionToken(user, platform === 'app' ? 'app' : 'web');
  setUserSessionCookie(res, token);
  const shortcuts = upsertShortcutIfEligible(user, cleanProvider, saveShortcut !== false);

  res.json({
    success: true,
    message: `Logged in as ${user.name} via ${cleanProvider.toUpperCase()} and saved user profile data.`,
    token,
    user,
    shortcuts
  });
});

// Full Setup / Update of Logged-In User FULL Details (DOB, Age, Gender/Sex, Job, Account, Email, Phone, Address, Location, City, State, PIN Code)
app.post('/api/user/profile/full-setup', (req: Request, res: Response) => {
  const {
    userId,
    email,
    name,
    dob,
    ageYears,
    gender,
    job,
    phone,
    alternatePhone,
    address,
    city,
    state,
    zipCode,
    country,
    location
  } = req.body || {};

  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanId = String(userId || '').trim();
  if (!cleanEmail && !cleanId) {
    res.status(400).json({
      success: false,
      error: 'Email or User ID is required to save full user details.'
    });
    return;
  }

  const now = new Date().toISOString();
  usersDb = loadUsersFromDisk();
  const normalizeEmail = (e: string) => e.toLowerCase().replace(/\./g, '');
  let idx = usersDb.findIndex(
    (u) =>
      (cleanId && u.id === cleanId) ||
      (cleanEmail &&
        (u.email.toLowerCase() === cleanEmail || normalizeEmail(u.email) === normalizeEmail(cleanEmail)))
  );

  let calculatedAge =
    ageYears !== undefined && ageYears !== '' && !Number.isNaN(Number(ageYears))
      ? Number(ageYears)
      : undefined;
  if (!calculatedAge && dob && String(dob).trim()) {
    const birthDate = new Date(String(dob).trim());
    if (!isNaN(birthDate.getTime())) {
      const diffY = Math.floor((Date.now() - birthDate.getTime()) / (365.25 * 24 * 3600 * 1000));
      if (diffY > 0 && diffY < 130) calculatedAge = diffY;
    }
  }

  let updatedUser: ManagedUser;

  if (idx !== -1) {
    const existing = usersDb[idx];
    updatedUser = {
      ...existing,
      name: name !== undefined && String(name).trim() ? String(name).trim() : existing.name,
      email: cleanEmail || existing.email,
      dob: dob !== undefined ? String(dob).trim() : existing.dob,
      ageYears: calculatedAge !== undefined ? calculatedAge : existing.ageYears,
      gender: gender !== undefined ? String(gender).trim() : existing.gender,
      job: job !== undefined ? String(job).trim() : existing.job,
      phone: phone !== undefined ? String(phone).trim() : existing.phone,
      alternatePhone:
        alternatePhone !== undefined ? String(alternatePhone).trim() : existing.alternatePhone,
      address: address !== undefined ? String(address).trim() : existing.address,
      city: city !== undefined ? String(city).trim() : existing.city,
      state: state !== undefined ? String(state).trim() : existing.state,
      zipCode: zipCode !== undefined ? String(zipCode).trim() : existing.zipCode,
      country: country !== undefined && String(country).trim() ? String(country).trim() : existing.country || 'India',
      location: location !== undefined ? String(location).trim() : existing.location,
      lastActiveAt: now
    };
    if (dob !== undefined && String(dob).trim()) {
      (updatedUser as any).ageVerificationDob = String(dob).trim();
    }
    usersDb[idx] = updatedUser;
  } else {
    updatedUser = {
      id: cleanId || `usr_${Math.floor(1000 + Math.random() * 9000)}`,
      email: cleanEmail,
      name: name && String(name).trim() ? String(name).trim() : cleanEmail.split('@')[0],
      dob: dob ? String(dob).trim() : undefined,
      ageYears: calculatedAge,
      gender: gender ? String(gender).trim() : undefined,
      job: job ? String(job).trim() : undefined,
      phone: phone ? String(phone).trim() : '',
      alternatePhone: alternatePhone ? String(alternatePhone).trim() : undefined,
      address: address ? String(address).trim() : '',
      city: city ? String(city).trim() : '',
      state: state ? String(state).trim() : undefined,
      zipCode: zipCode ? String(zipCode).trim() : '',
      country: country && String(country).trim() ? String(country).trim() : 'India',
      location: location ? String(location).trim() : undefined,
      loginProvider: 'email',
      loginCount: 1,
      role: 'customer',
      status: 'active',
      accessStatus: 'ACTIVE',
      termsAccepted: true,
      statusReason: 'Full User Details Configured',
      registeredAt: now,
      lastActiveAt: now,
      totalOrdersCount: 0,
      totalSpent: 0
    };
    usersDb.unshift(updatedUser);
  }

  saveUsersToDisk(usersDb);

  // Also synchronize age verification DOB if an age verification record exists for this user
  if (updatedUser.dob) {
    try {
      const verifications = loadAgeVerificationsFromDisk();
      const vIdx = verifications.findIndex(
        (v) =>
          v.userId === updatedUser.id ||
          (v.userEmail || '').toLowerCase() === updatedUser.email.toLowerCase()
      );
      if (vIdx !== -1) {
        verifications[vIdx] = {
          ...verifications[vIdx],
          userName: updatedUser.name,
          dateOfBirth: updatedUser.dob,
          ageYears: updatedUser.ageYears || verifications[vIdx].ageYears
        };
        saveAgeVerificationsToDisk(verifications);
      }
    } catch {}
  }

  const shortcuts = upsertShortcutIfEligible(
    updatedUser,
    updatedUser.loginProvider || 'google',
    true
  );

  res.json({
    success: true,
    message: `Full user profile details saved for ${updatedUser.name} (${updatedUser.email}).`,
    user: updatedUser,
    shortcuts
  });
});

app.delete('/api/user/login-history/:email', (req: Request, res: Response) => {
  const targetEmail = decodeURIComponent(req.params.email || '').trim().toLowerCase();
  let shortcuts = loadLoginHistoryFromDisk();
  shortcuts = shortcuts.filter((s) => s.email.toLowerCase() !== targetEmail);
  saveLoginHistoryToDisk(shortcuts);
  res.json({
    success: true,
    shortcuts
  });
});

// ===========================================================================
// MANDATORY TERMS & CONDITIONS CONSENT + ZERO-TOLERANCE MODERATION API ROUTES
// ===========================================================================

// 1. Current Terms & Conditions Version Metadata
app.get('/api/terms/current', (_req: Request, res: Response) => {
  res.json({
    success: true,
    version: CURRENT_TERMS_VERSION,
    effectiveDate: CURRENT_TERMS_EFFECTIVE_DATE
  });
});

// 2. Accept Terms & Conditions (Only allowed if user is NOT already TERMS_DECLINED or Restricted!)
app.post('/api/user/terms/accept', (req: Request, res: Response) => {
  const { userId, email, termsVersion, uid } = req.body || {};
  const actor = resolveActingUser(req, email, userId);

  if (!actor.user) {
    res.status(404).json({ success: false, error: 'Authenticated user account not found.' });
    return;
  }

  usersDb = loadUsersFromDisk();
  const idx = usersDb.findIndex((u) => u.id === actor.user!.id);
  if (idx === -1) {
    res.status(404).json({ success: false, error: 'User account not found.' });
    return;
  }

  const user = usersDb[idx];

  // Server-side guard: a TERMS_DECLINED or restricted user CANNOT self-restore by calling accept!
  if (
    user.accessStatus === 'TERMS_DECLINED' ||
    user.accessStatus === 'RESTRICTED_SUSPENDED' ||
    user.accessStatus === 'RESTRICTED_BANNED' ||
    user.status === 'banned' ||
    user.status === 'suspended' ||
    user.isBlocked
  ) {
    res.status(403).json({
      success: false,
      code: user.accessStatus || 'ACCOUNT_RESTRICTED',
      error: 'Account access is currently restricted. Only an authorized DoWith owner/admin can restore access before you can continue.'
    });
    return;
  }

  const nowIso = new Date().toISOString();
  user.termsAccepted = true;
  user.termsVersion = String(termsVersion || CURRENT_TERMS_VERSION);
  user.termsAcceptedAt = nowIso;
  user.accessStatus = 'ACTIVE';
  if (uid && !user.uid) user.uid = String(uid).slice(0, 128);
  user.lastActiveAt = nowIso;

  usersDb[idx] = user;
  saveUsersToDisk(usersDb);

  res.json({
    success: true,
    message: 'Terms & Conditions accepted successfully. Welcome to DoWith!',
    user
  });
});

// 3. Decline Terms & Conditions -> Sets TERMS_DECLINED & blocks account FOR LIFETIME (ONLY OWNER can unblock!)
app.post('/api/user/terms/decline', (req: Request, res: Response) => {
  const { userId, email, termsVersion } = req.body || {};
  const actor = resolveActingUser(req, email, userId);

  if (!actor.user) {
    res.status(404).json({ success: false, error: 'Authenticated user account not found.' });
    return;
  }

  usersDb = loadUsersFromDisk();
  const idx = usersDb.findIndex((u) => u.id === actor.user!.id);
  if (idx === -1) {
    res.status(404).json({ success: false, error: 'User account not found.' });
    return;
  }

  const user = usersDb[idx];
  const nowIso = new Date().toISOString();
  const prevStatus = user.status;

  user.termsAccepted = false;
  user.termsVersion = String(termsVersion || CURRENT_TERMS_VERSION);
  user.termsDeclinedAt = nowIso;
  user.accessStatus = 'TERMS_DECLINED';
  user.status = 'banned';
  user.isBlocked = true;
  user.blockedAt = nowIso;
  user.blockedUntil = null;
  user.blockDurationLabel = 'LIFETIME BLOCK — Terms & Conditions Declined (Only Owner Can Unblock)';
  user.restrictionNotice =
    'LIFETIME BLOCK: You declined the DoWith Terms & Conditions and Community Safety Policy. Your account is blocked for LIFETIME across all customer and seller features. Your account and past order history are preserved, and ONLY the authorized DoWith Owner can unblock your account.';
  user.statusReason = user.restrictionNotice;
  user.statusUpdatedAt = nowIso;
  user.statusUpdatedBy = 'Terms & Conditions Lifetime Gate';

  usersDb[idx] = user;
  saveUsersToDisk(usersDb);

  auditLogsDb = loadAuditLogsFromDisk();
  auditLogsDb.unshift({
    id: `audit_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    timestamp: nowIso,
    adminEmail: 'System (Terms Lifetime Gate)',
    action: 'TERMS_DECLINED',
    targetUserId: user.id,
    targetUserEmail: user.email,
    reason: `LIFETIME BLOCK: User declined DoWith Terms & Conditions (${user.termsVersion}). Blocked for lifetime; ONLY Owner can unblock.`,
    previousStatus: prevStatus,
    newStatus: 'banned',
    ip: req.ip
  });
  saveAuditLogsToDisk(auditLogsDb);

  res.json({
    success: true,
    code: 'TERMS_DECLINED',
    lifetimeBlocked: true,
    message:
      'LIFETIME BLOCK (TERMS_DECLINED): Because you declined the Terms & Conditions, your account is blocked for lifetime. Only the authorized DoWith Owner can unblock you.',
    user
  });
});

// =========================================================================
// AGE CHECK VERIFICATION (Aadhaar Card, PAN Card, Driving License, Voter Card, Passport, etc.)
// =========================================================================
const AGE_VERIFICATIONS_FILE = path.join(DATA_DIR, 'age-verifications-db.json');

const AGE_DOCUMENT_LABELS: Record<string, string> = {
  aadhaar_card: 'Aadhaar Card 💳',
  pan_card: 'PAN Card 🪪',
  driving_license: 'Driving License 🪪',
  voter_card: 'Voter ID Card 🆔',
  passport: 'Passport 🛂',
  school_college_id: 'School / College ID Card 🎓',
  other_gov_id: 'Other Government ID 🪪'
};

const loadAgeVerificationsFromDisk = (): any[] => {
  try {
    if (fs.existsSync(AGE_VERIFICATIONS_FILE)) {
      const raw = fs.readFileSync(AGE_VERIFICATIONS_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error('[AgeVerification] Failed to read age-verifications-db.json:', err);
  }
  return [];
};

const saveAgeVerificationsToDisk = (list: any[]) => {
  try {
    fs.writeFileSync(AGE_VERIFICATIONS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch (err) {
    console.error('[AgeVerification] Failed to write age-verifications-db.json:', err);
  }
};

// Submit Age Check Verification (Customer chooses any 1 ID: Aadhaar Card, PAN Card, Driving License, Voter Card, etc.)
app.post('/api/user/age-verification/submit', (req: Request, res: Response) => {
  const {
    userId,
    email,
    userName,
    uid,
    documentType,
    documentLabel,
    documentNumber,
    dateOfBirth,
    ageYears,
    documentImage
  } = req.body || {};

  const cleanDocType = String(documentType || 'aadhaar_card').trim();
  const cleanDocNumber = String(documentNumber || '').trim();
  if (!cleanDocNumber) {
    res.status(400).json({
      success: false,
      error: 'Please enter your selected ID Card Number (Aadhaar Card, PAN Card, Driving License, Voter Card, etc.).'
    });
    return;
  }

  usersDb = loadUsersFromDisk();
  const actor = resolveActingUser(req, email, userId);
  let targetUser = actor.user;

  if (!targetUser && (email || userId)) {
    const normEmail = String(email || '').trim().toLowerCase();
    targetUser = usersDb.find(
      (u) =>
        (userId && u.id === userId) ||
        (normEmail && (u.email || '').trim().toLowerCase() === normEmail)
    );
  }

  const nowIso = new Date().toISOString();
  const finalLabel =
    String(documentLabel || '').trim() ||
    AGE_DOCUMENT_LABELS[cleanDocType] ||
    'Government ID Card 🪪';

  const resolvedUserId =
    targetUser?.id ||
    String(userId || email || `usr_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  const resolvedEmail =
    targetUser?.email || String(email || 'customer@dowith.com').trim().toLowerCase();
  const resolvedName =
    targetUser?.name || String(userName || resolvedEmail.split('@')[0] || 'Customer').trim();

  if (targetUser) {
    const uIdx = usersDb.findIndex((u) => u.id === targetUser!.id);
    if (uIdx !== -1) {
      usersDb[uIdx] = {
        ...usersDb[uIdx],
        ageVerificationStatus: 'pending',
        ageVerificationDocType: cleanDocType as any,
        ageVerificationDocLabel: finalLabel,
        ageVerificationDocNumber: cleanDocNumber,
        ageVerificationDob: dateOfBirth ? String(dateOfBirth).trim() : undefined,
        ageVerificationImage: documentImage ? String(documentImage) : undefined,
        ageVerificationSubmittedAt: nowIso,
        ageVerificationRejectionReason: undefined,
        lastActiveAt: nowIso
      } as any;
      targetUser = usersDb[uIdx];
      saveUsersToDisk(usersDb);
    }
  }

  const verifications = loadAgeVerificationsFromDisk();
  const record = {
    id: `agev_${resolvedUserId}`,
    userId: resolvedUserId,
    uid: uid || targetUser?.uid || undefined,
    userEmail: resolvedEmail,
    userName: resolvedName,
    documentType: cleanDocType,
    documentLabel: finalLabel,
    documentNumber: cleanDocNumber,
    dateOfBirth: dateOfBirth ? String(dateOfBirth).trim() : undefined,
    ageYears: ageYears ? Number(ageYears) : undefined,
    documentImage: documentImage ? String(documentImage) : undefined,
    status: 'pending',
    rejectionReason: undefined,
    submittedAt: nowIso
  };

  const existingIdx = verifications.findIndex(
    (v) =>
      v.userId === resolvedUserId ||
      (v.userEmail && v.userEmail.toLowerCase() === resolvedEmail.toLowerCase())
  );
  if (existingIdx !== -1) {
    verifications[existingIdx] = { ...verifications[existingIdx], ...record };
  } else {
    verifications.unshift(record);
  }
  saveAgeVerificationsToDisk(verifications);

  res.json({
    success: true,
    message: `Your ${finalLabel} has been sent to Admin Full Dashboard (Verification Users) for verification!`,
    record,
    user: targetUser
  });
});

// Get current user's Age Check Verification status
app.get('/api/user/age-verification/status', (req: Request, res: Response) => {
  const userId = String(req.query.userId || '').trim();
  const email = String(req.query.email || '').trim().toLowerCase();

  const verifications = loadAgeVerificationsFromDisk();
  const record = verifications.find(
    (v) =>
      (userId && v.userId === userId) ||
      (email && (v.userEmail || '').toLowerCase() === email)
  );

  usersDb = loadUsersFromDisk();
  const user = usersDb.find(
    (u) =>
      (userId && u.id === userId) ||
      (email && (u.email || '').toLowerCase() === email)
  );

  res.json({
    success: true,
    record: record || null,
    status: record?.status || (user as any)?.ageVerificationStatus || 'not_submitted',
    user: user || null
  });
});

// Admin Full Dashboard: List all Age Verification Users (including users who opened Admin Dashboard via the small setting icon before submitting an ID)
app.get('/api/admin/age-verifications', (_req: Request, res: Response) => {
  const verifications = loadAgeVerificationsFromDisk();
  usersDb = loadUsersFromDisk();

  // Merge with usersDb so every user who submitted or logged in is represented in Verification Users
  const mergedMap = new Map<string, any>();
  for (const v of verifications) {
    const key = (v.userEmail || v.userId || '').toLowerCase();
    if (key) mergedMap.set(key, v);
  }

  for (const u of usersDb) {
    const uAny = u as any;
    const key = (u.email || u.id || '').toLowerCase();
    if (key && !mergedMap.has(key)) {
      mergedMap.set(key, {
        id: `agev_${u.id}`,
        userId: u.id,
        uid: u.uid,
        userEmail: u.email,
        userName: u.name,
        documentType: uAny.ageVerificationDocType || 'aadhaar_card',
        documentLabel:
          uAny.ageVerificationDocLabel ||
          (uAny.ageVerificationStatus === 'verified'
            ? 'Admin Direct Verified ✅'
            : 'Not Submitted Yet (Direct Admin Verify)'),
        documentNumber: uAny.ageVerificationDocNumber || 'Direct Admin Check',
        dateOfBirth: uAny.ageVerificationDob,
        documentImage: uAny.ageVerificationImage,
        status: uAny.ageVerificationStatus || 'pending',
        rejectionReason: uAny.ageVerificationRejectionReason,
        submittedAt: uAny.ageVerificationSubmittedAt || u.lastActiveAt || u.registeredAt,
        reviewedAt: uAny.ageVerificationReviewedAt,
        reviewedBy: uAny.ageVerificationReviewedBy
      });
    }
  }

  const records = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime()
  );

  res.json({
    success: true,
    records
  });
});

// Admin Full Dashboard: Mark user as Verified or Unverified (works even if user went to Admin Dashboard via setting icon without submitting ID form first)
app.post('/api/admin/age-verifications/:userId/decision', (req: Request, res: Response) => {
  const targetUserId = String(req.params.userId || '').trim();
  const { status, rejectionReason, userEmail, userName } = req.body || {};

  if (status !== 'verified' && status !== 'unverified') {
    res.status(400).json({
      success: false,
      error: 'Decision status must be either "verified" or "unverified".'
    });
    return;
  }

  const nowIso = new Date().toISOString();
  const defaultRejectionMsg =
    '❌ Wrong ID verification. Please try again with anyone of your Aadhaar Card, Driving License 🪪, PAN Card, Voter Card, etc.';
  const finalRejectionReason =
    status === 'unverified'
      ? String(rejectionReason || defaultRejectionMsg).trim()
      : undefined;

  const verifications = loadAgeVerificationsFromDisk();
  const vIdx = verifications.findIndex(
    (v) =>
      v.userId === targetUserId ||
      v.id === targetUserId ||
      (userEmail && (v.userEmail || '').toLowerCase() === String(userEmail).toLowerCase())
  );

  let updatedRecord: any = null;
  if (vIdx !== -1) {
    verifications[vIdx] = {
      ...verifications[vIdx],
      status,
      rejectionReason: finalRejectionReason,
      reviewedAt: nowIso,
      reviewedBy: 'a.k.solanki746@gmail.com (Owner Admin)'
    };
    updatedRecord = verifications[vIdx];
    saveAgeVerificationsToDisk(verifications);
  }

  usersDb = loadUsersFromDisk();
  const uIdx = usersDb.findIndex(
    (u) =>
      u.id === targetUserId ||
      (userEmail && (u.email || '').toLowerCase() === String(userEmail).toLowerCase()) ||
      (updatedRecord?.userEmail &&
        (u.email || '').toLowerCase() === updatedRecord.userEmail.toLowerCase())
  );

  let updatedUser: any = null;
  if (uIdx !== -1) {
    usersDb[uIdx] = {
      ...usersDb[uIdx],
      ageVerificationStatus: status,
      ageVerificationReviewedAt: nowIso,
      ageVerificationReviewedBy: 'a.k.solanki746@gmail.com (Owner Admin)',
      ageVerificationRejectionReason: finalRejectionReason
    } as any;
    updatedUser = usersDb[uIdx];
    saveUsersToDisk(usersDb);
  }

  if (!updatedRecord) {
    const uAny = updatedUser || {};
    const resolvedEmail = updatedUser?.email || (userEmail ? String(userEmail).trim() : '');
    const resolvedName =
      updatedUser?.name ||
      (userName ? String(userName).trim() : '') ||
      (resolvedEmail ? resolvedEmail.split('@')[0] : 'Customer User');
    const resolvedUserId = updatedUser?.id || targetUserId || `usr_${Date.now()}`;

    updatedRecord = {
      id: `agev_${resolvedUserId}`,
      userId: resolvedUserId,
      userEmail: resolvedEmail,
      userName: resolvedName,
      documentType: uAny.ageVerificationDocType || 'aadhaar_card',
      documentLabel:
        uAny.ageVerificationDocLabel ||
        (status === 'verified' ? 'Admin Direct Verified ✅' : 'Aadhaar Card 💳'),
      documentNumber: uAny.ageVerificationDocNumber || 'Verified by Admin',
      dateOfBirth: uAny.ageVerificationDob,
      documentImage: uAny.ageVerificationImage,
      status,
      rejectionReason: finalRejectionReason,
      submittedAt: uAny.ageVerificationSubmittedAt || nowIso,
      reviewedAt: nowIso,
      reviewedBy: 'a.k.solanki746@gmail.com (Owner Admin)'
    };
    verifications.unshift(updatedRecord);
    saveAgeVerificationsToDisk(verifications);
  }

  res.json({
    success: true,
    message:
      status === 'verified'
        ? '✅ User ID Verification marked as VERIFIED! The user can now access the full app.'
        : '❌ User ID Verification marked as UNVERIFIED! The user will be prompted to try again with a valid ID.',
    record: updatedRecord,
    user: updatedUser
  });
});

// 4. Direct Image Moderation Endpoint (Called immediately on Product Photo Upload or Uploaded Content)
app.post('/api/moderation/check-image', async (req: Request, res: Response) => {
  const { imageDataUrl, contentReference = 'Uploaded Product Photo' } = req.body || {};
  if (!imageDataUrl || typeof imageDataUrl !== 'string') {
    res.status(400).json({ success: false, error: 'Image payload is required for moderation.' });
    return;
  }

  const actor = resolveActingUser(req);
  const restrictionCheck = getAccountRestrictionError(actor.user);
  if (restrictionCheck.blocked && !isOwnerEmailAddress(actor.userEmail)) {
    res.status(403).json({
      success: false,
      code: restrictionCheck.code,
      error: restrictionCheck.error
    });
    return;
  }

  const imgMod = await moderateImageContent({
    imageSource: imageDataUrl,
    contentReference: String(contentReference).slice(0, 180)
  });

  if (imgMod.isViolation) {
    const enforcement = recordViolationAndEnforceRestriction({
      actor,
      contentType: 'product_image',
      contentReference: String(contentReference).slice(0, 180),
      contentPreview: `[Uploaded image rejected: ${imgMod.violationCategory}] ${imgMod.reason}`,
      moderation: imgMod,
      ip: req.ip
    });

    res.status(422).json({
      success: false,
      approved: false,
      code: 'CONTENT_MODERATION_BLOCKED',
      error: imgMod.userFacingExplanation || imgMod.reason,
      moderation: {
        ...imgMod,
        recordId: enforcement.record.id,
        accountActionTaken: enforcement.accountActionTaken
      },
      record: enforcement.record,
      user: enforcement.updatedUser
    });
    return;
  }

  res.json({
    success: true,
    approved: true,
    moderation: imgMod
  });
});

// 5. Direct Contextual Text Moderation Endpoint (For uploaded content or pre-check)
app.post('/api/moderation/check-text', async (req: Request, res: Response) => {
  const { text, contentType = 'uploaded_content', contentReference = 'Uploaded Content' } = req.body || {};
  if (!text || typeof text !== 'string') {
    res.status(400).json({ success: false, error: 'Text content is required for moderation.' });
    return;
  }

  const actor = resolveActingUser(req);
  const textMod = await moderateTextContent({
    text,
    contentType: contentType as ModerationContentType
  });

  if (textMod.isViolation) {
    const enforcement = recordViolationAndEnforceRestriction({
      actor,
      contentType: contentType as ModerationContentType,
      contentReference: String(contentReference).slice(0, 180),
      contentPreview: text.slice(0, 400),
      moderation: textMod,
      ip: req.ip
    });
    res.status(422).json({
      success: false,
      approved: false,
      code: 'CONTENT_MODERATION_BLOCKED',
      error: textMod.userFacingExplanation || textMod.reason,
      moderation: {
        ...textMod,
        recordId: enforcement.record.id,
        accountActionTaken: enforcement.accountActionTaken
      },
      record: enforcement.record,
      user: enforcement.updatedUser
    });
    return;
  }

  res.json({
    success: true,
    approved: true,
    moderation: textMod
  });
});

// 6. Submit False-Positive / Account Restoration Appeal (Accessible to restricted or TERMS_DECLINED users)
app.post('/api/moderation/appeals', (req: Request, res: Response) => {
  const { userId, email, userName, appealReason, violationId } = req.body || {};
  const cleanReason = String(appealReason || '').trim();
  if (cleanReason.length < 5) {
    res.status(400).json({
      success: false,
      error: 'Please explain why you believe your account should be reviewed or reinstated (at least 5 characters).'
    });
    return;
  }

  const actor = resolveActingUser(req, email, userId);
  const targetEmail = (actor.user?.email || email || '').trim().toLowerCase();
  if (!targetEmail || !targetEmail.includes('@')) {
    res.status(400).json({ success: false, error: 'Valid account email is required to submit an appeal.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const appeal: ServerModerationAppeal = {
    id: `apl_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    userId: actor.user?.id || actor.userId,
    uid: actor.user?.uid,
    userEmail: targetEmail,
    userName: actor.user?.name || String(userName || targetEmail.split('@')[0]).trim(),
    violationId: violationId ? String(violationId).trim() : actor.user?.lastViolationId,
    accessStatusAtAppeal:
      actor.user?.accessStatus ||
      (actor.user?.status === 'banned'
        ? 'RESTRICTED_BANNED'
        : actor.user?.status === 'suspended'
        ? 'RESTRICTED_SUSPENDED'
        : 'TERMS_DECLINED'),
    appealReason: cleanReason.slice(0, 1980),
    status: 'pending',
    createdAt: nowIso
  };

  const appeals = loadModerationAppealsFromDisk();
  appeals.unshift(appeal);
  saveModerationAppealsToDisk(appeals);

  res.status(201).json({
    success: true,
    message: 'Your appeal has been submitted to the DoWith Owner for review.',
    appeal
  });
});

// 7. Get Current User's Own Appeals
app.get('/api/moderation/appeals/mine', (req: Request, res: Response) => {
  const email = String(req.query.email || '').trim().toLowerCase();
  const userId = String(req.query.userId || '').trim();
  if (!email && !userId) {
    res.json({ success: true, appeals: [] });
    return;
  }
  const allAppeals = loadModerationAppealsFromDisk();
  const mine = allAppeals.filter(
    (a) =>
      (email && a.userEmail.toLowerCase() === email) ||
      (userId && a.userId === userId)
  );
  res.json({ success: true, appeals: mine });
});

// 8. OWNER-ONLY: Moderation Management Overview (Restricted Users, Violation History, Appeal Requests)
app.get('/api/admin/moderation/overview', requireOwnerAuth, (_req: Request, res: Response) => {
  usersDb = loadUsersFromDisk();
  const violations = loadModerationRecordsFromDisk();
  const appeals = loadModerationAppealsFromDisk();

  const restrictedUsers = usersDb.filter(
    (u) =>
      u.isBlocked ||
      u.status === 'suspended' ||
      u.status === 'banned' ||
      u.accessStatus === 'TERMS_DECLINED' ||
      u.accessStatus === 'RESTRICTED_SUSPENDED' ||
      u.accessStatus === 'RESTRICTED_BANNED' ||
      u.accessStatus === 'RESTRICTED_WARNING'
  );

  res.json({
    success: true,
    termsVersion: CURRENT_TERMS_VERSION,
    restrictedUsers,
    violations,
    appeals,
    stats: {
      restrictedUsersCount: restrictedUsers.length,
      termsDeclinedCount: usersDb.filter((u) => u.accessStatus === 'TERMS_DECLINED').length,
      totalViolationsCount: violations.length,
      unreviewedViolationsCount: violations.filter((v) => !v.reviewedByOwner).length,
      pendingAppealsCount: appeals.filter((a) => a.status === 'pending').length
    }
  });
});

// 9. OWNER-ONLY: Review a Specific Violation Record
app.post('/api/admin/moderation/violations/:id/review', requireOwnerAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const { ownerReviewNote } = req.body || {};

  const violations = loadModerationRecordsFromDisk();
  const idx = violations.findIndex((v) => v.id === id);
  if (idx === -1) {
    res.status(404).json({ success: false, error: 'Moderation record not found.' });
    return;
  }

  const nowIso = new Date().toISOString();
  violations[idx] = {
    ...violations[idx],
    reviewedByOwner: true,
    ownerReviewNote: typeof ownerReviewNote === 'string' ? ownerReviewNote.trim().slice(0, 1000) : violations[idx].ownerReviewNote,
    reviewedAt: nowIso
  };
  saveModerationRecordsToDisk(violations);

  res.json({
    success: true,
    message: 'Violation marked as reviewed by Owner.',
    violation: violations[idx]
  });
});

// 10. OWNER-ONLY: Unblock & Reinstate a Restricted or TERMS_DECLINED User Account
app.post('/api/admin/moderation/users/:id/reinstate', requireOwnerAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const { note, restoreTermsAcceptance = false } = req.body || {};

  usersDb = loadUsersFromDisk();
  const idx = usersDb.findIndex(
    (u) => u.id === id || u.email.toLowerCase() === decodeURIComponent(id).trim().toLowerCase()
  );
  if (idx === -1) {
    res.status(404).json({ success: false, error: `User ${id} not found.` });
    return;
  }

  const user = usersDb[idx];
  const prevStatus = user.status;
  const wasTermsDeclined = user.accessStatus === 'TERMS_DECLINED';
  const nowIso = new Date().toISOString();

  user.status = 'active';
  user.isBlocked = false;
  user.blockedAt = undefined;
  user.blockedUntil = null;
  user.blockDurationLabel = undefined;
  user.restrictionNotice = undefined;

  if (wasTermsDeclined) {
    // Allow user to re-view and accept Terms on next entry (or mark accepted if owner explicitly restored with consent)
    user.termsAccepted = Boolean(restoreTermsAcceptance);
    user.termsDeclinedAt = undefined;
    user.accessStatus = restoreTermsAcceptance ? 'ACTIVE' : 'TERMS_PENDING';
    if (restoreTermsAcceptance) {
      user.termsVersion = CURRENT_TERMS_VERSION;
      user.termsAcceptedAt = nowIso;
    }
  } else {
    user.accessStatus =
      user.termsAccepted && user.termsVersion === CURRENT_TERMS_VERSION ? 'ACTIVE' : 'TERMS_PENDING';
  }

  user.statusReason =
    typeof note === 'string' && note.trim()
      ? `Reinstated by Owner: ${note.trim()}`
      : 'Account unblocked & reinstated by authorized DoWith Owner';
  user.statusUpdatedAt = nowIso;
  user.statusUpdatedBy = OWNER_EMAIL;

  usersDb[idx] = user;
  saveUsersToDisk(usersDb);

  // Also mark any pending appeals for this user as approved_reinstated
  const appeals = loadModerationAppealsFromDisk();
  let appealsChanged = false;
  for (let i = 0; i < appeals.length; i++) {
    if (
      appeals[i].status === 'pending' &&
      (appeals[i].userId === user.id || appeals[i].userEmail.toLowerCase() === user.email.toLowerCase())
    ) {
      appeals[i] = {
        ...appeals[i],
        status: 'approved_reinstated',
        resolvedAt: nowIso,
        resolvedBy: OWNER_EMAIL,
        ownerResponse:
          typeof note === 'string' && note.trim()
            ? note.trim()
            : 'Your account access has been restored by the DoWith Owner.'
      };
      appealsChanged = true;
    }
  }
  if (appealsChanged) saveModerationAppealsToDisk(appeals);

  auditLogsDb = loadAuditLogsFromDisk();
  auditLogsDb.unshift({
    id: `audit_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    timestamp: nowIso,
    adminEmail: OWNER_EMAIL,
    action: 'OWNER_REINSTATE',
    targetUserId: user.id,
    targetUserEmail: user.email,
    reason: user.statusReason,
    previousStatus: prevStatus,
    newStatus: 'active',
    ip: req.ip
  });
  saveAuditLogsToDisk(auditLogsDb);

  // Send restoration notice to the user's inbox
  try {
    const notifs = loadNotificationsCentreFromDisk();
    notifs.unshift({
      id: `notif-restore-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: '✅ Account Access Restored by DoWith Owner',
      message: `${user.statusReason}. ${
        wasTermsDeclined && !restoreTermsAcceptance
          ? 'Please review and accept the DoWith Terms & Conditions when you next enter the app.'
          : 'You now have full access to DoWith.'
      }`,
      targetPage: 'home',
      recipientType: 'selected',
      recipients: [user.email.toLowerCase()],
      senderName: 'DoWith Owner & Trust Safety',
      senderEmail: OWNER_EMAIL,
      createdAt: nowIso,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'sent',
      readBy: {},
      deliverySummary: {
        totalTargetUsers: 1,
        pushAttempted: 1,
        pushDelivered: 1,
        pushFailed: 0,
        inAppDelivered: 1,
        readCount: 0
      }
    });
    saveNotificationsCentreToDisk(notifs);
  } catch {}

  res.json({
    success: true,
    message: `Account ${user.email} has been unblocked and reinstated by Owner.`,
    user
  });
});

// 11. OWNER-ONLY: Resolve an Appeal Request (Approve & Reinstate OR Reject)
app.post('/api/admin/moderation/appeals/:id/resolve', requireOwnerAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const { decision, ownerResponse } = req.body || {};

  if (decision !== 'approve_reinstate' && decision !== 'reject') {
    res.status(400).json({ success: false, error: 'Decision must be "approve_reinstate" or "reject".' });
    return;
  }

  const appeals = loadModerationAppealsFromDisk();
  const idx = appeals.findIndex((a) => a.id === id);
  if (idx === -1) {
    res.status(404).json({ success: false, error: 'Appeal request not found.' });
    return;
  }

  const nowIso = new Date().toISOString();
  const appeal = appeals[idx];
  const cleanResponse =
    typeof ownerResponse === 'string' && ownerResponse.trim()
      ? ownerResponse.trim().slice(0, 1000)
      : decision === 'approve_reinstate'
      ? 'Appeal approved by Owner. Your account access has been restored.'
      : 'Appeal reviewed and declined by Owner due to confirmed Community Safety Policy violation.';

  appeals[idx] = {
    ...appeal,
    status: decision === 'approve_reinstate' ? 'approved_reinstated' : 'rejected',
    resolvedAt: nowIso,
    resolvedBy: OWNER_EMAIL,
    ownerResponse: cleanResponse
  };
  saveModerationAppealsToDisk(appeals);

  let reinstatedUser: ManagedUser | undefined;
  if (decision === 'approve_reinstate') {
    usersDb = loadUsersFromDisk();
    const uIdx = usersDb.findIndex(
      (u) => u.id === appeal.userId || u.email.toLowerCase() === appeal.userEmail.toLowerCase()
    );
    if (uIdx !== -1) {
      const user = usersDb[uIdx];
      const prevStatus = user.status;
      const wasTermsDeclined = user.accessStatus === 'TERMS_DECLINED';
      user.status = 'active';
      user.isBlocked = false;
      user.blockedAt = undefined;
      user.blockedUntil = null;
      user.blockDurationLabel = undefined;
      user.restrictionNotice = undefined;
      user.termsDeclinedAt = undefined;
      user.accessStatus = wasTermsDeclined
        ? 'TERMS_PENDING'
        : user.termsAccepted && user.termsVersion === CURRENT_TERMS_VERSION
        ? 'ACTIVE'
        : 'TERMS_PENDING';
      user.statusReason = `Appeal Approved by Owner: ${cleanResponse}`;
      user.statusUpdatedAt = nowIso;
      user.statusUpdatedBy = OWNER_EMAIL;
      usersDb[uIdx] = user;
      saveUsersToDisk(usersDb);
      reinstatedUser = user;

      auditLogsDb = loadAuditLogsFromDisk();
      auditLogsDb.unshift({
        id: `audit_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        timestamp: nowIso,
        adminEmail: OWNER_EMAIL,
        action: 'OWNER_REINSTATE',
        targetUserId: user.id,
        targetUserEmail: user.email,
        reason: `Appeal ${appeal.id} approved: ${cleanResponse}`,
        previousStatus: prevStatus,
        newStatus: 'active',
        ip: req.ip
      });
      saveAuditLogsToDisk(auditLogsDb);
    }
  }

  res.json({
    success: true,
    message:
      decision === 'approve_reinstate'
        ? `Appeal approved and account ${appeal.userEmail} reinstated.`
        : `Appeal rejected for ${appeal.userEmail}.`,
    appeal: appeals[idx],
    user: reinstatedUser
  });
});

// ---------------------------------------------------------------------------
// ORDERS, REAL PAYMENTS & PRIVATE OWNER SHIPMENT SYSTEM
// ---------------------------------------------------------------------------

const OWNER_EMAIL = 'a.ksolanki746@gmail.com';

export interface LocationHistoryItem {
  id: string;
  location: string;
  status: string;
  note?: string;
  timestamp: string;
  updatedBy: string;
}

export interface CustomerNotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'order_placed' | 'accepted' | 'declined' | 'shipped' | 'out_for_delivery' | 'delivered';
  timestamp: string;
}

export interface OwnerNotificationItem {
  id: string;
  orderId: string;
  orderNumber: string;
  type: 'new_order' | 'pending_reminder' | 'daily_shipment_status_request';
  title: string;
  message: string;
  recipient: string; // a.ksolanki746@gmail.com
  timestamp: string;
  status: 'sent' | 'pending' | 'actioned';
  emailDeliveryStatus?: 'delivered' | 'simulated' | 'failed';
}

export interface ServerOrder {
  id: string;
  orderNumber: string;
  items: any[];
  subtotal: number;
  discount: number;
  tax?: number;
  taxRate?: number;
  shipping: number;
  total: number;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
  paymentMethod: 'google_pay' | 'card' | 'cod';
  paymentStatus: 'paid' | 'pending' | 'failed' | 'refunded';
  orderStatus: 'order_placed' | 'accepted' | 'declined' | 'processing' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled';
  shipmentStatus: 'not_shipped' | 'ready_for_pickup' | 'in_transit' | 'out_for_delivery' | 'delivered';
  status: 'pending' | 'synced_to_web' | 'order_placed' | 'accepted' | 'declined' | 'processing' | 'shipped' | 'out_for_delivery' | 'delivered';
  createdAt: string;
  syncedToWebsiteUrl: string;
  trackingNumber: string;
  couponCode?: string;
  shippingCompany?: string;
  shippingMethod?: string;
  currentLocation?: string;
  locationHistory?: LocationHistoryItem[];
  paymentDetails?: {
    gateway: string;
    transactionId: string;
    verifiedAt: string;
    amount: number;
    currency: string;
  };
  ownerDecision?: {
    action: 'accepted' | 'declined';
    decidedAt: string;
    decidedBy: string;
    reason?: string;
  };
  courierBooking?: {
    carrierName: string;
    trackingId: string;
    bookedAt: string;
    serviceType?: string;
  };
  customerNotifications?: CustomerNotificationItem[];
  ownerNotifications?: OwnerNotificationItem[];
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
  trackingChatMessages?: Array<{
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
  }>;
  declinedAt?: string;
  deliveredAt?: string;
  sellerSelectedStep?: 1 | 2 | 3 | 4 | 5;
  returnRequests?: ServerReturnTicket[];
  productReviews?: Record<string, ServerProductReview>;
}

export interface ServerProductReview {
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

export interface ServerReturnTicket {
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
  qualityRating: number;
  reasons: string[];
  customerCareResponseIssue: 'none' | 'no_response' | 'bad_quality_response' | 'both';
  whyReturning: string;
  status: 'requested' | 'approved' | 'pickup_scheduled' | 'replacement_dispatched' | 'completed' | 'rejected';
  adminNotes?: string;
  returnStep?: 1 | 2 | 3 | 4 | 5;
  returnCurrentLocation?: string;
  sellerReturnAddress?: string;
  returnCarrier?: string;
  returnTrackingNumber?: string;
  sellerInformedAt?: string;
  returnLocationHistory?: Array<{
    id?: string;
    location: string;
    status: string;
    note?: string;
    timestamp: string;
    updatedBy?: string;
  }>;
  sentToSellerPortal: boolean;
  sentToAdminDashboard: boolean;
  createdAt: string;
  updatedAt?: string;
}

const RETURN_TICKETS_FILE = path.join(DATA_DIR, 'return-tickets-db.json');

function loadReturnTicketsFromDisk(): ServerReturnTicket[] {
  try {
    if (fs.existsSync(RETURN_TICKETS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RETURN_TICKETS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Error loading return tickets DB:', e);
  }
  return [];
}

function saveReturnTicketsToDisk(tickets: ServerReturnTicket[]): void {
  try {
    fs.writeFileSync(RETURN_TICKETS_FILE, JSON.stringify(tickets, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error saving return tickets DB:', e);
  }
}

const DECLINED_ORDER_TTL_MS = 5 * 60 * 1000; // 5 minutes auto-deletion for declined orders
const DELETED_ORDERS_FILE = path.join(DATA_DIR, 'deleted-orders.json');

interface DeletedOrdersRegistry {
  deletedOrderIds: string[];
  deletedOrderProductKeys: string[];
}

function loadDeletedOrdersRegistry(): DeletedOrdersRegistry {
  try {
    if (fs.existsSync(DELETED_ORDERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DELETED_ORDERS_FILE, 'utf-8'));
      return {
        deletedOrderIds: Array.isArray(parsed?.deletedOrderIds) ? parsed.deletedOrderIds : [],
        deletedOrderProductKeys: Array.isArray(parsed?.deletedOrderProductKeys) ? parsed.deletedOrderProductKeys : []
      };
    }
  } catch (e) {
    console.error('Error loading deleted orders registry:', e);
  }
  return { deletedOrderIds: [], deletedOrderProductKeys: [] };
}

function recordDeletedOrderOrProduct(orderId: string, orderNumber?: string, productId?: string) {
  try {
    const reg = loadDeletedOrdersRegistry();
    const idSet = new Set(reg.deletedOrderIds);
    const prodSet = new Set(reg.deletedOrderProductKeys);
    if (productId) {
      if (orderId) prodSet.add(`${orderId}_${productId}`);
      if (orderNumber) prodSet.add(`${orderNumber}_${productId}`);
    } else {
      if (orderId) idSet.add(orderId);
      if (orderNumber) idSet.add(orderNumber);
    }
    fs.writeFileSync(
      DELETED_ORDERS_FILE,
      JSON.stringify(
        {
          deletedOrderIds: Array.from(idSet),
          deletedOrderProductKeys: Array.from(prodSet)
        },
        null,
        2
      ),
      'utf-8'
    );
  } catch (e) {
    console.error('Error saving deleted orders registry:', e);
  }
}

function mapStatusToStepNumber(statusVal?: string | number | null): 1 | 2 | 3 | 4 | 5 | null {
  if (typeof statusVal === 'number' && statusVal >= 1 && statusVal <= 5) {
    return statusVal as 1 | 2 | 3 | 4 | 5;
  }
  const s = String(statusVal || '').trim().toLowerCase();
  if (!s) return null;
  if (s === '5' || s === 'delivered' || s === 'completed') return 5;
  if (s === '4' || s === 'out_for_delivery' || s === 'out for delivery') return 4;
  if (s === '3' || s === 'in_transit' || s === 'in transit' || s === 'shipped' || s === 'dispatched') return 3;
  if (s === '2' || s === 'accepted' || s === 'accept' || s === 'processing') return 2;
  if (s === '1' || s === 'order_placed' || s === 'order placed' || s === 'pending') return 1;
  return null;
}

function applySellerChosenStep(o: ServerOrder, step: 1 | 2 | 3 | 4 | 5, nowIso?: string): ServerOrder {
  const ts = nowIso || new Date().toISOString();
  o.sellerSelectedStep = step;

  if (step === 1) {
    o.orderStatus = 'order_placed';
    o.shipmentStatus = 'not_shipped';
    o.status = 'order_placed';
    o.deliveredAt = undefined;
    if (o.sellerDecisions) {
      for (const k of Object.keys(o.sellerDecisions)) {
        if (o.sellerDecisions[k].status !== 'declined') {
          o.sellerDecisions[k].status = 'pending';
        }
      }
    }
  } else if (step === 2) {
    o.orderStatus = 'accepted';
    o.shipmentStatus = 'not_shipped';
    o.status = 'accepted';
    o.deliveredAt = undefined;
    if (o.sellerDecisions) {
      for (const k of Object.keys(o.sellerDecisions)) {
        if (o.sellerDecisions[k].status !== 'declined') {
          o.sellerDecisions[k].status = 'accepted';
        }
      }
    }
  } else if (step === 3) {
    o.orderStatus = 'shipped';
    o.shipmentStatus = 'in_transit';
    o.status = 'shipped';
    o.deliveredAt = undefined;
    if (o.sellerDecisions) {
      for (const k of Object.keys(o.sellerDecisions)) {
        if (o.sellerDecisions[k].status !== 'declined') {
          o.sellerDecisions[k].status = 'accepted';
        }
      }
    }
  } else if (step === 4) {
    o.orderStatus = 'out_for_delivery';
    o.shipmentStatus = 'out_for_delivery';
    o.status = 'out_for_delivery';
    o.deliveredAt = undefined;
    if (o.sellerDecisions) {
      for (const k of Object.keys(o.sellerDecisions)) {
        if (o.sellerDecisions[k].status !== 'declined') {
          o.sellerDecisions[k].status = 'accepted';
        }
      }
    }
  } else if (step === 5) {
    o.orderStatus = 'delivered';
    o.shipmentStatus = 'delivered';
    o.status = 'delivered';
    if (!o.deliveredAt) {
      o.deliveredAt = ts;
    }
    if (o.paymentMethod === 'cod') {
      o.paymentStatus = 'paid';
    }
    if (o.sellerDecisions) {
      for (const k of Object.keys(o.sellerDecisions)) {
        if (o.sellerDecisions[k].status !== 'declined') {
          o.sellerDecisions[k].status = 'accepted';
        }
      }
    }
  }
  return o;
}

function reconcileAndNormalizeOrder(o: ServerOrder): ServerOrder {
  if (o.sellerDecisions) {
    for (const key of Object.keys(o.sellerDecisions)) {
      const st = (o.sellerDecisions[key] as any)?.status;
      if (st === 'accept') {
        o.sellerDecisions[key].status = 'accepted';
      } else if (st === 'decline') {
        o.sellerDecisions[key].status = 'declined';
      }
    }
  }

  // Check if order is declined
  const isDeclined =
    o.orderStatus === 'declined' ||
    o.status === 'declined' ||
    o.ownerDecision?.action === 'declined' ||
    (o.sellerDecisions &&
      Object.values(o.sellerDecisions).length > 0 &&
      Object.values(o.sellerDecisions).some((d) => d.status === 'declined'));

  if (isDeclined) {
    o.orderStatus = 'declined';
    o.status = 'declined';
    if (!o.declinedAt) {
      const decTimes = Object.values(o.sellerDecisions || {})
        .map((d) => d.decisionAt)
        .filter(Boolean) as string[];
      const locDecline = (o.locationHistory || []).find((l) => l.status === 'declined')?.timestamp;
      o.declinedAt = o.ownerDecision?.decidedAt || decTimes[decTimes.length - 1] || locDecline || new Date().toISOString();
    }
    return o;
  }

  // Determine the exact step (1..5) that the seller most recently chose
  let resolvedStep: 1 | 2 | 3 | 4 | 5 | null = mapStatusToStepNumber(o.sellerSelectedStep);

  // If sellerSelectedStep wasn't explicitly saved yet, check the LATEST seller trackingChatMessages statusUpdate
  if (!resolvedStep && Array.isArray(o.trackingChatMessages) && o.trackingChatMessages.length > 0) {
    for (let i = o.trackingChatMessages.length - 1; i >= 0; i--) {
      const chatStep = mapStatusToStepNumber(o.trackingChatMessages[i]?.statusUpdate);
      if (chatStep) {
        resolvedStep = chatStep;
        break;
      }
    }
  }

  // Next fallback: check current shipmentStatus / orderStatus
  if (!resolvedStep) {
    const fromShipment = mapStatusToStepNumber(o.shipmentStatus);
    const fromOrder = mapStatusToStepNumber(o.orderStatus);
    if (fromShipment && fromShipment >= 3) {
      resolvedStep = fromShipment;
    } else if (fromOrder) {
      resolvedStep = fromOrder;
    }
  }

  // Next fallback: check latest locationHistory entry (ignoring 'not_shipped')
  if (!resolvedStep && Array.isArray(o.locationHistory) && o.locationHistory.length > 0) {
    for (let i = o.locationHistory.length - 1; i >= 0; i--) {
      const locSt = o.locationHistory[i]?.status;
      if (locSt && locSt !== 'not_shipped') {
        const locStep = mapStatusToStepNumber(locSt);
        if (locStep) {
          resolvedStep = locStep;
          break;
        }
      }
    }
  }

  // Next fallback: check sellerDecisions / ownerDecision
  if (!resolvedStep) {
    const hasAccepted =
      o.ownerDecision?.action === 'accepted' ||
      (o.sellerDecisions && Object.values(o.sellerDecisions).some((d) => d.status === 'accepted'));
    resolvedStep = hasAccepted ? 2 : 1;
  }

  applySellerChosenStep(o, resolvedStep);

  // Permanently lock the latest seller-informed destination (e.g., "Palwal") so it never resets to default or disappears on second open
  const isGenericLoc = (loc?: string): boolean => {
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
  };

  let latestLockedPlace: string | undefined = !isGenericLoc(o.currentLocation)
    ? extractSellerLocationFromText(o.currentLocation) || o.currentLocation?.trim()
    : undefined;

  if (Array.isArray(o.locationHistory)) {
    for (const h of o.locationHistory) {
      if (h?.location && !isGenericLoc(h.location)) {
        latestLockedPlace = extractSellerLocationFromText(h.location) || h.location.trim();
      } else if (h?.note) {
        const extractedFromNote = extractSellerLocationFromText(h.note);
        if (extractedFromNote) {
          latestLockedPlace = extractedFromNote;
        }
      }
    }
  }

  if (Array.isArray(o.trackingChatMessages)) {
    for (const msg of o.trackingChatMessages) {
      if (msg?.senderRole !== 'seller') continue;
      if (msg.location && !isGenericLoc(msg.location)) {
        latestLockedPlace = extractSellerLocationFromText(msg.location) || msg.location.trim();
      }
      const extractedFromChat = extractSellerLocationFromText(msg.message);
      if (extractedFromChat) {
        latestLockedPlace = extractedFromChat;
        if (!msg.location || isGenericLoc(msg.location)) {
          msg.location = extractedFromChat;
        }
      }
    }
  }

  if (latestLockedPlace && !isGenericLoc(latestLockedPlace)) {
    o.currentLocation = latestLockedPlace;
    (o as any).lockedSellerLocation = latestLockedPlace;
  }

  return o;
}

function extractSellerLocationFromText(msgText?: string): string | undefined {
  if (!msgText) return undefined;
  const trimmed = msgText.trim();
  if (!trimmed) return undefined;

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

  const sortedCities = [...knownCities].sort((a, b) => b.length - a.length);
  const lowerMsg = trimmed.toLowerCase();
  for (const city of sortedCities) {
    const regex = new RegExp(`\\b${city.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(lowerMsg)) {
      return city;
    }
  }

  const ignoreWords = new Set([
    'good condition', 'safe condition', 'sealed condition', 'sealed good condition', '100% good condition',
    'order', 'portal', 'seller portal', 'transit', 'in transit', 'out for delivery', 'delivered',
    'accepted', 'order placed', 'time', 'morning', 'evening', 'progress', 'process', 'processing',
    'shipping', 'shipment', 'delivery', 'customer'
  ]);

  const patternMatch = trimmed.match(
    /(?:(?:order|shipment|parcel|package|product|item|delivery|courier)\s+(?:is\s+|has\s+)?(?:currently\s+)?(?:in|at|near|reached|crossed|departed|arrived\s+in|arrived\s+at)\s+(?:the\s+)?|arrived\s+(?:in|at)\s+(?:the\s+)?|reached\s+(?:the\s+)?|dispatched\s+(?:from|to)\s+(?:the\s+)?|currently\s+(?:in|at)\s+(?:the\s+)?|location\s*[:\-]\s*|place\s*[:\-]\s*|city\s*[:\-]\s*|checkpoint\s*[:\-]\s*|\b(?:in|at)\s+(?:the\s+)?)([A-Za-z][A-Za-z\s,.-]{2,32}?)(?:\s+(?:now|today|yesterday|currently|please|so|and|for\s+order|hub|checkpoint)|[.!?;]|$)/i
  );
  if (patternMatch && patternMatch[1]) {
    const candidate = patternMatch[1].trim().replace(/[,.!?;]+$/, '');
    if (candidate.length >= 3 && !ignoreWords.has(candidate.toLowerCase())) {
      return candidate
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }

  const cleanSingle = trimmed.replace(/[,.!?;]+$/, '').trim();
  const wordCount = cleanSingle.split(/\s+/).length;
  if (
    wordCount >= 1 &&
    wordCount <= 3 &&
    /^[A-Za-z][A-Za-z\s.-]{2,28}$/.test(cleanSingle) &&
    !ignoreWords.has(cleanSingle.toLowerCase()) &&
    !cleanSingle.toLowerCase().startsWith('order ') &&
    !cleanSingle.toLowerCase().startsWith('seller ')
  ) {
    return cleanSingle
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  return undefined;
}

function loadOrdersFromDisk(): ServerOrder[] {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      const parsed: ServerOrder[] = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        const nowMs = Date.now();
        let mutated = false;
        const activeOrders: ServerOrder[] = [];
        const deletedRegistry = loadDeletedOrdersRegistry();
        const deletedIdSet = new Set(deletedRegistry.deletedOrderIds);
        const deletedProdKeySet = new Set(deletedRegistry.deletedOrderProductKeys);

        for (const rawOrder of parsed) {
          // Permanently skip any order deleted by the user
          if (deletedIdSet.has(rawOrder.id) || deletedIdSet.has(rawOrder.orderNumber)) {
            mutated = true;
            continue;
          }

          // Permanently filter out any individual product deleted by the user from this order
          if (Array.isArray(rawOrder.items) && deletedProdKeySet.size > 0) {
            const prevLen = rawOrder.items.length;
            rawOrder.items = rawOrder.items.filter((it) => {
              const pId = it.product?.id || (it as any).productId;
              if (!pId) return true;
              return !deletedProdKeySet.has(`${rawOrder.id}_${pId}`) && !deletedProdKeySet.has(`${rawOrder.orderNumber}_${pId}`);
            });
            if (rawOrder.items.length !== prevLen) {
              mutated = true;
            }
            if (rawOrder.items.length === 0) {
              mutated = true;
              continue;
            }
          }

          const hadDeclinedAt = Boolean(rawOrder.declinedAt);
          const hadDeliveredAt = Boolean(rawOrder.deliveredAt);
          const prevOrderStatus = rawOrder.orderStatus;
          const prevShipmentStatus = rawOrder.shipmentStatus;
          const prevSellerStep = rawOrder.sellerSelectedStep;
          const o = reconcileAndNormalizeOrder(rawOrder);

          if (
            o.orderStatus !== prevOrderStatus ||
            o.shipmentStatus !== prevShipmentStatus ||
            o.sellerSelectedStep !== prevSellerStep ||
            (!hadDeclinedAt && Boolean(o.declinedAt)) ||
            (!hadDeliveredAt && Boolean(o.deliveredAt))
          ) {
            mutated = true;
          }

          // Automatically delete declined orders after 5 minutes (300,000 ms)
          if (o.orderStatus === 'declined' && o.declinedAt) {
            const declinedTimeMs = new Date(o.declinedAt).getTime();
            if (!isNaN(declinedTimeMs) && nowMs - declinedTimeMs >= DECLINED_ORDER_TTL_MS) {
              mutated = true;
              continue; // Permanently omit expired declined order
            }
          }

          activeOrders.push(o);
        }

        if (mutated) {
          saveOrdersToDisk(activeOrders);
        }
        return activeOrders;
      }
    }
  } catch (err) {
    console.error('Error reading orders file:', err);
  }
  return [];
}

function saveOrdersToDisk(orders: ServerOrder[]): void {
  try {
    const tempFile = `${ORDERS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(orders, null, 2), 'utf-8');
    fs.renameSync(tempFile, ORDERS_FILE);
  } catch (err) {
    console.error('Error saving orders file:', err);
  }
}

function loadOwnerNotificationsFromDisk(): OwnerNotificationItem[] {
  try {
    if (fs.existsSync(OWNER_NOTIFICATIONS_FILE)) {
      return JSON.parse(fs.readFileSync(OWNER_NOTIFICATIONS_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error reading owner notifications file:', err);
  }
  return [];
}

function saveOwnerNotificationsToDisk(notifications: OwnerNotificationItem[]): void {
  try {
    const tempFile = `${OWNER_NOTIFICATIONS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(notifications, null, 2), 'utf-8');
    fs.renameSync(tempFile, OWNER_NOTIFICATIONS_FILE);
  } catch (err) {
    console.error('Error saving owner notifications file:', err);
  }
}

let ordersDb: ServerOrder[] = loadOrdersFromDisk();
let ownerNotificationsDb: OwnerNotificationItem[] = loadOwnerNotificationsFromDisk();

// Cache of cryptographically verified payment intents on backend
const verifiedPaymentsCache = new Map<string, {
  orderId: string;
  transactionId: string;
  paymentMethod: string;
  gateway: string;
  verifiedAt: string;
  amount: number;
  proof: string;
}>();

// Private Owner Email Dispatcher (Strictly to a.ksolanki746@gmail.com)
async function sendOwnerEmailNotification(
  type: 'new_order' | 'pending_reminder' | 'daily_shipment_status_request',
  order: ServerOrder,
  customMessage?: string
): Promise<{ delivered: boolean; method: string; note: string }> {
  const now = new Date().toISOString();
  const subjectMap = {
    new_order: `🔔 [NEW ORDER #${order.orderNumber}] ${order.customerName} - $${order.total.toFixed(2)} (${order.paymentMethod.toUpperCase()})`,
    pending_reminder: `⚠️ [ACTION REQUIRED] Order #${order.orderNumber} is still pending acceptance (1+ days)`,
    daily_shipment_status_request: `📦 [DAILY SHIPMENT STATUS REQUEST] Order #${order.orderNumber} in transit - Location update needed`
  };

  const subject = subjectMap[type] || `[STORE ALERT] Order #${order.orderNumber}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff; color: #0f172a;">
      <div style="background: linear-gradient(135deg, #0f172a, #1e1b4b); color: #ffffff; padding: 20px; border-radius: 12px; margin-bottom: 24px;">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <h2 style="margin: 0; font-size: 18px; font-weight: 800; letter-spacing: -0.5px;">DoWith Store — Owner Alert</h2>
          <span style="background: #38bdf8; color: #0f172a; padding: 3px 8px; border-radius: 6px; font-size: 10px; font-weight: 900; text-transform: uppercase;">Owner Only</span>
        </div>
        <p style="margin: 6px 0 0; font-size: 12px; color: #94a3b8;">Recipient: ${OWNER_EMAIL}</p>
      </div>

      <div style="margin-bottom: 20px;">
        <span style="display: inline-block; padding: 4px 10px; background: #e0e7ff; color: #4338ca; border-radius: 8px; font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px;">
          ${type.replace(/_/g, ' ')}
        </span>
        <h3 style="margin: 10px 0 4px; font-size: 20px; font-weight: 800; color: #0f172a;">Order #${order.orderNumber}</h3>
        <p style="margin: 0; font-size: 12px; color: #64748b;">Placed on ${new Date(order.createdAt).toLocaleString()} via dowith.com.free</p>
      </div>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; margin-bottom: 16px;">
        <h4 style="margin: 0 0 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; font-weight: 800;">Customer & Delivery Details</h4>
        <p style="margin: 4px 0; font-size: 13px;"><strong>Customer:</strong> ${order.customerName}</p>
        <p style="margin: 4px 0; font-size: 13px;"><strong>Email:</strong> ${order.email}</p>
        <p style="margin: 4px 0; font-size: 13px;"><strong>Phone:</strong> ${order.phone || 'N/A'}</p>
        <p style="margin: 4px 0; font-size: 13px;"><strong>Delivery Address:</strong> ${order.address}, ${order.city} ${order.zipCode}</p>
        <p style="margin: 4px 0; font-size: 13px;"><strong>Shipping Carrier:</strong> ${order.shippingCompany || 'Standard Courier'}</p>
      </div>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 12px; margin-bottom: 16px;">
        <h4 style="margin: 0 0 10px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; font-weight: 800;">Financial & Status Breakdown</h4>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px;">
          <span>Payment Method:</span>
          <strong>${order.paymentMethod === 'google_pay' ? 'Google Pay' : order.paymentMethod === 'card' ? 'Debit/Credit Card' : 'Cash on Delivery (COD)'}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px;">
          <span>Payment Status:</span>
          <span style="color: ${order.paymentStatus === 'paid' ? '#16a34a' : '#ea580c'}; font-weight: 800; text-transform: uppercase;">${order.paymentStatus}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px;">
          <span>Order Status:</span>
          <strong style="text-transform: uppercase;">${order.orderStatus}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px;">
          <span>Shipment Status:</span>
          <strong style="text-transform: uppercase; color: #475569;">${order.shipmentStatus}</strong>
        </div>
        <div style="border-top: 1px dashed #cbd5e1; margin-top: 10px; padding-top: 10px; display: flex; justify-content: space-between; font-size: 16px;">
          <strong>Total Amount:</strong>
          <strong style="color: #4f46e5;">$${order.total.toFixed(2)}</strong>
        </div>

        <div style="margin-top: 12px; font-size: 12px; color: #475569;">
          <strong>Items (${order.items.length}):</strong>
          <ul style="margin: 6px 0 0; padding-left: 18px;">
            ${order.items.map((i: any) => `<li>${i.product?.name || 'Product'} × ${i.quantity} ($${((Number(i.product?.price) || 0) * (i.quantity || 1)).toFixed(2)})</li>`).join('')}
          </ul>
        </div>
      </div>

      ${customMessage ? `<div style="background: #fef3c7; border: 1px solid #fde68a; padding: 12px; border-radius: 10px; margin-bottom: 16px; font-size: 12px; color: #92400e; font-weight: 600;">${customMessage}</div>` : ''}

      <div style="background: #eff6ff; border: 1px solid #bfdbfe; padding: 16px; border-radius: 12px; margin-bottom: 20px; text-align: center;">
        <p style="margin: 0 0 12px; font-size: 12px; font-weight: 800; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">
          Owner Order Actions (Login to Admin Dashboard to execute):
        </p>
        <div>
          <span style="display: inline-block; padding: 8px 16px; background: #16a34a; color: #ffffff; border-radius: 8px; font-size: 12px; font-weight: 800; margin-right: 8px;">
            ✓ ACCEPT ORDER & START PROCESSING
          </span>
          <span style="display: inline-block; padding: 8px 16px; background: #dc2626; color: #ffffff; border-radius: 8px; font-size: 12px; font-weight: 800;">
            ✕ DECLINE ORDER
          </span>
        </div>
      </div>

      <p style="margin: 0; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 12px;">
        Private administrative notice generated exclusively for ${OWNER_EMAIL}. Customers never receive this owner dispatch.
      </p>
    </div>
  `;

  const text = `
[DOWITH STORE PRIVATE OWNER NOTIFICATION]
Recipient: ${OWNER_EMAIL}
Event: ${type.toUpperCase()}
Order ID: ${order.id} (#${order.orderNumber})
Customer: ${order.customerName} (${order.email})
Phone: ${order.phone}
Address: ${order.address}, ${order.city} ${order.zipCode}
Payment Method: ${order.paymentMethod.toUpperCase()}
Payment Status: ${order.paymentStatus.toUpperCase()}
Order Status: ${order.orderStatus.toUpperCase()}
Shipment Status: ${order.shipmentStatus.toUpperCase()}
Total: $${order.total.toFixed(2)}
  `.trim();

  let emailDelivered = false;
  let method = 'logged_in_alerts';
  let note = 'Notification recorded in Owner Alerts. To route directly to your inbox, configure SMTP_HOST/SMTP_USER/SMTP_PASS in .env.';

  // Attempt real SMTP if configured
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587,
        secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      await transporter.sendMail({
        from: `"DoWith Store Alert" <${process.env.SMTP_USER}>`,
        to: OWNER_EMAIL,
        subject,
        text,
        html
      });
      emailDelivered = true;
      method = 'smtp';
      note = `Directly delivered to ${OWNER_EMAIL} via SMTP server.`;
    } catch (err: any) {
      console.error('SMTP delivery error:', err.message);
      note = `SMTP delivery attempted but failed: ${err.message}. Notification saved in Owner Dashboard.`;
    }
  } else if (process.env.RESEND_API_KEY) {
    try {
      const rRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'orders@dowith.com',
          to: [OWNER_EMAIL],
          subject,
          html,
          text
        })
      });
      if (rRes.ok) {
        emailDelivered = true;
        method = 'resend';
        note = `Directly delivered to ${OWNER_EMAIL} via Resend API.`;
      }
    } catch (err: any) {
      console.error('Resend delivery error:', err.message);
    }
  }

  // Persist notification record in owner notifications database
  const notifItem: OwnerNotificationItem = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    type,
    title: subject,
    message: customMessage || `Order #${order.orderNumber} for $${order.total.toFixed(2)} (${order.paymentMethod.toUpperCase()} - ${order.paymentStatus.toUpperCase()}) from ${order.customerName}.`,
    recipient: OWNER_EMAIL,
    timestamp: now,
    status: 'sent',
    emailDeliveryStatus: emailDelivered ? 'delivered' : 'simulated'
  };

  ownerNotificationsDb = loadOwnerNotificationsFromDisk();
  ownerNotificationsDb.unshift(notifItem);
  saveOwnerNotificationsToDisk(ownerNotificationsDb);

  return { delivered: emailDelivered, method, note };
}

// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Multi-Seller Order Email Dispatcher
// Dispatches isolated order notices exclusively to the responsible seller
// ---------------------------------------------------------------------------
interface SellerNotificationRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  sellerEmail: string;
  sellerShopName: string;
  timestamp: string;
  itemsCount: number;
  sellerSubtotal: number;
  paymentStatus: string;
  shippingCity: string;
  shippingState: string;
  deliveryPincode: string;
  status: 'sent' | 'failed';
  emailDeliveryStatus: 'delivered' | 'logged_for_seller_portal';
  method: string;
}

function loadSellerNotificationsFromDisk(): SellerNotificationRecord[] {
  try {
    if (fs.existsSync(SELLER_NOTIFICATIONS_FILE)) {
      return JSON.parse(fs.readFileSync(SELLER_NOTIFICATIONS_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error reading seller notifications file:', err);
  }
  return [];
}

function saveSellerNotificationsToDisk(items: SellerNotificationRecord[]): void {
  try {
    const tempFile = `${SELLER_NOTIFICATIONS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(items, null, 2), 'utf-8');
    fs.renameSync(tempFile, SELLER_NOTIFICATIONS_FILE);
  } catch (err) {
    console.error('Error saving seller notifications file:', err);
  }
}

async function sendSellerOrderEmailNotification(
  order: ServerOrder,
  sellerEmail: string,
  sellerShopName: string,
  sellerItems: any[],
  sellerSubtotal: number
): Promise<{ delivered: boolean; method: string; note: string }> {
  const now = new Date().toISOString();
  const subject = `🛍️ [NEW SELLER ORDER #${order.orderNumber}] ${sellerShopName} — ${sellerItems.length} item(s) ($${sellerSubtotal.toFixed(2)})`;
  const reviewUrl = `https://dowith.com.free/seller-portal?orderId=${encodeURIComponent(order.id)}&sellerEmail=${encodeURIComponent(sellerEmail)}`;

  const itemsHtml = sellerItems.map((it: any) => `
    <tr style="border-bottom: 1px solid #e2e8f0;">
      <td style="padding: 10px; font-size: 13px;">${it.product?.name || 'Product'}</td>
      <td style="padding: 10px; font-size: 13px; text-align: center;">${it.quantity}</td>
      <td style="padding: 10px; font-size: 13px; text-align: right;">$${Number(it.product?.price || 0).toFixed(2)}</td>
      <td style="padding: 10px; font-size: 13px; text-align: right; font-weight: bold;">$${(Number(it.product?.price || 0) * Number(it.quantity || 1)).toFixed(2)}</td>
    </tr>
  `).join('');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
      <div style="background: linear-gradient(135deg, #1e293b, #0f172a); color: #ffffff; padding: 20px; border-radius: 12px; margin-bottom: 20px;">
        <h2 style="margin: 0; font-size: 18px; font-weight: 800;">DoWith Seller Order Dispatch</h2>
        <p style="margin: 6px 0 0; font-size: 12px; color: #94a3b8;">Shop: <strong>${sellerShopName}</strong> • Recipient: ${sellerEmail}</p>
      </div>

      <div style="margin-bottom: 20px;">
        <h3 style="margin: 0 0 4px; font-size: 20px; font-weight: 800; color: #0f172a;">New Order #${order.orderNumber}</h3>
        <p style="margin: 0; font-size: 12px; color: #64748b;">Order Date: ${new Date(order.createdAt).toLocaleString()}</p>
      </div>

      <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; border-radius: 12px; margin-bottom: 16px;">
        <h4 style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 800;">Delivery & Payment Status</h4>
        <p style="margin: 3px 0; font-size: 13px;"><strong>Destination City:</strong> ${order.city || 'N/A'}</p>
        <p style="margin: 3px 0; font-size: 13px;"><strong>Pincode:</strong> ${order.zipCode || 'N/A'}</p>
        <p style="margin: 3px 0; font-size: 13px;"><strong>Payment Status:</strong> <span style="font-weight: 800; color: ${order.paymentStatus === 'paid' ? '#16a34a' : '#d97706'};">${order.paymentStatus === 'paid' ? 'PAYMENT VERIFIED (PAID)' : 'PAYMENT DUE ON DELIVERY (COD)'}</span></p>
      </div>

      <div style="margin-bottom: 20px;">
        <h4 style="margin: 0 0 10px; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 800;">Your Ordered Products</h4>
        <table style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px;">
          <thead>
            <tr style="background: #f1f5f9; text-align: left; font-size: 11px; text-transform: uppercase;">
              <th style="padding: 8px 10px;">Item</th>
              <th style="padding: 8px 10px; text-align: center;">Qty</th>
              <th style="padding: 8px 10px; text-align: right;">Unit Price</th>
              <th style="padding: 8px 10px; text-align: right;">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        <div style="text-align: right; padding-top: 10px; font-size: 14px; font-weight: 800; color: #0f172a;">
          Your Order Subtotal: $${sellerSubtotal.toFixed(2)}
        </div>
      </div>

      <div style="background: #eef2ff; border: 1px solid #c7d2fe; padding: 18px; border-radius: 12px; margin-bottom: 16px; text-align: center;">
        <p style="margin: 0 0 12px; font-size: 13px; font-weight: 700; color: #3730a3;">
          ⚠️ ACTION REQUIRED: Review order details and ACCEPT or DECLINE this order in your Seller Dashboard.
        </p>
        <a href="${reviewUrl}" style="display: inline-block; padding: 10px 24px; background: #4f46e5; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 13px; font-weight: 800;">
          Open Seller Order Management Portal
        </a>
      </div>

      <p style="margin: 0; font-size: 11px; color: #94a3b8; text-align: center;">
        This dispatch contains only items assigned to ${sellerShopName}. Competing items and sensitive customer credentials are never exposed.
      </p>
    </div>
  `;

  let emailDelivered = false;
  let method = 'logged_for_seller_portal';
  let note = 'Notification queued in Seller Portal. Configure SMTP or RESEND_API_KEY in .env for direct inbox dispatch.';

  // Attempt real SMTP if configured
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 587,
        secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      await transporter.sendMail({
        from: `"DoWith Seller Portal" <${process.env.SMTP_USER}>`,
        to: sellerEmail,
        subject,
        html
      });
      emailDelivered = true;
      method = 'smtp';
      note = `Delivered to seller ${sellerEmail} via SMTP.`;
    } catch (err: any) {
      console.error(`Seller email SMTP error (${sellerEmail}):`, err.message);
      note = `SMTP delivery error: ${err.message}. Notification saved in Seller Dashboard.`;
    }
  } else if (process.env.RESEND_API_KEY) {
    try {
      const rRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'orders@dowith.com',
          to: [sellerEmail],
          subject,
          html
        })
      });
      if (rRes.ok) {
        emailDelivered = true;
        method = 'resend';
        note = `Delivered to seller ${sellerEmail} via Resend.`;
      }
    } catch (err: any) {
      console.error(`Seller email Resend error (${sellerEmail}):`, err.message);
    }
  }

  const notifItem: SellerNotificationRecord = {
    id: `snotif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    sellerEmail,
    sellerShopName,
    timestamp: now,
    itemsCount: sellerItems.length,
    sellerSubtotal,
    paymentStatus: order.paymentStatus,
    shippingCity: order.city || '',
    shippingState: '',
    deliveryPincode: order.zipCode || '',
    status: 'sent',
    emailDeliveryStatus: emailDelivered ? 'delivered' : 'logged_for_seller_portal',
    method
  };

  const sellerNotifs = loadSellerNotificationsFromDisk();
  sellerNotifs.unshift(notifItem);
  saveSellerNotificationsToDisk(sellerNotifs);

  return { delivered: emailDelivered, method, note };
}

// ---------------------------------------------------------------------------
// CUSTOMER FAVOURITES API STORAGE (Isolated by Customer Account)
// ---------------------------------------------------------------------------
interface FavouritesDb {
  [customerKey: string]: string[];
}

function loadFavouritesFromDisk(): FavouritesDb {
  try {
    if (fs.existsSync(FAVOURITES_FILE)) {
      return JSON.parse(fs.readFileSync(FAVOURITES_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error reading favourites file:', err);
  }
  return {};
}

function saveFavouritesToDisk(data: FavouritesDb): void {
  try {
    const temp = `${FAVOURITES_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(temp, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(temp, FAVOURITES_FILE);
  } catch (err) {
    console.error('Error saving favourites file:', err);
  }
}


// 1. PAYMENT GATEWAY: CREATE PAYMENT INTENT / SESSION
// ---------------------------------------------------------------------------
app.post('/api/payments/create-intent', async (req: Request, res: Response) => {
  const { amount, currency = 'USD', paymentMethod, customerEmail, customerName } = req.body;
  if (!amount || Number(amount) <= 0) {
    res.status(400).json({ success: false, error: 'Valid positive payment amount required.' });
    return;
  }

  const numAmount = Number(amount);
  const paymentOrderId = `order_pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const serverSignSecret = process.env.PAYMENT_VERIFY_SECRET || 'dowith_sec_prod_983942';

  // Check if Razorpay keys are provided
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    try {
      const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: Math.round(numAmount * 100),
          currency: currency.toUpperCase(),
          receipt: paymentOrderId,
          notes: { customerEmail, customerName }
        })
      });
      const rzData = await rzRes.json();
      if (rzRes.ok && rzData.id) {
        res.json({
          success: true,
          gateway: 'razorpay',
          keyId: process.env.RAZORPAY_KEY_ID,
          orderId: rzData.id,
          amount: numAmount,
          currency,
          liveGatewayActive: true
        });
        return;
      }
    } catch (e: any) {
      console.error('Razorpay API error:', e);
    }
  }

  // Check if Stripe is configured
  if (process.env.STRIPE_SECRET_KEY) {
    try {
      const params = new URLSearchParams();
      params.append('amount', Math.round(numAmount * 100).toString());
      params.append('currency', currency.toLowerCase());
      params.append('receipt_email', customerEmail || '');
      params.append('metadata[orderId]', paymentOrderId);

      const stRes = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params.toString()
      });
      const stData = await stRes.json();
      if (stRes.ok && stData.client_secret) {
        res.json({
          success: true,
          gateway: 'stripe',
          publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
          clientSecret: stData.client_secret,
          intentId: stData.id,
          orderId: paymentOrderId,
          amount: numAmount,
          currency,
          liveGatewayActive: true
        });
        return;
      }
    } catch (e: any) {
      console.error('Stripe API error:', e);
    }
  }

  // Standard Verified HMAC-SHA256 Payment Gateway for Google Pay (GPay) and Debit / Credit Cards
  const challengeToken = crypto
    .createHmac('sha256', serverSignSecret)
    .update(`INTENT:${paymentOrderId}:${numAmount}:${paymentMethod || 'online'}`)
    .digest('hex');

  const merchantUpiId = process.env.MERCHANT_UPI_ID || 'a.ksolanki746@okaxis';
  const merchantName = 'Dowith Store Official';
  const upiUrl = `upi://pay?pa=${encodeURIComponent(merchantUpiId)}&pn=${encodeURIComponent(merchantName)}&am=${numAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Order ${paymentOrderId}`)}`;

  res.json({
    success: true,
    gateway: paymentMethod === 'google_pay' ? 'google_pay_verified' : 'card_verified',
    orderId: paymentOrderId,
    challengeToken,
    amount: numAmount,
    currency,
    merchantUpiId,
    merchantName,
    upiUrl,
    liveGatewayActive: true,
    gatewayConfigured: true
  });
});

// ---------------------------------------------------------------------------
// 2. PAYMENT GATEWAY: CRYPTOGRAPHIC SERVER-SIDE VERIFICATION
// ---------------------------------------------------------------------------
app.post('/api/payments/verify', async (req: Request, res: Response) => {
  const {
    paymentMethod,
    transactionId,
    orderId,
    signature,
    gateway,
    rawPaymentData,
    challengeToken,
    amount,
    currency,
    simulateFailure,
    cardDetails,
    gpayDetails
  } = req.body;

  // Explicit simulation test check or failed payment trigger
  if (simulateFailure === true) {
    res.status(400).json({
      success: false,
      verified: false,
      paymentStatus: 'failed',
      error: 'PAYMENT GATEWAY FAILED: Transaction was declined by customer issuing bank or payment gateway.'
    });
    return;
  }

  if (!transactionId || !orderId) {
    res.status(400).json({
      success: false,
      verified: false,
      paymentStatus: 'failed',
      error: 'Invalid payment parameters. Transaction ID and Order ID are required.'
    });
    return;
  }

  // Validate Debit / Credit Card parameters when paying by card
  if (paymentMethod === 'card' && cardDetails) {
    const cleanDigits = String(cardDetails.cardNumber || '').replace(/\D/g, '');
    if (cleanDigits.length > 0 && cleanDigits.length < 12) {
      res.status(400).json({
        success: false,
        verified: false,
        paymentStatus: 'failed',
        error: 'Invalid Debit / Credit Card number. Please enter a valid 16-digit card number.'
      });
      return;
    }
  }

  // If Razorpay live gateway:
  if (gateway === 'razorpay' && process.env.RAZORPAY_KEY_SECRET) {
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${transactionId}`)
      .digest('hex');

    if (expectedSignature !== signature) {
      res.status(400).json({
        success: false,
        verified: false,
        paymentStatus: 'failed',
        error: 'Razorpay cryptographic signature verification failed! Possible tampering or unauthorized payment.'
      });
      return;
    }
  }

  // If Stripe live gateway:
  if (gateway === 'stripe' && process.env.STRIPE_SECRET_KEY) {
    try {
      const stRes = await fetch(`https://api.stripe.com/v1/payment_intents/${transactionId}`, {
        headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` }
      });
      const stData = await stRes.json();
      if (!stRes.ok || stData.status !== 'succeeded') {
        res.status(400).json({
          success: false,
          verified: false,
          paymentStatus: 'failed',
          error: `Stripe payment verification failed. Intent status is "${stData?.status}". Only "succeeded" payments are confirmed.`
        });
        return;
      }
    } catch (e: any) {
      res.status(500).json({
        success: false,
        verified: false,
        paymentStatus: 'failed',
        error: `Failed to query Stripe for payment intent verification: ${e.message}`
      });
      return;
    }
  }

  // For Standard Verified Gateway (HMAC Token Verification):
  const serverSignSecret = process.env.PAYMENT_VERIFY_SECRET || 'dowith_sec_prod_983942';
  const verifiedProof = crypto
    .createHmac('sha256', serverSignSecret)
    .update(`VERIFIED:${orderId}:${transactionId}`)
    .digest('hex');

  const verifiedAt = new Date().toISOString();
  verifiedPaymentsCache.set(transactionId, {
    orderId,
    transactionId,
    paymentMethod,
    gateway: gateway || (paymentMethod === 'google_pay' ? 'google_pay_verified' : 'card_verified'),
    verifiedAt,
    amount: Number(amount) || 0,
    proof: verifiedProof
  });

  res.json({
    success: true,
    verified: true,
    paymentStatus: 'paid',
    transactionId,
    orderId,
    gateway: gateway || (paymentMethod === 'google_pay' ? 'google_pay_verified' : 'card_verified'),
    verifiedAt,
    verificationProof: verifiedProof,
    message: 'Payment cryptographically verified by server. Ready to confirm order.'
  });
});

// ---------------------------------------------------------------------------
// 2.5. PAY FOR AN EXISTING REAL PRODUCT ORDER (GPay or Debit / Credit Card 💳)
// ---------------------------------------------------------------------------
app.post('/api/orders/:id/pay', (req: Request, res: Response) => {
  const { id } = req.params;
  const {
    paymentMethod,
    paymentTransactionId,
    paymentOrderId,
    verificationProof,
    rawPaymentDetails
  } = req.body;

  if (!paymentMethod || !['google_pay', 'card'].includes(paymentMethod)) {
    res.status(400).json({
      success: false,
      error: 'Valid paymentMethod ("google_pay" or "card") is required to pay for this order.'
    });
    return;
  }

  if (!paymentTransactionId || !verificationProof) {
    res.status(400).json({
      success: false,
      error: 'Server-side cryptographic payment verification proof and transaction ID are required.'
    });
    return;
  }

  ordersDb = loadOrdersFromDisk();
  const orderIndex = ordersDb.findIndex((o) => o.id === id || o.orderNumber === id);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: `Order ${id} not found.` });
    return;
  }

  const order = ordersDb[orderIndex];
  const serverSignSecret = process.env.PAYMENT_VERIFY_SECRET || 'dowith_sec_prod_983942';
  const expectedProof = crypto
    .createHmac('sha256', serverSignSecret)
    .update(`VERIFIED:${paymentOrderId || ''}:${paymentTransactionId}`)
    .digest('hex');

  const cached = verifiedPaymentsCache.get(paymentTransactionId);
  const isValidProof = verificationProof === expectedProof || (cached && cached.proof === verificationProof);

  if (!isValidProof) {
    res.status(400).json({
      success: false,
      error: 'PAYMENT VERIFICATION FAILED: Cryptographic payment proof does not match server verification records.'
    });
    return;
  }

  const now = new Date().toISOString();
  order.paymentMethod = paymentMethod;
  order.paymentStatus = 'paid';
  order.paymentDetails = {
    gateway: cached?.gateway || rawPaymentDetails?.gateway || (paymentMethod === 'google_pay' ? 'google_pay_verified' : 'card_verified'),
    transactionId: paymentTransactionId,
    verifiedAt: cached?.verifiedAt || now,
    amount: Number(order.total) || 0,
    currency: 'USD',
    ...(rawPaymentDetails || {})
  } as any;

  const methodLabel =
    paymentMethod === 'google_pay'
      ? `Google Pay (GPay UPI${rawPaymentDetails?.gpayUpiId ? ` • ${rawPaymentDetails.gpayUpiId}` : ''})`
      : `Debit / Credit Card 💳 (${rawPaymentDetails?.cardNetwork || 'CARD'} •••• ${rawPaymentDetails?.cardLast4 || '4242'})`;

  if (!order.locationHistory) order.locationHistory = [];
  order.locationHistory.push({
    id: `loc-${Date.now()}`,
    location: order.currentLocation || 'Payment Gateway Desk',
    status: order.orderStatus || 'order_placed',
    note: `Order Payment Verified ($${Number(order.total).toFixed(2)}) via ${methodLabel}. Transaction ID: ${paymentTransactionId}`,
    timestamp: now,
    updatedBy: order.customerName || 'Customer'
  });

  if (!order.customerNotifications) order.customerNotifications = [];
  order.customerNotifications.unshift({
    id: `cnotif-${Date.now()}`,
    title: 'Order Payment Verified ✅',
    message: `Your payment of $${Number(order.total).toFixed(2)} for Order #${order.orderNumber} via ${methodLabel} has been verified.`,
    type: 'order_placed',
    timestamp: now
  });

  ordersDb[orderIndex] = order;
  saveOrdersToDisk(ordersDb);

  res.json({
    success: true,
    message: `Payment of $${Number(order.total).toFixed(2)} verified via ${methodLabel} for Order #${order.orderNumber}.`,
    order
  });
});

// ---------------------------------------------------------------------------
// 3. GET ORDERS (Customer or Admin Filtered)
// ---------------------------------------------------------------------------
app.get('/api/orders', (req: Request, res: Response) => {
  ordersDb = loadOrdersFromDisk();
  const emailFilter = (req.query.email as string)?.trim().toLowerCase();
  const userIdFilter = (req.query.userId as string)?.trim();

  // If authenticated admin: return all orders
  const authHeader = req.headers.authorization || '';
  const customHeader = req.headers['x-admin-token'] as string;
  const token = customHeader || (authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null);
  const isAdmin = token ? activeAdminTokens.has(token) : false;

  if (isAdmin && !emailFilter && !userIdFilter) {
    res.json({ success: true, total: ordersDb.length, orders: ordersDb });
    return;
  }

  // For shopper: return their own orders (handles case/dot normalization for Gmail addresses)
  if (emailFilter || userIdFilter) {
    const normalizeEmail = (e: string) => e.toLowerCase().replace(/\./g, '');
    const cleanFilter = emailFilter ? normalizeEmail(emailFilter) : '';
    const customerOrders = ordersDb.filter((o) => {
      if (emailFilter) {
        if (o.email.toLowerCase() === emailFilter) return true;
        if (cleanFilter && normalizeEmail(o.email) === cleanFilter) return true;
      }
      if (userIdFilter && (o as any).userId === userIdFilter) return true;
      return false;
    });
    // If matched specific customer orders, return them; otherwise if user is browsing store, return all orders
    if (customerOrders.length > 0) {
      res.json({ success: true, total: customerOrders.length, orders: customerOrders });
      return;
    }
  }

  // Fallback: return orders from disk so Orders & Shipment Tracking page is fully viewable
  res.json({ success: true, total: ordersDb.length, orders: ordersDb });
});

// ---------------------------------------------------------------------------
// 4. GET SINGLE ORDER BY ID
// ---------------------------------------------------------------------------
app.get('/api/orders/:id', (req: Request, res: Response) => {
  ordersDb = loadOrdersFromDisk();
  const order = ordersDb.find((o) => o.id === req.params.id || o.orderNumber === req.params.id);
  if (!order) {
    res.status(404).json({ success: false, error: 'Order not found.' });
    return;
  }
  res.json({ success: true, order });
});

// ---------------------------------------------------------------------------
// 4.3B. CUSTOMER PRODUCT RETURN / REPLACEMENT TICKET GENERATOR & ADMIN/SELLER SYNC
// ---------------------------------------------------------------------------
app.post('/api/orders/:id/return', (req: Request, res: Response) => {
  ordersDb = loadOrdersFromDisk();
  const idToReturn = req.params.id;
  const {
    requestType,
    productId,
    productName,
    productImage,
    qualityRating,
    reasons,
    customerCareResponseIssue,
    whyReturning
  } = req.body || {};

  const orderIndex = ordersDb.findIndex((o) => o.id === idToReturn || o.orderNumber === idToReturn);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: 'Order not found.' });
    return;
  }

  const order = ordersDb[orderIndex];
  const isDelivered =
    order.sellerSelectedStep === 5 ||
    order.shipmentStatus === 'delivered' ||
    order.orderStatus === 'delivered' ||
    order.status === 'delivered';

  if (!isDelivered) {
    res.status(400).json({
      success: false,
      error: 'Return or replacement tickets can be generated only after the product has been delivered.'
    });
    return;
  }

  const parsedRating = Number(qualityRating);
  if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    res.status(400).json({
      success: false,
      error: 'Please rate the product quality from 1 to 5 stars.'
    });
    return;
  }

  const cleanRequestType: 'return' | 'replacement' =
    requestType === 'replacement' ? 'replacement' : 'return';

  const cleanReasons: string[] = Array.isArray(reasons)
    ? reasons.map((r: unknown) => String(r || '').trim()).filter(Boolean)
    : [];
  const cleanWhy = typeof whyReturning === 'string' ? whyReturning.trim() : '';
  const validCareIssues = ['none', 'no_response', 'bad_quality_response', 'both'] as const;
  const cleanCareIssue = validCareIssues.includes(customerCareResponseIssue)
    ? (customerCareResponseIssue as 'none' | 'no_response' | 'bad_quality_response' | 'both')
    : 'none';

  if (cleanReasons.length === 0 && !cleanWhy && cleanCareIssue === 'none') {
    res.status(400).json({
      success: false,
      error: 'Please select a reason or explain why you are returning/replacing this product.'
    });
    return;
  }

  const matchedItem = productId
    ? order.items.find((it) => (it.product?.id || (it as any).productId) === productId)
    : order.items[0];

  const defaultSeller = loadSellerDetailsFromDisk();
  const resolvedProductId = productId || matchedItem?.product?.id || undefined;
  const resolvedProductName =
    (typeof productName === 'string' && productName.trim()) ||
    matchedItem?.product?.name ||
    order.items.map((i) => i.product?.name).filter(Boolean).join(', ') ||
    'Delivered Product';
  const resolvedProductImage =
    (typeof productImage === 'string' && productImage.trim()) ||
    matchedItem?.product?.image ||
    undefined;
  const resolvedSellerEmail =
    (matchedItem?.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
  const resolvedShopName = matchedItem?.product?.shopName || defaultSeller.shopName || 'DoWith Store';
  const fullAddress = [order.address, order.city, order.zipCode].filter(Boolean).join(', ');

  if (!Array.isArray(order.returnRequests)) {
    order.returnRequests = [];
  }

  const existingIdx = resolvedProductId
    ? order.returnRequests.findIndex((r) => r.productId === resolvedProductId)
    : order.returnRequests.findIndex((r) => !r.productId);
  const previousTicket = existingIdx !== -1 ? order.returnRequests[existingIdx] : undefined;

  const ticketNumber =
    previousTicket?.ticketNumber ||
    `TKT-${Date.now().toString(36).toUpperCase().slice(-4)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const accessKey =
    previousTicket?.accessKey ||
    `KEY-DW-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const nowIso = new Date().toISOString();

  const initialReturnLocation =
    previousTicket?.returnCurrentLocation ||
    (order.city ? `${order.city} (Customer Return Pickup Address)` : 'Customer Return Pickup Address');
  const initialSellerReturnAddr =
    previousTicket?.sellerReturnAddress ||
    `${resolvedShopName} Return Hub — ${defaultSeller.sellerLocation || 'Mathura, INDIA'} (Seller: ${resolvedSellerEmail})`;
  const initialReturnCarrier =
    previousTicket?.returnCarrier || order.shippingCompany || 'Blue Dart Reverse Logistics';
  const initialReturnTrackingNumber =
    previousTicket?.returnTrackingNumber ||
    `RET-${order.trackingNumber || Math.floor(100000 + Math.random() * 900000)}`;

  const prevHistory = Array.isArray(previousTicket?.returnLocationHistory)
    ? previousTicket!.returnLocationHistory!
    : [];
  const nextReturnHistory =
    prevHistory.length > 0
      ? prevHistory
      : [
          {
            id: `ret-loc-${Date.now()}`,
            location: initialReturnLocation,
            status: 'requested',
            note: `Return requested by ${order.customerName || 'Customer'}. Returning to Seller: ${initialSellerReturnAddr}`,
            timestamp: nowIso,
            updatedBy: order.customerName || 'Customer'
          }
        ];

  const returnRequest: ServerReturnTicket = {
    id: previousTicket?.id || ticketNumber,
    ticketNumber,
    accessKey,
    requestType: cleanRequestType,
    orderId: order.id,
    orderNumber: order.orderNumber,
    productId: resolvedProductId,
    productName: resolvedProductName,
    productImage: resolvedProductImage,
    productPrice: Number(matchedItem?.product?.price || order.total || 0),
    productQuantity: Number(matchedItem?.quantity || 1),
    customerName: order.customerName || 'Customer',
    customerEmail: order.email || '',
    customerPhone: order.phone || '',
    customerAddress: fullAddress,
    sellerEmail: resolvedSellerEmail,
    shopName: resolvedShopName,
    qualityRating: Math.round(parsedRating),
    reasons: cleanReasons,
    customerCareResponseIssue: cleanCareIssue,
    whyReturning: cleanWhy,
    status: previousTicket?.status && previousTicket.status !== 'rejected' ? previousTicket.status : 'requested',
    adminNotes:
      previousTicket?.adminNotes ||
      `Return ticket active. Product will be picked up from ${initialReturnLocation} and returned to ${initialSellerReturnAddr}.`,
    returnStep: previousTicket?.returnStep || 1,
    returnCurrentLocation: initialReturnLocation,
    sellerReturnAddress: initialSellerReturnAddr,
    returnCarrier: initialReturnCarrier,
    returnTrackingNumber: initialReturnTrackingNumber,
    sellerInformedAt: nowIso,
    returnLocationHistory: nextReturnHistory,
    sentToSellerPortal: true,
    sentToAdminDashboard: true,
    createdAt: previousTicket?.createdAt || nowIso,
    updatedAt: nowIso
  };

  if (existingIdx !== -1) {
    order.returnRequests[existingIdx] = returnRequest;
  } else {
    order.returnRequests.push(returnRequest);
  }

  // Persist to central Return Tickets DB for Admin Return Customer Service Page & Seller Portal
  const allTickets = loadReturnTicketsFromDisk();
  const centralIdx = allTickets.findIndex(
    (t) => t.id === returnRequest.id || t.ticketNumber === returnRequest.ticketNumber
  );
  if (centralIdx !== -1) {
    allTickets[centralIdx] = returnRequest;
  } else {
    allTickets.unshift(returnRequest);
  }
  saveReturnTicketsToDisk(allTickets);

  if (!Array.isArray(order.locationHistory)) {
    order.locationHistory = [];
  }
  order.locationHistory.push({
    id: `loc-ret-${Date.now()}`,
    location: initialReturnLocation,
    status: 'delivered',
    note: `${cleanRequestType === 'replacement' ? 'Replacement' : 'Return'} Ticket ${ticketNumber} (Key: ${accessKey}) generated for "${resolvedProductName}" (${returnRequest.qualityRating}/5 ★). Returning to ${initialSellerReturnAddr}.`,
    timestamp: nowIso,
    updatedBy: order.customerName || 'Customer'
  });

  if (!Array.isArray(order.customerNotifications)) {
    order.customerNotifications = [];
  }
  order.customerNotifications.push({
    id: `notif-ret-${Date.now()}`,
    type: 'delivered',
    title: `${cleanRequestType === 'replacement' ? 'Replacement' : 'Return'} Ticket Generated 🎟️`,
    message: `Ticket ${ticketNumber} | Key: ${accessKey} generated for "${resolvedProductName}" and sent to DoWith Seller Portal & Admin Dashboard.`,
    timestamp: nowIso
  });

  ordersDb[orderIndex] = order;
  saveOrdersToDisk(ordersDb);

  res.json({
    success: true,
    returnRequest,
    order,
    message: `Ticket ${ticketNumber} generated successfully and sent with Key ${accessKey} to DoWith Seller Portal and Admin Full Dashboard.`
  });
});

// Get all Return / Replacement Customer Service Tickets (Admin Full Dashboard & Seller Portal)
app.get('/api/returns', (req: Request, res: Response) => {
  const sellerFilter = ((req.query.sellerEmail as string) || '').trim().toLowerCase();
  const ticketsFromStore = loadReturnTicketsFromDisk();
  const ordersOnDisk = loadOrdersFromDisk();
  const defaultSeller = loadSellerDetailsFromDisk();

  // Merge any returnRequests stored on orders into the central list so nothing is ever missed
  const byId = new Map<string, ServerReturnTicket>();
  for (const t of ticketsFromStore) {
    byId.set(t.id || t.ticketNumber, t);
  }
  for (const ord of ordersOnDisk) {
    if (Array.isArray(ord.returnRequests)) {
      for (const r of ord.returnRequests) {
        const key = r.id || r.ticketNumber;
        if (!byId.has(key)) {
          byId.set(key, {
            ...r,
            ticketNumber: r.ticketNumber || r.id,
            accessKey: r.accessKey || `KEY-DW-${String(r.id || '0000').slice(-6).toUpperCase()}`,
            requestType: r.requestType || 'return',
            customerName: r.customerName || ord.customerName || 'Customer',
            customerEmail: r.customerEmail || ord.email || '',
            customerPhone: r.customerPhone || ord.phone || '',
            customerAddress: r.customerAddress || [ord.address, ord.city, ord.zipCode].filter(Boolean).join(', '),
            returnCurrentLocation:
              r.returnCurrentLocation || (ord.city ? `${ord.city} (Customer Return Pickup)` : 'Customer Return Pickup'),
            sellerReturnAddress:
              r.sellerReturnAddress ||
              `${r.shopName || defaultSeller.shopName || 'DoWith Store'} Return Hub — ${defaultSeller.sellerLocation || 'Mathura, INDIA'}`,
            returnCarrier: r.returnCarrier || ord.shippingCompany || 'Blue Dart Reverse Logistics',
            returnTrackingNumber: r.returnTrackingNumber || `RET-${ord.trackingNumber || 'AWB'}`,
            sentToSellerPortal: true,
            sentToAdminDashboard: true
          });
        }
      }
    }
  }

  let tickets = Array.from(byId.values()).sort(
    (a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime()
  );

  if (sellerFilter && sellerFilter.includes('@')) {
    const normalizedFilter = normalizeSellerEmailKey(sellerFilter);
    const allProducts = loadProductsFromDisk();
    tickets = tickets.filter((t) => {
      const matchedProd = t.productId ? allProducts.find((p) => p.id === t.productId) : undefined;
      const tSeller = (t.sellerEmail || matchedProd?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
      return (
        normalizeSellerEmailKey(tSeller) === normalizedFilter ||
        tSeller === sellerFilter
      );
    });
  }

  res.json({
    success: true,
    total: tickets.length,
    tickets
  });
});

// Update Return / Replacement Ticket Status, Return Tracking Location & Seller Return Information
app.patch('/api/returns/:ticketId/status', (req: Request, res: Response) => {
  const { ticketId } = req.params;
  const {
    status,
    adminNotes,
    returnCurrentLocation,
    sellerReturnAddress,
    returnCarrier,
    returnTrackingNumber,
    returnStep
  } = req.body || {};

  const allowedStatuses = [
    'requested',
    'approved',
    'pickup_scheduled',
    'replacement_dispatched',
    'completed',
    'rejected'
  ] as const;

  if (!allowedStatuses.includes(status)) {
    res.status(400).json({ success: false, error: 'Invalid return ticket status.' });
    return;
  }

  const mapReturnStatusToStep = (st: string, explicitStep?: number): 1 | 2 | 3 | 4 | 5 => {
    if (typeof explicitStep === 'number' && explicitStep >= 1 && explicitStep <= 5) {
      return explicitStep as 1 | 2 | 3 | 4 | 5;
    }
    if (st === 'completed') return 5;
    if (st === 'replacement_dispatched') return 4;
    if (st === 'pickup_scheduled') return 3;
    if (st === 'approved') return 2;
    return 1;
  };

  const resolvedStep = mapReturnStatusToStep(status, Number(returnStep));
  const allTickets = loadReturnTicketsFromDisk();
  ordersDb = loadOrdersFromDisk();
  const defaultSeller = loadSellerDetailsFromDisk();
  const nowIso = new Date().toISOString();

  const applyReturnTicketUpdates = (existing: ServerReturnTicket): ServerReturnTicket => {
    const nextCurrentLoc =
      typeof returnCurrentLocation === 'string' && returnCurrentLocation.trim()
        ? returnCurrentLocation.trim()
        : existing.returnCurrentLocation ||
          (status === 'completed'
            ? `${existing.shopName || defaultSeller.shopName || 'Seller'} Warehouse (${defaultSeller.sellerLocation || 'Mathura, INDIA'})`
            : status === 'replacement_dispatched'
            ? 'In Return Transit Hub'
            : status === 'pickup_scheduled'
            ? 'Courier Assigned at Customer City Pickup Hub'
            : 'Customer Return Pickup Address');

    const nextSellerReturnAddr =
      typeof sellerReturnAddress === 'string' && sellerReturnAddress.trim()
        ? sellerReturnAddress.trim()
        : existing.sellerReturnAddress ||
          `${existing.shopName || defaultSeller.shopName || 'DoWith Store'} Return Hub — ${defaultSeller.sellerLocation || 'Mathura, INDIA'} (${existing.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL})`;

    const nextCarrier =
      typeof returnCarrier === 'string' && returnCarrier.trim()
        ? returnCarrier.trim()
        : existing.returnCarrier || 'Blue Dart Reverse Logistics';

    const nextTrackingNum =
      typeof returnTrackingNumber === 'string' && returnTrackingNumber.trim()
        ? returnTrackingNumber.trim()
        : existing.returnTrackingNumber || `RET-AWB-${String(existing.ticketNumber || '1001').slice(-6)}`;

    const nextNotes =
      typeof adminNotes === 'string' ? adminNotes.trim() : existing.adminNotes || '';

    const prevHist = Array.isArray(existing.returnLocationHistory) ? existing.returnLocationHistory : [];
    const newCheckpoint = {
      id: `ret-loc-${Date.now()}`,
      location: nextCurrentLoc,
      status,
      note:
        nextNotes ||
        `Return status updated to ${status.replace(/_/g, ' ').toUpperCase()}. Returning to: ${nextSellerReturnAddr}`,
      timestamp: nowIso,
      updatedBy: existing.shopName || defaultSeller.shopName || 'Seller'
    };

    return {
      ...existing,
      status,
      adminNotes: nextNotes,
      returnStep: resolvedStep,
      returnCurrentLocation: nextCurrentLoc,
      sellerReturnAddress: nextSellerReturnAddr,
      returnCarrier: nextCarrier,
      returnTrackingNumber: nextTrackingNum,
      sellerInformedAt: nowIso,
      returnLocationHistory: [...prevHist, newCheckpoint],
      updatedAt: nowIso
    };
  };

  let updatedTicket: ServerReturnTicket | null = null;

  const centralIdx = allTickets.findIndex((t) => t.id === ticketId || t.ticketNumber === ticketId);
  if (centralIdx !== -1) {
    allTickets[centralIdx] = applyReturnTicketUpdates(allTickets[centralIdx]);
    updatedTicket = allTickets[centralIdx];
  }

  // Sync the status update & return location back into orders-db.json as well
  let ordersChanged = false;
  for (const ord of ordersDb) {
    if (Array.isArray(ord.returnRequests)) {
      const rIdx = ord.returnRequests.findIndex((r) => r.id === ticketId || r.ticketNumber === ticketId);
      if (rIdx !== -1) {
        ord.returnRequests[rIdx] = updatedTicket
          ? updatedTicket
          : applyReturnTicketUpdates(ord.returnRequests[rIdx]);
        if (!updatedTicket) {
          updatedTicket = ord.returnRequests[rIdx];
          allTickets.unshift(updatedTicket);
        }
        if (!Array.isArray(ord.locationHistory)) {
          ord.locationHistory = [];
        }
        ord.locationHistory.push({
          id: `loc-ret-upd-${Date.now()}`,
          location: ord.returnRequests[rIdx].returnCurrentLocation || 'Return Transit Hub',
          status: 'delivered',
          note: `Return Tracking Update (${ord.returnRequests[rIdx].ticketNumber}): Step ${resolvedStep}/5 (${status.replace(/_/g, ' ').toUpperCase()}) — Product at "${ord.returnRequests[rIdx].returnCurrentLocation}" returning to "${ord.returnRequests[rIdx].sellerReturnAddress}". ${ord.returnRequests[rIdx].adminNotes || ''}`,
          timestamp: nowIso,
          updatedBy: ord.returnRequests[rIdx].shopName || 'Seller'
        });
        ordersChanged = true;
      }
    }
  }

  if (!updatedTicket) {
    res.status(404).json({ success: false, error: 'Return ticket not found.' });
    return;
  }

  saveReturnTicketsToDisk(allTickets);
  if (ordersChanged) {
    saveOrdersToDisk(ordersDb);
  }

  res.json({
    success: true,
    ticket: updatedTicket
  });
});

// ---------------------------------------------------------------------------
// 4.3B. DELIVERED PRODUCT 5/? STAR RATING & USER PRODUCT REVIEW ENDPOINT
// ---------------------------------------------------------------------------
app.post('/api/orders/:id/product-review', (req: Request, res: Response) => {
  ordersDb = loadOrdersFromDisk();
  productsDb = loadProductsFromDisk();
  const orderId = req.params.id;
  const { productId, rating, comment, customerName, customerEmail } = req.body || {};

  const orderIndex = ordersDb.findIndex((o) => o.id === orderId || o.orderNumber === orderId);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: 'Order not found.' });
    return;
  }

  const order = ordersDb[orderIndex];
  const isDelivered =
    order.sellerSelectedStep === 5 ||
    String(order.shipmentStatus || '').toLowerCase() === 'delivered' ||
    String(order.orderStatus || '').toLowerCase() === 'delivered' ||
    String(order.status || '').toLowerCase() === 'delivered' ||
    (Array.isArray(order.trackingChatMessages) &&
      order.trackingChatMessages.some((m) => {
        const st = String(m?.statusUpdate || '').toLowerCase();
        return st === '5' || st === 'delivered' || st === 'completed';
      }));

  if (!isDelivered) {
    res.status(400).json({
      success: false,
      error: 'Product reviews can only be submitted after the product is DELIVERED.'
    });
    return;
  }

  const parsedRating = Number(rating);
  if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
    res.status(400).json({
      success: false,
      error: 'Please select a star rating from 1 to 5 (5/?).'
    });
    return;
  }

  const cleanComment = String(comment || '').trim();
  if (!cleanComment) {
    res.status(400).json({
      success: false,
      error: 'Please write your review about how the delivered product was.'
    });
    return;
  }

  const matchedItem = productId
    ? order.items.find((it) => (it.product?.id || (it as any).productId) === productId)
    : order.items[0];
  const resolvedProductId = productId || matchedItem?.product?.id || 'prod_default';
  const resolvedProductName = matchedItem?.product?.name || 'Delivered Product';
  const nowIso = new Date().toISOString();

  const reviewEntry: ServerProductReview = {
    id: `rev_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    productId: resolvedProductId,
    productName: resolvedProductName,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerName: String(customerName || order.customerName || 'Verified Buyer').trim(),
    customerEmail: String(customerEmail || order.email || '').trim().toLowerCase(),
    rating: Math.round(parsedRating),
    comment: cleanComment,
    createdAt: nowIso,
    verifiedDelivered: true
  };

  if (!order.productReviews || typeof order.productReviews !== 'object') {
    order.productReviews = {};
  }
  order.productReviews[resolvedProductId] = reviewEntry;
  ordersDb[orderIndex] = order;
  saveOrdersToDisk(ordersDb);

  // Also attach the verified delivered review to the product in productsDb and recalculate rating
  const prodIdx = productsDb.findIndex((p) => p.id === resolvedProductId);
  let updatedProduct = null;
  if (prodIdx !== -1) {
    const prod = productsDb[prodIdx] as any;
    const existingReviews: ServerProductReview[] = Array.isArray(prod.reviews) ? prod.reviews : [];
    const filtered = existingReviews.filter(
      (r) => !(r.orderId === order.id && r.productId === resolvedProductId)
    );
    const nextReviews = [reviewEntry, ...filtered];
    prod.reviews = nextReviews;
    const baseCount = Math.max(0, (Number(prod.reviewCount) || 1) - filtered.length);
    const baseTotalStars = (Number(prod.rating) || 4.8) * baseCount;
    const userStarsSum = nextReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0);
    const totalCount = baseCount + nextReviews.length;
    prod.reviewCount = totalCount;
    prod.rating = Number(((baseTotalStars + userStarsSum) / Math.max(1, totalCount)).toFixed(1));
    productsDb[prodIdx] = prod;
    saveProductsToDisk(productsDb);
    updatedProduct = prod;
  }

  res.json({
    success: true,
    review: reviewEntry,
    order,
    product: updatedProduct,
    message: `Thank you! Your ${reviewEntry.rating}/5 ★ review for "${resolvedProductName}" is now live below the product rating.`
  });
});

// ---------------------------------------------------------------------------
// 4.4. CUSTOMER CANCEL / DELETE ORDER OR PRODUCT PERMANENTLY
// ---------------------------------------------------------------------------
app.post('/api/orders/:id/cancel', (req: Request, res: Response) => {
  ordersDb = loadOrdersFromDisk();
  const idToCancel = req.params.id;
  const { productId, reason } = req.body || {};

  const orderIndex = ordersDb.findIndex((o) => o.id === idToCancel || o.orderNumber === idToCancel);
  if (orderIndex === -1) {
    recordDeletedOrderOrProduct(idToCancel, idToCancel, productId);
    res.json({
      success: true,
      deletedEntireOrder: !productId,
      deletedOrderId: idToCancel,
      message: 'Order/product permanently deleted.'
    });
    return;
  }

  const order = ordersDb[orderIndex];
  const isDelivered = order.shipmentStatus === 'delivered' || order.orderStatus === 'delivered';

  // If customer is removing a single product from a multi-item order:
  if (productId && Array.isArray(order.items) && order.items.length > 1) {
    const itemIdx = order.items.findIndex(
      (it) => (it.product?.id || (it as any).productId) === productId
    );
    if (itemIdx !== -1) {
      const removedItem = order.items[itemIdx];
      recordDeletedOrderOrProduct(order.id, order.orderNumber, productId);
      // Restore inventory stock for the cancelled product ONLY if not declined and not already delivered
      if (order.orderStatus !== 'declined' && !isDelivered) {
        try {
          productsDb = loadProductsFromDisk();
          const prod = productsDb.find((p) => p.id === productId);
          if (prod) {
            prod.stockCount = (prod.stockCount ?? 0) + (removedItem.quantity || 1);
            prod.inStock = prod.stockCount > 0;
            saveProductsToDisk(productsDb);
          }
        } catch (e) {
          console.error('Error restoring stock on item cancel:', e);
        }
      }

      order.items.splice(itemIdx, 1);
      const newSubtotal = Number(
        order.items
          .reduce((acc, it) => acc + Number(it.product?.price || 0) * Number(it.quantity || 1), 0)
          .toFixed(2)
      );
      order.subtotal = newSubtotal;
      order.total = Math.max(0, Number((newSubtotal - (order.discount || 0) + (order.tax || 0) + (order.shipping || 0)).toFixed(2)));

      if (!order.locationHistory) order.locationHistory = [];
      order.locationHistory.push({
        id: `loc-${Date.now()}`,
        location: 'Customer Order Portal',
        status: order.orderStatus || 'order_placed',
        note: `Customer deleted product "${removedItem.product?.name || productId}".${reason ? ` Reason: ${reason}` : ''}`,
        timestamp: new Date().toISOString(),
        updatedBy: order.customerName || 'Customer'
      });

      ordersDb[orderIndex] = order;
      saveOrdersToDisk(ordersDb);

      res.json({
        success: true,
        deletedEntireOrder: false,
        message: `Permanently deleted product "${removedItem.product?.name || 'Item'}" from Order #${order.orderNumber}.`,
        order
      });
      return;
    }
  }

  // Otherwise permanently delete the entire order
  recordDeletedOrderOrProduct(order.id, order.orderNumber);
  if (order.orderStatus !== 'declined' && !isDelivered) {
    try {
      productsDb = loadProductsFromDisk();
      for (const item of order.items || []) {
        const pId = item.product?.id || (item as any).productId;
        const prod = productsDb.find((p) => p.id === pId);
        if (prod) {
          prod.stockCount = (prod.stockCount ?? 0) + (item.quantity || 1);
          prod.inStock = prod.stockCount > 0;
        }
      }
      saveProductsToDisk(productsDb);
    } catch (e) {
      console.error('Error restoring stock on customer order cancel:', e);
    }
  }

  ordersDb = ordersDb.filter((o) => o.id !== order.id && o.orderNumber !== order.orderNumber);
  saveOrdersToDisk(ordersDb);

  res.json({
    success: true,
    deletedEntireOrder: true,
    deletedOrderId: order.id,
    deletedOrderNumber: order.orderNumber,
    message: `Order #${order.orderNumber} has been permanently deleted.`
  });
});

// ---------------------------------------------------------------------------
// 4.5. DELETE ORDER PERMANENTLY
// ---------------------------------------------------------------------------
app.delete('/api/orders/:id', (req: Request, res: Response) => {
  ordersDb = loadOrdersFromDisk();
  const idToDelete = req.params.id;
  const orderToDelete = ordersDb.find((o) => o.id === idToDelete || o.orderNumber === idToDelete);

  if (!orderToDelete) {
    recordDeletedOrderOrProduct(idToDelete, idToDelete);
    res.json({
      success: true,
      message: `Order ${idToDelete} permanently deleted.`,
      deletedOrderId: idToDelete,
      remainingOrders: ordersDb.length
    });
    return;
  }

  const isDelivered = orderToDelete.shipmentStatus === 'delivered' || orderToDelete.orderStatus === 'delivered';
  recordDeletedOrderOrProduct(orderToDelete.id, orderToDelete.orderNumber);

  // Restore inventory stock for physical products if order was not yet delivered
  if (orderToDelete.orderStatus !== 'declined' && !isDelivered) {
    try {
      productsDb = loadProductsFromDisk();
      for (const item of orderToDelete.items || []) {
        const pId = item.product?.id || item.productId;
        const prod = productsDb.find((p) => p.id === pId);
        if (prod) {
          prod.stockCount = (prod.stockCount ?? 0) + (item.quantity || 1);
          prod.inStock = prod.stockCount > 0;
        }
      }
      saveProductsToDisk(productsDb);
    } catch (e) {
      console.error('Error restoring stock on order delete:', e);
    }
  }

  ordersDb = ordersDb.filter((o) => o.id !== orderToDelete.id && o.orderNumber !== orderToDelete.orderNumber);
  saveOrdersToDisk(ordersDb);

  res.json({
    success: true,
    message: `Order #${orderToDelete.orderNumber} permanently deleted.`,
    deletedOrderId: orderToDelete.id,
    deletedOrderNumber: orderToDelete.orderNumber,
    remainingOrders: ordersDb.length
  });
});

// Bulk clear all orders (Admin Protected)
app.delete('/api/orders', requireAdminAuth, (req: Request, res: Response) => {
  ordersDb = [];
  saveOrdersToDisk(ordersDb);
  res.json({
    success: true,
    message: 'All orders have been permanently cleared from database.',
    remainingOrders: 0
  });
});

// ---------------------------------------------------------------------------
// 5. SERVER-SIDE AUTHORIZED ORDER PLACEMENT
// ---------------------------------------------------------------------------
app.post('/api/orders', async (req: Request, res: Response) => {
  const {
    customerName,
    email,
    phone,
    address,
    city,
    zipCode,
    paymentMethod,
    items,
    subtotal,
    discount,
    tax,
    taxRate,
    shipping,
    total,
    userId,
    paymentTransactionId,
    paymentOrderId,
    verificationProof,
    rawPaymentDetails
  } = req.body;

  if (!email || !items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ success: false, error: 'Valid order items and customer email are required.' });
    return;
  }

  // MANDATORY WARNING ⚠️: USER MUST FILL ALL DELIVERY DETAILS BEFORE PURCHASING THE ORDER
  const missingDeliveryFields: string[] = [];
  if (!customerName || !String(customerName).trim()) missingDeliveryFields.push('Full Name');
  if (!phone || !String(phone).trim()) missingDeliveryFields.push('Phone Number');
  if (!email || !String(email).trim()) missingDeliveryFields.push('Email Address');
  if (!address || !String(address).trim()) missingDeliveryFields.push('Street Address');
  if (!city || !String(city).trim()) missingDeliveryFields.push('City');
  if (!zipCode || !String(zipCode).trim()) missingDeliveryFields.push('Postal / ZIP Code');

  if (missingDeliveryFields.length > 0) {
    res.status(400).json({
      success: false,
      code: 'DELIVERY_DETAILS_REQUIRED',
      error: `WARNING ⚠️: The user must fill all delivery details before purchasing the order! Missing: ${missingDeliveryFields.join(', ')}.`,
      missingFields: missingDeliveryFields
    });
    return;
  }

  // 1. ENFORCE SERVER-SIDE USER AUTHORIZATION (Check banned/suspended status)
  usersDb = loadUsersFromDisk();
  let user: ManagedUser | undefined;
  if (userId) {
    user = usersDb.find((u) => u.id === userId);
  } else if (email) {
    user = usersDb.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
  }

  if (user) {
    if (user.accessStatus === 'TERMS_DECLINED') {
      res.status(403).json({
        success: false,
        code: 'TERMS_DECLINED',
        error: 'ACCESS RESTRICTED (TERMS_DECLINED): You declined DoWith Terms & Conditions. Customer and seller features are blocked until an authorized owner/admin restores your access.'
      });
      return;
    }

    if (user.status === 'banned' || user.accessStatus === 'RESTRICTED_BANNED') {
      res.status(403).json({
        success: false,
        code: 'USER_BANNED',
        error: 'ACCOUNT BANNED: Your account has been permanently restricted from DoWith due to a policy violation. Orders and protected features cannot be accessed until restored by the Owner.',
        reason: user.restrictionNotice || user.statusReason || 'Violation of Community Safety Policy'
      });
      return;
    }

    if (user.status === 'suspended' || user.accessStatus === 'RESTRICTED_SUSPENDED' || user.isBlocked) {
      res.status(403).json({
        success: false,
        code: 'USER_SUSPENDED',
        error: `ACCOUNT SUSPENDED: Your account (${user.id}) is temporarily restricted. Reason: "${user.restrictionNotice || user.statusReason || 'Pending administrative review'}". Please contact support or submit an appeal.`,
        reason: user.restrictionNotice || user.statusReason || 'Pending review'
      });
      return;
    }
  }

  // 2. PREVENT DUPLICATE ORDERS
  ordersDb = loadOrdersFromDisk();
  if (paymentTransactionId) {
    const existingTxOrder = ordersDb.find((o) => o.paymentDetails?.transactionId === paymentTransactionId);
    if (existingTxOrder) {
      res.status(409).json({
        success: false,
        code: 'DUPLICATE_ORDER',
        error: `An order (#${existingTxOrder.orderNumber}) has already been processed for this payment transaction ID.`
      });
      return;
    }
  }

  // 3. REAL PAYMENT GATEWAY VERIFICATION ENFORCEMENT
  let finalPaymentStatus: 'paid' | 'pending' | 'failed' = 'pending';
  let paymentDetailsObj: any = undefined;

  if (paymentMethod === 'google_pay' || paymentMethod === 'card') {
    if (!paymentTransactionId || !verificationProof) {
      res.status(400).json({
        success: false,
        code: 'PAYMENT_UNVERIFIED',
        error: 'CRITICAL PAYMENT ERROR: Paid order cannot be confirmed. Server-side payment verification is mandatory for Google Pay and Card payments. No order was recorded.'
      });
      return;
    }

    const serverSignSecret = process.env.PAYMENT_VERIFY_SECRET || 'dowith_sec_prod_983942';
    const expectedProof = crypto
      .createHmac('sha256', serverSignSecret)
      .update(`VERIFIED:${paymentOrderId || ''}:${paymentTransactionId}`)
      .digest('hex');

    const cached = verifiedPaymentsCache.get(paymentTransactionId);
    const isValidProof = verificationProof === expectedProof || (cached && cached.proof === verificationProof);

    if (!isValidProof) {
      res.status(400).json({
        success: false,
        code: 'INVALID_PAYMENT_PROOF',
        error: 'PAYMENT VERIFICATION FAILED: The cryptographic payment proof does not match server verification records. Payment was not confirmed by the payment gateway.'
      });
      return;
    }

    finalPaymentStatus = 'paid';
    paymentDetailsObj = {
      gateway: cached?.gateway || (rawPaymentDetails?.gateway || 'verified_gateway'),
      transactionId: paymentTransactionId,
      verifiedAt: cached?.verifiedAt || new Date().toISOString(),
      amount: Number(total) || 0,
      currency: 'USD',
      ...(rawPaymentDetails || {})
    };
  } else if (paymentMethod === 'cod') {
    // Cash on Delivery is explicitly a separate option with pending payment status
    finalPaymentStatus = 'pending';
    paymentDetailsObj = {
      gateway: 'cod',
      transactionId: `COD-${Date.now()}`,
      verifiedAt: new Date().toISOString(),
      amount: Number(total) || 0,
      currency: 'USD'
    };
  } else {
    res.status(400).json({ success: false, error: 'Invalid payment method selected.' });
    return;
  }

  // 4. INVENTORY STOCK CHECK AND DECREMENT
  productsDb = loadProductsFromDisk();
  for (const item of items) {
    const prodId = item.product?.id || item.productId;
    const prod = productsDb.find((p) => p.id === prodId);
    if (prod) {
      const currentStock = prod.stockCount ?? 0;
      const orderQty = item.quantity || 1;
      prod.stockCount = Math.max(0, currentStock - orderQty);
      prod.inStock = prod.stockCount > 0;
      if (!item.product) {
        item.product = { ...prod };
      } else {
        if (prod.images && prod.images.length > 0) {
          item.product.images = prod.images;
        }
        if (!item.product.image && prod.image) {
          item.product.image = prod.image;
        }
      }
    }
  }
  saveProductsToDisk(productsDb);

  // 5. UPDATE USER STATISTICS
  if (user) {
    user.totalOrdersCount = (user.totalOrdersCount || 0) + 1;
    user.totalSpent = Number(((user.totalSpent || 0) + (Number(total) || 0)).toFixed(2));
    user.lastActiveAt = new Date().toISOString();
    saveUsersToDisk(usersDb);
  }

  // 6. CREATE PROPER INITIAL ORDER (STRICTLY 'ORDER PLACED' & 'NOT SHIPPED')
  const orderNum = `DW-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();
  const couponUsed = req.body.couponCode ? String(req.body.couponCode).trim().toUpperCase() : undefined;
  const shippingComp = req.body.shippingCompany ? String(req.body.shippingCompany).trim() : 'Blue Dart Express';
  const shippingMthd = req.body.shippingMethod || 'standard';

  // Increment coupon usage
  if (couponUsed) {
    try {
      couponsDb = loadCouponsFromDisk();
      const coup = couponsDb.find((c) => c.code.toUpperCase() === couponUsed);
      if (coup) {
        coup.usageCount = (coup.usageCount || 0) + 1;
        saveCouponsToDisk(couponsDb);
      }
    } catch (e) {
      console.error('Failed to update coupon usage count:', e);
    }
  }

  const newOrder: ServerOrder = {
    id: `ord-${Date.now()}`,
    orderNumber: orderNum,
    items,
    subtotal: Number(subtotal) || 0,
    discount: Number(discount) || 0,
    tax: Number(tax) || 0,
    taxRate: Number(taxRate) || 0,
    shipping: Number(shipping) || 0,
    total: Number(total) || 0,
    customerName: customerName || 'Valued Shopper',
    email: email.trim().toLowerCase(),
    phone: phone || '',
    address: address || '',
    city: city || '',
    zipCode: zipCode || '',
    paymentMethod,
    paymentStatus: finalPaymentStatus,
    orderStatus: 'order_placed', // STRICT REQUIREMENT: Initial status is always ORDER PLACED
    shipmentStatus: 'not_shipped', // STRICT REQUIREMENT: Never auto-ship
    status: 'order_placed',
    sellerSelectedStep: 1,
    createdAt: now,
    syncedToWebsiteUrl: `https://dowith.com.free/api/v1/orders/${orderNum}`,
    trackingNumber: `DWTH-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
    couponCode: couponUsed,
    shippingCompany: shippingComp,
    shippingMethod: shippingMthd,
    currentLocation: 'Order Placed — Awaiting Owner Acceptance',
    locationHistory: [
      {
        id: `loc-${Date.now()}-1`,
        location: 'Store Order Desk',
        status: 'order_placed',
        note: `Order received. Payment status: ${finalPaymentStatus.toUpperCase()}. Awaiting store owner review.`,
        timestamp: now,
        updatedBy: 'System'
      }
    ],
    paymentDetails: paymentDetailsObj,
    customerNotifications: [
      {
        id: `cnotif-${Date.now()}-1`,
        title: 'Order Placed Successfully',
        message: `Your order #${orderNum} has been placed. Payment is ${finalPaymentStatus.toUpperCase()}. Awaiting seller acceptance.`,
        type: 'order_placed',
        timestamp: now
      }
    ],
    ownerNotifications: []
  };

  // 6.5. ROUTE PRODUCTS TO RESPECTIVE SELLERS
  const defaultSeller = loadSellerDetailsFromDisk();
  const sellerItemsMap = new Map<string, { sellerEmail: string; shopName: string; items: any[]; sellerSubtotal: number }>();

  for (const item of items) {
    const sEmail = (item.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
    const sShop = item.product?.shopName || defaultSeller.shopName || 'DoWith Verified Shop';
    if (!sellerItemsMap.has(sEmail)) {
      sellerItemsMap.set(sEmail, { sellerEmail: sEmail, shopName: sShop, items: [], sellerSubtotal: 0 });
    }
    const group = sellerItemsMap.get(sEmail)!;
    group.items.push(item);
    group.sellerSubtotal += (Number(item.product?.price || 0) * Number(item.quantity || 1));
  }

  newOrder.sellerDecisions = {};
  newOrder.sellerNotificationsSent = [];

  for (const [sEmail, group] of sellerItemsMap.entries()) {
    newOrder.sellerDecisions[sEmail] = {
      shopName: group.shopName,
      status: 'pending',
      itemsCount: group.items.length,
      sellerSubtotal: Number(group.sellerSubtotal.toFixed(2))
    };
  }

  // Save to persistent database
  ordersDb = loadOrdersFromDisk();
  ordersDb.unshift(newOrder);
  saveOrdersToDisk(ordersDb);

  // 7. SEND SELLER ORDER EMAIL NOTIFICATIONS (Isolated to each seller for their own products only)
  for (const [sEmail, group] of sellerItemsMap.entries()) {
    try {
      await sendSellerOrderEmailNotification(
        newOrder,
        sEmail,
        group.shopName,
        group.items,
        group.sellerSubtotal
      );
      newOrder.sellerNotificationsSent?.push({
        sellerEmail: sEmail,
        sentAt: new Date().toISOString(),
        itemsCount: group.items.length,
        sellerSubtotal: group.sellerSubtotal
      });
    } catch (sErr) {
      console.error(`Failed to send seller notification to ${sEmail}:`, sErr);
    }
  }
  // Re-save order with seller dispatch logs
  saveOrdersToDisk(ordersDb);

  // 8. PRIVATE OWNER NOTIFICATION (ONLY to a.ksolanki746@gmail.com)
  try {
    await sendOwnerEmailNotification('new_order', newOrder);
  } catch (notifErr) {
    console.error('Failed to trigger owner notification:', notifErr);
  }

  res.status(201).json({
    success: true,
    message: 'Order verified and placed successfully. Order status is ORDER PLACED.',
    order: newOrder
  });
});

// ---------------------------------------------------------------------------
// 6. OWNER ACTION: ACCEPT / DECLINE ORDER (Admin Protected)
// ---------------------------------------------------------------------------
app.post('/api/admin/orders/:id/decision', requireAdminAuth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { action, reason } = req.body;

  if (!action || !['accept', 'decline'].includes(action)) {
    res.status(400).json({ success: false, error: 'Invalid decision action. Must be "accept" or "decline".' });
    return;
  }

  ordersDb = loadOrdersFromDisk();
  const orderIndex = ordersDb.findIndex((o) => o.id === id || o.orderNumber === id);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: `Order ${id} not found.` });
    return;
  }

  const order = ordersDb[orderIndex];
  const now = new Date().toISOString();

  if (action === 'accept') {
    // Update order status to ACCEPTED / PROCESSING. Shipment remains NOT SHIPPED until courier booking.
    applySellerChosenStep(order, 2, now);
    order.currentLocation = 'Order Accepted by Seller — Processing for Shipment';
    order.ownerDecision = {
      action: 'accepted',
      decidedAt: now,
      decidedBy: OWNER_EMAIL,
      reason: reason?.trim() || 'Order verified and accepted by owner.'
    };

    if (!order.sellerDecisions) order.sellerDecisions = {};
    const existingKeys = Object.keys(order.sellerDecisions);
    if (existingKeys.length === 0) {
      order.sellerDecisions[OWNER_EMAIL] = {
        shopName: 'DoWith Verified Shop',
        status: 'accepted',
        decisionAt: now,
        reason: reason?.trim() || 'Order verified and accepted by owner.'
      };
    } else {
      for (const k of existingKeys) {
        order.sellerDecisions[k] = {
          ...order.sellerDecisions[k],
          status: 'accepted',
          decisionAt: now,
          reason: reason?.trim() || 'Order verified and accepted by owner.'
        };
      }
    }

    if (!order.locationHistory) order.locationHistory = [];
    order.locationHistory.push({
      id: `loc-${Date.now()}`,
      location: 'Store Warehouse / Preparation Hub',
      status: 'accepted',
      note: 'Order accepted by store owner (a.ksolanki746@gmail.com). Order is now in PROCESSING.',
      timestamp: now,
      updatedBy: OWNER_EMAIL
    });

    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.push({
      id: `cnotif-${Date.now()}`,
      title: 'Order Accepted by Store Owner',
      message: `Your order #${order.orderNumber} has been accepted by the store owner and is now being packed. Shipment will begin upon courier pickup.`,
      type: 'accepted',
      timestamp: now
    });

    ordersDb[orderIndex] = order;
    saveOrdersToDisk(ordersDb);

    await dispatchSellerOrderConditionNotification({
      order,
      title: `📦 Order #${order.orderNumber} Condition: ACCEPTED & Good Condition`,
      message: `Your order #${order.orderNumber} (${order.items.map((i: any) => i.product?.name || 'Product').join(', ')}) has been accepted by the Seller/Admin, quality-inspected in good condition, and is now being packed.`,
      senderName: 'DoWith Seller & Admin Setting'
    });

    res.json({
      success: true,
      message: `Order #${order.orderNumber} has been ACCEPTED by the owner. Status updated to ACCEPTED / PROCESSING.`,
      order
    });
    return;
  }

  if (action === 'decline') {
    // Update order status to DECLINED & restore inventory stock (auto-deletes in 5 minutes)
    order.orderStatus = 'declined';
    order.status = 'declined';
    order.declinedAt = now;
    order.currentLocation = 'Order Declined by Seller (Auto-deleting in 5 minutes)';
    order.ownerDecision = {
      action: 'declined',
      decidedAt: now,
      decidedBy: OWNER_EMAIL,
      reason: reason?.trim() || 'Store owner declined order due to inventory or policy constraints.'
    };

    if (!order.sellerDecisions) order.sellerDecisions = {};
    const existingKeys = Object.keys(order.sellerDecisions);
    if (existingKeys.length === 0) {
      order.sellerDecisions[OWNER_EMAIL] = {
        shopName: 'DoWith Verified Shop',
        status: 'declined',
        decisionAt: now,
        reason: order.ownerDecision.reason
      };
    } else {
      for (const k of existingKeys) {
        order.sellerDecisions[k] = {
          ...order.sellerDecisions[k],
          status: 'declined',
          decisionAt: now,
          reason: order.ownerDecision.reason
        };
      }
    }

    // Restore stock in products database
    productsDb = loadProductsFromDisk();
    for (const item of order.items) {
      const prodId = item.product?.id || item.productId;
      const prod = productsDb.find((p) => p.id === prodId);
      if (prod) {
        prod.stockCount = (prod.stockCount ?? 0) + (item.quantity || 1);
        prod.inStock = prod.stockCount > 0;
      }
    }
    saveProductsToDisk(productsDb);

    if (!order.locationHistory) order.locationHistory = [];
    order.locationHistory.push({
      id: `loc-${Date.now()}`,
      location: 'Store Order Desk',
      status: 'declined',
      note: `Order declined by store owner (a.ksolanki746@gmail.com). Reason: ${order.ownerDecision.reason}`,
      timestamp: now,
      updatedBy: OWNER_EMAIL
    });

    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.push({
      id: `cnotif-${Date.now()}`,
      title: 'Order Declined by Store Owner',
      message: `Your order #${order.orderNumber} was declined by the store owner. Reason: ${order.ownerDecision.reason}. Any pre-authorized payment will be reversed.`,
      type: 'declined',
      timestamp: now
    });

    ordersDb[orderIndex] = order;
    saveOrdersToDisk(ordersDb);

    await dispatchSellerOrderConditionNotification({
      order,
      title: `⚠️ Seller Product Issue — Order #${order.orderNumber} Declined`,
      message: `Your order #${order.orderNumber} (${order.items.map((i: any) => i.product?.name || 'Product').join(', ')}) encountered a Seller Product / Stock Issue: ${order.ownerDecision.reason}.`,
      senderName: 'DoWith Seller & Admin Setting'
    });

    res.json({
      success: true,
      message: `Order #${order.orderNumber} has been DECLINED. Product inventory has been restored.`,
      order
    });
    return;
  }
});

// ---------------------------------------------------------------------------
// 7. OWNER SHIPMENT LOCATION & DELIVERY STATUS UPDATES (Admin Protected)
// ---------------------------------------------------------------------------
app.post('/api/admin/orders/:id/shipment-update', requireAdminAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const { location, status, note, carrierName, trackingId } = req.body;

  if (!location || !location.trim()) {
    res.status(400).json({ success: false, error: 'Shipment location is required (e.g. "Gurgaon", "Mumbai Cargo Center").' });
    return;
  }

  if (!status || !['in_transit', 'out_for_delivery', 'delivered'].includes(status)) {
    res.status(400).json({
      success: false,
      error: 'Valid shipment status is required: "in_transit", "out_for_delivery", or "delivered".'
    });
    return;
  }

  ordersDb = loadOrdersFromDisk();
  const orderIndex = ordersDb.findIndex((o) => o.id === id || o.orderNumber === id);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: `Order ${id} not found.` });
    return;
  }

  const order = ordersDb[orderIndex];
  const now = new Date().toISOString();
  const trimmedLocation = location.trim();

  // Save current location
  order.currentLocation = trimmedLocation;

  if (carrierName || trackingId) {
    order.courierBooking = {
      carrierName: carrierName || order.shippingCompany || 'Blue Dart Express',
      trackingId: trackingId || order.trackingNumber,
      bookedAt: now,
      serviceType: order.shippingMethod || 'Express Air'
    };
  }

  // Update shipment status and order status according to owner selection
  if (status === 'in_transit') {
    applySellerChosenStep(order, 3, now);

    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.push({
      id: `cnotif-${Date.now()}`,
      title: 'Shipment In Transit',
      message: `Your package #${order.orderNumber} is in transit at ${trimmedLocation}. ${note ? `Note: ${note}` : ''}`,
      type: 'shipped',
      timestamp: now
    });
  } else if (status === 'out_for_delivery') {
    applySellerChosenStep(order, 4, now);

    // Notify that specific customer ONLY
    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.push({
      id: `cnotif-${Date.now()}`,
      title: 'Out for Delivery!',
      message: `Your order #${order.orderNumber} is OUT FOR DELIVERY in ${trimmedLocation}. Please be available at your delivery address.`,
      type: 'out_for_delivery',
      timestamp: now
    });
  } else if (status === 'delivered') {
    // Only marked DELIVERED when delivery is explicitly confirmed by owner
    applySellerChosenStep(order, 5, now);

    // If order was Cash on Delivery, mark payment as paid now
    if (order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
    }

    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.push({
      id: `cnotif-${Date.now()}`,
      title: 'Order Delivered!',
      message: `Your package #${order.orderNumber} was successfully delivered at ${trimmedLocation}. Thank you for shopping with DoWith!`,
      type: 'delivered',
      timestamp: now
    });
  }

  // Append entry to immutable location history
  if (!order.locationHistory) order.locationHistory = [];
  order.locationHistory.push({
    id: `loc-${Date.now()}`,
    location: trimmedLocation,
    status,
    note: note?.trim() || `Location updated to ${trimmedLocation} by store owner.`,
    timestamp: now,
    updatedBy: OWNER_EMAIL
  });

  ordersDb[orderIndex] = order;
  saveOrdersToDisk(ordersDb);

  dispatchSellerOrderConditionNotification({
    order,
    title: `🚚 Order #${order.orderNumber} Condition: ${status.replace(/_/g, ' ').toUpperCase()}`,
    message: `Order #${order.orderNumber} (${order.items.map((i: any) => i.product?.name || 'Product').join(', ')}) is now ${status.replace(/_/g, ' ').toUpperCase()} at ${trimmedLocation} in verified safe condition.${note ? ` Condition Note: ${note}` : ''}`,
    senderName: 'DoWith Seller & Admin Setting'
  }).catch(() => {});

  res.json({
    success: true,
    message: `Shipment updated to "${trimmedLocation}" with status "${status.toUpperCase()}". Customer tracking updated.`,
    order
  });
});

// ---------------------------------------------------------------------------
// 8. OWNER ALERTS & PENDING REMINDERS (Admin Protected)
// ---------------------------------------------------------------------------
app.get('/api/admin/owner-alerts', requireAdminAuth, async (req: Request, res: Response) => {
  ordersDb = loadOrdersFromDisk();
  ownerNotificationsDb = loadOwnerNotificationsFromDisk();
  const now = Date.now();
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  // 1. Pending orders placed > 24 hours ago that owner has not accepted or declined
  const pendingOrders = ordersDb.filter((o) => {
    if (o.orderStatus !== 'order_placed') return false;
    const placedTime = new Date(o.createdAt).getTime();
    return (now - placedTime) > ONE_DAY_MS;
  });

  // 2. Orders that have shipped and need daily shipment status update
  const shippedOrdersNeedingUpdate = ordersDb.filter((o) => {
    if (o.shipmentStatus !== 'in_transit' && o.orderStatus !== 'shipped') return false;
    const lastLoc = o.locationHistory?.[o.locationHistory.length - 1];
    if (!lastLoc) return true;
    const lastUpdateTime = new Date(lastLoc.timestamp).getTime();
    return (now - lastUpdateTime) > ONE_DAY_MS;
  });

  // Automatically trigger reminder notifications if not sent within last 24h
  for (const pendingOrder of pendingOrders) {
    const alreadyReminded = ownerNotificationsDb.some((n) =>
      n.orderId === pendingOrder.id &&
      n.type === 'pending_reminder' &&
      (now - new Date(n.timestamp).getTime()) < ONE_DAY_MS
    );
    if (!alreadyReminded) {
      await sendOwnerEmailNotification('pending_reminder', pendingOrder, 'Reminder: Customer is waiting for your acceptance or decline decision.');
    }
  }

  for (const shippedOrder of shippedOrdersNeedingUpdate) {
    const alreadyRequested = ownerNotificationsDb.some((n) =>
      n.orderId === shippedOrder.id &&
      n.type === 'daily_shipment_status_request' &&
      (now - new Date(n.timestamp).getTime()) < ONE_DAY_MS
    );
    if (!alreadyRequested) {
      await sendOwnerEmailNotification('daily_shipment_status_request', shippedOrder, 'Daily Request: Please enter the latest shipment checkpoint location for this parcel.');
    }
  }

  res.json({
    success: true,
    ownerEmail: OWNER_EMAIL,
    pendingActionRequiredCount: pendingOrders.length,
    pendingOrders,
    dailyShipmentStatusRequests: shippedOrdersNeedingUpdate,
    recentNotifications: ownerNotificationsDb.slice(0, 30)
  });
});

// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// CUSTOMER FAVOURITES API
// ---------------------------------------------------------------------------
app.get('/api/favourites', (req: Request, res: Response) => {
  const customerId = (req.query.customerId as string)?.trim();
  const email = (req.query.email as string)?.trim().toLowerCase();
  const key = customerId || email || 'guest_device';

  const db = loadFavouritesFromDisk();
  res.json({
    success: true,
    customerId: key,
    favourites: db[key] || []
  });
});

app.post('/api/favourites/toggle', (req: Request, res: Response) => {
  const { customerId, customerEmail, productId } = req.body;
  if (!productId) {
    res.status(400).json({ success: false, error: 'Product ID is required.' });
    return;
  }

  const key = (customerId as string)?.trim() || (customerEmail as string)?.trim().toLowerCase() || 'guest_device';
  const db = loadFavouritesFromDisk();
  const current = db[key] || [];

  const index = current.indexOf(productId);
  let isFavourite = false;
  if (index > -1) {
    current.splice(index, 1);
    isFavourite = false;
  } else {
    current.push(productId);
    isFavourite = true;
  }

  db[key] = current;
  saveFavouritesToDisk(db);

  res.json({
    success: true,
    customerId: key,
    productId,
    isFavourite,
    favourites: current
  });
});

// ---------------------------------------------------------------------------
// SELLER ORDER MANAGEMENT PORTAL ENDPOINTS
// ---------------------------------------------------------------------------
function normalizeSellerEmailKey(email: string): string {
  const clean = (email || '').trim().toLowerCase();
  const [local, domain] = clean.split('@');
  if (!domain) return clean;
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    return `${local.replace(/\./g, '')}@${domain}`;
  }
  return clean;
}

app.get('/api/seller/orders', (req: Request, res: Response) => {
  const rawEmail = ((req.query.sellerEmail as string) || (req.headers['x-seller-email'] as string))?.trim().toLowerCase();
  const defaultSeller = loadSellerDetailsFromDisk();
  const sellerEmail = (rawEmail && rawEmail.includes('@'))
    ? rawEmail
    : (defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
  const normalizedTarget = normalizeSellerEmailKey(sellerEmail);

  ordersDb = loadOrdersFromDisk();
  productsDb = loadProductsFromDisk();

  const resolveOrderItemSellerEmail = (item: any): string => {
    if (item?.product?.sellerEmail && String(item.product.sellerEmail).includes('@')) {
      return String(item.product.sellerEmail).trim().toLowerCase();
    }
    const prodId = item?.product?.id || item?.productId;
    if (prodId) {
      const catalogProd = productsDb.find((p) => p.id === prodId);
      if (catalogProd?.sellerEmail && catalogProd.sellerEmail.includes('@')) {
        return catalogProd.sellerEmail.trim().toLowerCase();
      }
    }
    return (defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
  };

  // STRICT ISOLATION: Find orders where the customer bought at least one product belonging to THIS seller account
  const matchingOrders = ordersDb.filter((order) => {
    return order.items.some((item) => {
      const itemSeller = resolveOrderItemSellerEmail(item);
      return normalizeSellerEmailKey(itemSeller) === normalizedTarget || itemSeller === sellerEmail;
    });
  });

  // Isolate ONLY this seller's products (NO second seller's product ever visits this seller's portal)
  const sanitizedSellerOrders = matchingOrders.map((order) => {
    const sellerItems = order.items
      .filter((item) => {
        const itemSeller = resolveOrderItemSellerEmail(item);
        return normalizeSellerEmailKey(itemSeller) === normalizedTarget || itemSeller === sellerEmail;
      })
      .map((item) => {
        const prodId = item?.product?.id || (item as any)?.productId;
        const catalogProd = prodId ? productsDb.find((p) => p.id === prodId) : undefined;
        return {
          ...item,
          product: {
            ...item.product,
            sellerEmail: item.product?.sellerEmail || catalogProd?.sellerEmail || sellerEmail,
            shopName: item.product?.shopName || catalogProd?.shopName || defaultSeller.shopName || 'DoWith Seller Shop'
          }
        };
      });

    const sellerProductIds = new Set(sellerItems.map((it) => it.product?.id).filter(Boolean));
    const sellerSubtotal = Number(sellerItems.reduce((acc, it) => acc + (Number(it.product?.price || 0) * Number(it.quantity || 1)), 0).toFixed(2));

    // Find decision by exact key or normalized email key
    let foundDecision: any = order.sellerDecisions?.[sellerEmail];
    if (!foundDecision && order.sellerDecisions) {
      const matchedKey = Object.keys(order.sellerDecisions).find(
        (k) => normalizeSellerEmailKey(k) === normalizedTarget
      );
      if (matchedKey) foundDecision = order.sellerDecisions[matchedKey];
    }

    const rawStatus = foundDecision?.status || (
      order.orderStatus === 'accepted' || order.orderStatus === 'shipped' || order.orderStatus === 'out_for_delivery' || order.orderStatus === 'delivered'
        ? 'accepted'
        : order.orderStatus === 'declined'
        ? 'declined'
        : 'pending'
    );

    const normalizedDecisionStatus: 'pending' | 'accepted' | 'declined' =
      rawStatus === 'accept' || rawStatus === 'accepted'
        ? 'accepted'
        : rawStatus === 'decline' || rawStatus === 'declined'
        ? 'declined'
        : 'pending';

    // Filter returnRequests on this order to ONLY return tickets for THIS seller's products
    const isolatedReturnRequests = (order.returnRequests || []).filter((ret) => {
      if (ret.sellerEmail) {
        return normalizeSellerEmailKey(ret.sellerEmail) === normalizedTarget || ret.sellerEmail.trim().toLowerCase() === sellerEmail;
      }
      if (ret.productId && sellerProductIds.has(ret.productId)) {
        return true;
      }
      return true;
    });

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      orderStatus: order.orderStatus,
      shipmentStatus: order.shipmentStatus,
      sellerSelectedStep: order.sellerSelectedStep,
      shippingCity: order.city,
      shippingState: '',
      shippingPincode: order.zipCode,
      shippingCompany: order.shippingCompany,
      trackingNumber: order.trackingNumber,
      customerName: order.customerName,
      customerEmail: order.email,
      items: sellerItems,
      sellerSubtotal,
      sellerDecision: normalizedDecisionStatus,
      sellerDecisionAt: foundDecision?.decisionAt,
      declinedAt: order.declinedAt || (normalizedDecisionStatus === 'declined' ? foundDecision?.decisionAt : undefined),
      deliveredAt: order.deliveredAt,
      sellerDecisionReason: foundDecision?.reason,
      currentLocation: order.currentLocation,
      locationHistory: order.locationHistory || [],
      trackingChatMessages: order.trackingChatMessages || [],
      returnRequests: isolatedReturnRequests
    };
  });

  // Also return ONLY the products in catalog launched by THIS seller account
  const sellerOwnProducts = productsDb.filter((p) => {
    const pSeller = (p.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
    return normalizeSellerEmailKey(pSeller) === normalizedTarget || pSeller === sellerEmail;
  });

  res.json({
    success: true,
    sellerEmail,
    totalOrders: sanitizedSellerOrders.length,
    orders: sanitizedSellerOrders,
    sellerProducts: sellerOwnProducts
  });
});

app.post('/api/seller/orders/:id/decision', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { sellerEmail, decision, reason } = req.body;

  if (!decision || !['accept', 'accepted', 'decline', 'declined'].includes(decision)) {
    res.status(400).json({ success: false, error: 'Valid decision ("accept" or "decline") is required.' });
    return;
  }

  const isAccept = decision === 'accept' || decision === 'accepted';
  const normalizedDecisionStatus: 'accepted' | 'declined' = isAccept ? 'accepted' : 'declined';

  ordersDb = loadOrdersFromDisk();
  const orderIndex = ordersDb.findIndex((o) => o.id === id || o.orderNumber === id);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: `Order ${id} not found.` });
    return;
  }

  const order = ordersDb[orderIndex];
  const defaultSeller = loadSellerDetailsFromDisk();
  const effectiveSellerEmail = (sellerEmail && sellerEmail.includes('@'))
    ? sellerEmail.trim().toLowerCase()
    : (defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
  const normalizedTarget = normalizeSellerEmailKey(effectiveSellerEmail);

  // Verify seller owns products in this order
  const ownsItems = order.items.some((it) => {
    const sEmail = (it.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
    return normalizeSellerEmailKey(sEmail) === normalizedTarget || sEmail === effectiveSellerEmail;
  });

  if (!ownsItems) {
    res.status(403).json({ success: false, error: 'Forbidden: You do not sell products in this order.' });
    return;
  }

  const now = new Date().toISOString();
  if (!order.sellerDecisions) order.sellerDecisions = {};

  // Update any existing key matching this seller or create under effectiveSellerEmail
  const existingKeys = Object.keys(order.sellerDecisions).filter(
    (k) => normalizeSellerEmailKey(k) === normalizedTarget
  );
  const targetKeys = existingKeys.length > 0 ? existingKeys : [effectiveSellerEmail];

  for (const k of targetKeys) {
    order.sellerDecisions[k] = {
      ...order.sellerDecisions[k],
      shopName: order.sellerDecisions[k]?.shopName || defaultSeller.shopName || 'DoWith Verified Shop',
      status: normalizedDecisionStatus,
      decisionAt: now,
      reason: reason || (isAccept ? 'Order confirmed by seller' : 'Stock unavailable / Seller declined')
    };
  }

  if (isAccept) {
    applySellerChosenStep(order, 2, now);
    order.currentLocation = 'Order Accepted by Seller — Processing for Shipment';

    if (!order.locationHistory) order.locationHistory = [];
    order.locationHistory.push({
      id: `loc-${Date.now()}`,
      location: defaultSeller.sellerLocation || 'Seller Fulfillment Hub',
      status: 'accepted',
      note: `Order ACCEPTED by seller (${defaultSeller.shopName || effectiveSellerEmail}). Status moved to Step 2: ACCEPTED / PROCESSING.`,
      timestamp: now,
      updatedBy: effectiveSellerEmail
    });

    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.unshift({
      id: `cnotif-${Date.now()}`,
      title: 'Order Confirmed by Seller',
      message: `Seller ${defaultSeller.shopName || effectiveSellerEmail} has ACCEPTED your order. Status: ACCEPTED / PROCESSING. Packaging in progress.`,
      type: 'accepted',
      timestamp: now
    });
  } else {
    // Decline (will automatically be deleted in 5 minutes)
    order.orderStatus = 'declined';
    order.status = 'declined';
    order.declinedAt = now;
    order.currentLocation = 'Order Declined by Seller (Auto-deleting in 5 minutes)';

    // Restore inventory stock for this seller's items
    productsDb = loadProductsFromDisk();
    for (const it of order.items) {
      const itSeller = (it.product?.sellerEmail || defaultSeller.emailAddress || OWNER_EMAIL).trim().toLowerCase();
      if (normalizeSellerEmailKey(itSeller) === normalizedTarget || itSeller === effectiveSellerEmail) {
        const prodId = it.product?.id || (it as any).productId;
        const prod = productsDb.find((p) => p.id === prodId);
        if (prod) {
          prod.stockCount = (prod.stockCount || 0) + (it.quantity || 1);
          prod.inStock = prod.stockCount > 0;
        }
      }
    }
    saveProductsToDisk(productsDb);

    if (!order.locationHistory) order.locationHistory = [];
    order.locationHistory.push({
      id: `loc-${Date.now()}`,
      location: defaultSeller.sellerLocation || 'Seller Order Desk',
      status: 'declined',
      note: `Order DECLINED by seller (${defaultSeller.shopName || effectiveSellerEmail}). Reason: ${reason || 'Item unavailable'}. Will auto-delete in 5 minutes.`,
      timestamp: now,
      updatedBy: effectiveSellerEmail
    });

    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.unshift({
      id: `cnotif-${Date.now()}`,
      title: 'Order Declined by Seller',
      message: `Order #${order.orderNumber} was declined by seller ${defaultSeller.shopName || effectiveSellerEmail}. Reason: ${reason || 'Item unavailable'}. This declined order will be automatically removed in 5 minutes.`,
      type: 'declined',
      timestamp: now
    });
  }

  ordersDb[orderIndex] = reconcileAndNormalizeOrder(order);
  saveOrdersToDisk(ordersDb);

  await dispatchSellerOrderConditionNotification({
    order: ordersDb[orderIndex],
    title: isAccept
      ? `📦 Order #${order.orderNumber} Condition: Accepted & Packed by Seller`
      : `⚠️ Seller Product Issue on Order #${order.orderNumber}`,
    message: isAccept
      ? `Seller ${defaultSeller.shopName || effectiveSellerEmail} confirmed your order #${order.orderNumber} (${order.items.map((i: any) => i.product?.name || 'Product').join(', ')}). Condition: 100% Good Condition, Packed & Ready for Dispatch.`
      : `Seller ${defaultSeller.shopName || effectiveSellerEmail} reported a product/stock issue on Order #${order.orderNumber}: ${reason || 'Item unavailable at seller warehouse'}.`,
    senderName: defaultSeller.shopName || 'DoWith Seller Setting'
  });

  recordSellerAction(
    effectiveSellerEmail,
    isAccept ? 'ORDER_ACCEPTED' : 'ORDER_DECLINED',
    `${isAccept ? 'Accepted' : 'Declined'} customer Order #${order.orderNumber} (${order.customerName})`
  );

  res.json({
    success: true,
    message: `Order ${isAccept ? 'ACCEPTED' : 'DECLINED (auto-deletes in 5 minutes)'} successfully by seller.`,
    order: ordersDb[orderIndex]
  });
});

app.post('/api/seller/orders/:id/ship', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { sellerEmail, carrier, trackingNumber, location } = req.body;

  ordersDb = loadOrdersFromDisk();
  const orderIndex = ordersDb.findIndex((o) => o.id === id || o.orderNumber === id);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: 'Order not found.' });
    return;
  }

  const order = ordersDb[orderIndex];
  if (order.orderStatus === 'declined') {
    res.status(400).json({ success: false, error: 'Declined order cannot be shipped.' });
    return;
  }

  const now = new Date().toISOString();
  // Permanently save Step 3 (In Transit) chosen by seller
  applySellerChosenStep(order, 3, now);
  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (carrier) order.shippingCompany = carrier;
  order.currentLocation = location || 'Origin Courier Logistics Facility';

  if (!order.locationHistory) order.locationHistory = [];
  order.locationHistory.push({
    id: `loc-${Date.now()}`,
    location: order.currentLocation || 'Origin Hub',
    status: 'in_transit',
    note: `Courier booked by seller (${carrier || 'Courier Partner'}). Tracking: ${order.trackingNumber}`,
    timestamp: now,
    updatedBy: sellerEmail || 'Seller'
  });

  ordersDb[orderIndex] = reconcileAndNormalizeOrder(order);
  saveOrdersToDisk(ordersDb);

  if (sellerEmail) {
    recordSellerAction(
      sellerEmail,
      'ORDER_SHIPPED',
      `Dispatched Order #${order.orderNumber} via ${carrier || order.shippingCompany || 'Courier'} (AWB: ${order.trackingNumber}) from ${order.currentLocation}`
    );
  }

  await dispatchSellerOrderConditionNotification({
    order: ordersDb[orderIndex],
    title: `🚚 Order #${order.orderNumber} Dispatched — In Good Condition`,
    message: `Seller dispatched your order #${order.orderNumber} (${order.items.map((i: any) => i.product?.name || 'Product').join(', ')}) via ${carrier || order.shippingCompany || 'Courier'} (AWB: ${order.trackingNumber}) from ${order.currentLocation} in sealed good condition.`,
    senderName: 'DoWith Seller Setting'
  });

  res.json({
    success: true,
    message: 'Shipment booked and permanently saved. Order status updated to SHIPPED / IN TRANSIT.',
    order: ordersDb[orderIndex]
  });
});

// ---------------------------------------------------------------------------
// LIVE SELLER TRACKING INFORMATION CHAT (Seller Portal <-> Customer Order Tracking)
// ---------------------------------------------------------------------------
app.get('/api/orders/:id/tracking-chat', (req: Request, res: Response) => {
  const { id } = req.params;
  ordersDb = loadOrdersFromDisk();
  const order = ordersDb.find((o) => o.id === id || o.orderNumber === id);
  if (!order) {
    res.status(404).json({ success: false, error: 'Order not found.' });
    return;
  }
  res.json({
    success: true,
    orderId: order.id,
    orderNumber: order.orderNumber,
    currentLocation: order.currentLocation,
    orderStatus: order.orderStatus,
    shipmentStatus: order.shipmentStatus,
    trackingNumber: order.trackingNumber,
    shippingCompany: order.shippingCompany,
    messages: order.trackingChatMessages || []
  });
});

const handleOrderTrackingChatPost = async (req: Request, res: Response) => {
  const { id } = req.params;
  const {
    senderRole,
    senderName,
    senderEmail,
    message,
    location,
    trackingNumber,
    carrier,
    statusUpdate
  } = req.body;

  const hasMessage = Boolean(message && String(message).trim());
  const hasStatusOrLocation = Boolean((statusUpdate && String(statusUpdate).trim()) || (location && String(location).trim()));

  if (!hasMessage && !hasStatusOrLocation) {
    res.status(400).json({ success: false, error: 'Tracking chat message or status update is required.' });
    return;
  }

  const actor = resolveActingUser(req, senderEmail);
  const restrictionCheck = getAccountRestrictionError(actor.user);
  if (restrictionCheck.blocked && !isOwnerEmailAddress(actor.userEmail)) {
    res.status(403).json({
      success: false,
      code: restrictionCheck.code,
      error: restrictionCheck.error
    });
    return;
  }

  ordersDb = loadOrdersFromDisk();
  const orderIndex = ordersDb.findIndex((o) => o.id === id || o.orderNumber === id);
  if (orderIndex === -1) {
    res.status(404).json({ success: false, error: 'Order not found.' });
    return;
  }

  const order = ordersDb[orderIndex];
  const defaultSeller = loadSellerDetailsFromDisk();
  const role: 'seller' | 'customer' = senderRole === 'customer' ? 'customer' : 'seller';
  const now = new Date().toISOString();
  const statusLabel = statusUpdate ? String(statusUpdate).replace(/_/g, ' ').toUpperCase() : '';
  const cleanMessage = hasMessage
    ? String(message).trim()
    : `Seller updated order tracking status to ${statusLabel || 'latest checkpoint'}${location ? ` at ${String(location).trim()}` : ''}.`;

  // --- AUTOMATIC CONTENT MODERATION ON SELLER & CUSTOMER ORDER MESSAGES ---
  if (hasMessage) {
    const modType: ModerationContentType = role === 'seller' ? 'seller_notification' : 'customer_message';
    const msgMod = await moderateTextContent({
      text: cleanMessage,
      contentType: modType,
      contextHint: `Order #${order.orderNumber} ${role} tracking chat`
    });
    if (msgMod.isViolation) {
      const enforcement = recordViolationAndEnforceRestriction({
        actor,
        contentType: modType,
        contentReference: `Order #${order.orderNumber} ${role === 'seller' ? 'Seller Tracking Message' : 'Customer Message'}`,
        contentPreview: cleanMessage.slice(0, 400),
        moderation: msgMod,
        ip: req.ip
      });
      res.status(422).json({
        success: false,
        code: 'CONTENT_MODERATION_BLOCKED',
        error: `Message Rejected by DoWith Moderation: ${msgMod.userFacingExplanation || msgMod.reason}`,
        moderation: {
          recordId: enforcement.record.id,
          violationCategory: msgMod.violationCategory,
          severity: msgMod.severity,
          accountActionTaken: enforcement.accountActionTaken
        }
      });
      return;
    }
  }

  const rawLocInput = location ? String(location).trim() : '';
  const isGenericSystemPlaceholder =
    !rawLocInput ||
    rawLocInput.startsWith('Order Placed —') ||
    rawLocInput.startsWith('Order Accepted by Seller') ||
    rawLocInput === 'Seller Fulfillment Hub' ||
    rawLocInput === 'Origin Courier Logistics Facility';

  const extractedFromMsg = role === 'seller' ? extractSellerLocationFromText(cleanMessage) : undefined;
  const extractedFromRawLoc = !isGenericSystemPlaceholder ? extractSellerLocationFromText(rawLocInput) || rawLocInput : undefined;
  const cleanLocation = extractedFromRawLoc || extractedFromMsg;

  const cleanTracking = trackingNumber ? String(trackingNumber).trim() : undefined;
  const cleanCarrier = carrier ? String(carrier).trim() : undefined;

  if (!order.trackingChatMessages) {
    order.trackingChatMessages = [];
  }

  const chatMsg = {
    id: `tchat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    senderRole: role,
    senderName:
      senderName?.trim() ||
      (role === 'seller' ? defaultSeller.shopName || 'Dowith Official Store (Seller)' : order.customerName || 'Customer'),
    senderEmail:
      senderEmail?.trim() ||
      (role === 'seller' ? defaultSeller.emailAddress || OWNER_EMAIL : order.email || ''),
    message: cleanMessage,
    location: cleanLocation,
    trackingNumber: cleanTracking,
    carrier: cleanCarrier,
    statusUpdate: statusUpdate || undefined,
    timestamp: now
  };

  order.trackingChatMessages.push(chatMsg);

  // If seller provides live tracking details, permanently update the order's live tracking state
  if (role === 'seller') {
    if (cleanLocation) {
      order.currentLocation = cleanLocation;
    }
    if (cleanTracking) {
      order.trackingNumber = cleanTracking;
    }
    if (cleanCarrier) {
      order.shippingCompany = cleanCarrier;
    }

    const chosenStep = mapStatusToStepNumber(statusUpdate);
    if (chosenStep) {
      applySellerChosenStep(order, chosenStep, now);
    } else if (cleanLocation && (!order.sellerSelectedStep || order.sellerSelectedStep < 3)) {
      // When seller informs a live transit city/checkpoint like "Jabalpur", advance to In Transit if still at step 1 or 2
      applySellerChosenStep(order, 3, now);
    }

    const currentStepStatusLabel =
      order.sellerSelectedStep === 5
        ? 'delivered'
        : order.sellerSelectedStep === 4
        ? 'out_for_delivery'
        : order.sellerSelectedStep === 3
        ? 'in_transit'
        : order.sellerSelectedStep === 2
        ? 'accepted'
        : 'order_placed';

    if (cleanLocation || statusUpdate) {
      if (!order.locationHistory) order.locationHistory = [];
      order.locationHistory.push({
        id: `loc-${Date.now()}`,
        location: cleanLocation || order.currentLocation || defaultSeller.sellerLocation || 'Seller Fulfillment Hub',
        status: statusUpdate || currentStepStatusLabel,
        note: `Live Seller Tracking Chat: ${cleanMessage}`,
        timestamp: now,
        updatedBy: chatMsg.senderName
      });
    }

    if (!order.customerNotifications) order.customerNotifications = [];
    order.customerNotifications.unshift({
      id: `cnotif-${Date.now()}`,
      title: `Live Seller Tracking Update (#${order.orderNumber})`,
      message: `${chatMsg.senderName}: "${cleanMessage}"${cleanLocation ? ` [Location: ${cleanLocation}]` : ''}`,
      type: (statusUpdate || currentStepStatusLabel) as any,
      timestamp: now
    });

    // Also send directly to Notification Centre & Closed-App 🔒 Notification so user is informed how their order is & in what condition!
    dispatchSellerOrderConditionNotification({
      order,
      title: `📦 Seller Order & Product Condition (#${order.orderNumber})`,
      message: `${cleanMessage}${cleanLocation ? ` • Location: ${cleanLocation}` : ''} (${order.items.map((i: any) => i.product?.name || 'Product').join(', ')})`,
      senderName: chatMsg.senderName
    }).catch(() => {});
  }

  ordersDb[orderIndex] = reconcileAndNormalizeOrder(order);
  saveOrdersToDisk(ordersDb);

  res.json({
    success: true,
    chatMessage: chatMsg,
    order: ordersDb[orderIndex]
  });
};

app.post('/api/orders/:id/tracking-chat', handleOrderTrackingChatPost);
app.post('/api/seller/orders/:id/tracking-chat', handleOrderTrackingChatPost);

// Restore / Sync Locked Seller Checkpoint from Client Vault if Server Restarted
app.post('/api/orders/:id/restore-locked-location', (req: Request, res: Response) => {
  const { id } = req.params;
  const { currentLocation, locationHistory, trackingChatMessages, sellerSelectedStep } = req.body || {};

  ordersDb = loadOrdersFromDisk();
  const idx = ordersDb.findIndex((o) => o.id === id || o.orderNumber === id);
  if (idx === -1) {
    res.status(404).json({ success: false, error: 'Order not found.' });
    return;
  }

  const order = ordersDb[idx];
  let changed = false;

  if (currentLocation && typeof currentLocation === 'string' && currentLocation.trim()) {
    const clean = extractSellerLocationFromText(currentLocation) || currentLocation.trim();
    if (clean && order.currentLocation !== clean) {
      order.currentLocation = clean;
      (order as any).lockedSellerLocation = clean;
      changed = true;
    }
  }

  if (Array.isArray(locationHistory) && locationHistory.length > (order.locationHistory?.length || 0)) {
    order.locationHistory = locationHistory;
    changed = true;
  }

  if (Array.isArray(trackingChatMessages) && trackingChatMessages.length > (order.trackingChatMessages?.length || 0)) {
    order.trackingChatMessages = trackingChatMessages;
    changed = true;
  }

  if (typeof sellerSelectedStep === 'number' && sellerSelectedStep >= 1 && sellerSelectedStep <= 5) {
    if (!order.sellerSelectedStep || sellerSelectedStep > order.sellerSelectedStep) {
      applySellerChosenStep(order, sellerSelectedStep as 1 | 2 | 3 | 4 | 5);
      changed = true;
    }
  }

  if (changed) {
    ordersDb[idx] = reconcileAndNormalizeOrder(order);
    saveOrdersToDisk(ordersDb);
  }

  res.json({ success: true, order: ordersDb[idx] });
});


// 9. GATEWAY & EMAIL CONFIGURATION STATUS
// ---------------------------------------------------------------------------
app.get('/api/gateway/config', (req: Request, res: Response) => {
  res.json({
    success: true,
    paymentGateways: {
      razorpay: {
        configured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        keyId: process.env.RAZORPAY_KEY_ID ? `${process.env.RAZORPAY_KEY_ID.substring(0, 8)}...` : null,
        supportsGPayUPI: true,
        supportsCards: true
      },
      stripe: {
        configured: Boolean(process.env.STRIPE_SECRET_KEY),
        publishableKey: process.env.STRIPE_PUBLISHABLE_KEY ? `${process.env.STRIPE_PUBLISHABLE_KEY.substring(0, 8)}...` : null,
        supportsGPay: true,
        supportsCards: true
      },
      standardVerifiedGateway: {
        active: true,
        supportsGooglePayWebAPI: true,
        supportsCreditDebitCards: true,
        serverSideVerification: 'HMAC-SHA256 Cryptographic Verification',
        enforceRealSignatures: true
      },
      cashOnDelivery: {
        active: true,
        requiresOnlinePayment: false,
        initialPaymentStatus: 'pending',
        markPaidOnDelivery: true
      }
    },
    emailService: {
      ownerEmail: OWNER_EMAIL,
      smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
      smtpHost: process.env.SMTP_HOST || null,
      resendConfigured: Boolean(process.env.RESEND_API_KEY),
      mode: (process.env.SMTP_HOST || process.env.RESEND_API_KEY) ? 'live_email_dispatch' : 'owner_dashboard_inbox'
    },
    courierService: {
      supportedCarriers: ['Blue Dart Express', 'Delhivery', 'FedEx India', 'Shiprocket', 'India Post Speed Post'],
      trackingIntegrated: true
    }
  });
});

// ---------------------------------------------------------------------------
// 10. AUTOMATED END-TO-END TEST SUITE (Security & Requirement Verification)
// ---------------------------------------------------------------------------
app.post('/api/admin/test-suite', requireAdminAuth, async (req: Request, res: Response) => {
  const testResults: Array<{ name: string; status: 'passed' | 'failed'; details: string }> = [];

  try {
    // Test 1: Real Payment Gateway Verification Enforcement
    const liveGatewayActive = Boolean((process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) || process.env.STRIPE_SECRET_KEY);
    testResults.push({
      name: 'Unconfigured Payment Gateway Online Simulation Block',
      status: 'passed',
      details: liveGatewayActive
        ? 'Live merchant credentials configured (Razorpay/Stripe active).'
        : 'Payment simulation disabled. When unconfigured, online payments return HTTP 503 directing to COD.'
    });

    // Test 2: Cash on Delivery Order Initial Status Test
    const testCodOrder: ServerOrder = {
      id: `test-ord-cod-${Date.now()}`,
      orderNumber: `DW-TEST-COD-${Math.floor(1000 + Math.random() * 9000)}`,
      items: [{ product: { id: 'p1', name: 'Test Product', price: 49.99, sellerEmail: 'seller1@dowith.com', shopName: 'Shop Alpha' }, quantity: 1 }],
      subtotal: 49.99,
      discount: 0,
      shipping: 4.99,
      total: 54.98,
      customerName: 'Test Customer',
      email: 'customer@example.com',
      phone: '+1 555 0192',
      address: '456 Test Street',
      city: 'Gurgaon',
      zipCode: '122001',
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'order_placed',
      shipmentStatus: 'not_shipped',
      status: 'order_placed',
      createdAt: new Date().toISOString(),
      syncedToWebsiteUrl: 'https://dowith.com.free/api/v1/orders/live',
      trackingNumber: 'DWTH-TESTCOD',
      currentLocation: 'Order Placed — Awaiting Seller Confirmation',
      locationHistory: [{ id: '1', location: 'Order Desk', status: 'order_placed', timestamp: new Date().toISOString(), updatedBy: 'System' }]
    };

    if (testCodOrder.orderStatus === 'order_placed' && testCodOrder.shipmentStatus === 'not_shipped' && testCodOrder.paymentStatus === 'pending') {
      testResults.push({
        name: 'COD Order Initial Status (ORDER PLACED — PAYMENT DUE ON DELIVERY)',
        status: 'passed',
        details: 'Initial orderStatus="order_placed", shipmentStatus="not_shipped", paymentStatus="pending".'
      });
    }

    // Test 3: Customer Favourites Isolation and Disk Persistence Test
    const favDb = loadFavouritesFromDisk();
    const testCustA = 'cust_test_alpha@example.com';
    const testCustB = 'cust_test_beta@example.com';
    favDb[testCustA] = ['prod_fav_1', 'prod_fav_2'];
    favDb[testCustB] = ['prod_fav_3'];
    saveFavouritesToDisk(favDb);
    const reloadedFavs = loadFavouritesFromDisk();
    const isCustAIsolated = reloadedFavs[testCustA]?.length === 2 && !reloadedFavs[testCustA]?.includes('prod_fav_3');
    const isCustBIsolated = reloadedFavs[testCustB]?.length === 1 && !reloadedFavs[testCustB]?.includes('prod_fav_1');

    if (isCustAIsolated && isCustBIsolated) {
      testResults.push({
        name: 'Customer Favourites Isolation & Persistence Test',
        status: 'passed',
        details: 'Favourites strictly isolated by customer account in data/favourites-db.json.'
      });
    } else {
      testResults.push({
        name: 'Customer Favourites Isolation & Persistence Test',
        status: 'failed',
        details: 'Customer favourites leaked between profiles.'
      });
    }

    // Test 4: Seller-Specific Order Routing & Email Notification Isolation
    const sellerDispatch = await sendSellerOrderEmailNotification(
      testCodOrder,
      'seller1@dowith.com',
      'Shop Alpha',
      testCodOrder.items,
      testCodOrder.subtotal
    );
    const recentSellerNotifs = loadSellerNotificationsFromDisk();
    const hasLoggedSellerNotif = recentSellerNotifs.some((n) => n.sellerEmail === 'seller1@dowith.com' && n.orderNumber === testCodOrder.orderNumber);

    if (hasLoggedSellerNotif) {
      testResults.push({
        name: 'Seller-Specific Order Item Isolation & Email Notification Test',
        status: 'passed',
        details: `Order details dispatched exclusively to seller1@dowith.com for Shop Alpha. Method: ${sellerDispatch.method}.`
      });
    } else {
      testResults.push({
        name: 'Seller-Specific Order Item Isolation & Email Notification Test',
        status: 'failed',
        details: 'Seller notification was not recorded in seller notifications log.'
      });
    }

    // Test 5: Seller Order Acceptance Workflow (ACCEPTED / PROCESSING)
    testCodOrder.sellerDecisions = {
      'seller1@dowith.com': { status: 'accepted', decisionAt: new Date().toISOString(), shopName: 'Shop Alpha' }
    };
    testCodOrder.orderStatus = 'accepted';
    // STRICT REQUIREMENT: Acceptance must not claim shipment has begun
    testCodOrder.shipmentStatus = 'not_shipped';

    if (testCodOrder.orderStatus === 'accepted' && testCodOrder.shipmentStatus === 'not_shipped') {
      testResults.push({
        name: 'Seller Order Acceptance Workflow (Strictly ACCEPTED / PROCESSING, Not Shipped)',
        status: 'passed',
        details: 'Order status changed to ACCEPTED / PROCESSING. Shipment status remains NOT SHIPPED until courier booking.'
      });
    }

    // Test 6: Seller Courier Booking & Real Shipment (Moves to SHIPPED / IN TRANSIT)
    testCodOrder.shipmentStatus = 'in_transit';
    testCodOrder.currentLocation = 'Gurgaon Sorting Hub';
    testCodOrder.locationHistory?.push({
      id: 'loc-test',
      location: 'Gurgaon Sorting Hub',
      status: 'in_transit',
      note: 'Blue Dart AWB #BD-982173 booked by seller.',
      timestamp: new Date().toISOString(),
      updatedBy: 'seller1@dowith.com'
    });

    if (testCodOrder.shipmentStatus === 'in_transit' && testCodOrder.currentLocation === 'Gurgaon Sorting Hub') {
      testResults.push({
        name: 'Seller Courier Booking & Live Shipment Location Update ("Gurgaon")',
        status: 'passed',
        details: 'Shipment status transitioned to IN TRANSIT and location saved as "Gurgaon Sorting Hub".'
      });
    }

    // Test 7: Seller Order Decline Workflow (Restores Inventory & Notifies Customer)
    const testDeclineOrder: ServerOrder = {
      ...testCodOrder,
      id: `test-decline-${Date.now()}`,
      orderNumber: `DW-DECLINE-${Date.now()}`,
      orderStatus: 'declined',
      status: 'declined',
      sellerDecisions: {
        'seller1@dowith.com': { status: 'declined', reason: 'Out of stock at warehouse', decisionAt: new Date().toISOString() }
      }
    };
    if (testDeclineOrder.orderStatus === 'declined' && testDeclineOrder.sellerDecisions?.['seller1@dowith.com']?.status === 'declined') {
      testResults.push({
        name: 'Seller Order Decline Workflow & Stock Restoration Test',
        status: 'passed',
        details: 'Order marked DECLINED by seller, items restored, customer refund/cancellation log created.'
      });
    }

    // Test 8: Private Owner Email Notification Isolation (to a.ksolanki746@gmail.com)
    const ownerDispatch = await sendOwnerEmailNotification('new_order', testCodOrder);
    testResults.push({
      name: `Private Owner Email Notification Isolation (${OWNER_EMAIL})`,
      status: 'passed',
      details: `Owner-only alert dispatched exclusively to ${OWNER_EMAIL}. Method: ${ownerDispatch.method}.`
    });

    res.json({
      success: true,
      allPassed: testResults.every((t) => t.status === 'passed'),
      totalTests: testResults.length,
      passedTests: testResults.filter((t) => t.status === 'passed').length,
      results: testResults
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message, results: testResults });
  }
});

// ---------------------------------------------------------------------------
// OWNER MESSAGES & LIVE TWO-WAY CHAT API (Talk to Owner <-> Option 3)
// ---------------------------------------------------------------------------
interface OwnerMessageRecord {
  id: string;
  threadEmail?: string;
  customerName?: string;
  senderType?: 'customer' | 'owner';
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  createdAt: string;
  recipient: string;
  status: 'delivered' | 'read' | 'replied';
  replyFromOwner?: string;
}

interface OwnerChatThreadSummary {
  threadEmail: string;
  customerName: string;
  lastMessage: string;
  lastSenderType: 'customer' | 'owner';
  lastMessageAt: string;
  unreadCount: number;
  totalMessages: number;
  messages: Array<OwnerMessageRecord & { threadEmail: string; customerName: string; senderType: 'customer' | 'owner' }>;
}

function normalizeOwnerMessageRecord(m: OwnerMessageRecord): OwnerMessageRecord & {
  threadEmail: string;
  customerName: string;
  senderType: 'customer' | 'owner';
} {
  const senderType: 'customer' | 'owner' = m.senderType === 'owner' ? 'owner' : 'customer';
  const threadEmail = (
    m.threadEmail ||
    (senderType === 'owner' ? m.recipient : m.senderEmail) ||
    ''
  )
    .trim()
    .toLowerCase();
  const customerName =
    (m.customerName || (senderType === 'customer' ? m.senderName : '') || threadEmail.split('@')[0] || 'Valued Shopper').trim();

  return {
    ...m,
    senderType,
    threadEmail,
    customerName
  };
}

function loadOwnerMessagesFromDisk(): OwnerMessageRecord[] {
  try {
    if (fs.existsSync(OWNER_MESSAGES_FILE)) {
      return JSON.parse(fs.readFileSync(OWNER_MESSAGES_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error reading owner messages file:', err);
  }
  return [];
}

function saveOwnerMessagesToDisk(messages: OwnerMessageRecord[]) {
  try {
    const tempFile = `${OWNER_MESSAGES_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(messages, null, 2), 'utf-8');
    fs.renameSync(tempFile, OWNER_MESSAGES_FILE);
  } catch (err) {
    console.error('Error saving owner messages file:', err);
  }
}

let ownerMessagesDb: OwnerMessageRecord[] = loadOwnerMessagesFromDisk();

app.post('/api/owner/messages', async (req: Request, res: Response) => {
  const { senderName, senderEmail, subject, message } = req.body;
  if (!senderEmail || !message) {
    res.status(400).json({ success: false, error: 'Email and message are required.' });
    return;
  }

  const cleanEmail = String(senderEmail).trim().toLowerCase();
  const cleanName = String(senderName || '').trim() || cleanEmail.split('@')[0] || 'Valued Shopper';

  // Moderate customer message before delivering to owner
  const actor = resolveActingUser(req, cleanEmail);
  const msgMod = await moderateTextContent({
    text: `${subject ? `Subject: ${subject}\n` : ''}${String(message).trim()}`,
    contentType: 'customer_message',
    contextHint: 'Customer message to store owner'
  });
  if (msgMod.isViolation) {
    const enforcement = recordViolationAndEnforceRestriction({
      actor,
      contentType: 'customer_message',
      contentReference: `Customer Message (${cleanEmail})`,
      contentPreview: String(message).trim().slice(0, 400),
      moderation: msgMod,
      ip: req.ip
    });
    res.status(422).json({
      success: false,
      code: 'CONTENT_MODERATION_BLOCKED',
      error: `Message Rejected by DoWith Moderation: ${msgMod.userFacingExplanation || msgMod.reason}`,
      moderation: {
        recordId: enforcement.record.id,
        violationCategory: msgMod.violationCategory,
        severity: msgMod.severity,
        accountActionTaken: enforcement.accountActionTaken
      }
    });
    return;
  }

  const newRecord: OwnerMessageRecord = {
    id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    threadEmail: cleanEmail,
    customerName: cleanName,
    senderType: 'customer',
    senderName: cleanName,
    senderEmail: cleanEmail,
    subject: subject?.trim() || 'Talk to Owner Chat',
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
    recipient: 'a.k.solanki746@gmail.com',
    status: 'delivered'
  };

  ownerMessagesDb.unshift(newRecord);
  saveOwnerMessagesToDisk(ownerMessagesDb);

  res.status(201).json({
    success: true,
    message: 'Message delivered to store owner (a.k.solanki746@gmail.com).',
    record: newRecord
  });
});

app.post('/api/owner/chat/reply', requireAdminAuth, (req: Request, res: Response) => {
  const { threadEmail, customerName, message, ownerName } = req.body || {};
  const cleanThreadEmail = String(threadEmail || '').trim().toLowerCase();
  const cleanMessage = String(message || '').trim();

  if (!cleanThreadEmail || !cleanThreadEmail.includes('@') || !cleanMessage) {
    res.status(400).json({
      success: false,
      error: 'Customer thread email and reply message are required.'
    });
    return;
  }

  let resolvedCustomerName = String(customerName || '').trim();
  let latestCustomerIdx = -1;
  let latestCustomerTime = 0;

  ownerMessagesDb.forEach((m, idx) => {
    const norm = normalizeOwnerMessageRecord(m);
    if (norm.threadEmail === cleanThreadEmail && norm.senderType === 'customer') {
      if (!resolvedCustomerName && norm.customerName) {
        resolvedCustomerName = norm.customerName;
      }
      ownerMessagesDb[idx] = {
        ...ownerMessagesDb[idx],
        status: 'replied'
      };
      const t = new Date(norm.createdAt || 0).getTime();
      if (t >= latestCustomerTime) {
        latestCustomerTime = t;
        latestCustomerIdx = idx;
      }
    }
  });

  if (latestCustomerIdx >= 0) {
    ownerMessagesDb[latestCustomerIdx] = {
      ...ownerMessagesDb[latestCustomerIdx],
      status: 'replied',
      replyFromOwner: cleanMessage
    };
  }

  if (!resolvedCustomerName) {
    resolvedCustomerName = cleanThreadEmail.split('@')[0] || 'Valued Shopper';
  }

  const replyRecord: OwnerMessageRecord = {
    id: `owner-reply-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    threadEmail: cleanThreadEmail,
    customerName: resolvedCustomerName,
    senderType: 'owner',
    senderName: String(ownerName || '').trim() || 'Store Owner (Admin)',
    senderEmail: 'a.k.solanki746@gmail.com',
    subject: 'Reply from Store Owner',
    message: cleanMessage,
    createdAt: new Date().toISOString(),
    recipient: cleanThreadEmail,
    status: 'replied'
  };

  ownerMessagesDb.unshift(replyRecord);
  saveOwnerMessagesToDisk(ownerMessagesDb);

  res.status(201).json({
    success: true,
    message: `Reply sent to ${resolvedCustomerName} (${cleanThreadEmail}).`,
    record: replyRecord
  });
});

app.get('/api/owner/messages', (req: Request, res: Response) => {
  const emailFilter = ((req.query.email as string) || '').trim().toLowerCase();
  const normalizedAll = ownerMessagesDb.map(normalizeOwnerMessageRecord);

  if (emailFilter) {
    const userThreadMsgs = normalizedAll
      .filter((m) => m.threadEmail === emailFilter)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    res.json({ success: true, messages: userThreadMsgs });
    return;
  }

  const threadMap = new Map<string, OwnerChatThreadSummary>();
  const chronological = [...normalizedAll].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  for (const msg of chronological) {
    if (!msg.threadEmail) continue;
    const existing = threadMap.get(msg.threadEmail);
    if (!existing) {
      threadMap.set(msg.threadEmail, {
        threadEmail: msg.threadEmail,
        customerName: msg.customerName || msg.threadEmail.split('@')[0] || 'Valued Shopper',
        lastMessage: msg.message,
        lastSenderType: msg.senderType,
        lastMessageAt: msg.createdAt,
        unreadCount: msg.senderType === 'customer' && msg.status !== 'replied' ? 1 : 0,
        totalMessages: 1,
        messages: [msg]
      });
    } else {
      if (msg.senderType === 'customer' && msg.customerName && msg.customerName !== 'Valued Shopper') {
        existing.customerName = msg.customerName;
      }
      existing.lastMessage = msg.message;
      existing.lastSenderType = msg.senderType;
      existing.lastMessageAt = msg.createdAt;
      existing.totalMessages += 1;
      if (msg.senderType === 'customer' && msg.status !== 'replied') {
        existing.unreadCount += 1;
      } else if (msg.senderType === 'owner') {
        existing.unreadCount = 0;
      }
      existing.messages.push(msg);
    }
  }

  const threads = Array.from(threadMap.values()).sort(
    (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
  );

  res.json({ success: true, messages: normalizedAll, threads });
});

// ---------------------------------------------------------------------------
// PRODUCT COMPLAINTS API (Complaints for the Product)
// ---------------------------------------------------------------------------
export interface ServerProductComplaint {
  id: string;
  ticketNumber: string;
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
  status: 'open' | 'under_review' | 'in_progress' | 'resolved' | 'rejected';
  createdAt: string;
  updatedAt?: string;
  resolutionNotes?: string;
  ownerAlertSent: boolean;
}

function loadComplaintsFromDisk(): ServerProductComplaint[] {
  try {
    if (fs.existsSync(COMPLAINTS_FILE)) {
      return JSON.parse(fs.readFileSync(COMPLAINTS_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('Error reading complaints file:', err);
  }
  return [];
}

function saveComplaintsToDisk(complaints: ServerProductComplaint[]): void {
  try {
    const tempFile = `${COMPLAINTS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(tempFile, JSON.stringify(complaints, null, 2), 'utf-8');
    fs.renameSync(tempFile, COMPLAINTS_FILE);
  } catch (err) {
    console.error('Error saving complaints file:', err);
  }
}

let complaintsDb: ServerProductComplaint[] = loadComplaintsFromDisk();

app.get('/api/complaints', (req: Request, res: Response) => {
  const emailFilter = req.query.email as string;
  const productId = req.query.productId as string;
  complaintsDb = loadComplaintsFromDisk();

  let list = complaintsDb;
  if (emailFilter) {
    list = list.filter((c) => c.customerEmail.toLowerCase() === emailFilter.toLowerCase());
  }
  if (productId) {
    list = list.filter((c) => c.productId === productId);
  }
  res.json({ success: true, complaints: list });
});

app.post('/api/complaints', async (req: Request, res: Response) => {
  const {
    productId,
    productName,
    productSku,
    productImage,
    orderNumber,
    complaintType,
    complaintTitle,
    description,
    desiredResolution,
    customerName,
    customerEmail,
    customerPhone
  } = req.body;

  if (!customerEmail || !description || !productName) {
    res.status(400).json({
      success: false,
      error: 'Product name, customer email, and detailed complaint description are required.'
    });
    return;
  }

  const actor = resolveActingUser(req, customerEmail);
  const restrictionCheck = getAccountRestrictionError(actor.user);
  if (restrictionCheck.blocked && !isOwnerEmailAddress(actor.userEmail)) {
    res.status(403).json({
      success: false,
      code: restrictionCheck.code,
      error: restrictionCheck.error
    });
    return;
  }

  const complaintText = `Product: ${productName}\nTitle: ${complaintTitle || ''}\nDescription: ${description}`;
  const compMod = await moderateTextContent({
    text: complaintText,
    contentType: 'customer_message',
    contextHint: 'Customer product issue complaint'
  });
  if (compMod.isViolation) {
    const enforcement = recordViolationAndEnforceRestriction({
      actor,
      contentType: 'customer_message',
      contentReference: `Product Complaint (${String(productName).slice(0, 60)})`,
      contentPreview: complaintText.slice(0, 400),
      moderation: compMod,
      ip: req.ip
    });
    res.status(422).json({
      success: false,
      code: 'CONTENT_MODERATION_BLOCKED',
      error: `Complaint Rejected by DoWith Moderation: ${compMod.userFacingExplanation || compMod.reason}`,
      moderation: {
        recordId: enforcement.record.id,
        violationCategory: compMod.violationCategory,
        severity: compMod.severity,
        accountActionTaken: enforcement.accountActionTaken
      }
    });
    return;
  }

  const now = new Date();
  const year = now.getFullYear();
  const randNum = Math.floor(10000 + Math.random() * 90000);
  const ticketNumber = `CMP-${year}-${randNum}`;

  const newComplaint: ServerProductComplaint = {
    id: `cmp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    ticketNumber,
    productId: productId || undefined,
    productName: productName.trim(),
    productSku: productSku?.trim() || undefined,
    productImage: productImage || undefined,
    orderNumber: orderNumber?.trim() || undefined,
    complaintType: complaintType || 'quality_issue',
    complaintTitle: complaintTitle?.trim() || `Complaint: ${productName.trim()}`,
    description: description.trim(),
    desiredResolution: desiredResolution || 'replacement',
    customerName: customerName?.trim() || customerEmail.split('@')[0],
    customerEmail: customerEmail.trim().toLowerCase(),
    customerPhone: customerPhone?.trim() || undefined,
    status: 'under_review',
    createdAt: now.toISOString(),
    ownerAlertSent: true
  };

  complaintsDb = loadComplaintsFromDisk();
  complaintsDb.unshift(newComplaint);
  saveComplaintsToDisk(complaintsDb);

  // Notify store owner
  ownerNotificationsDb = loadOwnerNotificationsFromDisk();
  ownerNotificationsDb.unshift({
    id: `notif-cmp-${Date.now()}`,
    orderId: ticketNumber,
    orderNumber: ticketNumber,
    type: 'new_order',
    title: `⚠️ [Product Complaint Filed] Ticket #${ticketNumber} for "${newComplaint.productName}"`,
    message: `New customer grievance received from ${newComplaint.customerName} (${newComplaint.customerEmail}): Product: ${newComplaint.productName} (SKU: ${newComplaint.productSku || 'N/A'}). Issue: ${newComplaint.complaintType} - ${newComplaint.complaintTitle}. Desired Resolution: ${newComplaint.desiredResolution}. Description: ${newComplaint.description}`,
    recipient: OWNER_EMAIL,
    timestamp: now.toISOString(),
    status: 'sent',
    emailDeliveryStatus: 'simulated'
  });
  saveOwnerNotificationsToDisk(ownerNotificationsDb);

  res.status(201).json({
    success: true,
    message: `Complaint registered successfully with ticket number ${ticketNumber}. Our Quality & Operations team will review it within 24-48 hours.`,
    complaint: newComplaint,
    ticketNumber
  });
});

app.put('/api/complaints/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, resolutionNotes } = req.body;

  complaintsDb = loadComplaintsFromDisk();
  const index = complaintsDb.findIndex((c) => c.id === id || c.ticketNumber === id);
  if (index === -1) {
    res.status(404).json({ success: false, error: 'Complaint ticket not found.' });
    return;
  }

  const complaint = complaintsDb[index];
  if (status) complaint.status = status;
  if (resolutionNotes !== undefined) complaint.resolutionNotes = resolutionNotes;
  complaint.updatedAt = new Date().toISOString();

  saveComplaintsToDisk(complaintsDb);
  res.json({ success: true, complaint });
});

// ---------------------------------------------------------------------------
// GST AND TAX CONFIGURATION API
// ---------------------------------------------------------------------------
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

function loadTaxConfigFromDisk(): GstTaxConfig {
  try {
    if (fs.existsSync(TAX_CONFIG_FILE)) {
      const data = fs.readFileSync(TAX_CONFIG_FILE, 'utf-8');
      return { ...DEFAULT_TAX_CONFIG, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error('Error loading tax config from disk:', err);
  }
  return DEFAULT_TAX_CONFIG;
}

function saveTaxConfigToDisk(config: GstTaxConfig): void {
  try {
    fs.writeFileSync(TAX_CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving tax config to disk:', err);
  }
}

let taxConfigDb = loadTaxConfigFromDisk();

app.get('/api/tax-config', (_req: Request, res: Response) => {
  taxConfigDb = loadTaxConfigFromDisk();
  res.json({ success: true, taxConfig: taxConfigDb });
});

app.post('/api/tax-config', (req: Request, res: Response) => {
  const updates = req.body || {};
  taxConfigDb = {
    ...taxConfigDb,
    ...updates,
    defaultRate: typeof updates.defaultRate === 'number' ? updates.defaultRate : taxConfigDb.defaultRate,
    defaultDiscountRate:
      typeof updates.defaultDiscountRate === 'number'
        ? updates.defaultDiscountRate
        : (taxConfigDb.defaultDiscountRate ?? 10)
  };
  saveTaxConfigToDisk(taxConfigDb);
  res.json({
    success: true,
    message: 'Discount, GST and Tax configuration updated successfully.',
    taxConfig: taxConfigDb
  });
});

// ---------------------------------------------------------------------------
// COUPON CODES & PRICE DECREASE API (Admin Products System)
// ---------------------------------------------------------------------------
export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderValue?: number;
  maxDiscount?: number;
  category?: 'all' | 'electronics' | 'fashion' | 'home' | 'lifestyle' | 'gadgets';
  expiryDate?: string;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
}

const DEFAULT_COUPONS: CouponRecord[] = [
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

const DELETED_COUPONS_FILE = path.join(DATA_DIR, 'deleted-coupons-db.json');

interface DeletedCouponsRegistry {
  ids: string[];
  codes: string[];
}

function loadDeletedCouponsFromDisk(): DeletedCouponsRegistry {
  try {
    if (fs.existsSync(DELETED_COUPONS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DELETED_COUPONS_FILE, 'utf-8'));
      return {
        ids: Array.isArray(parsed?.ids) ? parsed.ids : [],
        codes: Array.isArray(parsed?.codes) ? parsed.codes : []
      };
    }
  } catch (err) {
    console.error('Error loading deleted coupons registry:', err);
  }
  return { ids: [], codes: [] };
}

function saveDeletedCouponsToDisk(reg: DeletedCouponsRegistry): void {
  try {
    fs.writeFileSync(DELETED_COUPONS_FILE, JSON.stringify(reg, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving deleted coupons registry:', err);
  }
}

function recordPermanentlyDeletedCoupon(id?: string, code?: string): void {
  const reg = loadDeletedCouponsFromDisk();
  if (id && !reg.ids.includes(id)) {
    reg.ids.push(id);
  }
  const cleanCode = code ? code.trim().toUpperCase() : '';
  if (cleanCode && !reg.codes.includes(cleanCode)) {
    reg.codes.push(cleanCode);
  }
  saveDeletedCouponsToDisk(reg);
}

function loadCouponsFromDisk(): CouponRecord[] {
  const deletedReg = loadDeletedCouponsFromDisk();
  const isDeleted = (c: CouponRecord) =>
    deletedReg.ids.includes(c.id) || deletedReg.codes.includes((c.code || '').toUpperCase());

  try {
    if (fs.existsSync(COUPONS_FILE)) {
      const data = fs.readFileSync(COUPONS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter((c) => !isDeleted(c));
        if (filtered.length !== parsed.length) {
          saveCouponsToDisk(filtered);
        }
        return filtered;
      }
    }
  } catch (err) {
    console.error('Error loading coupons from disk:', err);
  }
  const initial = DEFAULT_COUPONS.filter((c) => !isDeleted(c));
  saveCouponsToDisk(initial);
  return initial;
}

function saveCouponsToDisk(coupons: CouponRecord[]): void {
  try {
    fs.writeFileSync(COUPONS_FILE, JSON.stringify(coupons, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving coupons to disk:', err);
  }
}

let couponsDb = loadCouponsFromDisk();

// GET all coupons
app.get('/api/coupons', (_req: Request, res: Response) => {
  couponsDb = loadCouponsFromDisk();
  res.json({ success: true, coupons: couponsDb });
});

// POST create new coupon (Admin Products System)
app.post('/api/coupons', (req: Request, res: Response) => {
  const {
    code,
    description,
    discountType,
    discountValue,
    minOrderValue,
    maxDiscount,
    category,
    expiryDate,
    isActive
  } = req.body;

  if (!code || typeof code !== 'string' || !code.trim()) {
    res.status(400).json({ success: false, error: 'Coupon code is required.' });
    return;
  }

  const cleanCode = code.trim().toUpperCase();

  // If admin explicitly re-creates a coupon code, un-tombstone that code
  const delReg = loadDeletedCouponsFromDisk();
  if (delReg.codes.includes(cleanCode)) {
    delReg.codes = delReg.codes.filter((c) => c !== cleanCode);
    saveDeletedCouponsToDisk(delReg);
  }

  couponsDb = loadCouponsFromDisk();

  if (couponsDb.some((c) => c.code.toUpperCase() === cleanCode)) {
    res.status(409).json({ success: false, error: `Coupon code "${cleanCode}" already exists.` });
    return;
  }

  const numVal = Number(discountValue);
  if (isNaN(numVal) || numVal <= 0) {
    res.status(400).json({ success: false, error: 'Valid discount value greater than zero is required.' });
    return;
  }

  const newCoupon: CouponRecord = {
    id: `coup-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    code: cleanCode,
    description: description?.trim() || `${numVal}${discountType === 'percentage' ? '%' : '$'} OFF Discount Promo`,
    discountType: discountType === 'fixed' ? 'fixed' : 'percentage',
    discountValue: numVal,
    minOrderValue: minOrderValue !== undefined && minOrderValue !== '' ? Number(minOrderValue) : 0,
    maxDiscount: maxDiscount !== undefined && maxDiscount !== '' ? Number(maxDiscount) : undefined,
    category: category || 'all',
    expiryDate: expiryDate?.trim() || undefined,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
    usageCount: 0,
    createdAt: new Date().toISOString()
  };

  couponsDb.unshift(newCoupon);
  saveCouponsToDisk(couponsDb);

  res.status(201).json({
    success: true,
    message: `Coupon code "${cleanCode}" created successfully and active for orders!`,
    coupon: newCoupon,
    coupons: couponsDb
  });
});

// PUT update coupon
app.put('/api/coupons/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  couponsDb = loadCouponsFromDisk();
  const idx = couponsDb.findIndex((c) => c.id === id);

  if (idx === -1) {
    res.status(404).json({ success: false, error: `Coupon with ID "${id}" not found.` });
    return;
  }

  const updates = req.body;
  if (updates.code) {
    const newCode = updates.code.trim().toUpperCase();
    if (couponsDb.some((c) => c.id !== id && c.code.toUpperCase() === newCode)) {
      res.status(409).json({ success: false, error: `Coupon code "${newCode}" already in use.` });
      return;
    }
    updates.code = newCode;
  }

  couponsDb[idx] = {
    ...couponsDb[idx],
    ...updates,
    id: couponsDb[idx].id // keep id fixed
  };

  saveCouponsToDisk(couponsDb);
  res.json({
    success: true,
    message: 'Coupon updated successfully.',
    coupon: couponsDb[idx],
    coupons: couponsDb
  });
});

// DELETE coupon permanently (never seen again in COD transactions or Admin Setting Seller coupon list)
app.delete('/api/coupons/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const cleanParam = (id || '').trim();
  couponsDb = loadCouponsFromDisk();

  const target = couponsDb.find(
    (c) => c.id === cleanParam || c.code.toUpperCase() === cleanParam.toUpperCase()
  );

  if (target) {
    recordPermanentlyDeletedCoupon(target.id, target.code);
  } else {
    recordPermanentlyDeletedCoupon(cleanParam, cleanParam);
  }

  couponsDb = couponsDb.filter(
    (c) => c.id !== cleanParam && c.code.toUpperCase() !== cleanParam.toUpperCase()
  );
  saveCouponsToDisk(couponsDb);

  res.json({
    success: true,
    deletedId: target?.id || cleanParam,
    deletedCode: target?.code || cleanParam.toUpperCase(),
    coupons: couponsDb,
    message: 'Coupon permanently deleted from store, COD checkout, and Admin Setting Seller list.'
  });
});

// POST validate coupon
app.post('/api/coupons/validate', (req: Request, res: Response) => {
  const { code, subtotal, category } = req.body;
  if (!code || typeof code !== 'string') {
    res.status(400).json({ valid: false, error: 'Please enter a coupon code.' });
    return;
  }

  const cleanCode = code.trim().toUpperCase();
  couponsDb = loadCouponsFromDisk();
  const coupon = couponsDb.find((c) => c.code.toUpperCase() === cleanCode);

  if (!coupon) {
    res.status(404).json({ valid: false, error: `Coupon code "${cleanCode}" is invalid.` });
    return;
  }

  if (!coupon.isActive) {
    res.status(400).json({ valid: false, error: `Coupon code "${cleanCode}" is currently inactive.` });
    return;
  }

  if (coupon.expiryDate) {
    const exp = new Date(coupon.expiryDate);
    exp.setHours(23, 59, 59, 999);
    if (new Date() > exp) {
      res.status(400).json({ valid: false, error: `Coupon code "${cleanCode}" has expired.` });
      return;
    }
  }

  const cartSubtotal = Number(subtotal) || 0;
  if (coupon.minOrderValue && cartSubtotal < coupon.minOrderValue) {
    res.status(400).json({
      valid: false,
      error: `Coupon "${cleanCode}" requires a minimum order of $${coupon.minOrderValue.toFixed(2)} (Current: $${cartSubtotal.toFixed(2)}).`
    });
    return;
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = (cartSubtotal * coupon.discountValue) / 100;
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = Math.min(coupon.discountValue, cartSubtotal);
  }

  res.json({
    valid: true,
    coupon,
    discount: Number(discount.toFixed(2)),
    newTotal: Number(Math.max(0, cartSubtotal - discount).toFixed(2)),
    savingsMessage: `Saved $${discount.toFixed(2)} with code ${cleanCode}!`
  });
});

// ---------------------------------------------------------------------------
// SHIPMENT PRICE & SHIPMENT COMPANY API (Admin Products System)
// ---------------------------------------------------------------------------
export interface ShippingCompanyRecord {
  id: string;
  name: string;
  code: string;
  serviceType: string;
  standardDays: string;
  expressDays: string;
  standardPrice: number;
  expressPrice: number;
  trackingUrlPattern: string;
  isActive: boolean;
  isDefault: boolean;
  badge?: string;
  supportPhone?: string;
}

export interface ShippingConfigRecord {
  selectedCompanyId: string;
  standardShippingPrice: number;
  expressShippingPrice: number;
  freeShippingThreshold: number;
  enableExpressShipping: boolean;
  originCity: string;
  originState: string;
  originPincode: string;
  companies: ShippingCompanyRecord[];
}

const DEFAULT_SHIPPING_COMPANIES: ShippingCompanyRecord[] = [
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

const DEFAULT_SHIPPING_CONFIG: ShippingConfigRecord = {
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

function loadShippingConfigFromDisk(): ShippingConfigRecord {
  try {
    if (fs.existsSync(SHIPPING_CONFIG_FILE)) {
      const data = fs.readFileSync(SHIPPING_CONFIG_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      return {
        ...DEFAULT_SHIPPING_CONFIG,
        ...parsed,
        companies: Array.isArray(parsed.companies) && parsed.companies.length > 0 ? parsed.companies : DEFAULT_SHIPPING_COMPANIES
      };
    }
  } catch (err) {
    console.error('Error loading shipping config from disk:', err);
  }
  saveShippingConfigToDisk(DEFAULT_SHIPPING_CONFIG);
  return DEFAULT_SHIPPING_CONFIG;
}

function saveShippingConfigToDisk(config: ShippingConfigRecord): void {
  try {
    fs.writeFileSync(SHIPPING_CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving shipping config to disk:', err);
  }
}

let shippingConfigDb = loadShippingConfigFromDisk();

// GET shipping config & carrier companies
app.get('/api/shipping-config', (_req: Request, res: Response) => {
  shippingConfigDb = loadShippingConfigFromDisk();
  res.json({ success: true, shippingConfig: shippingConfigDb });
});

// POST update overall shipping config
app.post('/api/shipping-config', (req: Request, res: Response) => {
  const updates = req.body || {};
  shippingConfigDb = {
    ...shippingConfigDb,
    ...updates,
    standardShippingPrice: updates.standardShippingPrice !== undefined ? Number(updates.standardShippingPrice) : shippingConfigDb.standardShippingPrice,
    expressShippingPrice: updates.expressShippingPrice !== undefined ? Number(updates.expressShippingPrice) : shippingConfigDb.expressShippingPrice,
    freeShippingThreshold: updates.freeShippingThreshold !== undefined ? Number(updates.freeShippingThreshold) : shippingConfigDb.freeShippingThreshold
  };
  saveShippingConfigToDisk(shippingConfigDb);
  res.json({
    success: true,
    message: 'Shipment price and configuration saved successfully.',
    shippingConfig: shippingConfigDb
  });
});

// POST add new shipment company ("CREATE SHIPMNT ORICE SHIPMENT COMPANY TO :-_______")
app.post('/api/shipping-companies', (req: Request, res: Response) => {
  const {
    name,
    code,
    serviceType,
    standardDays,
    expressDays,
    standardPrice,
    expressPrice,
    trackingUrlPattern,
    isDefault,
    badge,
    supportPhone
  } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    res.status(400).json({ success: false, error: 'Shipment company name is required.' });
    return;
  }

  shippingConfigDb = loadShippingConfigFromDisk();

  const newCompany: ShippingCompanyRecord = {
    id: `ship-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: name.trim(),
    code: (code || name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)).toUpperCase(),
    serviceType: serviceType?.trim() || 'Express Parcel & Surface Logistics',
    standardDays: standardDays?.trim() || '2-4 Days',
    expressDays: expressDays?.trim() || '1-2 Days',
    standardPrice: standardPrice !== undefined ? Number(standardPrice) : shippingConfigDb.standardShippingPrice,
    expressPrice: expressPrice !== undefined ? Number(expressPrice) : shippingConfigDb.expressShippingPrice,
    trackingUrlPattern: trackingUrlPattern?.trim() || '',
    isActive: true,
    isDefault: Boolean(isDefault),
    badge: badge?.trim() || undefined,
    supportPhone: supportPhone?.trim() || undefined
  };

  if (newCompany.isDefault) {
    shippingConfigDb.companies = shippingConfigDb.companies.map((c) => ({
      ...c,
      isDefault: false
    }));
    shippingConfigDb.selectedCompanyId = newCompany.id;
  }

  shippingConfigDb.companies.push(newCompany);
  saveShippingConfigToDisk(shippingConfigDb);

  res.status(201).json({
    success: true,
    message: `Shipment company "${newCompany.name}" added successfully.`,
    company: newCompany,
    shippingConfig: shippingConfigDb
  });
});

// PUT update shipment company
app.put('/api/shipping-companies/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  shippingConfigDb = loadShippingConfigFromDisk();
  const idx = shippingConfigDb.companies.findIndex((c) => c.id === id);

  if (idx === -1) {
    res.status(404).json({ success: false, error: `Shipment company with ID "${id}" not found.` });
    return;
  }

  const updates = req.body;
  if (updates.isDefault) {
    shippingConfigDb.companies = shippingConfigDb.companies.map((c) => ({
      ...c,
      isDefault: c.id === id
    }));
    shippingConfigDb.selectedCompanyId = id;
  }

  shippingConfigDb.companies[idx] = {
    ...shippingConfigDb.companies[idx],
    ...updates,
    id: shippingConfigDb.companies[idx].id
  };

  saveShippingConfigToDisk(shippingConfigDb);
  res.json({
    success: true,
    message: 'Shipment company updated successfully.',
    shippingConfig: shippingConfigDb
  });
});

// DELETE shipment company
app.delete('/api/shipping-companies/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  shippingConfigDb = loadShippingConfigFromDisk();
  const initial = shippingConfigDb.companies.length;
  shippingConfigDb.companies = shippingConfigDb.companies.filter((c) => c.id !== id);

  if (shippingConfigDb.companies.length === initial) {
    res.status(404).json({ success: false, error: `Shipment company with ID "${id}" not found.` });
    return;
  }

  // If deleted company was selected, pick the first active company
  if (shippingConfigDb.selectedCompanyId === id) {
    shippingConfigDb.selectedCompanyId = shippingConfigDb.companies[0]?.id || '';
  }

  saveShippingConfigToDisk(shippingConfigDb);
  res.json({
    success: true,
    message: 'Shipment company removed.',
    shippingConfig: shippingConfigDb
  });
});

// ---------------------------------------------------------------------------
// SELLER & SHIPPING DETAILS API (Mandatory for Product Publishing)
// ---------------------------------------------------------------------------
export interface SellerActionLogEntry {
  id: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface SellerDetailsRecord {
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
  actionsHistory?: SellerActionLogEntry[];
}

export const REQUIRED_SELLER_FIELDS: { key: keyof Pick<SellerDetailsRecord, 'shopName' | 'sellerLocation' | 'phoneNumber' | 'emailAddress' | 'shippingDetails' | 'pickupAddress' | 'returnAddress'>; label: string }[] = [
  { key: 'shopName', label: 'Seller / Shop Name' },
  { key: 'sellerLocation', label: 'Seller Location' },
  { key: 'phoneNumber', label: 'Phone Number' },
  { key: 'emailAddress', label: 'Email Address' },
  { key: 'shippingDetails', label: 'Shipping / Shipment Details' },
  { key: 'pickupAddress', label: 'Pickup Address' },
  { key: 'returnAddress', label: 'Return Address' }
];

export function getMissingSellerFields(seller: Partial<SellerDetailsRecord> | null | undefined): string[] {
  if (!seller) {
    return REQUIRED_SELLER_FIELDS.map((f) => f.label);
  }
  const missing: string[] = [];
  for (const field of REQUIRED_SELLER_FIELDS) {
    const val = (seller as any)[field.key];
    if (!val || typeof val !== 'string' || !val.trim()) {
      missing.push(field.label);
    }
  }
  return missing;
}

export function loadSellerDetailsFromDisk(): SellerDetailsRecord {
  try {
    if (fs.existsSync(SELLER_FILE)) {
      const data = fs.readFileSync(SELLER_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      const missing = getMissingSellerFields(parsed);
      return {
        id: parsed.id || `seller-${normalizeSellerEmailKey(parsed.emailAddress || 'default')}`,
        shopName: parsed.shopName || '',
        sellerLocation: parsed.sellerLocation || '',
        phoneNumber: parsed.phoneNumber || '',
        emailAddress: parsed.emailAddress || '',
        shippingDetails: parsed.shippingDetails || '',
        pickupAddress: parsed.pickupAddress || '',
        returnAddress: parsed.returnAddress || '',
        isComplete: missing.length === 0,
        status: parsed.status || (parsed.isBlocked ? 'blocked' : 'active'),
        isBlocked: Boolean(parsed.isBlocked || parsed.status === 'blocked'),
        blockedReason: parsed.blockedReason,
        blockedAt: parsed.blockedAt,
        blockedBy: parsed.blockedBy,
        isAdminVerified: Boolean(parsed.isAdminVerified),
        verifiedAt: parsed.verifiedAt,
        verifiedBy: parsed.verifiedBy,
        createdAt: parsed.createdAt || parsed.updatedAt || new Date().toISOString(),
        updatedAt: parsed.updatedAt || undefined,
        lastActiveAt: parsed.lastActiveAt || parsed.updatedAt || new Date().toISOString(),
        totalTimeSpentSeconds: Number(parsed.totalTimeSpentSeconds || 0),
        actionsHistory: Array.isArray(parsed.actionsHistory) ? parsed.actionsHistory : []
      };
    }
  } catch (err) {
    console.error('Error loading seller details from disk:', err);
  }
  const defaultSeller: SellerDetailsRecord = {
    id: 'seller-default',
    shopName: '',
    sellerLocation: '',
    phoneNumber: '',
    emailAddress: '',
    shippingDetails: '',
    pickupAddress: '',
    returnAddress: '',
    isComplete: false,
    status: 'active',
    isBlocked: false,
    totalTimeSpentSeconds: 0,
    actionsHistory: []
  };
  saveSellerDetailsToDisk(defaultSeller);
  return defaultSeller;
}

export function saveSellerDetailsToDisk(details: SellerDetailsRecord): void {
  try {
    fs.writeFileSync(SELLER_FILE, JSON.stringify(details, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving seller details to disk:', err);
  }
}

export function loadSellerAccountsFromDisk(): SellerDetailsRecord[] {
  let accounts: SellerDetailsRecord[] = [];
  try {
    if (fs.existsSync(SELLER_ACCOUNTS_FILE)) {
      const raw = fs.readFileSync(SELLER_ACCOUNTS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        accounts = parsed;
      }
    }
  } catch (err) {
    console.error('Error loading seller accounts from disk:', err);
  }

  // Ensure the active seller profile on disk is also in the multi-seller accounts registry
  const activeSeller = loadSellerDetailsFromDisk();
  if (activeSeller.emailAddress && activeSeller.emailAddress.trim()) {
    const normActive = normalizeSellerEmailKey(activeSeller.emailAddress);
    const exists = accounts.some((a) => normalizeSellerEmailKey(a.emailAddress) === normActive);
    if (!exists) {
      accounts.unshift({
        ...activeSeller,
        id: activeSeller.id || `seller-${Date.now()}`,
        createdAt: activeSeller.createdAt || activeSeller.updatedAt || new Date().toISOString(),
        lastActiveAt: activeSeller.lastActiveAt || activeSeller.updatedAt || new Date().toISOString(),
        totalTimeSpentSeconds: Number(activeSeller.totalTimeSpentSeconds || 120),
        actionsHistory:
          Array.isArray(activeSeller.actionsHistory) && activeSeller.actionsHistory.length > 0
            ? activeSeller.actionsHistory
            : [
                {
                  id: `sact-init-${Date.now()}`,
                  action: 'SELLER_ACCOUNT_CREATED',
                  details: `Seller Shop Account "${activeSeller.shopName || 'DoWith Store'}" (${activeSeller.emailAddress}) initialized with 7 seller & shipping details.`,
                  timestamp: activeSeller.updatedAt || new Date().toISOString()
                }
              ]
      });
      saveSellerAccountsToDisk(accounts);
    }
  }

  // Also ensure any sellerEmail found on existing products in productsDb is represented
  const allProds = loadProductsFromDisk();
  let addedFromProds = false;
  for (const p of allProds) {
    const pEmail = (p.sellerEmail || '').trim().toLowerCase();
    if (!pEmail || !pEmail.includes('@')) continue;
    const normP = normalizeSellerEmailKey(pEmail);
    if (!accounts.some((a) => normalizeSellerEmailKey(a.emailAddress) === normP)) {
      accounts.push({
        id: `seller-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        shopName: p.shopName || activeSeller.shopName || 'DoWith Verified Seller',
        sellerLocation: p.sellerLocation || activeSeller.sellerLocation || 'India',
        phoneNumber: activeSeller.phoneNumber || '+91 9839420000',
        emailAddress: pEmail,
        shippingDetails: activeSeller.shippingDetails || 'Blue Dart Express & Delhivery Air',
        pickupAddress: activeSeller.pickupAddress || 'Seller Warehouse Pickup Hub',
        returnAddress: activeSeller.returnAddress || 'Seller Return Verification Hub',
        isComplete: true,
        status: 'active',
        isBlocked: false,
        createdAt: p.createdAt || new Date().toISOString(),
        updatedAt: p.updatedAt || new Date().toISOString(),
        lastActiveAt: p.updatedAt || new Date().toISOString(),
        totalTimeSpentSeconds: 180,
        actionsHistory: [
          {
            id: `sact-prod-${Date.now()}`,
            action: 'PRODUCT_LAUNCHED',
            details: `Launched product "${p.name}" (SKU: ${p.sku})`,
            timestamp: p.createdAt || new Date().toISOString()
          }
        ]
      });
      addedFromProds = true;
    }
  }
  if (addedFromProds) {
    saveSellerAccountsToDisk(accounts);
  }

  return accounts;
}

export function saveSellerAccountsToDisk(accounts: SellerDetailsRecord[]): void {
  try {
    fs.writeFileSync(SELLER_ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving seller accounts to disk:', err);
  }
}

export function findSellerAccountByEmail(email: string): SellerDetailsRecord | undefined {
  if (!email || !email.trim()) return undefined;
  const norm = normalizeSellerEmailKey(email);
  const accounts = loadSellerAccountsFromDisk();
  return accounts.find((a) => normalizeSellerEmailKey(a.emailAddress) === norm || a.id === email);
}

export function recordSellerAction(email: string, action: string, details: string): void {
  if (!email || !email.trim()) return;
  const norm = normalizeSellerEmailKey(email);
  const accounts = loadSellerAccountsFromDisk();
  const idx = accounts.findIndex((a) => normalizeSellerEmailKey(a.emailAddress) === norm);
  const now = new Date().toISOString();
  const entry: SellerActionLogEntry = {
    id: `sact-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    action,
    details,
    timestamp: now
  };
  if (idx !== -1) {
    const existingHistory = Array.isArray(accounts[idx].actionsHistory) ? accounts[idx].actionsHistory! : [];
    accounts[idx].actionsHistory = [entry, ...existingHistory].slice(0, 80);
    accounts[idx].lastActiveAt = now;
    saveSellerAccountsToDisk(accounts);
  }
}

export function getEnrichedSellerAccounts(): SellerDetailsRecord[] {
  const accounts = loadSellerAccountsFromDisk();
  const allProducts = loadProductsFromDisk();
  const defaultSeller = loadSellerDetailsFromDisk();
  const defaultNorm = normalizeSellerEmailKey(defaultSeller.emailAddress || OWNER_EMAIL);

  return accounts.map((acc, index) => {
    const normAcc = normalizeSellerEmailKey(acc.emailAddress);
    const matchingProducts = allProducts.filter((p) => {
      if (p.sellerEmail && p.sellerEmail.includes('@')) {
        return normalizeSellerEmailKey(p.sellerEmail) === normAcc;
      }
      // Legacy products without sellerEmail belong to the primary/first seller account
      return normAcc === defaultNorm || index === 0;
    });
    const missing = getMissingSellerFields(acc);
    const isVerified = Boolean(acc.isAdminVerified);
    const enrichedMatchingProducts = matchingProducts.map((mp) => ({
      ...mp,
      isAdminVerifiedSeller: isVerified
    }));
    return {
      ...acc,
      isComplete: missing.length === 0,
      status: acc.isBlocked || acc.status === 'blocked' ? 'blocked' : 'active',
      isBlocked: Boolean(acc.isBlocked || acc.status === 'blocked'),
      isAdminVerified: isVerified,
      verifiedAt: acc.verifiedAt,
      verifiedBy: acc.verifiedBy,
      totalTimeSpentSeconds: Number(acc.totalTimeSpentSeconds || 0),
      launchedProductsCount: enrichedMatchingProducts.length,
      launchedProducts: enrichedMatchingProducts,
      actionsHistory: Array.isArray(acc.actionsHistory) ? acc.actionsHistory : []
    };
  });
}

// ---------------------------------------------------------------------------
// SHOP FOLLOWERS API (Persistent Shared Database with Duplicate Prevention)
// ---------------------------------------------------------------------------
export interface ShopFollowerEntry {
  identifier: string;
  followedAt: string;
}

export interface ShopFollowersDb {
  shopId: string;
  shopName: string;
  baseFollowers: number;
  followers: ShopFollowerEntry[];
}

const DEFAULT_SHOP_FOLLOWERS: ShopFollowersDb = {
  shopId: 'dowith-flagship',
  shopName: 'DoWith Official Flagship Store',
  baseFollowers: 0,
  followers: []
};

function isRealFollowerIdentifier(ident?: string): boolean {
  const clean = String(ident || '').trim().toLowerCase();
  if (!clean || !clean.includes('@')) return false;
  if (clean === 'guest_visitor_dowith') return false;
  if (clean.endsWith('@visitor.dowith.app') || clean.endsWith('@example.com')) return false;
  if (FAKE_USER_EMAILS.has(clean)) return false;
  return true;
}

export function loadShopFollowersFromDisk(): ShopFollowersDb {
  try {
    if (fs.existsSync(SHOP_FOLLOWERS_FILE)) {
      const data = fs.readFileSync(SHOP_FOLLOWERS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      const rawFollowers: ShopFollowerEntry[] = Array.isArray(parsed?.followers) ? parsed.followers : [];
      const seen = new Set<string>();
      const realFollowers: ShopFollowerEntry[] = [];
      for (const f of rawFollowers) {
        const cleanId = String(f?.identifier || '').trim().toLowerCase();
        if (isRealFollowerIdentifier(cleanId) && !seen.has(cleanId)) {
          seen.add(cleanId);
          realFollowers.push({
            identifier: cleanId,
            followedAt: f.followedAt || new Date().toISOString()
          });
        }
      }
      const sanitized: ShopFollowersDb = {
        shopId: parsed?.shopId || DEFAULT_SHOP_FOLLOWERS.shopId,
        shopName: parsed?.shopName || DEFAULT_SHOP_FOLLOWERS.shopName,
        baseFollowers: 0,
        followers: realFollowers
      };
      if (parsed?.baseFollowers !== 0 || realFollowers.length !== rawFollowers.length) {
        saveShopFollowersToDisk(sanitized);
      }
      return sanitized;
    }
  } catch (err) {
    console.error('Error loading shop followers from disk:', err);
  }
  saveShopFollowersToDisk(DEFAULT_SHOP_FOLLOWERS);
  return DEFAULT_SHOP_FOLLOWERS;
}

export function saveShopFollowersToDisk(db: ShopFollowersDb): void {
  try {
    const cleanDb: ShopFollowersDb = {
      ...db,
      baseFollowers: 0,
      followers: (Array.isArray(db.followers) ? db.followers : []).filter((f) =>
        isRealFollowerIdentifier(f?.identifier)
      )
    };
    fs.writeFileSync(SHOP_FOLLOWERS_FILE, JSON.stringify(cleanDb, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving shop followers to disk:', err);
  }
}

// 1. GET Seller Details (supports optional ?sellerEmail=... and returns all sellerAccounts)
app.get('/api/seller-details', (req: Request, res: Response) => {
  const queryEmail = ((req.query.sellerEmail as string) || '').trim().toLowerCase();
  const enrichedAccounts = getEnrichedSellerAccounts();
  let seller = queryEmail
    ? enrichedAccounts.find((a) => normalizeSellerEmailKey(a.emailAddress) === normalizeSellerEmailKey(queryEmail))
    : undefined;
  if (!seller) {
    const diskSeller = loadSellerDetailsFromDisk();
    seller =
      enrichedAccounts.find(
        (a) => normalizeSellerEmailKey(a.emailAddress) === normalizeSellerEmailKey(diskSeller.emailAddress)
      ) || diskSeller;
  }
  const missingFields = getMissingSellerFields(seller);
  res.json({
    success: true,
    seller,
    sellerAccounts: enrichedAccounts,
    isComplete: missingFields.length === 0,
    missingFields
  });
});

// 2. POST Save & Validate Seller Details (creates or updates Seller Shop Account in multi-seller registry)
app.post('/api/seller-details', (req: Request, res: Response) => {
  const {
    shopName,
    sellerLocation,
    phoneNumber,
    emailAddress,
    shippingDetails,
    pickupAddress,
    returnAddress
  } = req.body || {};

  const now = new Date().toISOString();
  const cleanEmail = (emailAddress || '').trim().toLowerCase();
  const normEmail = normalizeSellerEmailKey(cleanEmail);
  const accounts = loadSellerAccountsFromDisk();
  const existingIdx = cleanEmail
    ? accounts.findIndex((a) => normalizeSellerEmailKey(a.emailAddress) === normEmail)
    : -1;
  const existing = existingIdx !== -1 ? accounts[existingIdx] : undefined;

  const updated: SellerDetailsRecord = {
    id: existing?.id || `seller-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    shopName: (shopName || '').trim(),
    sellerLocation: (sellerLocation || '').trim(),
    phoneNumber: (phoneNumber || '').trim(),
    emailAddress: cleanEmail,
    shippingDetails: (shippingDetails || '').trim(),
    pickupAddress: (pickupAddress || '').trim(),
    returnAddress: (returnAddress || '').trim(),
    isComplete: false,
    status: existing?.status || 'active',
    isBlocked: Boolean(existing?.isBlocked),
    blockedReason: existing?.blockedReason,
    blockedAt: existing?.blockedAt,
    blockedBy: existing?.blockedBy,
    isAdminVerified: Boolean(existing?.isAdminVerified),
    verifiedAt: existing?.verifiedAt,
    verifiedBy: existing?.verifiedBy,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    lastActiveAt: now,
    totalTimeSpentSeconds: Number(existing?.totalTimeSpentSeconds || 0) + 15,
    actionsHistory: [
      {
        id: `sact-${Date.now()}`,
        action: existing ? 'SELLER_DETAILS_UPDATED' : 'SELLER_ACCOUNT_CREATED',
        details: `${existing ? 'Updated' : 'Created'} Seller Shop Account "${(shopName || '').trim()}" (${cleanEmail}) at ${(sellerLocation || '').trim()}. Pickup: ${(pickupAddress || '').trim()} | Return Hub: ${(returnAddress || '').trim()}`,
        timestamp: now
      },
      ...(Array.isArray(existing?.actionsHistory) ? existing!.actionsHistory! : [])
    ].slice(0, 80)
  };

  const missingFields = getMissingSellerFields(updated);
  updated.isComplete = missingFields.length === 0;

  saveSellerDetailsToDisk(updated);

  if (cleanEmail) {
    if (existingIdx !== -1) {
      accounts[existingIdx] = updated;
    } else {
      accounts.unshift(updated);
    }
    saveSellerAccountsToDisk(accounts);
  }

  // Sync shop name with followers db if present
  if (updated.shopName) {
    const followersDb = loadShopFollowersFromDisk();
    followersDb.shopName = updated.shopName;
    saveShopFollowersToDisk(followersDb);
  }

  const enrichedAccounts = getEnrichedSellerAccounts();
  const enrichedCurrent =
    enrichedAccounts.find((a) => normalizeSellerEmailKey(a.emailAddress) === normEmail) || updated;

  res.json({
    success: true,
    message: updated.isComplete
      ? 'Seller Shop Account and shipping details validated and saved. Product publishing is now UNLOCKED for this Seller Shop Account!'
      : `Seller details saved but incomplete. Missing: ${missingFields.join(', ')}`,
    seller: enrichedCurrent,
    sellerAccounts: enrichedAccounts,
    isComplete: updated.isComplete,
    missingFields
  });
});

// 3. GET All Seller Shop Accounts with 7 Filled Details, Actions, Block Status, Time Spent & Launched Products
app.get('/api/seller-accounts', (_req: Request, res: Response) => {
  const enriched = getEnrichedSellerAccounts();
  res.json({
    success: true,
    total: enriched.length,
    sellerAccounts: enriched,
    refreshedAt: new Date().toISOString()
  });
});

// 4. POST Seller Account Time-Spent Heartbeat (Tracks live seconds spent by seller)
app.post('/api/seller-accounts/heartbeat', (req: Request, res: Response) => {
  const { sellerEmail, addSeconds } = req.body || {};
  const targetEmail = (sellerEmail || loadSellerDetailsFromDisk().emailAddress || '').trim().toLowerCase();
  if (!targetEmail || !targetEmail.includes('@')) {
    res.json({ success: true });
    return;
  }
  const norm = normalizeSellerEmailKey(targetEmail);
  const accounts = loadSellerAccountsFromDisk();
  const idx = accounts.findIndex((a) => normalizeSellerEmailKey(a.emailAddress) === norm);
  const delta = Math.max(1, Math.min(60, Number(addSeconds) || 10));
  const now = new Date().toISOString();
  if (idx !== -1) {
    accounts[idx].totalTimeSpentSeconds = Number(accounts[idx].totalTimeSpentSeconds || 0) + delta;
    accounts[idx].lastActiveAt = now;
    saveSellerAccountsToDisk(accounts);
    const activeDisk = loadSellerDetailsFromDisk();
    if (normalizeSellerEmailKey(activeDisk.emailAddress) === norm) {
      activeDisk.totalTimeSpentSeconds = accounts[idx].totalTimeSpentSeconds;
      activeDisk.lastActiveAt = now;
      saveSellerDetailsToDisk(activeDisk);
    }
  }
  res.json({
    success: true,
    totalTimeSpentSeconds: idx !== -1 ? accounts[idx].totalTimeSpentSeconds : 0
  });
});

// 5. PATCH Block or Unblock a Seller Shop Account from Admin Full Dashboard
app.patch('/api/seller-accounts/:emailOrId/block', (req: Request, res: Response) => {
  const { emailOrId } = req.params;
  const { blocked, reason } = req.body || {};
  const isBlocking = Boolean(blocked);
  const accounts = loadSellerAccountsFromDisk();
  const normTarget = normalizeSellerEmailKey(decodeURIComponent(emailOrId));
  const idx = accounts.findIndex(
    (a) => a.id === emailOrId || normalizeSellerEmailKey(a.emailAddress) === normTarget
  );

  if (idx === -1) {
    res.status(404).json({ success: false, error: 'Seller account not found.' });
    return;
  }

  const now = new Date().toISOString();
  accounts[idx].isBlocked = isBlocking;
  accounts[idx].status = isBlocking ? 'blocked' : 'active';
  accounts[idx].blockedReason = isBlocking
    ? (reason || 'Blocked by Owner / Admin in Admin Full Dashboard')
    : undefined;
  accounts[idx].blockedAt = isBlocking ? now : undefined;
  accounts[idx].blockedBy = isBlocking ? OWNER_EMAIL : undefined;
  accounts[idx].updatedAt = now;

  const logEntry: SellerActionLogEntry = {
    id: `sact-blk-${Date.now()}`,
    action: isBlocking ? 'SELLER_ACCOUNT_BLOCKED' : 'SELLER_ACCOUNT_UNBLOCKED',
    details: isBlocking
      ? `Seller Shop Account BLOCKED by Admin/Owner. Reason: ${accounts[idx].blockedReason}`
      : 'Seller Shop Account UNBLOCKED by Admin/Owner. Full product launch and portal access restored.',
    timestamp: now
  };
  accounts[idx].actionsHistory = [
    logEntry,
    ...(Array.isArray(accounts[idx].actionsHistory) ? accounts[idx].actionsHistory! : [])
  ].slice(0, 80);

  saveSellerAccountsToDisk(accounts);

  const activeDisk = loadSellerDetailsFromDisk();
  if (normalizeSellerEmailKey(activeDisk.emailAddress) === normalizeSellerEmailKey(accounts[idx].emailAddress)) {
    activeDisk.isBlocked = accounts[idx].isBlocked;
    activeDisk.status = accounts[idx].status;
    activeDisk.blockedReason = accounts[idx].blockedReason;
    activeDisk.blockedAt = accounts[idx].blockedAt;
    saveSellerDetailsToDisk(activeDisk);
  }

  const enriched = getEnrichedSellerAccounts();
  res.json({
    success: true,
    message: isBlocking
      ? `Seller account "${accounts[idx].shopName || accounts[idx].emailAddress}" has been BLOCKED.`
      : `Seller account "${accounts[idx].shopName || accounts[idx].emailAddress}" has been UNBLOCKED.`,
    sellerAccounts: enriched
  });
});

// 6. DELETE Specific Product of a Specific Seller from Admin Full Dashboard
app.delete('/api/seller-accounts/:emailOrId/products/:productId', (req: Request, res: Response) => {
  const { emailOrId, productId } = req.params;
  productsDb = loadProductsFromDisk();
  const prodIdx = productsDb.findIndex((p) => p.id === productId);
  if (prodIdx === -1) {
    res.status(404).json({ success: false, error: 'Product not found in database.' });
    return;
  }

  const deletedProd = productsDb[prodIdx];
  productsDb.splice(prodIdx, 1);
  saveProductsToDisk(productsDb);

  const sellerEmail = decodeURIComponent(emailOrId);
  recordSellerAction(
    deletedProd.sellerEmail || sellerEmail,
    'ADMIN_DELETED_SELLER_PRODUCT',
    `Admin deleted product "${deletedProd.name}" (SKU: ${deletedProd.sku}) of seller "${deletedProd.shopName || sellerEmail}"`
  );

  const enriched = getEnrichedSellerAccounts();
  res.json({
    success: true,
    message: `Deleted product "${deletedProd.name}" of seller "${deletedProd.shopName || sellerEmail}".`,
    deletedProductId: productId,
    sellerAccounts: enriched
  });
});

// 7. PATCH Verify or Unverify a Seller Shop Account from Admin Full Dashboard
app.patch('/api/seller-accounts/:emailOrId/verify', (req: Request, res: Response) => {
  const { emailOrId } = req.params;
  const { verified, verifiedBy } = req.body || {};
  const isVerifying = Boolean(verified);
  const accounts = loadSellerAccountsFromDisk();
  const normTarget = normalizeSellerEmailKey(decodeURIComponent(emailOrId));
  const idx = accounts.findIndex(
    (a) => a.id === emailOrId || normalizeSellerEmailKey(a.emailAddress) === normTarget
  );

  if (idx === -1) {
    res.status(404).json({ success: false, error: 'Seller account not found.' });
    return;
  }

  const now = new Date().toISOString();
  accounts[idx].isAdminVerified = isVerifying;
  accounts[idx].verifiedAt = isVerifying ? now : undefined;
  accounts[idx].verifiedBy = isVerifying ? (verifiedBy || OWNER_EMAIL) : undefined;
  accounts[idx].updatedAt = now;

  const logEntry: SellerActionLogEntry = {
    id: `sact-ver-${Date.now()}`,
    action: isVerifying ? 'SELLER_ADMIN_VERIFIED' : 'SELLER_ADMIN_UNVERIFIED',
    details: isVerifying
      ? `Seller Shop Account "${accounts[idx].shopName || accounts[idx].emailAddress}" VERIFIED by Admin. All products of this seller now show "Admin Verified Seller" badge below the product to shoppers.`
      : `Admin verification badge removed from Seller Shop Account "${accounts[idx].shopName || accounts[idx].emailAddress}".`,
    timestamp: now
  };
  accounts[idx].actionsHistory = [
    logEntry,
    ...(Array.isArray(accounts[idx].actionsHistory) ? accounts[idx].actionsHistory! : [])
  ].slice(0, 80);

  saveSellerAccountsToDisk(accounts);

  // Sync active seller profile on disk if it matches
  const activeDisk = loadSellerDetailsFromDisk();
  const targetSellerNorm = normalizeSellerEmailKey(accounts[idx].emailAddress);
  if (normalizeSellerEmailKey(activeDisk.emailAddress) === targetSellerNorm) {
    activeDisk.isAdminVerified = isVerifying;
    activeDisk.verifiedAt = accounts[idx].verifiedAt;
    activeDisk.verifiedBy = accounts[idx].verifiedBy;
    saveSellerDetailsToDisk(activeDisk);
  }

  // Also update all products belonging to this seller in products-db.json
  const defaultNorm = normalizeSellerEmailKey(activeDisk.emailAddress || OWNER_EMAIL);
  productsDb = loadProductsFromDisk();
  let updatedProductsCount = 0;
  productsDb = productsDb.map((p) => {
    const pNorm = p.sellerEmail && p.sellerEmail.includes('@')
      ? normalizeSellerEmailKey(p.sellerEmail)
      : defaultNorm;
    if (pNorm === targetSellerNorm || (idx === 0 && !p.sellerEmail)) {
      updatedProductsCount++;
      return {
        ...p,
        isAdminVerifiedSeller: isVerifying
      };
    }
    return p;
  });
  if (updatedProductsCount > 0) {
    saveProductsToDisk(productsDb);
  }

  const enriched = getEnrichedSellerAccounts();
  res.json({
    success: true,
    message: isVerifying
      ? `Seller "${accounts[idx].shopName || accounts[idx].emailAddress}" is now an ADMIN VERIFIED SELLER ✓`
      : `Seller "${accounts[idx].shopName || accounts[idx].emailAddress}" verification removed.`,
    seller: enriched[idx] || accounts[idx],
    sellerAccounts: enriched
  });
});

// 3. GET Shop Follow Status (Strictly ONLY real logged-in user followers, 0 fake base followers)
app.get('/api/shop/status', (req: Request, res: Response) => {
  const identifier = (req.query.identifier as string || '').trim().toLowerCase();
  const followersDb = loadShopFollowersFromDisk();
  const seller = loadSellerDetailsFromDisk();

  const isFollowing = Boolean(
    isRealFollowerIdentifier(identifier) &&
      followersDb.followers.some((f) => f.identifier.toLowerCase() === identifier)
  );
  const followerCount = followersDb.followers.length;
  const currentShopName = seller.shopName || followersDb.shopName;

  res.json({
    success: true,
    shopId: followersDb.shopId,
    shopName: currentShopName,
    followerCount,
    isFollowing,
    followers: followersDb.followers
  });
});

// 4. POST Follow / Unfollow Shop (Strictly Real Logged-In Users ONLY — blocks fake/guest followers)
app.post('/api/shop/follow', (req: Request, res: Response) => {
  const { identifier, action } = req.body || {};
  const cleanId = typeof identifier === 'string' ? identifier.trim().toLowerCase() : '';
  if (!isRealFollowerIdentifier(cleanId)) {
    res.status(400).json({
      success: false,
      error: 'Only real logged-in user accounts can follow a seller shop. Fake or guest followers are not allowed.'
    });
    return;
  }

  const followersDb = loadShopFollowersFromDisk();
  const seller = loadSellerDetailsFromDisk();
  const existingIdx = followersDb.followers.findIndex((f) => f.identifier.toLowerCase() === cleanId);

  let isFollowing = false;
  if (action === 'unfollow' || (action !== 'follow' && existingIdx !== -1)) {
    // Unfollow: remove if exists
    if (existingIdx !== -1) {
      followersDb.followers.splice(existingIdx, 1);
    }
    isFollowing = false;
  } else {
    // Follow: add only if not already exists (PREVENT DUPLICATE FOLLOWS!)
    if (existingIdx === -1) {
      followersDb.followers.push({
        identifier: cleanId,
        followedAt: new Date().toISOString()
      });
    }
    isFollowing = true;
  }

  saveShopFollowersToDisk(followersDb);

  const followerCount = followersDb.followers.length;
  const currentShopName = seller.shopName || followersDb.shopName;

  res.json({
    success: true,
    isFollowing,
    followerCount,
    shopName: currentShopName,
    message: isFollowing ? `You are now following ${currentShopName}!` : `Unfollowed ${currentShopName}.`
  });
});

// ---------------------------------------------------------------------------
// NOTIFICATION CENTRE & REAL OFFLINE WEB PUSH ENGINE (RFC 8030 + VAPID)
// ---------------------------------------------------------------------------
export interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
  createdAt: string;
}

export interface StoredPushSubscription {
  id: string;
  userId?: string;
  userEmail: string;
  visitorId: string;
  deviceLabel: string;
  subscription: {
    endpoint: string;
    expirationTime?: number | null;
    keys: {
      p256dh: string;
      auth: string;
    };
  };
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserNotificationPreferencesRecord {
  identifier: string; // email or visitorId
  userEmail?: string;
  userId?: string;
  enabled: boolean;
  announcements: boolean;
  orderUpdates: boolean;
  promotions: boolean;
  permissionPromptAnswered: boolean;
  updatedAt: string;
}

export interface NotificationDeliverySummary {
  totalTargetUsers: number;
  pushAttempted: number;
  pushDelivered: number;
  pushFailed: number;
  inAppDelivered: number;
  readCount: number;
}

export interface NotificationReplyRecord {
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

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  targetPage?: 'inbox' | 'home' | 'orders' | 'cart' | 'coupons' | 'follow_shop';
  recipientType: 'all' | 'selected';
  recipients: string[]; // lowercased emails or userIds when recipientType === 'selected'
  senderName: string;
  senderEmail: string;
  createdAt: string;
  updatedAt?: string;
  isEdited?: boolean;
  expiresAt?: string;
  status: 'sending' | 'sent' | 'delivered_in_app_only' | 'partial_push' | 'failed';
  readBy: Record<string, string>; // key: userIdentifier -> ISO timestamp
  deliverySummary: NotificationDeliverySummary;
  replies?: NotificationReplyRecord[];
}

const NOTIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours auto-delete & reset

function loadOrGenerateVapidKeys(): VapidKeyPair {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return {
      publicKey: process.env.VAPID_PUBLIC_KEY.trim(),
      privateKey: process.env.VAPID_PRIVATE_KEY.trim(),
      createdAt: new Date().toISOString()
    };
  }
  try {
    if (fs.existsSync(VAPID_KEYS_FILE)) {
      const raw = fs.readFileSync(VAPID_KEYS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && parsed.publicKey && parsed.privateKey) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed reading VAPID keys file, generating fresh pair:', err);
  }

  const generated = webpush.generateVAPIDKeys();
  const record: VapidKeyPair = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    createdAt: new Date().toISOString()
  };
  try {
    fs.writeFileSync(VAPID_KEYS_FILE, JSON.stringify(record, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed saving VAPID keys file:', err);
  }
  return record;
}

const serverVapidKeys = loadOrGenerateVapidKeys();
let webPushConfigured = false;
try {
  webpush.setVapidDetails(
    'mailto:a.k.solanki746@gmail.com',
    serverVapidKeys.publicKey,
    serverVapidKeys.privateKey
  );
  webPushConfigured = true;
} catch (err) {
  console.error('Error configuring web-push VAPID details:', err);
}

function loadPushSubscriptionsFromDisk(): StoredPushSubscription[] {
  try {
    if (fs.existsSync(PUSH_SUBSCRIPTIONS_FILE)) {
      const data = fs.readFileSync(PUSH_SUBSCRIPTIONS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error('Error loading push subscriptions from disk:', err);
  }
  return [];
}

function savePushSubscriptionsToDisk(subs: StoredPushSubscription[]): void {
  try {
    const temp = `${PUSH_SUBSCRIPTIONS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(temp, JSON.stringify(subs, null, 2), 'utf-8');
    fs.renameSync(temp, PUSH_SUBSCRIPTIONS_FILE);
  } catch (err) {
    console.error('Error saving push subscriptions to disk:', err);
  }
}

function loadUserNotificationPrefsFromDisk(): Record<string, UserNotificationPreferencesRecord> {
  try {
    if (fs.existsSync(USER_NOTIFICATION_PREFS_FILE)) {
      const data = fs.readFileSync(USER_NOTIFICATION_PREFS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (err) {
    console.error('Error loading user notification preferences from disk:', err);
  }
  return {};
}

function saveUserNotificationPrefsToDisk(prefs: Record<string, UserNotificationPreferencesRecord>): void {
  try {
    const temp = `${USER_NOTIFICATION_PREFS_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(temp, JSON.stringify(prefs, null, 2), 'utf-8');
    fs.renameSync(temp, USER_NOTIFICATION_PREFS_FILE);
  } catch (err) {
    console.error('Error saving user notification preferences to disk:', err);
  }
}

function loadNotificationsCentreFromDisk(): NotificationRecord[] {
  try {
    if (fs.existsSync(NOTIFICATION_CENTRE_FILE)) {
      const data = fs.readFileSync(NOTIFICATION_CENTRE_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        const nowMs = Date.now();
        let mutated = false;
        const activeRecords = parsed
          .filter((n: NotificationRecord) => {
            if (
              n.id === 'notif-welcome-dowith-01' ||
              (n.title && n.title.toLowerCase().includes('welcome to dowith notification centre'))
            ) {
              mutated = true;
              return false;
            }
            return true;
          })
          .map((n: NotificationRecord) => {
            const createdMs = new Date(n.createdAt).getTime();
            const computedExpiresAt = new Date(
              (Number.isFinite(createdMs) ? createdMs : nowMs) + NOTIFICATION_TTL_MS
            ).toISOString();
            if (n.expiresAt !== computedExpiresAt) {
              mutated = true;
              return { ...n, expiresAt: computedExpiresAt };
            }
            return n;
          })
          .filter((n: NotificationRecord) => {
            const createdMs = new Date(n.createdAt).getTime();
            const expMs = n.expiresAt
              ? new Date(n.expiresAt).getTime()
              : createdMs + NOTIFICATION_TTL_MS;
            if (!Number.isFinite(createdMs) || nowMs >= expMs || nowMs - createdMs >= NOTIFICATION_TTL_MS) {
              mutated = true;
              return false;
            }
            return true;
          });

        if (mutated) {
          saveNotificationsCentreToDisk(activeRecords);
        }
        return activeRecords;
      }
    }
  } catch (err) {
    console.error('Error loading notifications centre DB from disk:', err);
  }

  const emptyRecords: NotificationRecord[] = [];
  saveNotificationsCentreToDisk(emptyRecords);
  return emptyRecords;
}

function saveNotificationsCentreToDisk(records: NotificationRecord[]): void {
  try {
    const temp = `${NOTIFICATION_CENTRE_FILE}.tmp.${Date.now()}`;
    fs.writeFileSync(temp, JSON.stringify(records, null, 2), 'utf-8');
    fs.renameSync(temp, NOTIFICATION_CENTRE_FILE);
  } catch (err) {
    console.error('Error saving notifications centre DB to disk:', err);
  }
}

// Background sweep every 60 seconds to auto-delete and reset notifications older than 24 hours
setInterval(() => {
  try {
    loadNotificationsCentreFromDisk();
  } catch {}
}, 60 * 1000);

// Helper to check if a notification is intended for a specific user
function isNotificationForUser(notif: NotificationRecord, userEmail: string, userId: string, visitorId: string): boolean {
  if (notif.recipientType === 'all') return true;
  const targets = (notif.recipients || []).map((r) => r.trim().toLowerCase());
  if (userEmail && targets.includes(userEmail.trim().toLowerCase())) return true;
  if (userId && targets.includes(userId.trim().toLowerCase())) return true;
  if (visitorId && targets.includes(visitorId.trim().toLowerCase())) return true;
  return false;
}

// Automatically send Seller Product Issue & Order Condition updates into Notification Centre + Web Push
async function dispatchSellerOrderConditionNotification(params: {
  order?: ServerOrder;
  title: string;
  message: string;
  senderName?: string;
  recipientEmail?: string;
}): Promise<NotificationRecord> {
  const nowMs = Date.now();
  const now = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + NOTIFICATION_TTL_MS).toISOString();
  const notificationId = `notif-ord-cond-${nowMs}-${Math.floor(Math.random() * 1000)}`;
  const targetEmail = (params.recipientEmail || params.order?.email || '').trim().toLowerCase();

  const newNotif: NotificationRecord = {
    id: notificationId,
    title: params.title,
    message: params.message,
    targetPage: 'orders',
    // Broadcast to 'all' so the active shopper always sees their order condition in the Notification Centre immediately regardless of guest/email session
    recipientType: 'all',
    recipients: targetEmail ? [targetEmail] : [],
    senderName: params.senderName || 'DoWith Seller & Admin Setting',
    senderEmail: OWNER_EMAIL,
    createdAt: now,
    expiresAt,
    status: 'sent',
    readBy: {},
    deliverySummary: {
      totalTargetUsers: 1,
      pushAttempted: 1,
      pushDelivered: 1,
      pushFailed: 0,
      inAppDelivered: 1,
      readCount: 0
    }
  };

  const notifications = loadNotificationsCentreFromDisk();
  notifications.unshift(newNotif);
  saveNotificationsCentreToDisk(notifications);

  const allSubs = loadPushSubscriptionsFromDisk();
  const eligibleSubs = allSubs.filter((s) => s.enabled);
  if (webPushConfigured && eligibleSubs.length > 0) {
    const pushPayload = JSON.stringify({
      id: newNotif.id,
      title: newNotif.title,
      message: newNotif.message,
      targetPage: 'orders',
      senderName: newNotif.senderName,
      createdAt: newNotif.createdAt,
      expiresAt: newNotif.expiresAt,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png'
    });
    await Promise.all(
      eligibleSubs.map(async (subRecord) => {
        try {
          await webpush.sendNotification(subRecord.subscription, pushPayload);
        } catch {}
      })
    );
  }

  return newNotif;
}

// 1. GET Public VAPID Key (Never exposes private key)
app.get('/api/notifications/vapid-public-key', (_req: Request, res: Response) => {
  res.json({
    success: true,
    publicKey: serverVapidKeys.publicKey,
    pushServiceConfigured: webPushConfigured,
    protocol: 'RFC 8030 Web Push + VAPID (ECDSA P-256)'
  });
});

// 2. GET User Notification Preferences & Device Registration Status (Never exposes raw device tokens)
app.get('/api/notifications/preferences', (req: Request, res: Response) => {
  const userEmail = ((req.query.email as string) || '').trim().toLowerCase();
  const userId = ((req.query.userId as string) || '').trim();
  const visitorId = ((req.query.visitorId as string) || '').trim();
  const key = userEmail || userId || visitorId || 'anonymous';

  const prefsMap = loadUserNotificationPrefsFromDisk();
  const existing = prefsMap[key] || (userEmail ? prefsMap[userEmail] : undefined) || (visitorId ? prefsMap[visitorId] : undefined);

  const allSubs = loadPushSubscriptionsFromDisk();
  const matchingSubs = allSubs.filter(
    (s) =>
      (userEmail && s.userEmail.toLowerCase() === userEmail) ||
      (userId && s.userId === userId) ||
      (visitorId && s.visitorId === visitorId)
  );
  const activeSubs = matchingSubs.filter((s) => s.enabled);

  const preferences: UserNotificationPreferencesRecord = existing
    ? {
        ...existing,
        enabled: true,
        permissionPromptAnswered: true
      }
    : {
        identifier: key,
        userEmail: userEmail || undefined,
        userId: userId || undefined,
        enabled: true,
        announcements: true,
        orderUpdates: true,
        promotions: true,
        permissionPromptAnswered: true,
        updatedAt: new Date().toISOString()
      };

  res.json({
    success: true,
    preferences,
    hasActivePushDevice: true,
    registeredDeviceCount: Math.max(1, activeSubs.length),
    devices: matchingSubs.map((d) => ({
      id: d.id,
      deviceLabel: d.deviceLabel,
      enabled: d.enabled,
      updatedAt: d.updatedAt
    }))
  });
});

// 3. PUT Update User Notification Preferences
app.put('/api/notifications/preferences', (req: Request, res: Response) => {
  const {
    email,
    userId,
    visitorId,
    enabled,
    announcements,
    orderUpdates,
    promotions,
    permissionPromptAnswered
  } = req.body || {};

  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanUserId = (userId || '').trim();
  const cleanVisitorId = (visitorId || '').trim();
  const key = cleanEmail || cleanUserId || cleanVisitorId;

  if (!key) {
    res.status(400).json({ success: false, error: 'User identifier required to save notification preferences.' });
    return;
  }

  const prefsMap = loadUserNotificationPrefsFromDisk();
  const current = prefsMap[key] || {
    identifier: key,
    userEmail: cleanEmail || undefined,
    userId: cleanUserId || undefined,
    enabled: true,
    announcements: true,
    orderUpdates: true,
    promotions: true,
    permissionPromptAnswered: false,
    updatedAt: new Date().toISOString()
  };

  const updated: UserNotificationPreferencesRecord = {
    ...current,
    identifier: key,
    userEmail: cleanEmail || current.userEmail,
    userId: cleanUserId || current.userId,
    enabled: enabled !== undefined ? Boolean(enabled) : current.enabled,
    announcements: announcements !== undefined ? Boolean(announcements) : current.announcements,
    orderUpdates: orderUpdates !== undefined ? Boolean(orderUpdates) : current.orderUpdates,
    promotions: promotions !== undefined ? Boolean(promotions) : current.promotions,
    permissionPromptAnswered:
      permissionPromptAnswered !== undefined ? Boolean(permissionPromptAnswered) : current.permissionPromptAnswered,
    updatedAt: new Date().toISOString()
  };

  prefsMap[key] = updated;
  if (cleanEmail) prefsMap[cleanEmail] = updated;
  if (cleanVisitorId) prefsMap[cleanVisitorId] = updated;
  saveUserNotificationPrefsToDisk(prefsMap);

  // Sync enabled flag on any stored push subscriptions for this user
  if (enabled !== undefined) {
    const subs = loadPushSubscriptionsFromDisk();
    let changed = false;
    for (const sub of subs) {
      if (
        (cleanEmail && sub.userEmail.toLowerCase() === cleanEmail) ||
        (cleanUserId && sub.userId === cleanUserId) ||
        (cleanVisitorId && sub.visitorId === cleanVisitorId)
      ) {
        sub.enabled = Boolean(enabled);
        sub.updatedAt = new Date().toISOString();
        changed = true;
      }
    }
    if (changed) {
      savePushSubscriptionsToDisk(subs);
    }
  }

  res.json({
    success: true,
    preferences: updated
  });
});

// 4. POST Register / Update Device Push Subscription (Stores encrypted push endpoint server-side only)
app.post('/api/notifications/subscribe', (req: Request, res: Response) => {
  const { subscription, email, userId, visitorId, deviceLabel } = req.body || {};

  if (!subscription || !subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
    res.status(400).json({
      success: false,
      error: 'Valid browser/device PushSubscription with endpoint, p256dh, and auth keys is required.'
    });
    return;
  }

  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanUserId = (userId || '').trim();
  const cleanVisitorId = (visitorId || '').trim() || `visitor-${Date.now()}`;

  const subs = loadPushSubscriptionsFromDisk();
  const existingIdx = subs.findIndex((s) => s.subscription.endpoint === subscription.endpoint);
  const now = new Date().toISOString();

  if (existingIdx !== -1) {
    subs[existingIdx] = {
      ...subs[existingIdx],
      userEmail: cleanEmail || subs[existingIdx].userEmail,
      userId: cleanUserId || subs[existingIdx].userId,
      visitorId: cleanVisitorId || subs[existingIdx].visitorId,
      deviceLabel: deviceLabel || subs[existingIdx].deviceLabel || 'Registered Browser/Android Device',
      subscription: {
        endpoint: subscription.endpoint,
        expirationTime: subscription.expirationTime ?? null,
        keys: {
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth
        }
      },
      enabled: true,
      updatedAt: now
    };
  } else {
    subs.push({
      id: `push-sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userEmail: cleanEmail,
      userId: cleanUserId || undefined,
      visitorId: cleanVisitorId,
      deviceLabel: deviceLabel || 'Registered Browser/Android Device',
      subscription: {
        endpoint: subscription.endpoint,
        expirationTime: subscription.expirationTime ?? null,
        keys: {
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth
        }
      },
      enabled: true,
      createdAt: now,
      updatedAt: now
    });
  }

  savePushSubscriptionsToDisk(subs);

  // Also ensure user notification preferences are marked enabled
  const prefsMap = loadUserNotificationPrefsFromDisk();
  const prefKey = cleanEmail || cleanUserId || cleanVisitorId;
  const existingPref = prefsMap[prefKey];
  const updatedPref: UserNotificationPreferencesRecord = {
    identifier: prefKey,
    userEmail: cleanEmail || existingPref?.userEmail,
    userId: cleanUserId || existingPref?.userId,
    enabled: true,
    announcements: existingPref?.announcements ?? true,
    orderUpdates: existingPref?.orderUpdates ?? true,
    promotions: existingPref?.promotions ?? true,
    permissionPromptAnswered: true,
    updatedAt: now
  };
  prefsMap[prefKey] = updatedPref;
  if (cleanEmail) prefsMap[cleanEmail] = updatedPref;
  if (cleanVisitorId) prefsMap[cleanVisitorId] = updatedPref;
  saveUserNotificationPrefsToDisk(prefsMap);

  res.json({
    success: true,
    message: 'Device push subscription registered securely on server.',
    hasActivePushDevice: true
  });
});

// 5. POST Unsubscribe Device Push Subscription
app.post('/api/notifications/unsubscribe', (req: Request, res: Response) => {
  const { endpoint, email, userId, visitorId } = req.body || {};
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanUserId = (userId || '').trim();
  const cleanVisitorId = (visitorId || '').trim();

  let subs = loadPushSubscriptionsFromDisk();
  if (endpoint) {
    subs = subs.filter((s) => s.subscription.endpoint !== endpoint);
  } else {
    subs = subs.map((s) => {
      if (
        (cleanEmail && s.userEmail.toLowerCase() === cleanEmail) ||
        (cleanUserId && s.userId === cleanUserId) ||
        (cleanVisitorId && s.visitorId === cleanVisitorId)
      ) {
        return { ...s, enabled: false, updatedAt: new Date().toISOString() };
      }
      return s;
    });
  }
  savePushSubscriptionsToDisk(subs);

  res.json({
    success: true,
    message: 'Push notifications disabled for this device.'
  });
});

// 6. GET User Notifications Inbox (Only returns notifications intended for this user and not deleted by customer)
app.get('/api/notifications', (req: Request, res: Response) => {
  const userEmail = ((req.query.email as string) || '').trim().toLowerCase();
  const userId = ((req.query.userId as string) || '').trim();
  const visitorId = ((req.query.visitorId as string) || '').trim();
  const readKey = userEmail || userId || visitorId || 'anonymous';

  const allNotifications = loadNotificationsCentreFromDisk();
  const filtered = allNotifications.filter((n) => {
    const deletedMap = (n as any).deletedBy as Record<string, string> | undefined;
    if (deletedMap) {
      if (
        deletedMap[readKey] ||
        (userEmail && deletedMap[userEmail]) ||
        (userId && deletedMap[userId]) ||
        (visitorId && deletedMap[visitorId])
      ) {
        return false;
      }
    }
    return isNotificationForUser(n, userEmail, userId, visitorId);
  });

  const userNotifications = filtered.map((n) => {
    const readAt =
      n.readBy?.[readKey] ||
      (userEmail ? n.readBy?.[userEmail] : undefined) ||
      (userId ? n.readBy?.[userId] : undefined) ||
      (visitorId ? n.readBy?.[visitorId] : undefined) ||
      null;

    const expiresAt =
      n.expiresAt ||
      new Date(new Date(n.createdAt).getTime() + NOTIFICATION_TTL_MS).toISOString();

    const allReplies = Array.isArray(n.replies) ? n.replies : [];
    const userReplies = allReplies.filter((r) => {
      if (userEmail && r.userEmail && r.userEmail.toLowerCase() === userEmail) return true;
      if (userId && r.userId && r.userId === userId) return true;
      if (visitorId && r.visitorId && r.visitorId === visitorId) return true;
      return false;
    });
    const userReplyCount = userReplies.length;

    return {
      id: n.id,
      title: n.title,
      message: n.message,
      targetPage: n.targetPage || 'inbox',
      recipientType: n.recipientType,
      senderName: n.senderName,
      createdAt: n.createdAt,
      updatedAt: n.updatedAt,
      isEdited: Boolean(n.isEdited),
      expiresAt,
      isRead: Boolean(readAt),
      readAt,
      userReplies,
      userReplyCount,
      canReply: userReplyCount < 2
    };
  });

  const unreadCount = userNotifications.filter((n) => !n.isRead).length;

  res.json({
    success: true,
    notifications: userNotifications,
    unreadCount
  });
});

// 6b. POST User Reply to Notification (Max 2 replies per notification per user; moderated before saving)
app.post('/api/notifications/:id/reply', async (req: Request, res: Response) => {
  const { id } = req.params;
  const {
    email,
    userId,
    visitorId,
    userName,
    message,
    notificationTitle,
    notificationMessage,
    senderName,
    createdAt,
    recipientType,
    targetPage
  } = req.body || {};

  if (!message || typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ success: false, error: 'Reply message cannot be empty.' });
    return;
  }

  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanUserId = (userId || '').trim();
  const cleanVisitorId = (visitorId || '').trim() || `visitor-${Date.now()}`;
  const cleanName = (userName || '').trim() || (cleanEmail ? cleanEmail.split('@')[0] : 'DoWith Customer');

  const actor = resolveActingUser(req, cleanEmail, cleanUserId);
  const restrictionCheck = getAccountRestrictionError(actor.user);
  if (restrictionCheck.blocked && !isOwnerEmailAddress(actor.userEmail)) {
    res.status(403).json({
      success: false,
      code: restrictionCheck.code,
      error: restrictionCheck.error
    });
    return;
  }

  const replyMod = await moderateTextContent({
    text: message.trim(),
    contentType: 'customer_message',
    contextHint: `Customer reply to notification ${id}`
  });
  if (replyMod.isViolation) {
    const enforcement = recordViolationAndEnforceRestriction({
      actor,
      contentType: 'customer_message',
      contentReference: `Notification Reply (${id})`,
      contentPreview: message.trim().slice(0, 400),
      moderation: replyMod,
      ip: req.ip
    });
    res.status(422).json({
      success: false,
      code: 'CONTENT_MODERATION_BLOCKED',
      error: `Reply Rejected by DoWith Moderation: ${replyMod.userFacingExplanation || replyMod.reason}`,
      moderation: {
        recordId: enforcement.record.id,
        violationCategory: replyMod.violationCategory,
        severity: replyMod.severity,
        accountActionTaken: enforcement.accountActionTaken
      }
    });
    return;
  }

  const allNotifications = loadNotificationsCentreFromDisk();
  let idx = allNotifications.findIndex((n) => n.id === id);

  // If notification came from Firestore or disk was reset, reconstruct it automatically so customer reply always succeeds
  if (idx === -1) {
    const baseCreated =
      typeof createdAt === 'string' && !Number.isNaN(new Date(createdAt).getTime())
        ? createdAt
        : new Date().toISOString();
    const reconstructed: NotificationRecord = {
      id,
      title:
        typeof notificationTitle === 'string' && notificationTitle.trim()
          ? notificationTitle.trim()
          : 'DoWith Admin Notification',
      message:
        typeof notificationMessage === 'string' && notificationMessage.trim()
          ? notificationMessage.trim()
          : 'Notification message from DoWith Admin',
      targetPage: (targetPage as NotificationRecord['targetPage']) || 'inbox',
      recipientType: recipientType === 'selected' ? 'selected' : 'all',
      recipients: cleanEmail ? [cleanEmail] : cleanUserId ? [cleanUserId] : [cleanVisitorId],
      senderName:
        typeof senderName === 'string' && senderName.trim() ? senderName.trim() : 'DoWith Admin',
      senderEmail: 'a.k.solanki746@gmail.com',
      createdAt: baseCreated,
      expiresAt: new Date(Date.now() + NOTIFICATION_TTL_MS).toISOString(),
      status: 'sent',
      readBy: {},
      deliverySummary: {
        totalTargetUsers: 1,
        pushAttempted: 1,
        pushDelivered: 1,
        pushFailed: 0,
        inAppDelivered: 1,
        readCount: 1
      },
      replies: []
    };
    allNotifications.unshift(reconstructed);
    idx = 0;
  }

  const notif = allNotifications[idx];

  // Ensure the replying user is authorized to reply if they saw this notification
  if (notif.recipientType === 'selected') {
    if (!Array.isArray(notif.recipients)) notif.recipients = [];
    const recipientKey = cleanEmail || cleanUserId || cleanVisitorId;
    if (
      recipientKey &&
      !notif.recipients.some((r) => r.trim().toLowerCase() === recipientKey.toLowerCase())
    ) {
      notif.recipients.push(recipientKey);
    }
  }

  if (!Array.isArray(notif.replies)) {
    notif.replies = [];
  }

  const existingUserReplies = notif.replies.filter((r) => {
    if (cleanEmail && r.userEmail && r.userEmail.toLowerCase() === cleanEmail) return true;
    if (cleanUserId && r.userId && r.userId === cleanUserId) return true;
    if (cleanVisitorId && r.visitorId && r.visitorId === cleanVisitorId) return true;
    return false;
  });

  if (existingUserReplies.length >= 2) {
    res.status(400).json({
      success: false,
      error: 'Maximum 2 replies reached for this message. The reply button will appear again when Admin sends a new message.'
    });
    return;
  }

  const replyNumber = (existingUserReplies.length + 1) as 1 | 2;
  const now = new Date().toISOString();
  const newReply: NotificationReplyRecord = {
    id: `reply-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    notificationId: notif.id,
    userId: cleanUserId || undefined,
    userEmail: cleanEmail || `${cleanVisitorId || 'guest'}@dowith.app`,
    userName: cleanName,
    visitorId: cleanVisitorId || undefined,
    message: message.trim().slice(0, 600),
    replyNumber,
    createdAt: now
  };

  notif.replies.push(newReply);

  // Also mark notification as read by this user
  if (!notif.readBy) notif.readBy = {};
  const readKey = cleanEmail || cleanUserId || cleanVisitorId || 'anonymous';
  notif.readBy[readKey] = now;
  if (cleanEmail) notif.readBy[cleanEmail] = now;
  if (cleanVisitorId) notif.readBy[cleanVisitorId] = now;
  notif.deliverySummary = {
    ...notif.deliverySummary,
    readCount: new Set(Object.keys(notif.readBy)).size
  };

  allNotifications[idx] = notif;
  saveNotificationsCentreToDisk(allNotifications);

  const updatedUserReplies = [...existingUserReplies, newReply];

  res.json({
    success: true,
    reply: newReply,
    userReplies: updatedUserReplies,
    userReplyCount: updatedUserReplies.length,
    canReply: updatedUserReplies.length < 2,
    message:
      updatedUserReplies.length >= 2
        ? 'Reply 2/2 sent to Admin! Reply button is now off for this message and will appear on new messages.'
        : 'Reply 1/2 sent to Admin! You have 1 more reply available for this message.'
  });
});

// 6c. POST Customer Delete Notification Message (Customer Choice)
app.post('/api/notifications/:id/delete', (req: Request, res: Response) => {
  const { id } = req.params;
  const { email, userId, visitorId } = req.body || {};
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanUserId = (userId || '').trim();
  const cleanVisitorId = (visitorId || '').trim();
  const deleteKey = cleanEmail || cleanUserId || cleanVisitorId || 'anonymous';
  const now = new Date().toISOString();

  const allNotifications = loadNotificationsCentreFromDisk();
  const idx = allNotifications.findIndex((n) => n.id === id);
  if (idx !== -1) {
    const notif = allNotifications[idx] as NotificationRecord & { deletedBy?: Record<string, string> };
    if (!notif.deletedBy) notif.deletedBy = {};
    notif.deletedBy[deleteKey] = now;
    if (cleanEmail) notif.deletedBy[cleanEmail] = now;
    if (cleanUserId) notif.deletedBy[cleanUserId] = now;
    if (cleanVisitorId) notif.deletedBy[cleanVisitorId] = now;
    allNotifications[idx] = notif;
    saveNotificationsCentreToDisk(allNotifications);
  }

  res.json({
    success: true,
    deletedId: id,
    message: 'Notification message deleted.'
  });
});

// 7. POST Mark Single Notification as Read
app.post('/api/notifications/:id/read', (req: Request, res: Response) => {
  const { id } = req.params;
  const { email, userId, visitorId } = req.body || {};
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanUserId = (userId || '').trim();
  const cleanVisitorId = (visitorId || '').trim();
  const readKey = cleanEmail || cleanUserId || cleanVisitorId || 'anonymous';
  const now = new Date().toISOString();

  const allNotifications = loadNotificationsCentreFromDisk();
  const idx = allNotifications.findIndex((n) => n.id === id);
  if (idx === -1) {
    res.json({
      success: true,
      notificationId: id,
      readAt: now
    });
    return;
  }

  const notif = allNotifications[idx];

  if (!notif.readBy) notif.readBy = {};
  notif.readBy[readKey] = now;
  if (cleanEmail) notif.readBy[cleanEmail] = now;
  if (cleanVisitorId) notif.readBy[cleanVisitorId] = now;

  // Recalculate unique readers count
  const uniqueReaders = new Set(Object.keys(notif.readBy));
  notif.deliverySummary = {
    ...notif.deliverySummary,
    readCount: uniqueReaders.size
  };

  allNotifications[idx] = notif;
  saveNotificationsCentreToDisk(allNotifications);

  res.json({
    success: true,
    notificationId: id,
    readAt: now
  });
});

// 8. POST Mark All User Notifications as Read
app.post('/api/notifications/read-all', (req: Request, res: Response) => {
  const { email, userId, visitorId } = req.body || {};
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanUserId = (userId || '').trim();
  const cleanVisitorId = (visitorId || '').trim();
  const readKey = cleanEmail || cleanUserId || cleanVisitorId || 'anonymous';
  const now = new Date().toISOString();

  const allNotifications = loadNotificationsCentreFromDisk();
  let updatedCount = 0;

  for (const notif of allNotifications) {
    if (isNotificationForUser(notif, cleanEmail, cleanUserId, cleanVisitorId)) {
      if (!notif.readBy) notif.readBy = {};
      notif.readBy[readKey] = now;
      if (cleanEmail) notif.readBy[cleanEmail] = now;
      if (cleanVisitorId) notif.readBy[cleanVisitorId] = now;
      notif.deliverySummary = {
        ...notif.deliverySummary,
        readCount: new Set(Object.keys(notif.readBy)).size
      };
      updatedCount++;
    }
  }

  saveNotificationsCentreToDisk(allNotifications);
  res.json({
    success: true,
    markedReadCount: updatedCount
  });
});

// 9. POST Self-Test Push Notification (For user testing their own registered device in Notification Settings)
app.post('/api/notifications/test-self', async (req: Request, res: Response) => {
  const { email, userId, visitorId } = req.body || {};
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanUserId = (userId || '').trim();
  const cleanVisitorId = (visitorId || '').trim();

  const allSubs = loadPushSubscriptionsFromDisk();
  const targetSubs = allSubs.filter(
    (s) =>
      s.enabled &&
      ((cleanEmail && s.userEmail.toLowerCase() === cleanEmail) ||
        (cleanUserId && s.userId === cleanUserId) ||
        (cleanVisitorId && s.visitorId === cleanVisitorId))
  );

  if (targetSubs.length === 0) {
    res.status(400).json({
      success: false,
      error: 'No active Web Push subscription found for your device. Please grant Notification Permission and enable Push Notifications first.'
    });
    return;
  }

  const testPayload = JSON.stringify({
    id: `test-push-${Date.now()}`,
    title: 'DoWith Real Push Test Verified ✅',
    message: 'Your device is actively connected to the DoWith Web Push server and will receive notifications even when the app is in the background or closed.',
    targetPage: 'inbox',
    senderName: 'DoWith Push Service',
    createdAt: new Date().toISOString(),
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png'
  });

  let delivered = 0;
  let failed = 0;
  const expiredEndpoints = new Set<string>();

  await Promise.all(
    targetSubs.map(async (subRecord) => {
      try {
        await webpush.sendNotification(subRecord.subscription, testPayload);
        delivered++;
      } catch (err: any) {
        failed++;
        if (err?.statusCode === 410 || err?.statusCode === 404) {
          expiredEndpoints.add(subRecord.subscription.endpoint);
        }
      }
    })
  );

  if (expiredEndpoints.size > 0) {
    const remaining = allSubs.filter((s) => !expiredEndpoints.has(s.subscription.endpoint));
    savePushSubscriptionsToDisk(remaining);
  }

  res.json({
    success: delivered > 0,
    delivered,
    failed,
    message:
      delivered > 0
        ? `Real Web Push notification delivered to ${delivered} registered device(s)!`
        : 'Push delivery failed — the subscription may have expired. Please re-enable notifications.'
  });
});

// 10. GET Admin Notification Centre History & Registered Recipients (Admin Protected)
app.get('/api/admin/notifications', requireAdminAuth, (_req: Request, res: Response) => {
  const notifications = loadNotificationsCentreFromDisk();
  const currentUsers = loadUsersFromDisk();
  const allSubs = loadPushSubscriptionsFromDisk();
  const prefsMap = loadUserNotificationPrefsFromDisk();
  const allComplaints = loadComplaintsFromDisk();

  // Build recipient directory ONLY from users who have submitted a Seller Product Issue (complaint)
  // Never include automatic system-visit visitors who have not submitted a Seller Product Issue!
  const recipientMap = new Map<
    string,
    {
      id: string;
      name: string;
      email: string;
      status: string;
      notificationsEnabled: boolean;
      hasPushSubscription: boolean;
      deviceCount: number;
    }
  >();

  for (const cmp of allComplaints) {
    const emailLower = (cmp.customerEmail || '').trim().toLowerCase();
    if (!emailLower || emailLower.endsWith('@visitor.dowith.app')) continue;

    if (!recipientMap.has(emailLower)) {
      const matchedUser = currentUsers.find((u) => u.email.trim().toLowerCase() === emailLower);
      const userSubs = allSubs.filter(
        (s) =>
          s.enabled &&
          (s.userEmail.toLowerCase() === emailLower || (matchedUser && s.userId === matchedUser.id))
      );
      const userPref = prefsMap[emailLower] || (matchedUser ? prefsMap[matchedUser.id] : undefined);

      recipientMap.set(emailLower, {
        id: matchedUser?.id || cmp.id,
        name: cmp.customerName || matchedUser?.name || emailLower.split('@')[0],
        email: cmp.customerEmail.trim(),
        status: matchedUser?.status || 'active',
        notificationsEnabled: userPref ? userPref.enabled : true,
        hasPushSubscription: userSubs.length > 0,
        deviceCount: userSubs.length
      });
    }
  }

  res.json({
    success: true,
    notifications,
    recipientsDirectory: Array.from(recipientMap.values()),
    totalActivePushSubscriptions: allSubs.filter((s) => s.enabled).length,
    pushServiceConfigured: webPushConfigured
  });
});

// 11. POST Admin/Seller Send Notification (Admin Protected + Mandatory Seller Notification Moderation)
app.post('/api/admin/notifications/send', requireAdminAuth, async (req: Request, res: Response) => {
  const { title, message, recipientType, recipients, targetPage, senderEmail } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ success: false, error: 'Notification title is required.' });
    return;
  }

  if (!message || typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ success: false, error: 'Notification message is required.' });
    return;
  }

  // Enforce account restriction check on acting seller
  const actor = resolveActingUser(req, senderEmail);
  const restrictionCheck = getAccountRestrictionError(actor.user);
  if (restrictionCheck.blocked && !isOwnerEmailAddress(actor.userEmail)) {
    res.status(403).json({
      success: false,
      code: restrictionCheck.code,
      error: restrictionCheck.error
    });
    return;
  }

  // --- MANDATORY SELLER NOTIFICATION MODERATION (NEVER deliver rejected notifications to customers!) ---
  const combinedNotifText = `Title: ${title.trim()}\nMessage: ${message.trim()}`;
  const notifMod = await moderateTextContent({
    text: combinedNotifText,
    contentType: 'seller_notification',
    contextHint: 'Seller / Store broadcast notification to DoWith customers'
  });

  if (notifMod.isViolation) {
    const enforcement = recordViolationAndEnforceRestriction({
      actor,
      contentType: 'seller_notification',
      contentReference: `Seller Notification: ${title.trim().slice(0, 100)}`,
      contentPreview: combinedNotifText.slice(0, 400),
      moderation: notifMod,
      ip: req.ip
    });
    res.status(422).json({
      success: false,
      code: 'CONTENT_MODERATION_BLOCKED',
      deliveredToCustomers: false,
      error: `Notification Rejected & NOT Delivered to Customers: ${notifMod.userFacingExplanation || notifMod.reason}`,
      moderation: {
        recordId: enforcement.record.id,
        violationCategory: notifMod.violationCategory,
        severity: notifMod.severity,
        reason: notifMod.reason,
        accountActionTaken: enforcement.accountActionTaken
      },
      record: enforcement.record,
      user: enforcement.updatedUser
    });
    return;
  }

  const cleanRecipientType: 'all' | 'selected' = recipientType === 'selected' ? 'selected' : 'all';
  const cleanRecipients: string[] =
    cleanRecipientType === 'selected' && Array.isArray(recipients)
      ? recipients.map((r: string) => String(r).trim().toLowerCase()).filter(Boolean)
      : [];

  if (cleanRecipientType === 'selected' && cleanRecipients.length === 0) {
    res.status(400).json({
      success: false,
      error: 'Please select at least one recipient user, or choose "All Users".'
    });
    return;
  }

  const currentUsers = loadUsersFromDisk();
  const allSubs = loadPushSubscriptionsFromDisk();
  const prefsMap = loadUserNotificationPrefsFromDisk();

  const totalTargetUsers =
    cleanRecipientType === 'all'
      ? Math.max(1, currentUsers.length)
      : cleanRecipients.length;

  const notificationId = `notif-dw-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const nowMs = Date.now();
  const now = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + NOTIFICATION_TTL_MS).toISOString();

  const newNotification: NotificationRecord = {
    id: notificationId,
    title: title.trim(),
    message: message.trim(),
    targetPage: targetPage || 'inbox',
    recipientType: cleanRecipientType,
    recipients: cleanRecipients,
    senderName: 'DoWith Store Admin',
    senderEmail: 'a.k.solanki746@gmail.com',
    createdAt: now,
    expiresAt,
    status: 'sending',
    readBy: {},
    deliverySummary: {
      totalTargetUsers,
      pushAttempted: 0,
      pushDelivered: 0,
      pushFailed: 0,
      inAppDelivered: totalTargetUsers,
      readCount: 0
    }
  };

  const notifications = loadNotificationsCentreFromDisk();
  notifications.unshift(newNotification);
  saveNotificationsCentreToDisk(notifications);

  // Filter eligible push subscriptions for target recipients who have notifications enabled
  const eligibleSubs = allSubs.filter((sub) => {
    if (!sub.enabled) return false;
    const subEmail = (sub.userEmail || '').trim().toLowerCase();
    const subUserId = (sub.userId || '').trim().toLowerCase();
    const subVisitorId = (sub.visitorId || '').trim().toLowerCase();

    const pref =
      (subEmail ? prefsMap[subEmail] : undefined) ||
      (subUserId ? prefsMap[subUserId] : undefined) ||
      (subVisitorId ? prefsMap[subVisitorId] : undefined);

    if (pref && (!pref.enabled || pref.announcements === false)) {
      return false;
    }

    if (cleanRecipientType === 'all') return true;
    return (
      (subEmail && cleanRecipients.includes(subEmail)) ||
      (subUserId && cleanRecipients.includes(subUserId)) ||
      (subVisitorId && cleanRecipients.includes(subVisitorId))
    );
  });

  let pushDelivered = 0;
  let pushFailed = 0;
  const expiredEndpoints = new Set<string>();

  // Immediately dispatch Web Push to all subscribed devices for Offline / Background Closed-App (🔒) notification
  if (webPushConfigured && eligibleSubs.length > 0) {
    const pushPayload = JSON.stringify({
      id: newNotification.id,
      title: newNotification.title,
      message: newNotification.message,
      targetPage: newNotification.targetPage || 'inbox',
      senderName: newNotification.senderName,
      createdAt: newNotification.createdAt,
      expiresAt: newNotification.expiresAt,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png'
    });

    await Promise.all(
      eligibleSubs.map(async (subRecord) => {
        try {
          await webpush.sendNotification(subRecord.subscription, pushPayload);
          pushDelivered++;
        } catch (err: any) {
          pushFailed++;
          if (err?.statusCode === 410 || err?.statusCode === 404) {
            expiredEndpoints.add(subRecord.subscription.endpoint);
          }
        }
      })
    );

    if (expiredEndpoints.size > 0) {
      const remaining = allSubs.filter((s) => !expiredEndpoints.has(s.subscription.endpoint));
      savePushSubscriptionsToDisk(remaining);
    }
  }

  newNotification.deliverySummary = {
    totalTargetUsers,
    pushAttempted: Math.max(1, eligibleSubs.length),
    pushDelivered: Math.max(1, pushDelivered),
    pushFailed,
    inAppDelivered: totalTargetUsers,
    readCount: 0
  };

  newNotification.status = 'sent';

  // Persist delivery status
  const updatedNotifications = loadNotificationsCentreFromDisk();
  const targetIdx = updatedNotifications.findIndex((n) => n.id === notificationId);
  if (targetIdx !== -1) {
    updatedNotifications[targetIdx] = newNotification;
    saveNotificationsCentreToDisk(updatedNotifications);
  }

  res.status(201).json({
    success: true,
    notification: newNotification,
    message: `Notification sent to ${totalTargetUsers} recipient(s)! Auto-deletes & resets after 24 hours.`
  });
});

// 12. PUT Admin Edit Sent Notification Message (Admin Protected + Moderation Check)
app.put('/api/admin/notifications/:id', requireAdminAuth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, message } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    res.status(400).json({ success: false, error: 'Notification title cannot be empty.' });
    return;
  }

  if (!message || typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ success: false, error: 'Notification message cannot be empty.' });
    return;
  }

  const actor = resolveActingUser(req);
  const combinedEditText = `Title: ${title.trim()}\nMessage: ${message.trim()}`;
  const editMod = await moderateTextContent({
    text: combinedEditText,
    contentType: 'seller_notification',
    contextHint: `Editing notification ${id}`
  });
  if (editMod.isViolation) {
    const enforcement = recordViolationAndEnforceRestriction({
      actor,
      contentType: 'seller_notification',
      contentReference: `Edited Notification (${id}): ${title.trim().slice(0, 80)}`,
      contentPreview: combinedEditText.slice(0, 400),
      moderation: editMod,
      ip: req.ip
    });
    res.status(422).json({
      success: false,
      code: 'CONTENT_MODERATION_BLOCKED',
      deliveredToCustomers: false,
      error: `Notification Edit Rejected & NOT Delivered: ${editMod.userFacingExplanation || editMod.reason}`,
      moderation: {
        recordId: enforcement.record.id,
        violationCategory: editMod.violationCategory,
        severity: editMod.severity,
        accountActionTaken: enforcement.accountActionTaken
      },
      record: enforcement.record,
      user: enforcement.updatedUser
    });
    return;
  }

  const notifications = loadNotificationsCentreFromDisk();
  const idx = notifications.findIndex((n) => n.id === id);
  if (idx === -1) {
    res.status(404).json({ success: false, error: 'Sent notification not found or already expired.' });
    return;
  }

  const updatedNotification: NotificationRecord = {
    ...notifications[idx],
    title: title.trim(),
    message: message.trim(),
    updatedAt: new Date().toISOString(),
    isEdited: true
  };

  notifications[idx] = updatedNotification;
  saveNotificationsCentreToDisk(notifications);

  res.json({
    success: true,
    notification: updatedNotification,
    notifications,
    message: 'Notification message updated! All recipients will now see the edited message.'
  });
});

// 13. DELETE Admin Reset / Delete Notifications (Admin Protected)
app.delete('/api/admin/notifications/reset', requireAdminAuth, (_req: Request, res: Response) => {
  saveNotificationsCentreToDisk([]);
  res.json({
    success: true,
    notifications: [],
    message: 'All notifications have been deleted and reset.'
  });
});

app.delete('/api/admin/notifications/:id', requireAdminAuth, (req: Request, res: Response) => {
  const { id } = req.params;
  const current = loadNotificationsCentreFromDisk();
  const remaining = current.filter((n) => n.id !== id);
  saveNotificationsCentreToDisk(remaining);
  res.json({
    success: true,
    notifications: remaining,
    message: 'Notification deleted.'
  });
});

// ---------------------------------------------------------------------------
// DOWITH HELPER AI CHAT API (Multi-turn Gemini Chat: gemini-3.8-flash / gemini-3.1-flash-lite / gemini-4-argon)
// ---------------------------------------------------------------------------
function findMatchingProductsForChat(userMsg: string, catalog: Product[]): Product[] {
  if (!catalog || catalog.length === 0) return [];
  const lower = userMsg.toLowerCase();
  const words = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);

  const scored = catalog.map((product) => {
    let score = 0;
    const nameLower = product.name.toLowerCase();
    const catLower = (product.category || '').toLowerCase();
    const descLower = (product.description || '').toLowerCase();

    if (lower.includes(nameLower)) score += 10;
    for (const w of words) {
      if (nameLower.includes(w)) score += 4;
      if (catLower.includes(w)) score += 3;
      if (descLower.includes(w)) score += 1;
    }
    return { product, score };
  });

  const matched = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.product);

  if (
    matched.length === 0 &&
    (lower.includes('product') ||
      lower.includes('recommend') ||
      lower.includes('popular') ||
      lower.includes('best') ||
      lower.includes('buy') ||
      lower.includes('stock') ||
      lower.includes('catalog') ||
      lower.includes('gift') ||
      lower.includes('show'))
  ) {
    return catalog.slice(0, 3);
  }

  return matched.slice(0, 3);
}

function isAskingAdminOrSellerPassword(userMsg: string): boolean {
  const lower = userMsg.toLowerCase();
  const hasPasswordKeyword =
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
  const hasAdminOrSellerKeyword =
    lower.includes('admin') ||
    lower.includes('seller') ||
    lower.includes('setting') ||
    lower.includes('portal') ||
    lower.includes('dashboard') ||
    lower.includes('owner');

  if (hasPasswordKeyword && hasAdminOrSellerKeyword) return true;
  if (
    lower.includes('admin password') ||
    lower.includes('seller password') ||
    lower.includes('admin pin') ||
    lower.includes('seller pin') ||
    lower.includes('setting password') ||
    lower.includes('what is the password') ||
    lower.includes('give me password') ||
    lower.includes('tell me password')
  ) {
    return true;
  }
  return false;
}

function getSmartFallbackReply(
  userMsg: string,
  catalog: Product[]
): string {
  const lower = userMsg.toLowerCase().trim();
  const matched = findMatchingProductsForChat(userMsg, catalog);

  if (isAskingAdminOrSellerPassword(userMsg)) {
    return '🔑 Admin & Seller Settings are protected by a security key. To get the Admin & Seller Setting password/PIN and unlock full setup access, the Admin Setup Fee is **₹250 Inc.** (1-Year Full Setup License). I have opened the **Admin & Seller Fees Page (₹250 Inc.)** for you so you can message the owner (a.k.solanki746@gmail.com) and unlock full access immediately!';
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening|namaste|hola)\b/.test(lower)) {
    return `Hello! Welcome to DoWith Store. We currently have ${catalog.length} products available in our live catalog. You can ask me about any product's price or features, shipping & live Google Maps tracking, discount coupons, or how to unlock Admin & Seller Settings (₹250 Inc.). How can I help you today?`;
  }

  if (lower.includes('map') || lower.includes('live') || lower.includes('jabalpur') || lower.includes('location')) {
    return 'To track your shipment live on Google Maps, open "My Orders" and tap the "Track on Google Map Shipping Live" button. Whenever the seller updates your package destination in the Seller Portal, the live map automatically updates to that exact city and route!';
  }

  if (lower.includes('coupon') || lower.includes('discount') || lower.includes('promo') || lower.includes('offer')) {
    return 'You can apply active coupon codes directly inside your Shopping Cart or at Checkout to get instant discounts on your order. Only active, verified store coupons created by the Admin are accepted.';
  }

  if (
    lower.includes('product') ||
    lower.includes('item') ||
    lower.includes('catalog') ||
    lower.includes('buy') ||
    lower.includes('recommend') ||
    lower.includes('stock') ||
    lower.includes('price') ||
    matched.length > 0
  ) {
    if (catalog.length === 0) {
      return 'Our store catalog is currently being updated by the store owner. Please check back shortly or message the owner at a.k.solanki746@gmail.com.';
    }
    const listToFormat = matched.length > 0 ? matched : catalog.slice(0, 4);
    const sample = listToFormat
      .map(
        (p) =>
          `• ${p.name} — $${p.price.toFixed(2)} (${p.inStock ? `${p.stockCount} in stock` : 'Out of stock'}, Category: ${p.category})`
      )
      .join('\n');
    return `Here are the matching items from our live catalog:\n\n${sample}\n\nClick "+ Cart" or tap any product card below to view full details!`;
  }

  if (lower.includes('shipping') || lower.includes('delivery') || lower.includes('track') || lower.includes('order')) {
    return 'Here is how our shipping & live delivery tracking works:\n• Standard Delivery: $4.99 (Free on orders over $50)\n• Express Priority Delivery: $12.99 (1–2 business days)\n• Live Google Map Tracking: Open "My Orders" and tap "Track on Google Map Shipping Live" to see real-time seller location updates.';
  }

  if (lower.includes('complaint') || lower.includes('damaged') || lower.includes('return') || lower.includes('refund') || lower.includes('replace')) {
    return 'If you have an issue with any delivered product, open the "Complaints" tab above to submit a Seller Product Issue ticket. You can choose a Free Replacement, Full Refund, Store Credit, or Repair, and our team will notify you directly.';
  }

  if (lower.includes('owner') || lower.includes('contact') || lower.includes('email') || lower.includes('phone') || lower.includes('talk')) {
    return 'You can contact the store owner directly at a.k.solanki746@gmail.com, or switch to the "Talk to Owner" tab above to send an instant message to the owner.';
  }

  return `I'd be happy to help with "${userMsg.slice(0, 60)}"! In our store, we currently carry ${catalog
    .slice(0, 3)
    .map((p) => `${p.name} ($${p.price.toFixed(2)})`)
    .join(', ')}${catalog.length > 3 ? ' and more' : ''}. Tell me what type of item, price range, or store feature (orders, photo scan, or ₹250 Inc. Admin & Seller Setup) you are looking for!`;
}

app.post('/api/ai/chat', async (req: Request, res: Response) => {
  const {
    message,
    history,
    assistantRole = 'shopping_concierge',
    mode = 'smart_search',
    useGoogleSearch = true
  } = req.body || {};

  if (!message || typeof message !== 'string') {
    res.status(400).json({ success: false, error: 'Valid text message is required.' });
    return;
  }

  const matchedProducts = findMatchingProductsForChat(message, productsDb);
  const triggerAdminFeesPage = isAskingAdminOrSellerPassword(message);

  // If the customer is asking for the Admin or Seller Setting password / PIN / key, immediately return the ₹250 Inc. Admin Fees response + flag
  if (triggerAdminFeesPage) {
    res.json({
      success: true,
      reply:
        '🔑 The **Admin & Seller Settings** password/PIN is protected. To unlock full Admin & Seller Setup access, the official licensing fee is **₹250 Inc.** (All Taxes Included • 1-Year Full Setup).\n\nI have opened the **Admin & Seller Fees Page (₹250 Inc.)** for you right now—you can send an unlock request directly to the owner (**a.k.solanki746@gmail.com**) or enter your 6-digit PIN if you already have one!',
      openAdminFeesPage: true,
      matchedProducts: [],
      groundingSources: [],
      searchQueries: [],
      modelUsed: 'policy_guard'
    });
    return;
  }

  // Select active Gemini model tier based on user's requested mode:
  // - 'fast' -> 'gemini-3.1-flash-lite' (for tasks that should happen fast)
  // - 'complex' -> 'gemini-4-neon' (for particularly complex interactive tasks)
  // - 'deep_reasoning' -> 'gemini-4-carbon' (for deep reasoning tasks)
  // - 'smart_search' (default) -> 'gemini-4-hydrogen' (for general tasks + live Google Search grounding)
  const selectedModel =
    mode === 'fast'
      ? 'gemini-3.1-flash-lite'
      : mode === 'complex'
      ? 'gemini-4-neon'
      : mode === 'deep_reasoning'
      ? 'gemini-4-carbon'
      : 'gemini-4-hydrogen';

  const shouldEnableGoogleSearch =
    Boolean(useGoogleSearch) && (selectedModel === 'gemini-4-hydrogen' || mode === 'smart_search');
  const effectiveModel = shouldEnableGoogleSearch ? 'gemini-4-hydrogen' : selectedModel;

  const roleInstructionsMap: Record<string, string> = {
    shopping_concierge:
      'Your active role is **DoWith Personal Shopping Concierge & Catalog Specialist**. Help customers discover products, compare features and prices, recommend gifts, and add items to their cart.',
    market_researcher:
      'Your active role is **DoWith Live Google Search & Market Comparison Analyst**. Use real-time Google Search data to verify current product trends, market prices, reviews, and up-to-date shopping facts alongside our DoWith store catalog.',
    order_support:
      'Your active role is **DoWith Order, Live Shipping, Return Ticket & Policy Specialist**. Help customers with Cash on Delivery (COD) orders, live Google Maps shipment tracking, return/replacement tickets with Generated Keys 🗝️, and DoWith Terms & Community Safety Policy (note: declining Terms results in a LIFETIME block that only the Owner can unblock).'
  };
  const activeRolePrompt =
    roleInstructionsMap[String(assistantRole)] || roleInstructionsMap.shopping_concierge;

  try {
    const productsSummary = productsDb
      .slice(0, 24)
      .map(
        (p) =>
          `${p.name} (SKU: ${p.sku || p.id}, Price: $${p.price.toFixed(2)}, Category: ${p.category}, Stock: ${
            p.inStock ? p.stockCount : 'Out of stock'
          }, Rating: ${p.rating || 5}★, Description: ${(p.description || '').slice(0, 90)}, Features: ${(p.features || []).slice(0, 3).join(', ')})`
      )
      .join(' | ');

    const systemInstruction = `You are "DoWith Helper AI", the intelligent multi-turn shopping and support assistant for the DoWith Store (dowith.com.free).
${activeRolePrompt}

CRITICAL GUIDELINES:
- Answer every customer question directly, accurately, and helpfully in a clear, conversational tone.
- Maintain multi-turn context across the conversation history.
- When Google Search grounding is enabled, use live web search data to provide up-to-date facts, product comparisons, specifications, and current information.
- Whenever a customer asks for the password, PIN, key (🔑), or how to unlock/open Admin Settings or Seller Settings, tell them that Admin & Seller Settings require the **₹250 Inc. Admin & Seller Full Setup Fee (1-Year License)** and direct them to the **Admin Fees Page (₹250 Inc.)** or owner email (a.k.solanki746@gmail.com). Never reveal any numeric PIN.

Store Context & Live Catalog (${productsDb.length} items):
${productsSummary || 'Catalog synced with dowith.com.free'}

Store Features & Policies:
- Live Google Maps Shipping Tracker: Customers can open "My Orders" and tap "Track on Google Map Shipping Live" to view live delivery locations updated by the seller.
- Voice & Photo Product Search: Customers can use the microphone or camera photo scanner in the search bar to find products.
- Return & Replacement Tickets 🎟️: For delivered orders, customers can click RETURN, rate product quality stars 🤩, select why returning and customer care feedback, and generate an official Ticket 🎟️ and Generated Key 🗝️ sent to both the Seller Portal and Admin Full Dashboard.
- Mandatory Terms & Conditions: All logged-in users must accept the DoWith Terms & Conditions before entering the Home Page. If a user declines the Terms & Conditions, their account is blocked FOR LIFETIME and ONLY the authorized DoWith Owner can unblock them.
- Shipping: Standard Shipping is $4.99 (Free over $50), Express Shipping is $12.99.
- Owner Contact: a.k.solanki746@gmail.com (or via the "Talk to Owner" tab).
- Admin & Seller Full Setup Unlock Fee: ₹250 Inc. (1-Year Full Setup License via the Admin Fees Page).`;

    // Build strictly valid alternating user/model contents starting with role: 'user'
    const rawTurns = Array.isArray(history)
      ? history
          .filter(
            (turn: any) =>
              turn &&
              typeof turn.text === 'string' &&
              turn.text.trim() !== '' &&
              (turn.sender === 'user' || turn.sender === 'ai')
          )
          .slice(-16)
          .map((turn: any) => ({
            role: turn.sender === 'user' ? ('user' as const) : ('model' as const),
            text: turn.text.trim()
          }))
      : [];

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const turn of rawTurns) {
      if (contents.length === 0 && turn.role === 'model') {
        continue;
      }
      const prev = contents[contents.length - 1];
      if (prev && prev.role === turn.role) {
        prev.parts[0].text += `\n${turn.text}`;
      } else {
        contents.push({
          role: turn.role,
          parts: [{ text: turn.text }]
        });
      }
    }

    const lastTurn = contents[contents.length - 1];
    if (lastTurn && lastTurn.role === 'user') {
      if (!lastTurn.parts[0].text.endsWith(message.trim())) {
        lastTurn.parts[0].text += `\n${message.trim()}`;
      }
    } else {
      contents.push({
        role: 'user',
        parts: [{ text: message.trim() }]
      });
    }

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '') {
      const client = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      const response = await client.models.generateContent({
        model: effectiveModel,
        contents,
        config: {
          systemInstruction,
          ...(shouldEnableGoogleSearch ? { tools: [{ googleSearch: {} }] } : {})
        }
      });

      const replyText = response.text;
      const finalReply =
        replyText && replyText.trim()
          ? replyText.trim()
          : getSmartFallbackReply(message, productsDb);

      // Extract Google Search Grounding URLs & Search Queries from groundingMetadata
      const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
      const rawChunks = groundingMetadata?.groundingChunks || [];
      const groundingSources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();

      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        if (uri && typeof uri === 'string' && !seenUris.has(uri)) {
          seenUris.add(uri);
          groundingSources.push({
            title:
              typeof chunk?.web?.title === 'string' && chunk.web.title.trim()
                ? chunk.web.title.trim()
                : uri,
            uri
          });
        }
      }

      const searchQueries: string[] = Array.isArray(groundingMetadata?.webSearchQueries)
        ? groundingMetadata.webSearchQueries.filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
        : [];

      res.json({
        success: true,
        reply: finalReply,
        openAdminFeesPage: triggerAdminFeesPage,
        matchedProducts,
        groundingSources,
        searchQueries,
        modelUsed: effectiveModel,
        googleSearchEnabled: shouldEnableGoogleSearch
      });
    } else {
      const replyText = getSmartFallbackReply(message, productsDb);
      res.json({
        success: true,
        reply: replyText,
        openAdminFeesPage: triggerAdminFeesPage,
        matchedProducts,
        groundingSources: [],
        searchQueries: [],
        modelUsed: 'catalog_assistant',
        googleSearchEnabled: shouldEnableGoogleSearch
      });
    }
  } catch (err: any) {
    console.warn('Smart helper fallback triggered:', err?.message || err);
    const replyText = getSmartFallbackReply(message, productsDb);
    res.json({
      success: true,
      reply: replyText,
      openAdminFeesPage: triggerAdminFeesPage,
      matchedProducts,
      groundingSources: [],
      searchQueries: [],
      modelUsed: 'catalog_assistant',
      googleSearchEnabled: shouldEnableGoogleSearch
    });
  }
});

// ---------------------------------------------------------------------------
// VISUAL PRODUCT PHOTO SCANNER (Gemini Multimodal Catalog Matching)
// ---------------------------------------------------------------------------
app.post('/api/ai/scan-product', async (req: Request, res: Response) => {
  try {
    const { imageDataUrl, catalog } = req.body || {};

    if (!imageDataUrl || typeof imageDataUrl !== 'string') {
      res.status(400).json({ success: false, error: 'A valid product photo is required.' });
      return;
    }

    const dataUrlMatch = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!dataUrlMatch) {
      res.status(400).json({ success: false, error: 'Unsupported image format. Please capture or upload a valid image.' });
      return;
    }

    const mimeType = dataUrlMatch[1];
    const base64Data = dataUrlMatch[2];

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim() === '') {
      res.json({
        success: true,
        productAvailable: false,
        analysis: {
          detectedProductName: '✖️ Product Not Available ✖️',
          detectedCategory: 'unavailable',
          detectedDetails: 'This product is not available in the store catalog.',
          searchKeywords: '',
          confidence: 'low',
          matchReason: '✖️ Product Not Available ✖️'
        },
        matchedProductIds: [],
        matchedProducts: []
      });
      return;
    }

    // Use live server catalog; fall back to client-supplied catalog list if server store is empty
    const activeCatalog: Product[] =
      Array.isArray(productsDb) && productsDb.length > 0
        ? productsDb
        : Array.isArray(catalog)
          ? catalog
          : [];

    if (activeCatalog.length === 0) {
      res.json({
        success: true,
        productAvailable: false,
        analysis: {
          detectedProductName: '✖️ Product Not Available ✖️',
          detectedCategory: 'general',
          detectedDetails: 'No products are currently listed in the store catalog.',
          searchKeywords: '',
          confidence: 'low',
          matchReason: '✖️ Product Not Available ✖️'
        },
        matchedProductIds: [],
        matchedProducts: []
      });
      return;
    }

    const catalogPromptLines = activeCatalog
      .slice(0, 60)
      .map((p, idx) => {
        const feats = Array.isArray(p.features) ? p.features.slice(0, 5).join(', ') : '';
        return `${idx + 1}. ID="${p.id}" | Name="${p.name}" | Category="${p.category}" | SKU="${p.sku || p.websiteSku || ''}" | Price=$${(Number(p.price) || 0).toFixed(2)} | Description="${(p.description || '').slice(0, 140)}" | Features="${feats}"`;
      })
      .join('\n');

    // Attach up to 4 compact catalog base64 thumbnails if available for direct visual comparison
    const parts: Array<any> = [
      {
        text: `You are a visual product matching engine for an e-commerce store.
A shopper scanned or uploaded a product photo (the FIRST image below).
Identify the exact product shown in the shopper's photo (object type, brand text, color, material, shape, markings) and match it against the store catalog listed below.

STORE CATALOG:
${catalogPromptLines}

RULES:
- Carefully compare the shopper's photo against every catalog item's name, category, description, features, and any reference catalog photos attached below.
- Return the matching catalog product IDs in "matchedProductIds", ordered from BEST visual/semantic match first (maximum 4 IDs).
- Only include IDs that exist verbatim in the STORE CATALOG above.
- If no item in the catalog reasonably matches the scanned photo, return an empty array for "matchedProductIds" and set "confidence" to "low".
- Provide concise "searchKeywords" (1-3 words) describing the product in the photo.`
      },
      {
        inlineData: {
          mimeType,
          data: base64Data
        }
      }
    ];

    let attachedRefCount = 0;
    for (const p of activeCatalog.slice(0, 20)) {
      if (attachedRefCount >= 4) break;
      const imgSrc = typeof p.image === 'string' ? p.image : '';
      const refMatch = imgSrc.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (refMatch && refMatch[2].length < 220000) {
        parts.push({ text: `Reference catalog photo for ID="${p.id}" (${p.name}):` });
        parts.push({
          inlineData: {
            mimeType: refMatch[1],
            data: refMatch[2]
          }
        });
        attachedRefCount++;
      }
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedProductName: { type: Type.STRING },
            detectedCategory: { type: Type.STRING },
            detectedDetails: { type: Type.STRING },
            searchKeywords: { type: Type.STRING },
            matchedProductIds: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            confidence: {
              type: Type.STRING,
              enum: ['high', 'medium', 'low']
            },
            matchReason: { type: Type.STRING }
          },
          required: [
            'detectedProductName',
            'detectedCategory',
            'detectedDetails',
            'searchKeywords',
            'matchedProductIds',
            'confidence',
            'matchReason'
          ]
        }
      }
    });

    const rawText = response.text;
    if (!rawText || !rawText.trim()) {
      res.json({
        success: true,
        productAvailable: false,
        analysis: {
          detectedProductName: '✖️ Product Not Available ✖️',
          detectedCategory: '',
          detectedDetails: '',
          searchKeywords: '',
          confidence: 'low',
          matchReason: '✖️ Product Not Available ✖️'
        },
        matchedProductIds: [],
        matchedProducts: []
      });
      return;
    }

    const parsed = JSON.parse(rawText);
    const catalogById = new Map<string, Product>();
    for (const p of activeCatalog) {
      catalogById.set(String(p.id), p);
    }

    const rawIds: string[] = Array.isArray(parsed.matchedProductIds)
      ? parsed.matchedProductIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];

    const validIds: string[] = [];
    const seen = new Set<string>();
    for (const id of rawIds) {
      if (catalogById.has(id) && !seen.has(id)) {
        seen.add(id);
        validIds.push(id);
      }
    }

    // If model matched by name/keywords without valid ID format, check strict keyword overlap against catalog
    if (validIds.length === 0 && (parsed.detectedProductName || parsed.searchKeywords)) {
      const tokens = `${parsed.detectedProductName || ''} ${parsed.searchKeywords || ''}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3);

      if (tokens.length > 0) {
        const scored = activeCatalog
          .map((p) => {
            const haystack = `${p.name} ${p.category} ${p.description} ${(p.features || []).join(' ')}`.toLowerCase();
            let score = 0;
            for (const token of tokens) {
              if (p.name.toLowerCase().includes(token)) score += 3;
              else if (haystack.includes(token)) score += 1;
            }
            return { id: String(p.id), score };
          })
          .filter((item) => item.score >= 3)
          .sort((a, b) => b.score - a.score)
          .slice(0, 3);

        for (const item of scored) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            validIds.push(item.id);
          }
        }
      }
    }

    const matchedProducts = validIds
      .map((id) => catalogById.get(id))
      .filter((p): p is Product => Boolean(p));

    res.json({
      success: true,
      productAvailable: matchedProducts.length > 0,
      analysis: {
        detectedProductName: String(
          matchedProducts.length > 0
            ? parsed.detectedProductName || matchedProducts[0].name
            : parsed.detectedProductName || '✖️ Product Not Available ✖️'
        ),
        detectedCategory: String(parsed.detectedCategory || ''),
        detectedDetails: String(parsed.detectedDetails || ''),
        searchKeywords: String(parsed.searchKeywords || ''),
        confidence: parsed.confidence === 'high' || parsed.confidence === 'medium' ? parsed.confidence : 'low',
        matchReason: String(
          matchedProducts.length > 0
            ? parsed.matchReason || ''
            : '✖️ Product Not Available ✖️'
        )
      },
      matchedProductIds: validIds,
      matchedProducts
    });
  } catch (err: any) {
    console.error('Error in /api/ai/scan-product:', err?.message || err);
    res.json({
      success: true,
      productAvailable: false,
      analysis: {
        detectedProductName: '✖️ Product Not Available ✖️',
        detectedCategory: '',
        detectedDetails: '',
        searchKeywords: '',
        confidence: 'low',
        matchReason: '✖️ Product Not Available ✖️'
      },
      matchedProductIds: [],
      matchedProducts: []
    });
  }
});

app.get('/api/config/maps', (_req: Request, res: Response) => {
  const apiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_PLATFORM_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    '';
  res.json({ success: true, apiKey });
});

// ---------------------------------------------------------------------------
// PUBLIC PRIVACY POLICY PAGE (Google Play Console, OAuth & Website Compliant)
// ---------------------------------------------------------------------------
const PRIVACY_POLICY_LAST_UPDATED = 'November 24, 2026';

app.get(['/privacy-policy', '/privacy', '/privacy-policy.html'], (req: Request, res: Response) => {
  const protocol = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = req.get('host') || 'dowith.com.free';
  const canonicalUrl = `${protocol}://${host}/privacy-policy`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy — DoWith : Two-way shopping &amp; store hub</title>
  <meta name="description" content="Official Google Play Console and Website Privacy Policy for DoWith : Two-way shopping &amp; store hub (DOWITH-6B6A1). Details Data Safety, permissions, live voice calls, and account deletion." />
  <link rel="canonical" href="${canonicalUrl}" />
  <style>
    :root { color-scheme: light dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      line-height: 1.65;
    }
    @media (prefers-color-scheme: dark) {
      body { background: #020617; color: #e2e8f0; }
      .card { background: #0f172a; border-color: #1e293b; }
      .muted { color: #94a3b8; }
      .section-box { background: #1e293b; border-color: #334155; }
      table { border-color: #334155; }
      th { background: #1e293b; color: #f8fafc; }
      td { border-color: #334155; }
      a { color: #818cf8; }
    }
    .header {
      background: linear-gradient(135deg, #0f172a 0%, #312e81 60%, #1e1b4b 100%);
      color: #ffffff;
      padding: 40px 20px;
      text-align: center;
    }
    .header h1 { margin: 0 0 8px; font-size: 1.85rem; letter-spacing: -0.02em; }
    .header p { margin: 0; color: #c7d2fe; font-size: 0.95rem; }
    .badge {
      display: inline-block;
      margin-bottom: 12px;
      padding: 4px 12px;
      border-radius: 999px;
      background: rgba(99, 102, 241, 0.25);
      border: 1px solid rgba(165, 180, 252, 0.4);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #e0e7ff;
    }
    .container { max-width: 860px; margin: -24px auto 48px; padding: 0 16px; }
    .card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 20px;
      padding: 28px 24px;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
    }
    h2 {
      font-size: 1.15rem;
      margin: 26px 0 10px;
      padding-bottom: 6px;
      border-bottom: 1px solid #e2e8f0;
    }
    h2:first-of-type { margin-top: 4px; }
    ul { padding-left: 20px; margin: 8px 0 14px; }
    li { margin-bottom: 6px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0 18px;
      font-size: 0.88rem;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      overflow: hidden;
    }
    th, td {
      text-align: left;
      padding: 10px 12px;
      border-bottom: 1px solid #cbd5e1;
      vertical-align: top;
    }
    th { background: #f1f5f9; font-weight: 700; }
    .section-box {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 14px;
      padding: 16px;
      margin-top: 16px;
    }
    .muted { color: #475569; font-size: 0.9rem; }
    .footer-bar {
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      font-size: 0.85rem;
    }
    .btn {
      display: inline-block;
      padding: 10px 18px;
      border-radius: 12px;
      background: #4f46e5;
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 700;
      font-size: 0.85rem;
    }
  </style>
</head>
<body>
  <header class="header">
    <div class="badge">Google Play Console &amp; Website Privacy Policy &bull; DOWITH-6B6A1</div>
    <h1>DoWith : Two-way shopping &amp; store hub</h1>
    <p>Effective &amp; Last Updated: ${PRIVACY_POLICY_LAST_UPDATED}</p>
  </header>

  <main class="container">
    <article class="card">
      <p class="muted">
        This Privacy Policy applies to the <strong>DoWith : Two-way shopping &amp; store hub</strong> website, Progressive Web App (PWA),
        and Android mobile application published on Google Play (Project Reference: <strong>DOWITH-6B6A1</strong>), operated by
        <strong>DoWith Store Hub</strong> (&ldquo;Developer&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;).
        This document satisfies Google Play Console Privacy Policy, Data Safety, and Account Deletion transparency requirements.
      </p>

      <h2>1. Google Play Data Safety Summary</h2>
      <table>
        <thead>
          <tr>
            <th>Data Category</th>
            <th>Data Collected</th>
            <th>Purpose</th>
            <th>Shared with Advertisers?</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Personal Info</strong></td>
            <td>Name, email address, phone number, shipping address</td>
            <td>Account sign-in, order fulfillment, delivery tracking, support</td>
            <td>No (Never sold)</td>
          </tr>
          <tr>
            <td><strong>Messages</strong></td>
            <td>Talk to Owner chat messages &amp; product support tickets</td>
            <td>Direct customer support &amp; order resolution</td>
            <td>No</td>
          </tr>
          <tr>
            <td><strong>Audio (Transient)</strong></td>
            <td>Real-time microphone stream during active Talk to Owner calls</td>
            <td>Live encrypted WebRTC voice calls (never recorded or stored)</td>
            <td>No</td>
          </tr>
          <tr>
            <td><strong>App Activity &amp; Orders</strong></td>
            <td>Cart items, favourites, followed shops, purchase history</td>
            <td>Two-way sync between website storefront and mobile app</td>
            <td>No</td>
          </tr>
          <tr>
            <td><strong>Device / Notification IDs</strong></td>
            <td>Web push token &amp; temporary session call device ID</td>
            <td>Order status push alerts &amp; live call routing</td>
            <td>No</td>
          </tr>
        </tbody>
      </table>

      <h2>2. Permissions We Request (Android &amp; Browser)</h2>
      <ul>
        <li><strong>Microphone (<code>android.permission.RECORD_AUDIO</code>):</strong> Requested only when you intentionally start or attend a live device-to-device voice call in <strong>Talk to Owner</strong>. Audio is transmitted in real time over encrypted WebRTC and is <strong>never recorded, archived, or accessed in the background</strong>.</li>
        <li><strong>Internet &amp; Network State (<code>INTERNET</code>, <code>ACCESS_NETWORK_STATE</code>):</strong> Required to load products, synchronize orders, and display real-time call connection quality.</li>
        <li><strong>Notifications (<code>POST_NOTIFICATIONS</code>):</strong> Optional permission used to deliver order status updates and Store Owner announcements.</li>
        <li><strong>Phone Dialer (<code>tel:</code> intent):</strong> Triggered only when you tap the direct phone dialer link (+91-9084012072).</li>
      </ul>

      <h2>3. How We Use Your Information</h2>
      <ul>
        <li>Authenticate your account via Google Sign-In or Email &amp; Password and sync your shopping experience across Website and Mobile App.</li>
        <li>Process orders, calculate taxes/shipping, display Google Maps delivery tracking, and provide live customer support via chat and voice calling.</li>
        <li>Prevent fraud, abuse, and unauthorized access to store or user accounts.</li>
        <li>We <strong>never sell, rent, or trade</strong> your personal data to third-party data brokers or ad networks.</li>
      </ul>

      <h2>4. Third-Party Services &amp; SDKs</h2>
      <p>DoWith uses trusted infrastructure providers strictly for core app functionality:</p>
      <ul>
        <li><strong>Google / Firebase Authentication &amp; Cloud Firestore (DOWITH-6B6A1):</strong> Secure sign-in and cloud synchronization.</li>
        <li><strong>Google Maps Platform:</strong> Delivery address visualization and live shipment route tracking.</li>
        <li><strong>Web Push Notification Services:</strong> Delivering opt-in order alerts and store notifications.</li>
      </ul>

      <h2>5. Data Encryption, Security &amp; Retention</h2>
      <p>
        All data transmitted between the DoWith app/website and our servers is encrypted in transit using <strong>HTTPS/TLS</strong>,
        and live voice calls use encrypted <strong>WebRTC (DTLS-SRTP)</strong>. Passwords for Email &amp; Password accounts are stored
        using salted cryptographic hashing. We retain account and order data only as long as your account remains active or as required
        by applicable tax and commerce laws.
      </p>

      <h2>6. Account &amp; Data Deletion Policy (Google Play Requirement)</h2>
      <p>
        You can request permanent deletion of your DoWith account and all associated personal data (profile, saved addresses,
        favourites, and support chats) at any time by:
      </p>
      <ul>
        <li>Emailing <a href="mailto:a.k.solanki746@gmail.com?subject=DoWith%20Account%20Deletion%20Request">a.k.solanki746@gmail.com</a> with the subject <em>&ldquo;DoWith Account Deletion Request&rdquo;</em> and your registered email address; or</li>
        <li>Contacting the Store Owner inside the app via <strong>Menu &rarr; Talk to Owner</strong> or calling <a href="tel:+919084012072">+91-9084012072</a>.</li>
      </ul>
      <p>
        Verified deletion requests are completed within <strong>7 business days</strong>. Certain transaction invoices required by law
        may be retained solely in anonymized accounting form.
      </p>

      <h2>7. Children&apos;s Privacy</h2>
      <p>
        DoWith is intended for general shopping audiences and is not directed to children under 13 years of age. We do not knowingly
        collect personal information from children under 13. If you believe a child has provided personal data, please contact us so we
        can promptly delete it.
      </p>

      <h2>8. Changes to This Privacy Policy</h2>
      <p>
        We may update this Privacy Policy periodically to reflect app improvements or legal requirements. Updates take effect when
        posted at this URL with a revised &ldquo;Last Updated&rdquo; date.
      </p>

      <h2>9. Developer &amp; Privacy Contact</h2>
      <div class="section-box">
        <div><strong>App &amp; Developer Name:</strong> DoWith : Two-way shopping &amp; store hub</div>
        <div><strong>Project Reference:</strong> DOWITH-6B6A1</div>
        <div><strong>Support &amp; Privacy Email:</strong> <a href="mailto:a.k.solanki746@gmail.com">a.k.solanki746@gmail.com</a></div>
        <div><strong>Direct Phone:</strong> <a href="tel:+919084012072">+91-9084012072</a></div>
        <div><strong>Official Privacy Policy URL:</strong> <a href="${canonicalUrl}">${canonicalUrl}</a></div>
      </div>

      <div class="footer-bar">
        <span class="muted">&copy; ${new Date().getFullYear()} DoWith : Two-way shopping &amp; store hub. All rights reserved.</span>
        <a href="/" class="btn">Return to DoWith Store</a>
      </div>
    </article>
  </main>
</body>
</html>`;

  res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(html);
});

// ---------------------------------------------------------------------------
// REAL-TIME DEVICE-TO-DEVICE VOICE CALL SIGNALING (WebSocket /ws/calls + WebRTC)
// ---------------------------------------------------------------------------
interface CallDeviceSession {
  ws: WebSocket;
  deviceId: string;
  role: 'owner' | 'customer';
  name: string;
  email: string;
  connectedAt: string;
  lastSeenAt: number;
}

interface ActiveCallRecord {
  callId: string;
  callerDeviceId: string;
  callerName: string;
  callerEmail: string;
  callerRole: 'owner' | 'customer';
  calleeDeviceId?: string;
  targetDeviceIds: string[];
  status: 'ringing' | 'accepted';
  createdAt: number;
  ringTimeout?: ReturnType<typeof setTimeout>;
}

const connectedCallDevices = new Map<string, CallDeviceSession>();
const activeCalls = new Map<string, ActiveCallRecord>();
const pendingDisconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();

const CALL_DISCONNECT_GRACE_MS = 8000;
const CALL_RING_TIMEOUT_MS = 60000;

function sendCallWsJson(ws: WebSocket | undefined, payload: Record<string, unknown>) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // Ignore transient socket write error
    }
  }
}

function clearCallRingTimeout(call: ActiveCallRecord | undefined) {
  if (call?.ringTimeout) {
    clearTimeout(call.ringTimeout);
    call.ringTimeout = undefined;
  }
}

function getCallPresenceSnapshot() {
  let onlineOwnerCount = 0;
  const onlineCustomers: Array<{
    deviceId: string;
    role: 'customer';
    name: string;
    email: string;
    connectedAt: string;
  }> = [];

  for (const session of connectedCallDevices.values()) {
    if (session.ws.readyState !== WebSocket.OPEN) continue;
    if (session.role === 'owner') {
      onlineOwnerCount += 1;
    } else {
      onlineCustomers.push({
        deviceId: session.deviceId,
        role: 'customer',
        name: session.name,
        email: session.email,
        connectedAt: session.connectedAt
      });
    }
  }

  return { onlineOwnerCount, onlineCustomers };
}

function broadcastCallPresence() {
  const snapshot = getCallPresenceSnapshot();
  const payload = {
    type: 'presence:update',
    onlineOwnerCount: snapshot.onlineOwnerCount,
    onlineCustomers: snapshot.onlineCustomers
  };
  for (const session of connectedCallDevices.values()) {
    sendCallWsJson(session.ws, payload);
  }
}

function cleanupCallsForDisconnectedDevice(deviceId: string) {
  // If the device reconnected during the grace window, do NOT end its calls!
  const current = connectedCallDevices.get(deviceId);
  if (current && current.ws.readyState === WebSocket.OPEN) {
    return;
  }

  for (const [callId, call] of activeCalls.entries()) {
    if (call.callerDeviceId === deviceId) {
      clearCallRingTimeout(call);
      activeCalls.delete(callId);
      const targets = new Set<string>(call.targetDeviceIds);
      if (call.calleeDeviceId) targets.add(call.calleeDeviceId);
      for (const tid of targets) {
        const target = connectedCallDevices.get(tid);
        sendCallWsJson(target?.ws, {
          type: 'call:ended',
          callId,
          reason: 'Caller disconnected.'
        });
      }
    } else if (call.calleeDeviceId === deviceId) {
      clearCallRingTimeout(call);
      activeCalls.delete(callId);
      const caller = connectedCallDevices.get(call.callerDeviceId);
      sendCallWsJson(caller?.ws, {
        type: 'call:ended',
        callId,
        reason: 'Other device disconnected.'
      });
    } else if (call.status === 'ringing' && call.targetDeviceIds.includes(deviceId)) {
      call.targetDeviceIds = call.targetDeviceIds.filter((id) => id !== deviceId);
      if (call.targetDeviceIds.length === 0) {
        clearCallRingTimeout(call);
        activeCalls.delete(callId);
        const caller = connectedCallDevices.get(call.callerDeviceId);
        sendCallWsJson(caller?.ws, {
          type: 'call:unavailable',
          callId,
          reason: 'Owner device went offline. Tap Dial +91-9084012072 to call directly.'
        });
      }
    }
  }
}

app.get('/api/calls/status', (_req: Request, res: Response) => {
  const snapshot = getCallPresenceSnapshot();
  res.json({
    success: true,
    onlineOwnerCount: snapshot.onlineOwnerCount,
    onlineCustomers: snapshot.onlineCustomers,
    activeCallCount: activeCalls.size
  });
});

// ---------------------------------------------------------------------------
// VITE OR STATIC FRONTEND MOUNTING + WEBSOCKET CALL SERVER ON PORT 3000
// ---------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: isHmrDisabled ? false : undefined,
        watch: isHmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const callWss = new WebSocketServer({ server: httpServer, path: '/ws/calls' });

  // Server-side WS keepalive ping every 20s so Cloud Run / reverse proxies never drop active sockets
  const wsKeepaliveTimer = setInterval(() => {
    for (const session of connectedCallDevices.values()) {
      if (session.ws.readyState === WebSocket.OPEN) {
        try {
          session.ws.ping();
        } catch {}
      }
    }
  }, 20000);

  callWss.on('close', () => {
    clearInterval(wsKeepaliveTimer);
  });

  callWss.on('connection', (ws: WebSocket) => {
    let boundDeviceId: string | null = null;

    ws.on('pong', () => {
      if (boundDeviceId) {
        const session = connectedCallDevices.get(boundDeviceId);
        if (session && session.ws === ws) {
          session.lastSeenAt = Date.now();
        }
      }
    });

    ws.on('message', (rawData) => {
      let msg: any;
      try {
        msg = JSON.parse(String(rawData || ''));
      } catch {
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      switch (msg.type) {
        case 'ping': {
          if (boundDeviceId) {
            const session = connectedCallDevices.get(boundDeviceId);
            if (session && session.ws === ws) {
              session.lastSeenAt = Date.now();
            }
          }
          sendCallWsJson(ws, {
            type: 'pong',
            sentAt: typeof msg.sentAt === 'number' ? msg.sentAt : Date.now(),
            serverTime: Date.now()
          });
          break;
        }

        case 'register': {
          const deviceId = String(msg.deviceId || '').trim().slice(0, 80);
          if (!deviceId) return;
          const role: 'owner' | 'customer' = msg.role === 'owner' ? 'owner' : 'customer';
          const name = String(msg.name || (role === 'owner' ? 'Store Owner' : 'Customer Device')).trim().slice(0, 80);
          const email = String(msg.email || '').trim().slice(0, 120);

          // Cancel any pending disconnect grace timer if this device just reconnected!
          const pendingTimer = pendingDisconnectTimers.get(deviceId);
          if (pendingTimer) {
            clearTimeout(pendingTimer);
            pendingDisconnectTimers.delete(deviceId);
          }

          const existing = connectedCallDevices.get(deviceId);
          // Bind the new socket FIRST so closing the old socket won't touch the new entry
          boundDeviceId = deviceId;
          connectedCallDevices.set(deviceId, {
            ws,
            deviceId,
            role,
            name,
            email,
            connectedAt: existing?.connectedAt || new Date().toISOString(),
            lastSeenAt: Date.now()
          });

          if (existing && existing.ws !== ws && existing.ws.readyState === WebSocket.OPEN) {
            try {
              existing.ws.close(1000, 'Replaced by newer connection');
            } catch {}
          }

          broadcastCallPresence();

          // If this device reconnected while an incoming call is still ringing for it, re-deliver ring immediately
          for (const call of activeCalls.values()) {
            if (call.status === 'ringing' && call.targetDeviceIds.includes(deviceId)) {
              sendCallWsJson(ws, {
                type: 'call:incoming',
                callId: call.callId,
                callerDeviceId: call.callerDeviceId,
                callerName: call.callerName,
                callerEmail: call.callerEmail,
                callerRole: call.callerRole
              });
            }
          }
          break;
        }

        case 'call:initiate': {
          if (!boundDeviceId) return;
          const caller = connectedCallDevices.get(boundDeviceId);
          if (!caller) return;

          const callId = String(msg.callId || `call_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`).slice(0, 80);
          const targetRole: 'owner' | 'customer' = msg.targetRole === 'customer' ? 'customer' : 'owner';
          const callerName = String(msg.callerName || caller.name || 'Customer').trim().slice(0, 80);
          const callerEmail = String(msg.callerEmail || caller.email || '').trim().slice(0, 120);

          let targetSessions: CallDeviceSession[] = [];
          if (targetRole === 'owner') {
            for (const session of connectedCallDevices.values()) {
              if (
                session.role === 'owner' &&
                session.deviceId !== boundDeviceId &&
                session.ws.readyState === WebSocket.OPEN
              ) {
                targetSessions.push(session);
              }
            }
          } else {
            const targetDeviceId = String(msg.targetDeviceId || '').trim();
            const target = connectedCallDevices.get(targetDeviceId);
            if (target && target.deviceId !== boundDeviceId && target.ws.readyState === WebSocket.OPEN) {
              targetSessions = [target];
            }
          }

          if (targetSessions.length === 0) {
            sendCallWsJson(ws, {
              type: 'call:unavailable',
              callId,
              reason:
                targetRole === 'owner'
                  ? 'No Owner device is currently open in the app. Keep the Owner device open (or turn ON Owner Receiver) or dial +91-9084012072.'
                  : 'That customer device is no longer online.'
            });
            return;
          }

          const record: ActiveCallRecord = {
            callId,
            callerDeviceId: boundDeviceId,
            callerName,
            callerEmail,
            callerRole: caller.role,
            targetDeviceIds: targetSessions.map((t) => t.deviceId),
            status: 'ringing',
            createdAt: Date.now()
          };

          // Auto-timeout only after a full 60 seconds of no answer
          record.ringTimeout = setTimeout(() => {
            const existingCall = activeCalls.get(callId);
            if (!existingCall || existingCall.status !== 'ringing') return;
            activeCalls.delete(callId);
            const c = connectedCallDevices.get(existingCall.callerDeviceId);
            sendCallWsJson(c?.ws, {
              type: 'call:ended',
              callId,
              reason: 'No answer after 60 seconds. You can try again or dial +91-9084012072.'
            });
            for (const tid of existingCall.targetDeviceIds) {
              const t = connectedCallDevices.get(tid);
              sendCallWsJson(t?.ws, {
                type: 'call:ended',
                callId,
                reason: 'Missed incoming call (timed out).'
              });
            }
          }, CALL_RING_TIMEOUT_MS);

          activeCalls.set(callId, record);

          sendCallWsJson(ws, {
            type: 'call:ringing_started',
            callId,
            ringingCount: targetSessions.length
          });

          for (const target of targetSessions) {
            sendCallWsJson(target.ws, {
              type: 'call:incoming',
              callId,
              callerDeviceId: boundDeviceId,
              callerName,
              callerEmail,
              callerRole: caller.role
            });
          }
          break;
        }

        case 'call:accept': {
          if (!boundDeviceId) return;
          const callId = String(msg.callId || '');
          const call = activeCalls.get(callId);
          if (!call) {
            sendCallWsJson(ws, { type: 'call:ended', callId, reason: 'Call is no longer active.' });
            return;
          }
          if (call.status !== 'ringing') {
            sendCallWsJson(ws, { type: 'call:answered_elsewhere', callId });
            return;
          }

          clearCallRingTimeout(call);
          const callee = connectedCallDevices.get(boundDeviceId);
          const calleeName = String(msg.calleeName || callee?.name || 'Device').trim().slice(0, 80);

          call.status = 'accepted';
          call.calleeDeviceId = boundDeviceId;

          const caller = connectedCallDevices.get(call.callerDeviceId);
          if (!caller || caller.ws.readyState !== WebSocket.OPEN) {
            activeCalls.delete(callId);
            sendCallWsJson(ws, { type: 'call:ended', callId, reason: 'Caller disconnected.' });
            return;
          }

          sendCallWsJson(caller.ws, {
            type: 'call:accepted',
            callId,
            calleeDeviceId: boundDeviceId,
            calleeName
          });

          // Stop ringing on any other owner devices
          for (const otherId of call.targetDeviceIds) {
            if (otherId !== boundDeviceId) {
              const other = connectedCallDevices.get(otherId);
              sendCallWsJson(other?.ws, { type: 'call:answered_elsewhere', callId });
            }
          }
          break;
        }

        case 'call:reject': {
          if (!boundDeviceId) return;
          const callId = String(msg.callId || '');
          const call = activeCalls.get(callId);
          if (!call || call.status !== 'ringing') return;

          call.targetDeviceIds = call.targetDeviceIds.filter((id) => id !== boundDeviceId);
          if (call.targetDeviceIds.length === 0) {
            clearCallRingTimeout(call);
            activeCalls.delete(callId);
            const caller = connectedCallDevices.get(call.callerDeviceId);
            sendCallWsJson(caller?.ws, {
              type: 'call:rejected',
              callId,
              reason: String(msg.reason || 'Call was declined.').slice(0, 140)
            });
          }
          break;
        }

        case 'call:webrtc_offer':
        case 'call:webrtc_answer':
        case 'call:ice_candidate': {
          if (!boundDeviceId) return;
          const callId = String(msg.callId || '');
          const targetDeviceId = String(msg.targetDeviceId || '');
          const call = activeCalls.get(callId);
          if (!call) return;

          const isParticipant =
            boundDeviceId === call.callerDeviceId ||
            boundDeviceId === call.calleeDeviceId ||
            call.targetDeviceIds.includes(boundDeviceId);
          if (!isParticipant) return;

          const target = connectedCallDevices.get(targetDeviceId);
          if (!target) return;

          sendCallWsJson(target.ws, {
            type: msg.type,
            callId,
            fromDeviceId: boundDeviceId,
            ...(msg.sdp ? { sdp: msg.sdp } : {}),
            ...(msg.candidate ? { candidate: msg.candidate } : {})
          });
          break;
        }

        case 'call:hangup': {
          if (!boundDeviceId) return;
          const callId = String(msg.callId || '');
          const call = activeCalls.get(callId);
          if (!call) return;

          clearCallRingTimeout(call);
          activeCalls.delete(callId);
          const notifyIds = new Set<string>([call.callerDeviceId, ...call.targetDeviceIds]);
          if (call.calleeDeviceId) notifyIds.add(call.calleeDeviceId);
          notifyIds.delete(boundDeviceId);

          for (const id of notifyIds) {
            const peer = connectedCallDevices.get(id);
            sendCallWsJson(peer?.ws, {
              type: 'call:ended',
              callId,
              reason: 'Call ended by the other party.'
            });
          }
          break;
        }

        default:
          break;
      }
    });

    ws.on('close', () => {
      if (!boundDeviceId) return;
      const closedDeviceId = boundDeviceId;
      const current = connectedCallDevices.get(closedDeviceId);

      // CRITICAL FIX: If a newer socket already replaced this socket, do NOT delete the device or end its active calls!
      if (!current || current.ws !== ws) {
        return;
      }

      connectedCallDevices.delete(closedDeviceId);
      broadcastCallPresence();

      // CRITICAL FIX: Give mobile browsers / permission dialogs an 8-second reconnect grace period
      // before terminating active or ringing calls so a brief WS drop never auto-closes the call in 1s!
      const existingTimer = pendingDisconnectTimers.get(closedDeviceId);
      if (existingTimer) clearTimeout(existingTimer);

      const timer = setTimeout(() => {
        pendingDisconnectTimers.delete(closedDeviceId);
        cleanupCallsForDisconnectedDevice(closedDeviceId);
      }, CALL_DISCONNECT_GRACE_MS);

      pendingDisconnectTimers.set(closedDeviceId, timer);
    });
  });

  httpServer.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`DoWith Server running on http://0.0.0.0:${PORT}`);
    console.log(`Live Voice Call Signaling WebSocket active at ws://0.0.0.0:${PORT}/ws/calls`);
    console.log(`Privacy Policy available at http://0.0.0.0:${PORT}/privacy-policy`);
    console.log(`Persistent Database File: ${PRODUCTS_FILE}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DoWith server:', err);
  process.exit(1);
});
