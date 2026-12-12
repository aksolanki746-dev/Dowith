import { initializeApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  signInWithCredential,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  signOut,
  onAuthStateChanged,
  type Auth
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  collection,
  onSnapshot,
  query,
  orderBy,
  limit
} from 'firebase/firestore';
import { getMessaging, isSupported, onMessage, getToken } from 'firebase/messaging';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase App
export const app = initializeApp(firebaseConfig);

// Initialize Firestore targeting the provisioned named database
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// Initialize Firebase Auth using IndexedDB + LocalStorage persistence (avoids volatile sessionStorage issues)
function createHardenedAuth(): Auth {
  try {
    return initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
      popupRedirectResolver: browserPopupRedirectResolver
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createHardenedAuth();

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export const facebookAuthProvider = new FacebookAuthProvider();
facebookAuthProvider.addScope('email');
facebookAuthProvider.addScope('public_profile');
facebookAuthProvider.setCustomParameters({ display: 'popup' });

export interface FirebaseSocialSignInResult {
  success: boolean;
  uid?: string;
  email?: string;
  name?: string;
  phone?: string;
  avatarUrl?: string;
  error?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate connection to Firestore
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

/**
 * Signs in the user with Google via Firebase Auth.
 * Uses native Median/GoNative Social Login plugin automatically if present in the APK,
 * otherwise uses direct signInWithPopup with browserPopupRedirectResolver and IndexedDB persistence.
 */
export async function signInWithFirebaseGoogle(): Promise<FirebaseSocialSignInResult> {
  // If Median.co / GoNative Native Google Social Login plugin is installed in the APK, use it seamlessly
  try {
    const w = typeof window !== 'undefined' ? (window as any) : null;
    const nativeGoogleLogin =
      w?.median?.socialLogin?.google?.login || w?.gonative?.socialLogin?.google?.login;
    if (typeof nativeGoogleLogin === 'function') {
      const nativeRes = await nativeGoogleLogin();
      const idToken = nativeRes?.idToken || nativeRes?.id_token || null;
      const accessToken = nativeRes?.accessToken || nativeRes?.access_token || null;
      if (idToken || accessToken) {
        const cred = GoogleAuthProvider.credential(idToken, accessToken);
        const result = await signInWithCredential(auth, cred);
        const fbUser = result.user;
        return {
          success: true,
          uid: fbUser.uid,
          email: fbUser.email || nativeRes?.email || '',
          name:
            fbUser.displayName ||
            nativeRes?.name ||
            (fbUser.email ? fbUser.email.split('@')[0] : 'Google User'),
          phone: fbUser.phoneNumber || '',
          avatarUrl: fbUser.photoURL || nativeRes?.photoUrl || ''
        };
      }
    }
  } catch {
    // Fall through to standard Firebase signInWithPopup
  }

  try {
    const result = await signInWithPopup(auth, googleAuthProvider, browserPopupRedirectResolver);
    const fbUser = result.user;
    return {
      success: true,
      uid: fbUser.uid,
      email: fbUser.email || '',
      name: fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Google User'),
      phone: fbUser.phoneNumber || '',
      avatarUrl: fbUser.photoURL || ''
    };
  } catch (err: any) {
    const code = String(err?.code || '').toLowerCase();
    const rawMsg = String(err?.message || '');
    const lowerMsg = rawMsg.toLowerCase();

    if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
      return {
        success: false,
        error: 'Google Sign-In was closed before completing. Please tap Continue with Google again.'
      };
    }

    if (
      code.includes('missing-initial-state') ||
      code.includes('web-storage-unsupported') ||
      lowerMsg.includes('missing initial state') ||
      lowerMsg.includes('sessionstorage')
    ) {
      return {
        success: false,
        error:
          'This WebView cleared session storage during Google Sign-In. Enable Multi-Window / Popup support in your APK settings (or sign in with Facebook or Email & Password).'
      };
    }

    if (code.includes('popup-blocked')) {
      return {
        success: false,
        error: 'Google Sign-In popup was blocked. Please allow popups and try again.'
      };
    }

    return {
      success: false,
      error: rawMsg || 'Google Sign-In failed. Please try again.'
    };
  }
}

/**
 * Signs in the user with Facebook via Firebase Auth (FacebookAuthProvider + signInWithPopup).
 */
export async function signInWithFirebaseFacebook(): Promise<FirebaseSocialSignInResult> {
  // If Median.co / GoNative Native Facebook Social Login plugin is installed in the APK, use it seamlessly
  try {
    const w = typeof window !== 'undefined' ? (window as any) : null;
    const nativeFbLogin =
      w?.median?.socialLogin?.facebook?.login || w?.gonative?.socialLogin?.facebook?.login;
    if (typeof nativeFbLogin === 'function') {
      const nativeRes = await nativeFbLogin();
      const accessToken = nativeRes?.accessToken || nativeRes?.access_token || null;
      if (accessToken) {
        const cred = FacebookAuthProvider.credential(accessToken);
        const result = await signInWithCredential(auth, cred);
        const fbUser = result.user;
        return {
          success: true,
          uid: fbUser.uid,
          email: fbUser.email || nativeRes?.email || '',
          name:
            fbUser.displayName ||
            nativeRes?.name ||
            (fbUser.email ? fbUser.email.split('@')[0] : 'Facebook User'),
          phone: fbUser.phoneNumber || '',
          avatarUrl: fbUser.photoURL || nativeRes?.photoUrl || ''
        };
      }
    }
  } catch {
    // Fall through to standard Firebase signInWithPopup
  }

  try {
    const result = await signInWithPopup(auth, facebookAuthProvider, browserPopupRedirectResolver);
    const fbUser = result.user;
    return {
      success: true,
      uid: fbUser.uid,
      email: fbUser.email || '',
      name: fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Facebook User'),
      phone: fbUser.phoneNumber || '',
      avatarUrl: fbUser.photoURL || ''
    };
  } catch (err: any) {
    const code = String(err?.code || '').toLowerCase();
    const rawMsg = String(err?.message || '');

    if (code.includes('operation-not-allowed')) {
      return {
        success: false,
        error:
          'Facebook Sign-In is not enabled yet in Firebase Console. Go to Firebase Console -> Authentication -> Sign-in method -> Facebook and add your Meta App ID & App Secret.'
      };
    }

    if (code.includes('account-exists-with-different-credential')) {
      return {
        success: false,
        error:
          'An account with this email already exists using Google Sign-In. Please tap Continue with Google instead.'
      };
    }

    if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
      return {
        success: false,
        error: 'Facebook Sign-In was closed before completing. Please try again.'
      };
    }

    if (code.includes('popup-blocked')) {
      return {
        success: false,
        error: 'Facebook Sign-In popup was blocked. Please allow popups and try again.'
      };
    }

    return {
      success: false,
      error: rawMsg || 'Facebook Sign-In failed. Please try again.'
    };
  }
}

/**
 * Signs out the current Firebase Auth user
 */
export async function signOutFirebaseUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // ignore sign-out errors
  }
}

export function normalizeFirestoreAccountDocId(emailOrId: string): string {
  const cleaned = String(emailOrId || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 110);
  return cleaned || `usr_${Date.now()}`;
}

/**
 * Saves a signed-in user's FULL profile data into Firebase Firestore (/signed_users/{userId})
 * so EVERY worldwide account (Google Sign-In AND Email/Password Sign-In) persists in Firestore
 * and appears live in User Management, USER FULL DATA, and Verification Users in the Full Admin Dashboard.
 */
export async function saveSignedUserToFirebaseFirestore(user: {
  id?: string;
  uid?: string;
  name: string;
  email: string;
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
  loginProvider?: string;
  avatarUrl?: string;
  role?: string;
  status?: string;
  accessStatus?: string;
  termsAccepted?: boolean;
  termsVersion?: string;
  termsAcceptedAt?: string;
  termsDeclinedAt?: string;
  ageVerificationStatus?: string;
  ageVerificationDocType?: string;
  ageVerificationDocLabel?: string;
  ageVerificationDocNumber?: string;
  ageVerificationDob?: string;
  ageVerificationSubmittedAt?: string;
  ageVerificationReviewedAt?: string;
  ageVerificationReviewedBy?: string;
  ageVerificationRejectionReason?: string;
  isBlocked?: boolean;
  violationCount?: number;
  totalAppViewSeconds?: number;
  registeredAt?: string;
  lastActiveAt?: string;
  loginCount?: number;
}) {
  const cleanEmail = String(user.email || '').trim().toLowerCase().slice(0, 185);
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, skipped: true };
  }

  const ownerCalling = isFirebaseOwnerUser();
  const validProviders = ['google', 'facebook', 'apple', 'instagram', 'email'];
  const rawProvider = validProviders.includes(String(user.loginProvider || ''))
    ? String(user.loginProvider)
    : auth.currentUser
    ? 'google'
    : 'email';

  // If provider is google but Firebase Auth isn't signed in (and not owner), use 'email' fallback or skip only if invalid
  const provider =
    rawProvider === 'google' && !auth.currentUser && !ownerCalling ? 'email' : rawProvider;

  const cleanId = normalizeFirestoreAccountDocId(cleanEmail || user.id || '');
  const path = `signed_users/${cleanId}`;
  const nowIso = new Date().toISOString().slice(0, 50);

  const validRoles = ['customer', 'moderator', 'admin'];
  const role = ownerCalling && validRoles.includes(String(user.role || 'customer'))
    ? String(user.role)
    : 'customer';

  const validStatuses = ['active', 'suspended', 'banned'];
  const status = ownerCalling && validStatuses.includes(String(user.status || 'active'))
    ? String(user.status)
    : 'active';

  const docPayload: Record<string, any> = {
    id: cleanId,
    name: String(user.name || cleanEmail.split('@')[0] || 'Customer').trim().slice(0, 118) || 'Customer',
    email: cleanEmail,
    loginProvider: provider,
    registeredAt: String(user.registeredAt || nowIso).slice(0, 50),
    lastActiveAt: String(user.lastActiveAt || nowIso).slice(0, 50),
    loginCount: Math.max(1, Math.min(999999, Number(user.loginCount) || 1))
  };

  if (user.dob) docPayload.dob = String(user.dob).slice(0, 38);
  if (typeof user.ageYears === 'number' && Number.isFinite(user.ageYears) && user.ageYears >= 0 && user.ageYears <= 150) {
    docPayload.ageYears = Math.floor(user.ageYears);
  }
  if (user.gender) docPayload.gender = String(user.gender).slice(0, 38);
  if (user.job) docPayload.job = String(user.job).slice(0, 115);
  if (user.phone !== undefined) docPayload.phone = String(user.phone || '').slice(0, 38);
  if (user.alternatePhone) docPayload.alternatePhone = String(user.alternatePhone).slice(0, 38);
  if (user.address !== undefined) docPayload.address = String(user.address || '').slice(0, 290);
  if (user.city !== undefined) docPayload.city = String(user.city || '').slice(0, 95);
  if (user.state) docPayload.state = String(user.state).slice(0, 95);
  if (user.zipCode !== undefined) docPayload.zipCode = String(user.zipCode || '').slice(0, 28);
  if (user.country) docPayload.country = String(user.country).slice(0, 75);
  if (user.location) docPayload.location = String(user.location).slice(0, 290);
  if (typeof user.totalAppViewSeconds === 'number' && Number.isFinite(user.totalAppViewSeconds) && user.totalAppViewSeconds >= 0) {
    docPayload.totalAppViewSeconds = Math.min(999999999, Math.floor(user.totalAppViewSeconds));
  }

  // Age verification fields:
  // - Owner may write any status.
  // - Non-owners may ONLY write 'pending' when an actual document submission exists (never 'not_submitted' on routine login syncs, which could downgrade a verified doc).
  const validAgeVerif = ['not_submitted', 'pending', 'verified', 'unverified'];
  if (user.ageVerificationStatus && validAgeVerif.includes(user.ageVerificationStatus)) {
    if (
      ownerCalling ||
      (user.ageVerificationStatus === 'pending' &&
        Boolean(user.ageVerificationDocNumber || user.ageVerificationSubmittedAt))
    ) {
      docPayload.ageVerificationStatus = user.ageVerificationStatus;
    }
  }
  if (user.ageVerificationDocType) docPayload.ageVerificationDocType = String(user.ageVerificationDocType).slice(0, 58);
  if (user.ageVerificationDocLabel) docPayload.ageVerificationDocLabel = String(user.ageVerificationDocLabel).slice(0, 115);
  if (user.ageVerificationDocNumber) docPayload.ageVerificationDocNumber = String(user.ageVerificationDocNumber).slice(0, 115);
  if (user.ageVerificationDob) docPayload.ageVerificationDob = String(user.ageVerificationDob).slice(0, 38);
  if (user.ageVerificationSubmittedAt) docPayload.ageVerificationSubmittedAt = String(user.ageVerificationSubmittedAt).slice(0, 50);

  if (ownerCalling) {
    docPayload.role = role;
    docPayload.status = status;
    if (typeof user.isBlocked === 'boolean') docPayload.isBlocked = user.isBlocked;
    if (user.ageVerificationReviewedAt) docPayload.ageVerificationReviewedAt = String(user.ageVerificationReviewedAt).slice(0, 50);
    if (user.ageVerificationReviewedBy) docPayload.ageVerificationReviewedBy = String(user.ageVerificationReviewedBy).slice(0, 185);
    if (user.ageVerificationRejectionReason) docPayload.ageVerificationRejectionReason = String(user.ageVerificationRejectionReason).slice(0, 490);
  }

  if (
    auth.currentUser &&
    (user.uid || auth.currentUser.email?.trim().toLowerCase() === cleanEmail)
  ) {
    docPayload.uid = String(user.uid || auth.currentUser.uid || '').slice(0, 125);
  }
  if (user.avatarUrl) {
    docPayload.avatarUrl = String(user.avatarUrl).slice(0, 990);
  }

  try {
    await setDoc(doc(db, 'signed_users', cleanId), docPayload, { merge: true });
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

export async function deleteSignedUserFromFirebaseFirestore(userId: string) {
  if (!auth.currentUser || !isFirebaseOwnerUser()) return;
  const cleanId = String(userId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 110);
  if (!cleanId) return;
  const path = `signed_users/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'signed_users', cleanId));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // Logged by handleFirestoreError
    }
  }
}

// Initialize Firebase Cloud Messaging if supported by browser/device
export async function getFirebaseMessagingInstance() {
  try {
    const supported = await isSupported();
    if (!supported) return null;
    return getMessaging(app);
  } catch {
    return null;
  }
}

/**
 * Publishes a notification from the Notification Setting System directly into Firebase Firestore
 * (/notifications/{notificationId}) so all Median.co APK / AAB builds and connected phones
 * receive the notification in real time.
 */
export async function publishNotificationToFirebaseFirestore(notif: {
  id: string;
  title: string;
  message: string;
  recipientType?: 'all' | 'selected';
  recipients?: string[];
  targetPage?: string;
  senderName?: string;
  createdAt?: string;
  updatedAt?: string;
  expiresAt?: string;
  isEdited?: boolean;
}) {
  const cleanId = String(notif.id || `notif-${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 110);
  const path = `notifications/${cleanId}`;
  const nowIso = new Date().toISOString();

  const docPayload: Record<string, any> = {
    id: cleanId,
    title: String(notif.title || 'DoWith Notification').slice(0, 290),
    message: String(notif.message || '').slice(0, 4900),
    recipientType: notif.recipientType === 'selected' ? 'selected' : 'all',
    recipients: Array.isArray(notif.recipients) ? notif.recipients.slice(0, 200) : [],
    targetPage: String(notif.targetPage || 'inbox').slice(0, 50),
    senderName: String(notif.senderName || 'DoWith Admin').slice(0, 110),
    createdAt: String(notif.createdAt || nowIso).slice(0, 50),
    updatedAt: String(notif.updatedAt || nowIso).slice(0, 50),
    expiresAt: String(
      notif.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    ).slice(0, 50),
    isEdited: Boolean(notif.isEdited)
  };

  try {
    await setDoc(doc(db, 'notifications', cleanId), docPayload, { merge: true });
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Registers a Median.co APK / AAB or Firebase device token in Firestore (/fcm_devices/{deviceId})
 */
export async function registerApkDeviceInFirebaseFirestore(device: {
  deviceId: string;
  token: string;
  email?: string;
  visitorId?: string;
  deviceLabel?: string;
}) {
  const cleanDeviceId = String(device.deviceId || `dev_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 110);
  const path = `fcm_devices/${cleanDeviceId}`;
  const docPayload = {
    token: String(device.token || cleanDeviceId).slice(0, 2000),
    email: String(device.email || '').slice(0, 190),
    visitorId: String(device.visitorId || '').slice(0, 110),
    deviceLabel: String(device.deviceLabel || 'Median.co Android APK/AAB').slice(0, 190),
    updatedAt: new Date().toISOString().slice(0, 50)
  };

  try {
    await setDoc(doc(db, 'fcm_devices', cleanDeviceId), docPayload, { merge: true });
    return { success: true };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Publishes global 6-digit PIN settings (Admin & Seller Setting PIN + Admin Full Dashboard PIN)
 * to Firebase Firestore (/pin_settings/global_pins) so PIN changes propagate in real time
 * across ALL devices worldwide.
 */
export async function publishPinSettingsToFirebaseFirestore(pins: {
  settingPin: string;
  adminDashboardPin: string;
}) {
  const path = 'pin_settings/global_pins';
  const cleanSettingPin = String(pins.settingPin || '983942').trim();
  const cleanDashPin = String(pins.adminDashboardPin || '897640').trim();
  if (!/^\d{6}$/.test(cleanSettingPin) || !/^\d{6}$/.test(cleanDashPin)) {
    return { success: false, error: 'PINs must be 6 digits' };
  }
  const docPayload = {
    settingPin: cleanSettingPin,
    adminDashboardPin: cleanDashPin,
    updatedAt: new Date().toISOString().slice(0, 50)
  };
  try {
    await setDoc(doc(db, 'pin_settings', 'global_pins'), docPayload);
    return { success: true };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Helper to check if current Firebase Auth user is the verified Owner/Admin
 */
export function isFirebaseOwnerUser(): boolean {
  const u = auth.currentUser;
  if (!u || !u.emailVerified || !u.email) return false;
  const lower = u.email.trim().toLowerCase();
  return lower === 'a.k.solanki746@gmail.com' || lower === 'a.ksolanki746@gmail.com';
}

/**
 * Saves Terms & Conditions acceptance/decline record in Firestore (/terms_consents/{userId})
 */
export async function saveTermsConsentToFirestore(payload: {
  userId: string;
  uid?: string;
  email: string;
  termsAccepted: boolean;
  termsVersion: string;
  accessStatus: 'ACTIVE' | 'TERMS_PENDING' | 'TERMS_DECLINED' | 'RESTRICTED_WARNING' | 'RESTRICTED_SUSPENDED' | 'RESTRICTED_BANNED';
  acceptedAt?: string;
  declinedAt?: string;
  restoredByOwnerAt?: string;
  restoredByOwnerEmail?: string;
}) {
  if (!auth.currentUser) return { success: false, skipped: true };
  const cleanId = String(payload.userId || payload.email.replace(/[^a-zA-Z0-9_-]/g, '_'))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 110);
  const path = `terms_consents/${cleanId}`;
  const nowIso = new Date().toISOString().slice(0, 50);

  const docData: Record<string, any> = {
    id: cleanId,
    userId: cleanId,
    email: String(payload.email || '').trim().toLowerCase().slice(0, 185),
    termsAccepted: Boolean(payload.termsAccepted),
    termsVersion: String(payload.termsVersion || '2026-11-29-v1').slice(0, 38),
    accessStatus: payload.accessStatus,
    updatedAt: nowIso
  };
  if (payload.uid || auth.currentUser?.uid) {
    docData.uid = String(payload.uid || auth.currentUser?.uid || '').slice(0, 125);
  }
  if (payload.acceptedAt) docData.acceptedAt = String(payload.acceptedAt).slice(0, 50);
  if (payload.declinedAt) docData.declinedAt = String(payload.declinedAt).slice(0, 50);
  if (payload.restoredByOwnerAt && isFirebaseOwnerUser()) {
    docData.restoredByOwnerAt = String(payload.restoredByOwnerAt).slice(0, 50);
  }
  if (payload.restoredByOwnerEmail && isFirebaseOwnerUser()) {
    docData.restoredByOwnerEmail = String(payload.restoredByOwnerEmail).slice(0, 185);
  }

  try {
    await setDoc(doc(db, 'terms_consents', cleanId), docData, { merge: true });
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Reads a user's Terms & Conditions consent record from Firestore (/terms_consents/{userId})
 */
export async function getTermsConsentFromFirestore(userId: string) {
  if (!auth.currentUser) return null;
  const cleanId = String(userId || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 110);
  if (!cleanId) return null;
  const path = `terms_consents/${cleanId}`;
  try {
    const snap = await getDocFromServer(doc(db, 'terms_consents', cleanId));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return null;
  }
}

/**
 * Persists a moderation violation record in Firestore (/moderation_records/{recordId})
 */
export async function saveModerationRecordToFirestore(record: {
  id: string;
  userId: string;
  uid?: string;
  userEmail: string;
  userName?: string;
  contentType: string;
  contentReference: string;
  contentPreview?: string;
  violationCategory: string;
  severity: string;
  decision: string;
  reason: string;
  moderationEngine?: string;
  accountActionTaken: string;
  timestamp: string;
  reviewedByOwner?: boolean;
  ownerReviewNote?: string;
  reviewedAt?: string;
}) {
  if (!auth.currentUser) return { success: false, skipped: true };
  const cleanId = String(record.id || `mod_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 110);
  const path = `moderation_records/${cleanId}`;
  const docData: Record<string, any> = {
    id: cleanId,
    userId: String(record.userId || 'unknown').slice(0, 115),
    userEmail: String(record.userEmail || 'unknown@dowith.app').trim().toLowerCase().slice(0, 185),
    contentType: record.contentType,
    contentReference: String(record.contentReference || 'content').slice(0, 235),
    violationCategory: record.violationCategory,
    severity: record.severity,
    decision: record.decision,
    reason: String(record.reason || 'Policy violation detected').slice(0, 980),
    accountActionTaken: record.accountActionTaken,
    timestamp: String(record.timestamp || new Date().toISOString()).slice(0, 50)
  };
  if (record.uid || auth.currentUser?.uid) {
    docData.uid = String(record.uid || auth.currentUser?.uid || '').slice(0, 125);
  }
  if (record.userName) docData.userName = String(record.userName).slice(0, 115);
  if (record.contentPreview) docData.contentPreview = String(record.contentPreview).slice(0, 580);
  if (record.moderationEngine) docData.moderationEngine = record.moderationEngine;
  if (isFirebaseOwnerUser()) {
    if (typeof record.reviewedByOwner === 'boolean') docData.reviewedByOwner = record.reviewedByOwner;
    if (record.ownerReviewNote) docData.ownerReviewNote = String(record.ownerReviewNote).slice(0, 980);
    if (record.reviewedAt) docData.reviewedAt = String(record.reviewedAt).slice(0, 50);
  }

  try {
    await setDoc(doc(db, 'moderation_records', cleanId), docData, { merge: true });
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Persists a user appeal request in Firestore (/moderation_appeals/{appealId})
 */
export async function saveModerationAppealToFirestore(appeal: {
  id: string;
  userId: string;
  uid?: string;
  userEmail: string;
  userName: string;
  violationId?: string;
  accessStatusAtAppeal: string;
  appealReason: string;
  status: 'pending' | 'approved_reinstated' | 'rejected';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  ownerResponse?: string;
}) {
  if (!auth.currentUser) return { success: false, skipped: true };
  const cleanId = String(appeal.id || `apl_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 110);
  const path = `moderation_appeals/${cleanId}`;
  const docData: Record<string, any> = {
    id: cleanId,
    userId: String(appeal.userId || 'unknown').slice(0, 115),
    userEmail: String(appeal.userEmail || '').trim().toLowerCase().slice(0, 185),
    userName: String(appeal.userName || 'Customer').slice(0, 115),
    accessStatusAtAppeal: appeal.accessStatusAtAppeal,
    appealReason: String(appeal.appealReason || '').slice(0, 1980),
    status: isFirebaseOwnerUser() ? appeal.status : 'pending',
    createdAt: String(appeal.createdAt || new Date().toISOString()).slice(0, 50)
  };
  if (appeal.uid || auth.currentUser?.uid) {
    docData.uid = String(appeal.uid || auth.currentUser?.uid || '').slice(0, 125);
  }
  if (appeal.violationId) docData.violationId = String(appeal.violationId).slice(0, 115);
  if (isFirebaseOwnerUser()) {
    if (appeal.resolvedAt) docData.resolvedAt = String(appeal.resolvedAt).slice(0, 50);
    if (appeal.resolvedBy) docData.resolvedBy = String(appeal.resolvedBy).slice(0, 185);
    if (appeal.ownerResponse) docData.ownerResponse = String(appeal.ownerResponse).slice(0, 980);
  }

  try {
    await setDoc(doc(db, 'moderation_appeals', cleanId), docData, { merge: true });
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Normalizes a seller email or shop key into a Firestore-safe document ID
 */
export function normalizeSellerBadgeKey(emailOrKey: string): string {
  const cleaned = String(emailOrKey || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 110);
  return cleaned || 'default_seller';
}

/**
 * Compresses an oversized base64 data:image URI so it always fits cleanly inside
 * Firestore's 1MB document limit without dropping photos.
 */
async function compressImageDataUrlForFirestore(
  rawUrl: string,
  maxChars: number = 180000,
  maxDim: number = 720
): Promise<string> {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  if (!trimmed.startsWith('data:image/')) {
    return trimmed.length <= maxChars ? trimmed : trimmed.slice(0, maxChars);
  }
  if (trimmed.length <= maxChars) return trimmed;
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return '';
  }

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => {
        try {
          let width = img.width || maxDim;
          let height = img.height || maxDim;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.max(1, Math.round((height * maxDim) / width));
              width = maxDim;
            } else {
              width = Math.max(1, Math.round((width * maxDim) / height));
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve('');
          ctx.drawImage(img, 0, 0, width, height);

          let quality = 0.72;
          let out = canvas.toDataURL('image/jpeg', quality);
          while (out.length > maxChars && quality > 0.25) {
            quality -= 0.14;
            out = canvas.toDataURL('image/jpeg', quality);
          }
          if (out.length > maxChars) {
            // Second pass with smaller dimensions
            const smallCanvas = document.createElement('canvas');
            smallCanvas.width = Math.max(1, Math.round(width * 0.6));
            smallCanvas.height = Math.max(1, Math.round(height * 0.6));
            const sctx = smallCanvas.getContext('2d');
            if (sctx) {
              sctx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
              out = smallCanvas.toDataURL('image/jpeg', 0.55);
            }
          }
          resolve(out.length <= maxChars ? out : '');
        } catch {
          resolve('');
        }
      };
      img.onerror = () => resolve('');
      img.src = trimmed;
    } catch {
      resolve('');
    }
  });
}

/**
 * Saves or updates a seller-launched physical product in Firebase Firestore (/products/{productId})
 * so it persists permanently (morning -> evening & across APK, Web, Mobile App, and Tester Simulator).
 */
export async function saveProductToFirebaseFirestore(product: {
  id: string;
  name: string;
  description?: string;
  price: number;
  originalPrice?: number;
  category?: string;
  image?: string;
  images?: string[];
  rating?: number;
  reviewsCount?: number;
  reviewCount?: number;
  inStock?: boolean;
  stockCount?: number;
  sku?: string;
  websiteSku?: string;
  badge?: string;
  features?: string[];
  sellerEmail?: string;
  shopName?: string;
  sellerLocation?: string;
  isAdminVerifiedSeller?: boolean;
  createdAt?: string;
  updatedAt?: string;
}) {
  if (!auth.currentUser) {
    return {
      success: false,
      skipped: true,
      needsGoogleSignIn: true,
      error: 'Google Cloud Sync not signed in'
    };
  }

  const cleanId = String(product.id || `prod_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 110);
  if (!cleanId) return { success: false, skipped: true };

  const path = `products/${cleanId}`;
  const nowIso = new Date().toISOString().slice(0, 50);

  // Compress primary image & up to 5 gallery images so the entire Firestore document stays safely under 1MB
  const rawPrimary = String(product.image || (Array.isArray(product.images) ? product.images[0] : '') || '').trim();
  const safeImage = await compressImageDataUrlForFirestore(rawPrimary, 190000, 720);

  const rawGallery = Array.isArray(product.images) ? product.images.slice(0, 5) : [];
  const safeImages: string[] = [];
  let totalGalleryChars = safeImage.length;
  for (let i = 0; i < rawGallery.length; i++) {
    const candidate = i === 0 && safeImage ? safeImage : await compressImageDataUrlForFirestore(rawGallery[i], 115000, 560);
    if (candidate && totalGalleryChars + (i === 0 ? 0 : candidate.length) <= 640000) {
      safeImages.push(candidate);
      if (i > 0) totalGalleryChars += candidate.length;
    }
  }
  if (safeImages.length === 0 && safeImage) {
    safeImages.push(safeImage);
  }

  const ownerCalling = isFirebaseOwnerUser();
  const cleanPrice = Math.max(0, Math.min(99999999, Number(product.price) || 0));
  const cleanStock = Math.max(0, Math.min(9999999, Math.floor(Number(product.stockCount ?? 10) || 0)));

  const docData: Record<string, any> = {
    id: cleanId,
    name: String(product.name || 'Product').trim().slice(0, 235),
    description: String(product.description || '').slice(0, 4900),
    price: cleanPrice,
    category: String(product.category || 'Electronics').trim().slice(0, 75) || 'Electronics',
    image: safeImage,
    images: safeImages,
    rating: Math.max(0, Math.min(5, Number(product.rating ?? 4.8) || 0)),
    reviewsCount: Math.max(0, Math.min(9999999, Math.floor(Number(product.reviewsCount ?? product.reviewCount ?? 0) || 0))),
    inStock: product.inStock !== undefined ? Boolean(product.inStock) : cleanStock > 0,
    stockCount: cleanStock,
    sku: String(product.sku || cleanId.toUpperCase()).slice(0, 95),
    websiteSku: String(product.websiteSku || product.sku || cleanId.toUpperCase()).slice(0, 95),
    features: Array.isArray(product.features)
      ? product.features.map((f) => String(f || '').slice(0, 120)).filter(Boolean).slice(0, 25)
      : [],
    sellerEmail: String(product.sellerEmail || auth.currentUser.email || '').trim().toLowerCase().slice(0, 185),
    shopName: String(product.shopName || 'DoWith Seller Shop').trim().slice(0, 155),
    sellerLocation: String(product.sellerLocation || 'INDIA').trim().slice(0, 155),
    isAdminVerifiedSeller: ownerCalling ? Boolean(product.isAdminVerifiedSeller) : false,
    ownerUid: String(auth.currentUser.uid).slice(0, 125),
    createdAt: String(product.createdAt || nowIso).slice(0, 50),
    updatedAt: nowIso
  };

  if (product.originalPrice !== undefined && Number(product.originalPrice) >= 0) {
    docData.originalPrice = Math.max(0, Math.min(99999999, Number(product.originalPrice) || 0));
  }
  if (product.badge && String(product.badge).trim()) {
    docData.badge = String(product.badge).trim().slice(0, 75);
  }

  try {
    await setDoc(doc(db, 'products', cleanId), docData, { merge: true });
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Deletes a product document from Firebase Firestore (/products/{productId})
 */
export async function deleteProductFromFirebaseFirestore(productId: string) {
  if (!auth.currentUser) return { success: false, skipped: true };
  const cleanId = String(productId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 110);
  if (!cleanId) return { success: false, skipped: true };
  const path = `products/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'products', cleanId));
    return { success: true };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Publishes a seller's Admin Verified badge status to Firestore (/seller_badges/{sellerKey})
 * so all connected screens (APK, Web, Mobile App, Tester Simulator) reflect verification immediately.
 */
export async function saveSellerBadgeToFirebaseFirestore(payload: {
  sellerEmail: string;
  shopName?: string;
  isAdminVerified: boolean;
}) {
  if (!auth.currentUser || !isFirebaseOwnerUser()) {
    return { success: false, skipped: true };
  }
  const cleanKey = normalizeSellerBadgeKey(payload.sellerEmail);
  const path = `seller_badges/${cleanKey}`;
  const docData = {
    id: cleanKey,
    shopName: String(payload.shopName || '').slice(0, 155),
    isAdminVerified: Boolean(payload.isAdminVerified),
    updatedAt: new Date().toISOString().slice(0, 50)
  };
  try {
    await setDoc(doc(db, 'seller_badges', cleanKey), docData, { merge: true });
    return { success: true, id: cleanKey };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Saves a worldwide Age Check ID Verification submission to Firebase Firestore
 * (/age_verifications/{recordId} + non-PII /age_verification_status/{recordId})
 * so the Owner Admin sees EVERY user's verification from any device worldwide.
 */
export async function saveAgeVerificationToFirebaseFirestore(record: {
  id?: string;
  userId: string;
  uid?: string;
  userEmail: string;
  userName: string;
  loginProvider?: string;
  documentType: string;
  documentLabel: string;
  documentNumber: string;
  dateOfBirth?: string;
  ageYears?: number;
  documentImage?: string;
  status?: 'not_submitted' | 'pending' | 'verified' | 'unverified';
  rejectionReason?: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}) {
  const cleanEmail = String(record.userEmail || '').trim().toLowerCase().slice(0, 185);
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, skipped: true };
  }
  const cleanId = normalizeFirestoreAccountDocId(cleanEmail || record.userId);
  const path = `age_verifications/${cleanId}`;
  const nowIso = new Date().toISOString().slice(0, 50);
  const ownerCalling = isFirebaseOwnerUser();

  const validDocTypes = [
    'aadhaar_card',
    'pan_card',
    'driving_license',
    'voter_card',
    'passport',
    'school_college_id',
    'other_gov_id'
  ];
  const docType = validDocTypes.includes(String(record.documentType || ''))
    ? String(record.documentType)
    : 'other_gov_id';

  const validProviders = ['google', 'facebook', 'apple', 'instagram', 'email'];
  const rawProvider = validProviders.includes(String(record.loginProvider || ''))
    ? String(record.loginProvider)
    : auth.currentUser
    ? 'google'
    : 'email';
  const provider =
    rawProvider === 'google' && !auth.currentUser && !ownerCalling ? 'email' : rawProvider;

  const compressedImg = record.documentImage
    ? await compressImageDataUrlForFirestore(record.documentImage, 420000, 960)
    : '';

  const resolvedStatus = ownerCalling && record.status ? record.status : 'pending';

  const docData: Record<string, any> = {
    id: cleanId,
    userId: String(record.userId || cleanId).slice(0, 115),
    userEmail: cleanEmail,
    userName: String(record.userName || cleanEmail.split('@')[0] || 'Customer').trim().slice(0, 115) || 'Customer',
    loginProvider: provider,
    documentType: docType,
    documentLabel: String(record.documentLabel || 'Government ID').slice(0, 115),
    documentNumber: String(record.documentNumber || 'Submitted').slice(0, 115),
    status: resolvedStatus,
    submittedAt: String(record.submittedAt || nowIso).slice(0, 50),
    updatedAt: nowIso
  };

  if (auth.currentUser && (record.uid || auth.currentUser.email?.trim().toLowerCase() === cleanEmail)) {
    docData.uid = String(record.uid || auth.currentUser.uid || '').slice(0, 125);
  }
  if (record.dateOfBirth) docData.dateOfBirth = String(record.dateOfBirth).slice(0, 38);
  if (typeof record.ageYears === 'number' && Number.isFinite(record.ageYears) && record.ageYears >= 0 && record.ageYears <= 150) {
    docData.ageYears = Math.floor(record.ageYears);
  }
  if (compressedImg) docData.documentImage = compressedImg;
  if (ownerCalling) {
    if (record.rejectionReason) docData.rejectionReason = String(record.rejectionReason).slice(0, 490);
    if (record.reviewedAt) docData.reviewedAt = String(record.reviewedAt).slice(0, 50);
    if (record.reviewedBy) docData.reviewedBy = String(record.reviewedBy).slice(0, 185);
  }

  try {
    await setDoc(doc(db, 'age_verifications', cleanId), docData, { merge: true });
    // Mirror non-PII status badge for instant cross-device unlock/polling
    const badgeData: Record<string, any> = {
      id: cleanId,
      status: resolvedStatus,
      updatedAt: nowIso
    };
    if (ownerCalling && record.rejectionReason) {
      badgeData.rejectionReason = String(record.rejectionReason).slice(0, 490);
    }
    await setDoc(doc(db, 'age_verification_status', cleanId), badgeData, { merge: true }).catch(() => {});
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Owner Admin writes Verified / Unverified Age Check decision to Firestore
 * so the user's device anywhere in the world updates in real time.
 */
export async function updateAgeVerificationDecisionInFirebaseFirestore(payload: {
  userEmail: string;
  userId?: string;
  userName?: string;
  loginProvider?: string;
  documentType?: string;
  documentLabel?: string;
  documentNumber?: string;
  dateOfBirth?: string;
  submittedAt?: string;
  status: 'verified' | 'unverified';
  rejectionReason?: string;
  reviewedBy?: string;
}) {
  if (!auth.currentUser || !isFirebaseOwnerUser()) {
    return { success: false, skipped: true };
  }
  const cleanEmail = String(payload.userEmail || '').trim().toLowerCase().slice(0, 185);
  const cleanId = normalizeFirestoreAccountDocId(cleanEmail || payload.userId || '');
  if (!cleanId) return { success: false, skipped: true };

  const nowIso = new Date().toISOString().slice(0, 50);
  const reviewer = String(payload.reviewedBy || auth.currentUser.email || 'Owner Admin').slice(0, 185);

  const validDocTypes = [
    'aadhaar_card',
    'pan_card',
    'driving_license',
    'voter_card',
    'passport',
    'school_college_id',
    'other_gov_id'
  ];
  const docType = validDocTypes.includes(String(payload.documentType || ''))
    ? String(payload.documentType)
    : 'other_gov_id';

  const validProviders = ['google', 'facebook', 'apple', 'instagram', 'email'];
  const resolvedProvider = validProviders.includes(String(payload.loginProvider || ''))
    ? String(payload.loginProvider)
    : 'email';

  const verifUpdate: Record<string, any> = {
    id: cleanId,
    userId: String(payload.userId || cleanId).slice(0, 115),
    userEmail: cleanEmail || `${cleanId}@dowith.local`,
    userName: String(payload.userName || cleanEmail.split('@')[0] || 'Customer').slice(0, 115),
    loginProvider: resolvedProvider,
    documentType: docType,
    documentLabel: String(payload.documentLabel || 'Government ID').slice(0, 115),
    documentNumber: String(payload.documentNumber || 'Verified by Admin').slice(0, 115),
    status: payload.status,
    submittedAt: String(payload.submittedAt || nowIso).slice(0, 50),
    reviewedAt: nowIso,
    reviewedBy: reviewer,
    updatedAt: nowIso
  };
  if (payload.dateOfBirth) {
    verifUpdate.dateOfBirth = String(payload.dateOfBirth).slice(0, 38);
  }
  if (payload.status === 'unverified' && payload.rejectionReason) {
    verifUpdate.rejectionReason = String(payload.rejectionReason).slice(0, 490);
  }

  const badgeData: Record<string, any> = {
    id: cleanId,
    status: payload.status,
    updatedAt: nowIso
  };
  if (payload.status === 'unverified' && payload.rejectionReason) {
    badgeData.rejectionReason = String(payload.rejectionReason).slice(0, 490);
  }

  try {
    await setDoc(doc(db, 'age_verifications', cleanId), verifUpdate, { merge: true });
    await setDoc(doc(db, 'age_verification_status', cleanId), badgeData, { merge: true });
    if (cleanEmail) {
      const signedUpdate: Record<string, any> = {
        id: cleanId,
        name: verifUpdate.userName,
        email: cleanEmail,
        loginProvider: resolvedProvider,
        registeredAt: verifUpdate.submittedAt,
        lastActiveAt: nowIso,
        ageVerificationStatus: payload.status,
        ageVerificationDocType: docType,
        ageVerificationDocLabel: verifUpdate.documentLabel,
        ageVerificationDocNumber: verifUpdate.documentNumber,
        ageVerificationSubmittedAt: verifUpdate.submittedAt,
        ageVerificationReviewedAt: nowIso,
        ageVerificationReviewedBy: reviewer
      };
      if (payload.dateOfBirth) {
        signedUpdate.ageVerificationDob = String(payload.dateOfBirth).slice(0, 38);
      }
      if (payload.status === 'unverified' && payload.rejectionReason) {
        signedUpdate.ageVerificationRejectionReason = String(payload.rejectionReason).slice(0, 490);
      }
      await setDoc(doc(db, 'signed_users', cleanId), signedUpdate, { merge: true }).catch(() => {});
    }
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `age_verifications/${cleanId}`);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

/**
 * Reads a user's non-PII Age Check verification status badge from Firestore (/age_verification_status/{key})
 * so any device worldwide immediately receives Owner Admin's Verified/Unverified decision.
 */
export async function getAgeVerificationStatusFromFirebaseFirestore(emailOrId: string): Promise<{
  status: 'not_submitted' | 'pending' | 'verified' | 'unverified';
  rejectionReason?: string;
  updatedAt?: string;
} | null> {
  const cleanId = normalizeFirestoreAccountDocId(emailOrId);
  if (!cleanId) return null;
  try {
    const snap = await getDoc(doc(db, 'age_verification_status', cleanId));
    if (!snap.exists()) return null;
    const d = snap.data() as any;
    if (d && d.status) {
      return {
        status: d.status,
        rejectionReason: d.rejectionReason,
        updatedAt: d.updatedAt
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Persists an account's Admin & Seller Setting open/unlock/wrong-PIN event to Firestore
 * (/admin_setting_access/{recordId}) so Owner Admin sees ALL accounts worldwide who opened Admin & Seller Setting.
 */
export async function saveAdminSettingAccessToFirebaseFirestore(record: {
  id?: string;
  accountKey: string;
  userId?: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  loginProvider?: string;
  avatarUrl?: string;
  accessStatus: 'pin_prompt_opened' | 'unlocked' | 'invalid_pin_attempt';
  lastAction: string;
  source?: string;
  openCount: number;
  unlockedCount: number;
  failedPinCount: number;
  firstOpenedAt: string;
  lastOpenedAt: string;
  lastUnlockedAt?: string;
}) {
  const cleanId = normalizeFirestoreAccountDocId(record.accountKey || record.userEmail || record.id || 'guest');
  const path = `admin_setting_access/${cleanId}`;
  const nowIso = new Date().toISOString().slice(0, 50);

  const docData: Record<string, any> = {
    id: cleanId,
    accountKey: String(record.accountKey || cleanId).slice(0, 185),
    userName: String(record.userName || 'Guest Visitor').trim().slice(0, 115) || 'Guest Visitor',
    userEmail: String(record.userEmail || 'Guest (Not Logged In)').trim().slice(0, 185) || 'Guest (Not Logged In)',
    accessStatus: record.accessStatus,
    lastAction: String(record.lastAction || 'Opened Admin & Seller Setting').slice(0, 235),
    source: String(record.source || 'web').slice(0, 55),
    openCount: Math.max(1, Math.min(999999, Math.floor(Number(record.openCount) || 1))),
    unlockedCount: Math.max(0, Math.min(999999, Math.floor(Number(record.unlockedCount) || 0))),
    failedPinCount: Math.max(0, Math.min(999999, Math.floor(Number(record.failedPinCount) || 0))),
    firstOpenedAt: String(record.firstOpenedAt || nowIso).slice(0, 50),
    lastOpenedAt: String(record.lastOpenedAt || nowIso).slice(0, 50)
  };
  if (record.userId) docData.userId = String(record.userId).slice(0, 115);
  if (record.userPhone) docData.userPhone = String(record.userPhone).slice(0, 38);
  if (record.loginProvider) docData.loginProvider = String(record.loginProvider).slice(0, 38);
  if (record.avatarUrl) docData.avatarUrl = String(record.avatarUrl).slice(0, 990);
  if (record.lastUnlockedAt) docData.lastUnlockedAt = String(record.lastUnlockedAt).slice(0, 50);

  try {
    await setDoc(doc(db, 'admin_setting_access', cleanId), docData, { merge: true });
    return { success: true, id: cleanId };
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged by handleFirestoreError
    }
    return { success: false, error };
  }
}

export async function deleteAdminSettingAccessFromFirebaseFirestore(recordIdOrKey: string) {
  if (!auth.currentUser || !isFirebaseOwnerUser()) return;
  const cleanId = normalizeFirestoreAccountDocId(recordIdOrKey);
  if (!cleanId) return;
  try {
    await deleteDoc(doc(db, 'admin_setting_access', cleanId));
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.DELETE, `admin_setting_access/${cleanId}`);
    } catch {
      // Logged by handleFirestoreError
    }
  }
}

export {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  onSnapshot,
  query,
  orderBy,
  limit,
  onMessage,
  getToken,
  onAuthStateChanged
};
