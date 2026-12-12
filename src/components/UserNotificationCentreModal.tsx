import React, { useState, useEffect } from 'react';
import { useShopping } from '../context/ShoppingContext';
import { UserNotificationItem } from '../types/shopping';
import {
  X,
  Bell,
  Settings,
  CheckCheck,
  Check,
  ArrowLeft,
  ExternalLink,
  ShieldCheck,
  Smartphone,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Clock,
  Sliders,
  Radio,
  Server,
  Code2,
  ChevronRight,
  Reply,
  Send,
  Trash2
} from 'lucide-react';

export const UserNotificationCentreModal: React.FC = () => {
  const {
    isUserNotificationCentreOpen,
    setIsUserNotificationCentreOpen,
    userNotificationTab,
    setUserNotificationTab,
    userNotifications,
    unreadNotificationCount,
    selectedNotificationItem,
    setSelectedNotificationItem,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    notificationPreferences,
    updateNotificationPreferences,
    openNotificationTargetPage,
    fetchUserNotifications,
    currentCustomerUser,
    deleteUserNotification,
    replyToNotification
  } = useShopping();

  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread'>('all');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [activeReplyNotifId, setActiveReplyNotifId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [isSendingReplyId, setIsSendingReplyId] = useState<string | null>(null);
  const [replyFeedback, setReplyFeedback] = useState<{
    notifId: string;
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

  useEffect(() => {
    if (isUserNotificationCentreOpen) {
      fetchUserNotifications();
      setNowMs(Date.now());
      const timer = setInterval(() => {
        setNowMs(Date.now());
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [isUserNotificationCentreOpen, fetchUserNotifications]);

  if (!isUserNotificationCentreOpen) return null;

  const getNotificationRemainingMs = (createdAt: string, expiresAt?: string) => {
    const createdTime = new Date(createdAt).getTime();
    const expTime = expiresAt
      ? new Date(expiresAt).getTime()
      : createdTime + TWENTY_FOUR_HOURS_MS;
    return expTime - nowMs;
  };

  const formatRemaining24h = (createdAt: string, expiresAt?: string) => {
    const remMs = getNotificationRemainingMs(createdAt, expiresAt);
    if (remMs <= 0) return '⌛ 00h 00m 00s (Reset)';
    const totalSeconds = Math.floor(remMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const hh = String(hours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    return `⌛ Auto-deletes in ${hh}h ${mm}m ${ss}s (24h Reset)`;
  };

  const activeUserNotifications = userNotifications.filter(
    (n) =>
      n.id !== 'notif-welcome-dowith-01' &&
      !(n.title && n.title.toLowerCase().includes('welcome to dowith notification centre')) &&
      getNotificationRemainingMs(n.createdAt, n.expiresAt) > 0
  );

  const activeUnreadCount = activeUserNotifications.filter((n) => !n.isRead).length;

  const displayedNotifications =
    inboxFilter === 'unread'
      ? activeUserNotifications.filter((n) => !n.isRead)
      : activeUserNotifications;

  const handleOpenNotificationDetail = (notif: UserNotificationItem) => {
    setSelectedNotificationItem(notif);
    if (!notif.isRead) {
      markNotificationAsRead(notif.id);
    }
  };

  const handleDeleteNotification = async (notifId: string) => {
    if (activeReplyNotifId === notifId) {
      setActiveReplyNotifId(null);
    }
    await deleteUserNotification(notifId);
  };

  const handleSendReply = async (notifId: string) => {
    const text = (replyDrafts[notifId] || '').trim();
    if (!text) return;
    setIsSendingReplyId(notifId);
    setReplyFeedback(null);
    const res = await replyToNotification(notifId, text);
    setIsSendingReplyId(null);
    if (res.success) {
      setReplyDrafts((prev) => ({ ...prev, [notifId]: '' }));
      setReplyFeedback({
        notifId,
        type: 'success',
        message: res.message || 'Reply sent to Admin History Chat!'
      });
    } else {
      setReplyFeedback({
        notifId,
        type: 'error',
        message: res.error || 'Failed to send reply.'
      });
    }
  };

  const liveSelectedNotif = selectedNotificationItem
    ? userNotifications.find((n) => n.id === selectedNotificationItem.id) || selectedNotificationItem
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-950 via-blue-950 to-slate-950 text-white px-5 py-4 flex items-center justify-between border-b border-indigo-800/40">
          <div className="flex items-center gap-3">
            {selectedNotificationItem ? (
              <button
                type="button"
                onClick={() => setSelectedNotificationItem(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                title="Back to Inbox"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 relative">
                <Bell className="w-5 h-5" />
                {activeUnreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-black">
                    {activeUnreadCount}
                  </span>
                )}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-black text-base text-white">
                  {selectedNotificationItem
                    ? 'Notification Message'
                    : userNotificationTab === 'settings'
                    ? 'Notification Settings'
                    : 'DoWith Notification Centre'}
                </h3>
                {activeUnreadCount > 0 && !selectedNotificationItem && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30 text-[10px] font-bold">
                    {activeUnreadCount} Unread
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold flex items-center gap-1">
                  <span>
                    {selectedNotificationItem
                      ? formatRemaining24h(
                          selectedNotificationItem.createdAt,
                          selectedNotificationItem.expiresAt
                        )
                      : activeUserNotifications.length > 0
                      ? formatRemaining24h(
                          activeUserNotifications[0].createdAt,
                          activeUserNotifications[0].expiresAt
                        )
                      : '⌛ 24h 00m 00s Live Reset Timer'}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {currentCustomerUser?.email
                  ? `Inbox for ${currentCustomerUser.name} (${currentCustomerUser.email}) • Live ⌛ 24h auto-delete timer`
                  : 'Official Store Announcements & Order Updates • Live ⌛ 24h auto-delete timer'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedNotificationItem(null);
              setIsUserNotificationCentreOpen(false);
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-rose-600/80 text-slate-300 hover:text-white transition cursor-pointer"
            title="Close and Return to App"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs: Chat-Style Inbox vs Notification Settings */}
        {!selectedNotificationItem && (
          <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-bold">
            <button
              type="button"
              onClick={() => setUserNotificationTab('inbox')}
              className={`py-3.5 px-3 border-b-2 transition flex items-center justify-center gap-2 cursor-pointer ${
                userNotificationTab === 'inbox'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-800/60'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>Chat Inbox ({activeUserNotifications.length})</span>
              {activeUnreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-black">
                  {activeUnreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setUserNotificationTab('settings')}
              className={`py-3.5 px-3 border-b-2 transition flex items-center justify-center gap-2 cursor-pointer ${
                userNotificationTab === 'settings'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-800/60'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Notification Settings</span>
            </button>
          </div>
        )}

        {/* VIEW 1: FULL NOTIFICATION MESSAGE DETAIL VIEW */}
        {liveSelectedNotif && (
          <div className="p-6 overflow-y-auto flex-1 space-y-5 bg-slate-50 dark:bg-slate-950/60">
            <div className="flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center">
                  DW
                </div>
                <div>
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>{liveSelectedNotif.senderName || 'DoWith Store Admin'}</span>
                    {liveSelectedNotif.isEdited && (
                      <span className="px-2 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold">
                        Edited
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {new Date(liveSelectedNotif.createdAt).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short'
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                  <Clock className="w-3 h-3" />
                  <span>{formatRemaining24h(liveSelectedNotif.createdAt, liveSelectedNotif.expiresAt)}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Read</span>
                </span>
              </div>
            </div>

            {/* Chat-Style Full Message Card */}
            <div className="p-5 rounded-3xl rounded-tl-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md space-y-3">
              <h4 className="font-black text-base text-slate-900 dark:text-white leading-snug">
                {liveSelectedNotif.title}
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {liveSelectedNotif.message}
              </p>
            </div>

            {/* USER REPLIES THREAD & REPLY TO ADMIN (MAX 2 REPLIES PER MESSAGE) */}
            <div className="space-y-3">
              {Array.isArray(liveSelectedNotif.userReplies) && liveSelectedNotif.userReplies.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Your Replies Sent to Admin History Chat ({liveSelectedNotif.userReplies.length}/2)
                  </div>
                  {liveSelectedNotif.userReplies.map((rep) => (
                    <div
                      key={rep.id}
                      className="ml-8 p-3.5 rounded-2xl rounded-tr-xs bg-indigo-600 text-white text-xs shadow-sm space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] text-indigo-200 font-bold">
                        <span>Reply #{rep.replyNumber} of 2 • Notified Admin</span>
                        <span>
                          {new Date(rep.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed font-medium">{rep.message}</p>
                    </div>
                  ))}
                </div>
              )}

              {replyFeedback && replyFeedback.notifId === liveSelectedNotif.id && (
                <div
                  className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                    replyFeedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800'
                  }`}
                >
                  {replyFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{replyFeedback.message}</span>
                </div>
              )}

              {(liveSelectedNotif.userReplyCount || 0) < 2 ? (
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/70 shadow-sm space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                      <Reply className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      Reply to Notify Admin ({2 - (liveSelectedNotif.userReplyCount || 0)} reply left)
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                      Message Reply {(liveSelectedNotif.userReplyCount || 0) + 1} of 2
                    </span>
                  </div>
                  <div className="flex gap-2 items-center flex-wrap sm:flex-nowrap">
                    <input
                      type="text"
                      value={replyDrafts[liveSelectedNotif.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [liveSelectedNotif.id]: e.target.value
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSendReply(liveSelectedNotif.id);
                        }
                      }}
                      placeholder="Write your reply to notify Admin..."
                      className="flex-1 min-w-[160px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                    />
                    {/* Customer Delete Message Button on Left Side of Reply Option */}
                    <button
                      type="button"
                      onClick={() => handleDeleteNotification(liveSelectedNotif.id)}
                      className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-xs"
                      title="Delete this message"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        isSendingReplyId === liveSelectedNotif.id ||
                        !(replyDrafts[liveSelectedNotif.id] || '').trim()
                      }
                      onClick={() => handleSendReply(liveSelectedNotif.id)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-xs"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSendingReplyId === liveSelectedNotif.id ? 'Sending...' : 'Reply'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 flex items-center justify-between flex-wrap gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleDeleteNotification(liveSelectedNotif.id)}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[10px] flex items-center gap-1 cursor-pointer shadow-xs transition"
                      title="Delete this message"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                    <span>✓ 2/2 Replies Sent to Admin (Reply button is now OFF for this message)</span>
                  </div>
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400">
                    Appears again on new Admin message
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-start gap-3 pt-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedNotificationItem(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Notification Inbox</span>
              </button>
            </div>
          </div>
        )}

        {/* VIEW 2: CHAT-STYLE NOTIFICATION INBOX LIST */}
        {!selectedNotificationItem && userNotificationTab === 'inbox' && (
          <div className="flex-1 flex flex-col overflow-hidden bg-slate-100/70 dark:bg-slate-950/50">
            {/* Inbox Controls Bar */}
            <div className="px-5 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setInboxFilter('all')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                    inboxFilter === 'all'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  All &amp; Older ({activeUserNotifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInboxFilter('unread')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                    inboxFilter === 'unread'
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Unread ({activeUnreadCount})
                </button>
              </div>

              {activeUnreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllNotificationsAsRead()}
                  className="px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark All as Read</span>
                </button>
              )}
            </div>

            {/* Chat-Style Messages Stream */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
              {displayedNotifications.length === 0 ? (
                <div className="py-12 text-center space-y-2 text-slate-400">
                  <Bell className="w-10 h-10 mx-auto stroke-1 text-slate-300 dark:text-slate-700" />
                  <p className="font-bold text-xs text-slate-600 dark:text-slate-300">
                    {inboxFilter === 'unread'
                      ? 'You have no unread notifications!'
                      : 'Your Notification Centre inbox is empty (24h auto-reset).'}
                  </p>
                  <p className="text-[11px]">
                    All admin notifications automatically delete and reset 24 hours after being uploaded.
                  </p>
                </div>
              ) : (
                displayedNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className="flex items-start gap-3 group animate-in fade-in duration-150"
                  >
                    {/* Sender Avatar */}
                    <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs mt-1">
                      DW
                    </div>

                    {/* Chat Bubble */}
                    <div
                      onClick={() => handleOpenNotificationDetail(notif)}
                      className={`flex-1 rounded-3xl rounded-tl-md p-4 border transition cursor-pointer ${
                        notif.isRead
                          ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300'
                          : 'bg-gradient-to-r from-indigo-50/90 via-white to-blue-50/70 dark:from-indigo-950/60 dark:via-slate-900 dark:to-blue-950/40 border-indigo-400 dark:border-indigo-500 shadow-md'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400">
                            {notif.senderName || 'DoWith Admin'}
                          </span>
                          {notif.isEdited && (
                            <span className="px-1.5 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold">
                              Edited
                            </span>
                          )}
                          {!notif.isRead && (
                            <span className="px-2 py-0.2 rounded-full bg-rose-600 text-white text-[9px] font-black uppercase">
                              New
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[9px] font-bold flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            <span>{formatRemaining24h(notif.createdAt, notif.expiresAt)}</span>
                          </span>
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            {new Date(notif.createdAt).toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      </div>

                      <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white mb-1">
                        {notif.title}
                      </h4>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>

                      {/* User Sent Replies Preview */}
                      {Array.isArray(notif.userReplies) && notif.userReplies.length > 0 && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5"
                        >
                          {notif.userReplies.map((rep) => (
                            <div
                              key={rep.id}
                              className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/60 text-[11px] text-indigo-950 dark:text-indigo-200 flex items-center justify-between gap-2"
                            >
                              <span className="truncate">
                                <strong className="text-indigo-600 dark:text-indigo-400">
                                  Reply #{rep.replyNumber}/2:
                                </strong>{' '}
                                {rep.message}
                              </span>
                              <span className="text-[9px] text-indigo-500 font-bold shrink-0">
                                Sent to Admin
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {replyFeedback && replyFeedback.notifId === notif.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`mt-2 p-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 ${
                            replyFeedback.type === 'success'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{replyFeedback.message}</span>
                        </div>
                      )}

                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between flex-wrap gap-2 text-[11px]">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 group-hover:underline">
                          <span>Open full message</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>

                        <div
                          className="flex items-center gap-2 flex-wrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {/* Customer Delete Message Button on Left Side of Reply Option */}
                          <button
                            type="button"
                            onClick={() => handleDeleteNotification(notif.id)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[10px] flex items-center gap-1 cursor-pointer shadow-xs transition"
                            title="Delete this message"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>

                          {/* Reply Button: ONLY appears when userReplyCount < 2; turns OFF after 2 replies */}
                          {(notif.userReplyCount || 0) < 2 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveReplyNotifId((prev) => (prev === notif.id ? null : notif.id))
                              }
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-black text-[10px] flex items-center gap-1 cursor-pointer shadow-xs transition"
                            >
                              <Reply className="w-3 h-3" />
                              <span>Reply ({2 - (notif.userReplyCount || 0)} left)</span>
                            </button>
                          ) : (
                            <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-bold text-[10px]">
                              2/2 Replies Sent (Reply Off)
                            </span>
                          )}

                          {!notif.isRead ? (
                            <button
                              type="button"
                              onClick={() => markNotificationAsRead(notif.id)}
                              className="px-2.5 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 hover:bg-indigo-200 text-indigo-700 dark:text-indigo-200 font-bold text-[10px] cursor-pointer"
                            >
                              Mark as read
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                              <Check className="w-3 h-3" />
                              Read
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Inline Reply Composer when user clicks Reply (Only while < 2 replies) */}
                      {activeReplyNotifId === notif.id && (notif.userReplyCount || 0) < 2 && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2.5 p-2.5 rounded-2xl bg-indigo-50/90 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center gap-2 animate-in fade-in duration-150"
                        >
                          <input
                            type="text"
                            value={replyDrafts[notif.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [notif.id]: e.target.value
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSendReply(notif.id);
                              }
                            }}
                            placeholder={`Write Reply #${(notif.userReplyCount || 0) + 1} of 2 to notify Admin...`}
                            className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-700 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500"
                          />
                          <button
                            type="button"
                            disabled={
                              isSendingReplyId === notif.id || !(replyDrafts[notif.id] || '').trim()
                            }
                            onClick={() => handleSendReply(notif.id)}
                            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-[11px] flex items-center gap-1 cursor-pointer shrink-0 transition"
                          >
                            <Send className="w-3 h-3" />
                            <span>{isSendingReplyId === notif.id ? 'Sending...' : 'Send Reply'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* VIEW 3: NOTIFICATION SETTINGS PAGE */}
        {!selectedNotificationItem && userNotificationTab === 'settings' && (
          <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs text-slate-700 dark:text-slate-200">
            {/* Automatic Notification Status Card */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <Bell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <h4 className="font-black text-sm text-slate-900 dark:text-white">
                      DoWith Notifications
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Store notifications are automatically accepted and delivered directly to your inbox
                    </p>
                  </div>
                </div>

                <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300">
                  AUTO-ACCEPTED
                </span>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Notifications are automatically accepted and connected for announcements, order updates, and owner replies.
                </span>
              </div>
            </div>

            {/* Category Preferences */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-3">
              <h4 className="font-black text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                <span>Notification Category Preferences</span>
              </h4>

              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    Store Admin Announcements
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Direct broadcasts and store updates from DoWith Admin
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notificationPreferences.announcements}
                  onChange={(e) =>
                    updateNotificationPreferences({ announcements: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    Order &amp; Live Shipment Tracking Updates
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Order acceptance, dispatch, and courier location updates
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notificationPreferences.orderUpdates}
                  onChange={(e) =>
                    updateNotificationPreferences({ orderUpdates: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    Discounts, Coupons &amp; New Product Launches
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Alerts when Admin adds new check coupons or launches catalog items
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={notificationPreferences.promotions}
                  onChange={(e) =>
                    updateNotificationPreferences({ promotions: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-indigo-600"
                />
              </label>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Private user inbox • Secured by DoWith Backend</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedNotificationItem(null);
              setIsUserNotificationCentreOpen(false);
            }}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs cursor-pointer"
          >
            Close &amp; Return to App
          </button>
        </div>
      </div>
    </div>
  );
};
