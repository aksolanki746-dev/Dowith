import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  UserX,
  UserCheck,
  RefreshCw,
  FileWarning,
  MessageSquareWarning,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Lock,
  Search
} from 'lucide-react';
import { ManagedUser, ModerationAppeal, ModerationRecord, CURRENT_TERMS_VERSION } from '../types/shopping';
import { useShopping } from '../context/ShoppingContext';
import {
  isFirebaseOwnerUser,
  saveModerationAppealToFirestore,
  saveModerationRecordToFirestore,
  saveTermsConsentToFirestore
} from '../firebase';

interface AdminModerationPanelProps {
  getAdminHeaders: () => Record<string, string>;
  onUserReinstated?: () => void;
}

interface ModerationOverviewResponse {
  success: boolean;
  termsVersion: string;
  restrictedUsers: ManagedUser[];
  violations: ModerationRecord[];
  appeals: ModerationAppeal[];
  stats: {
    restrictedUsersCount: number;
    termsDeclinedCount: number;
    totalViolationsCount: number;
    unreviewedViolationsCount: number;
    pendingAppealsCount: number;
  };
}

export const AdminModerationPanel: React.FC<AdminModerationPanelProps> = ({
  getAdminHeaders,
  onUserReinstated
}) => {
  const { updateUserStatus } = useShopping();
  const [subTab, setSubTab] = useState<'restricted' | 'violations' | 'appeals'>('restricted');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [restrictedUsers, setRestrictedUsers] = useState<ManagedUser[]>([]);
  const [violations, setViolations] = useState<ModerationRecord[]>([]);
  const [appeals, setAppeals] = useState<ModerationAppeal[]>([]);
  const [stats, setStats] = useState({
    restrictedUsersCount: 0,
    termsDeclinedCount: 0,
    totalViolationsCount: 0,
    unreviewedViolationsCount: 0,
    pendingAppealsCount: 0
  });

  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [reviewingViolationId, setReviewingViolationId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [appealNotes, setAppealNotes] = useState<Record<string, string>>({});
  const [reinstateNotes, setReinstateNotes] = useState<Record<string, string>>({});

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/moderation/overview', {
        headers: { ...getAdminHeaders() }
      });
      const data: ModerationOverviewResponse & { error?: string } = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Owner authentication required to view Moderation Management.');
        return;
      }
      setRestrictedUsers(data.restrictedUsers || []);
      setViolations(data.violations || []);
      setAppeals(data.appeals || []);
      if (data.stats) setStats(data.stats);
    } catch {
      setError('Failed to connect to Moderation Management API.');
    } finally {
      setLoading(false);
    }
  }, [getAdminHeaders]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleReinstateUser = async (user: ManagedUser, restoreTermsAcceptance: boolean) => {
    setActionBusyId(user.id);
    setFeedback(null);
    try {
      const note = (reinstateNotes[user.id] || '').trim();
      const res = await fetch(`/api/admin/moderation/users/${encodeURIComponent(user.id)}/reinstate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAdminHeaders()
        },
        body: JSON.stringify({
          note:
            note ||
            (restoreTermsAcceptance
              ? 'Account reinstated directly by DoWith Owner.'
              : 'Account unblocked by DoWith Owner.'),
          restoreTermsAcceptance
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: 'error', text: data.error || 'Could not reinstate user.' });
        return;
      }

      // Mirror owner reinstatement to Firestore if owner is signed in with Firebase Auth
      if (isFirebaseOwnerUser()) {
        const nowIso = new Date().toISOString();
        const nextStatus =
          user.accessStatus === 'TERMS_DECLINED' && !restoreTermsAcceptance
            ? 'TERMS_PENDING'
            : 'ACTIVE';
        await saveTermsConsentToFirestore({
          userId: user.id,
          uid: user.uid,
          email: user.email,
          termsAccepted: nextStatus === 'ACTIVE',
          termsVersion: CURRENT_TERMS_VERSION,
          accessStatus: nextStatus,
          acceptedAt: nextStatus === 'ACTIVE' ? nowIso : undefined,
          restoredByOwnerAt: nowIso,
          restoredByOwnerEmail: 'a.k.solanki746@gmail.com'
        });
      }

      setFeedback({
        type: 'success',
        text: data.message || `Account ${user.email} has been restored by Owner.`
      });
      await updateUserStatus(user.id, 'active', 'Account reinstated directly by DoWith Owner.');
      await fetchOverview();
      onUserReinstated?.();
    } catch {
      setFeedback({ type: 'error', text: 'Network error while reinstating user.' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleReviewViolation = async (violation: ModerationRecord) => {
    setActionBusyId(violation.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/moderation/violations/${encodeURIComponent(violation.id)}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAdminHeaders()
        },
        body: JSON.stringify({ ownerReviewNote: reviewNote.trim() || 'Reviewed by DoWith Owner.' })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: 'error', text: data.error || 'Could not save review.' });
        return;
      }

      if (isFirebaseOwnerUser() && data.violation) {
        await saveModerationRecordToFirestore(data.violation);
      }

      setReviewingViolationId(null);
      setReviewNote('');
      setFeedback({ type: 'success', text: `Violation ${violation.id} marked as reviewed.` });
      await fetchOverview();
    } catch {
      setFeedback({ type: 'error', text: 'Network error while reviewing violation.' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResolveAppeal = async (
    appeal: ModerationAppeal,
    decision: 'approve_reinstate' | 'reject'
  ) => {
    setActionBusyId(appeal.id);
    setFeedback(null);
    try {
      const ownerResponse = (appealNotes[appeal.id] || '').trim();
      const res = await fetch(`/api/admin/moderation/appeals/${encodeURIComponent(appeal.id)}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAdminHeaders()
        },
        body: JSON.stringify({
          decision,
          ownerResponse
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({ type: 'error', text: data.error || 'Could not resolve appeal.' });
        return;
      }

      if (isFirebaseOwnerUser() && data.appeal) {
        await saveModerationAppealToFirestore(data.appeal);
        if (decision === 'approve_reinstate' && data.user) {
          const nowIso = new Date().toISOString();
          await saveTermsConsentToFirestore({
            userId: data.user.id,
            uid: data.user.uid,
            email: data.user.email,
            termsAccepted: data.user.accessStatus === 'ACTIVE',
            termsVersion: CURRENT_TERMS_VERSION,
            accessStatus: data.user.accessStatus || 'TERMS_PENDING',
            restoredByOwnerAt: nowIso,
            restoredByOwnerEmail: 'a.k.solanki746@gmail.com'
          });
        }
      }

      if (decision === 'approve_reinstate' && appeal.userId) {
        await updateUserStatus(appeal.userId, 'active', 'Appeal approved and account reinstated by DoWith Owner.');
      }
      setFeedback({ type: 'success', text: data.message || 'Appeal updated.' });
      await fetchOverview();
      onUserReinstated?.();
    } catch {
      setFeedback({ type: 'error', text: 'Network error while resolving appeal.' });
    } finally {
      setActionBusyId(null);
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredRestricted = restrictedUsers.filter(
    (u) =>
      !q ||
      u.id.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.name.toLowerCase().includes(q) ||
      (u.accessStatus || '').toLowerCase().includes(q)
  );
  const filteredViolations = violations.filter(
    (v) =>
      !q ||
      v.id.toLowerCase().includes(q) ||
      v.userId.toLowerCase().includes(q) ||
      v.userEmail.toLowerCase().includes(q) ||
      v.violationCategory.toLowerCase().includes(q) ||
      v.contentReference.toLowerCase().includes(q)
  );
  const filteredAppeals = appeals.filter(
    (a) =>
      !q ||
      a.id.toLowerCase().includes(q) ||
      a.userId.toLowerCase().includes(q) ||
      a.userEmail.toLowerCase().includes(q) ||
      a.appealReason.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      {/* Owner-Only Security Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-red-950 rounded-2xl p-5 text-white border border-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300 mb-1">
              <Lock className="w-3.5 h-3.5" />
              Owner-Only Trust &amp; Safety Control Center
            </div>
            <h2 className="text-lg sm:text-xl font-black">
              Content Moderation, Terms Consent &amp; Account Restoration
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Review automated moderation violations, inspect TERMS_DECLINED &amp; restricted accounts,
              handle false-positive appeals, and exclusively authorize account reinstatement.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchOverview}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Safety Logs
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-4">
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-slate-300 font-semibold">Restricted Users</div>
            <div className="text-xl font-black text-rose-300 mt-0.5">{stats.restrictedUsersCount}</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-slate-300 font-semibold">Terms Declined</div>
            <div className="text-xl font-black text-amber-300 mt-0.5">{stats.termsDeclinedCount}</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-slate-300 font-semibold">Total Violations</div>
            <div className="text-xl font-black text-white mt-0.5">{stats.totalViolationsCount}</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3 border border-white/10">
            <div className="text-[11px] text-slate-300 font-semibold">Unreviewed</div>
            <div className="text-xl font-black text-orange-300 mt-0.5">{stats.unreviewedViolationsCount}</div>
          </div>
          <div className="bg-white/10 rounded-xl p-3 border border-white/10 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-300 font-semibold">Pending Appeals</div>
            <div className="text-xl font-black text-emerald-300 mt-0.5">{stats.pendingAppealsCount}</div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm font-bold text-red-700 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Sub-navigation + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('restricted')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
              subTab === 'restricted'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <UserX className="w-3.5 h-3.5" />
            Restricted Users ({restrictedUsers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('violations')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
              subTab === 'violations'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileWarning className="w-3.5 h-3.5" />
            Violation History ({violations.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('appeals')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
              subTab === 'appeals'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <MessageSquareWarning className="w-3.5 h-3.5" />
            Appeal Requests ({appeals.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search user ID, email, category..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* TAB 1: RESTRICTED USERS */}
      {subTab === 'restricted' && (
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-10 text-sm text-slate-500">Loading restricted users...</div>
          ) : filteredRestricted.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center">
              <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
              <p className="font-extrabold text-emerald-950 text-sm">No Restricted Users</p>
              <p className="text-xs text-emerald-800 mt-1">
                All active user accounts are currently in good standing.
              </p>
            </div>
          ) : (
            filteredRestricted.map((user) => {
              const statusLabel = user.accessStatus || user.status.toUpperCase();
              const isTermsDeclined = user.accessStatus === 'TERMS_DECLINED';
              return (
                <div
                  key={user.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-sm">{user.name}</span>
                        <span className="text-xs text-slate-600">{user.email}</span>
                        <span className="font-mono text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-bold">
                          ID: {user.id}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <span
                          className={`text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                            isTermsDeclined
                              ? 'bg-red-100 text-red-900 border border-red-300'
                              : user.status === 'banned' || user.accessStatus === 'RESTRICTED_BANNED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-orange-100 text-orange-800'
                          }`}
                        >
                          {isTermsDeclined
                            ? 'TERMS DECLINED • LIFETIME BLOCK (ONLY OWNER CAN UNBLOCK)'
                            : statusLabel.replace(/_/g, ' ')}
                        </span>
                        {user.blockDurationLabel && !isTermsDeclined && (
                          <span className="text-[11px] font-bold bg-red-50 text-red-800 px-2 py-0.5 rounded-md border border-red-200">
                            {user.blockDurationLabel}
                          </span>
                        )}
                        {typeof user.violationCount === 'number' && user.violationCount > 0 && (
                          <span className="text-[11px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded-md border border-rose-200">
                            Violations: {user.violationCount}
                          </span>
                        )}
                        {user.lastViolationCategory && (
                          <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md uppercase">
                            Category: {user.lastViolationCategory.replace(/_/g, ' ')}
                          </span>
                        )}
                        {(user.lastViolationAt || user.termsDeclinedAt || user.blockedAt) && (
                          <span className="text-[11px] text-slate-500">
                            Since:{' '}
                            {new Date(
                              user.lastViolationAt || user.termsDeclinedAt || user.blockedAt || ''
                            ).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {(user.restrictionNotice || user.statusReason) && (
                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-2.5 leading-relaxed">
                      <strong>Reason / Notice:</strong> {user.restrictionNotice || user.statusReason}
                    </p>
                  )}

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={reinstateNotes[user.id] || ''}
                      onChange={(e) =>
                        setReinstateNotes((prev) => ({ ...prev, [user.id]: e.target.value }))
                      }
                      placeholder="Optional owner note for audit log..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusyId === user.id}
                        onClick={() => handleReinstateUser(user, false)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Unblock User
                      </button>
                      <button
                        type="button"
                        disabled={actionBusyId === user.id}
                        onClick={() => handleReinstateUser(user, true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Reinstate Account
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: VIOLATION HISTORY */}
      {subTab === 'violations' && (
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-10 text-sm text-slate-500">Loading violation history...</div>
          ) : filteredViolations.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center">
              <ShieldCheck className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
              <p className="font-extrabold text-slate-900 text-sm">No Moderation Violations Logged</p>
              <p className="text-xs text-slate-600 mt-1">
                Blocked product titles, descriptions, photos, notifications, and messages will appear
                here automatically.
              </p>
            </div>
          ) : (
            filteredViolations.map((v) => (
              <div
                key={v.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                        {v.id}
                      </span>
                      <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 uppercase">
                        {v.violationCategory.replace(/_/g, ' ')}
                      </span>
                      <span
                        className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md uppercase ${
                          v.severity === 'critical'
                            ? 'bg-red-600 text-white'
                            : v.severity === 'high'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Severity: {v.severity}
                      </span>
                      <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md uppercase">
                        {v.contentType.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700 flex flex-wrap gap-x-4 gap-y-1 pt-0.5">
                      <span>
                        <strong>User ID:</strong> <code className="font-mono">{v.userId}</code>
                      </span>
                      <span>
                        <strong>Account:</strong> {v.userName ? `${v.userName} (${v.userEmail})` : v.userEmail}
                      </span>
                      <span>
                        <strong>Timestamp:</strong> {new Date(v.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                      v.reviewedByOwner
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {v.reviewedByOwner ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> Reviewed
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3" /> Pending Review
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div>
                    <span className="font-bold text-slate-500 uppercase text-[10px] block">
                      Content Reference
                    </span>
                    <p className="font-semibold text-slate-900 break-words">{v.contentReference}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500 uppercase text-[10px] block">
                      Moderation Decision &amp; Action
                    </span>
                    <p className="font-semibold text-slate-900">
                      Decision: <span className="uppercase text-red-700">{v.decision}</span> • Account
                      Action: <span className="uppercase">{v.accountActionTaken}</span>
                      {v.moderationEngine ? ` • Engine: ${v.moderationEngine}` : ''}
                    </p>
                  </div>
                  {v.contentPreview && (
                    <div className="md:col-span-2">
                      <span className="font-bold text-slate-500 uppercase text-[10px] block">
                        Blocked Content Preview
                      </span>
                      <p className="text-slate-700 bg-white border border-slate-200 rounded-lg p-2 mt-0.5 break-words">
                        {v.contentPreview}
                      </p>
                    </div>
                  )}
                  <div className="md:col-span-2">
                    <span className="font-bold text-slate-500 uppercase text-[10px] block">
                      Moderation Reason
                    </span>
                    <p className="text-slate-800">{v.reason}</p>
                  </div>
                </div>

                {v.ownerReviewNote && (
                  <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    <strong>Owner Review Note:</strong> {v.ownerReviewNote}
                    {v.reviewedAt && (
                      <span className="text-emerald-700 ml-2">
                        ({new Date(v.reviewedAt).toLocaleString()})
                      </span>
                    )}
                  </p>
                )}

                {reviewingViolationId === v.id ? (
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Enter Owner review findings..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleReviewViolation(v)}
                        disabled={actionBusyId === v.id}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        Save Review
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewingViolationId(null);
                          setReviewNote('');
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewingViolationId(v.id);
                        setReviewNote(v.ownerReviewNote || '');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {v.reviewedByOwner ? 'Update Owner Review' : 'Review Violation'}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: APPEAL REQUESTS */}
      {subTab === 'appeals' && (
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-10 text-sm text-slate-500">Loading appeal requests...</div>
          ) : filteredAppeals.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 text-center">
              <MessageSquareWarning className="w-10 h-10 text-slate-400 mx-auto mb-2" />
              <p className="font-extrabold text-slate-900 text-sm">No Appeal Requests Yet</p>
              <p className="text-xs text-slate-600 mt-1">
                When a restricted or TERMS_DECLINED user submits an appeal, it will appear here for
                Owner review.
              </p>
            </div>
          ) : (
            filteredAppeals.map((appeal) => (
              <div
                key={appeal.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-slate-900 text-sm">{appeal.userName}</span>
                      <span className="text-xs text-slate-600">{appeal.userEmail}</span>
                      <span className="font-mono text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                        User ID: {appeal.userId}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                      <span>Appeal ID: {appeal.id}</span>
                      <span>• Status at Appeal: {appeal.accessStatusAtAppeal}</span>
                      {appeal.violationId && <span>• Violation: {appeal.violationId}</span>}
                      <span>• Submitted: {new Date(appeal.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase ${
                      appeal.status === 'approved_reinstated'
                        ? 'bg-emerald-100 text-emerald-800'
                        : appeal.status === 'rejected'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {appeal.status === 'approved_reinstated' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : appeal.status === 'rejected' ? (
                      <XCircle className="w-3 h-3" />
                    ) : (
                      <Clock className="w-3 h-3" />
                    )}
                    {appeal.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 leading-relaxed">
                  <strong className="block text-[10px] uppercase text-slate-500 mb-1">
                    User Appeal Statement
                  </strong>
                  {appeal.appealReason}
                </div>

                {appeal.ownerResponse && (
                  <p className="text-xs text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2">
                    <strong>Owner Decision Note:</strong> {appeal.ownerResponse}
                  </p>
                )}

                {appeal.status === 'pending' && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={appealNotes[appeal.id] || ''}
                      onChange={(e) =>
                        setAppealNotes((prev) => ({ ...prev, [appeal.id]: e.target.value }))
                      }
                      placeholder="Write Owner response to user (optional)..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionBusyId === appeal.id}
                        onClick={() => handleResolveAppeal(appeal, 'approve_reinstate')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve &amp; Reinstate
                      </button>
                      <button
                        type="button"
                        disabled={actionBusyId === appeal.id}
                        onClick={() => handleResolveAppeal(appeal, 'reject')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject Appeal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
