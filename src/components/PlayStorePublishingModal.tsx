import React, { useState, useEffect, useCallback } from 'react';
import { useShopping } from '../context/ShoppingContext';
import {
  X,
  Play,
  CheckCircle,
  AlertCircle,
  Copy,
  Download,
  ShieldCheck,
  ExternalLink,
  Sparkles,
  Image as ImageIcon,
  RefreshCw
} from 'lucide-react';

const DEFAULT_PUBLISHED_HOST =
  'ais-pre-k2pnjgtctllf6m2oqpivq3-770352125310.asia-northeast1.run.app';
const PUBLISH_CONFIG_STORAGE_KEY = 'dowith_publish_project_settings_v1';

interface PublishSettings {
  packageName: string;
  liveHost: string;
  sha256Fingerprint: string;
  supportEmail: string;
}

interface EndpointCheckResult {
  assetlinks: 'checking' | 'ok' | 'error';
  manifest: 'checking' | 'ok' | 'error';
  privacyPolicy: 'checking' | 'ok' | 'error';
}

export const PlayStorePublishingModal: React.FC = () => {
  const { isPlayStoreModalOpen, setIsPlayStoreModalOpen } = useShopping();
  const [activeTab, setActiveTab] = useState<
    'overview' | 'metadata' | 'assets' | 'twa_build' | 'checklist'
  >('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const [settings, setSettings] = useState<PublishSettings>(() => {
    const defaults: PublishSettings = {
      packageName: 'com.dowith.shopping',
      liveHost: DEFAULT_PUBLISHED_HOST,
      sha256Fingerprint:
        '14:6D:E9:DE:4F:FF:E7:52:FC:9B:C6:67:8C:F9:6A:94:C8:41:21:40:99:99:99:99:99:99:99:99:99:99:99:99',
      supportEmail: 'a.k.solanki746@gmail.com'
    };
    try {
      const raw = localStorage.getItem(PUBLISH_CONFIG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...defaults,
          packageName: parsed.packageName || defaults.packageName,
          liveHost:
            parsed.liveHost && parsed.liveHost !== 'dowith.com.free'
              ? parsed.liveHost
              : defaults.liveHost,
          sha256Fingerprint: parsed.sha256Fingerprint || defaults.sha256Fingerprint,
          supportEmail: parsed.supportEmail || defaults.supportEmail
        };
      }
    } catch {}
    return defaults;
  });

  const [checks, setChecks] = useState<EndpointCheckResult>({
    assetlinks: 'checking',
    manifest: 'checking',
    privacyPolicy: 'checking'
  });

  const runLivePublishChecks = useCallback(async () => {
    setChecks({
      assetlinks: 'checking',
      manifest: 'checking',
      privacyPolicy: 'checking'
    });

    const probe = async (url: string): Promise<'ok' | 'error'> => {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        return res.ok ? 'ok' : 'error';
      } catch {
        return 'error';
      }
    };

    const [assetlinks, manifest, privacyPolicy] = await Promise.all([
      probe('/.well-known/assetlinks.json'),
      probe('/manifest.webmanifest'),
      probe('/privacy-policy')
    ]);

    setChecks({ assetlinks, manifest, privacyPolicy });
  }, []);

  useEffect(() => {
    if (isPlayStoreModalOpen) {
      runLivePublishChecks();
    }
  }, [isPlayStoreModalOpen, runLivePublishChecks]);

  if (!isPlayStoreModalOpen) return null;

  const cleanHost = settings.liveHost.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const liveOrigin = `https://${cleanHost}`;
  const privacyPolicyUrl = `${liveOrigin}/privacy-policy`;
  const hasPlaceholderSha = settings.sha256Fingerprint.includes('99:99:99:99');

  const handleCopy = (text: string, key: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {}
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(PUBLISH_CONFIG_STORAGE_KEY, JSON.stringify(settings));
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } catch {}
  };

  const playListing = {
    title: 'DoWith: Online Shopping',
    shortDescription: 'Official two-way shopping store hub with live cart sync & owner voice calls.',
    fullDescription: `DoWith is the official two-way shopping and store hub application (${liveOrigin}).

🛒 KEY FEATURES:
• Live Store Sync: Browse and shop products across web and mobile app seamlessly.
• Real-Time Cart Mirroring: Items added on desktop or mobile sync instantly.
• Collaborative "DoWith" Shopping: Shop together and manage favourites & followed shops.
• Talk to Owner Live Chat & Voice Calls: Real device-to-device calling with call quality indicators.
• Instant Order Tracking: Track delivery, invoices, and updates in real time.
• Offline-Ready PWA & TWA: Fast loading, push alerts, and Google Play ready.

Designed for modern shoppers who want seamless two-way shopping across every device.`,
    packageName: settings.packageName.trim() || 'com.dowith.shopping',
    versionName: '1.0.5',
    versionCode: 105,
    category: 'Shopping',
    targetSdk: 34,
    privacyPolicy: privacyPolicyUrl,
    supportEmail: settings.supportEmail.trim() || 'a.k.solanki746@gmail.com',
    sha256Fingerprint: settings.sha256Fingerprint.trim()
  };

  const twaManifest = {
    packageId: playListing.packageName,
    host: cleanHost,
    name: playListing.title,
    launcherName: 'DoWith',
    themeColor: '#4F46E5',
    navigationColor: '#1E1B4B',
    backgroundColor: '#FFFFFF',
    startUrl: '/',
    iconUrl: `${liveOrigin}/pwa-512x512.png`,
    maskableIconUrl: `${liveOrigin}/pwa-maskable-512x512.png`,
    appVersionName: playListing.versionName,
    appVersionCode: playListing.versionCode,
    enableNotifications: true,
    features: {
      locationDelegation: { enabled: false },
      playBilling: { enabled: false }
    },
    alphaDependencies: {
      enabled: false
    }
  };

  const downloadFile = (filename: string, content: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allChecksHealthy =
    checks.assetlinks === 'ok' &&
    checks.manifest === 'ok' &&
    checks.privacyPolicy === 'ok';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header with Google Play Badge */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 text-white p-6 relative">
          <button
            type="button"
            onClick={() => setIsPlayStoreModalOpen(false)}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-white text-emerald-600 flex items-center justify-center shadow-lg font-black text-xl">
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold tracking-tight">
                  Google Play Store Publishing Center
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                  TWA Ready
                </span>
              </div>
              <p className="text-xs text-emerald-100">
                Turn DoWith into an Android App Bundle (.aab) and publish directly to Google Play Console
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 pt-3 border-t border-white/15 text-xs">
            <div className="bg-white/10 rounded-xl p-2.5">
              <div className="text-white/70 text-[10px]">Package ID</div>
              <div className="font-mono font-bold text-white truncate">{playListing.packageName}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5">
              <div className="text-white/70 text-[10px]">Live Publish Host</div>
              <div className="font-mono font-bold text-white truncate">{cleanHost}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5">
              <div className="text-white/70 text-[10px]">Target SDK</div>
              <div className="font-bold text-white">Android 14 (API 34)</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5">
              <div className="text-white/70 text-[10px]">Live Verification</div>
              <div className="flex items-center gap-1 font-bold text-emerald-200">
                {allChecksHealthy ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>All Verified</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />
                    <span>Checking...</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-6 gap-2 overflow-x-auto text-xs font-semibold">
          {[
            { id: 'overview', label: '1. Overview & Verification' },
            { id: 'metadata', label: '2. Store Listing & Policy' },
            { id: 'assets', label: '3. Play Graphics & Icons' },
            { id: 'twa_build', label: '4. Build .AAB (Bubblewrap CLI)' },
            { id: 'checklist', label: '5. Play Console Checklist' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-3 border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700 dark:text-slate-200">
          {/* TAB 1: OVERVIEW & VERIFICATION */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-sm">
                  <h4 className="font-bold text-indigo-950 dark:text-indigo-200">
                    Trusted Web Activity (TWA) Architecture
                  </h4>
                  <p className="mt-1 text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    Google Play allows verified HTTPS web apps hosted on <code>{cleanHost}</code> to be published as native Android App Bundles (.aab) using Trusted Web Activity, giving instant web updates, offline caching, and full Play Store presence.
                  </p>
                </div>
              </div>

              {/* Real Live Endpoint Verification */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      Live Play Store Readiness Checks
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Real HTTP checks against your running DoWith store endpoints
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={runLivePublishChecks}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Re-Check</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  {[
                    { key: 'privacyPolicy', label: 'Privacy Policy', path: '/privacy-policy' },
                    { key: 'assetlinks', label: 'Digital Asset Links', path: '/.well-known/assetlinks.json' },
                    { key: 'manifest', label: 'Web App Manifest', path: '/manifest.webmanifest' }
                  ].map((item) => {
                    const st = checks[item.key as keyof EndpointCheckResult];
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white">{item.label}</div>
                          <div className="font-mono text-[10px] text-slate-500 truncate">{item.path}</div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            st === 'ok'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                              : st === 'error'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {st === 'ok' && <CheckCircle className="w-3 h-3" />}
                          {st === 'error' && <AlertCircle className="w-3 h-3" />}
                          <span>{st === 'ok' ? 'HTTP 200' : st === 'error' ? 'Error' : 'Checking'}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Editable Store Package & Signing Settings */}
              <form
                onSubmit={handleSaveSettings}
                className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/70 dark:bg-slate-800/40 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 dark:text-white">
                    App Package &amp; Signing Settings
                  </h4>
                  {savedBanner && (
                    <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                      ✓ Settings Saved
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Android Package ID
                    </label>
                    <input
                      type="text"
                      value={settings.packageName}
                      onChange={(e) => setSettings({ ...settings, packageName: e.target.value })}
                      placeholder="com.dowith.shopping"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Live Website Host
                    </label>
                    <input
                      type="text"
                      value={settings.liveHost}
                      onChange={(e) => setSettings({ ...settings, liveHost: e.target.value })}
                      placeholder={DEFAULT_PUBLISHED_HOST}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Developer Support Email
                    </label>
                    <input
                      type="email"
                      value={settings.supportEmail}
                      onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                      placeholder="a.k.solanki746@gmail.com"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10.5px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Google Play App Signing SHA-256 Fingerprint
                  </label>
                  <input
                    type="text"
                    value={settings.sha256Fingerprint}
                    onChange={(e) => setSettings({ ...settings, sha256Fingerprint: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[11px] outline-none focus:border-indigo-500"
                  />
                  {hasPlaceholderSha && (
                    <p className="text-[10.5px] text-amber-600 dark:text-amber-400 mt-1">
                      Paste your real SHA-256 fingerprint from Google Play Console → Setup → App Signing before uploading your production .AAB.
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer transition"
                  >
                    Save Settings
                  </button>
                </div>
              </form>

              {/* Digital Asset Links Status */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-5 bg-white dark:bg-slate-900 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <h3 className="font-bold text-sm">Digital Asset Links Verification</h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      checks.assetlinks === 'ok'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                    }`}
                  >
                    {checks.assetlinks === 'ok' ? 'HTTP 200 Active' : 'Pending Verification'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Google Play checks <code>{liveOrigin}/.well-known/assetlinks.json</code> to verify ownership of your website domain.
                </p>

                <div className="relative bg-slate-900 text-slate-200 p-3.5 rounded-xl text-xs font-mono overflow-x-auto">
                  <pre>{`[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "${playListing.packageName}",
      "sha256_cert_fingerprints": [
        "${playListing.sha256Fingerprint}"
      ]
    }
  }
]`}</pre>
                  <button
                    type="button"
                    onClick={() => handleCopy(playListing.sha256Fingerprint, 'sha')}
                    className="absolute top-3 right-3 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white text-[11px] flex items-center gap-1 font-sans cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedKey === 'sha' ? 'Copied!' : 'Copy Fingerprint'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between flex-wrap gap-2 mt-4">
                  <a
                    href="/.well-known/assetlinks.json"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-mono"
                  >
                    {liveOrigin}/.well-known/assetlinks.json
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(
                        'assetlinks.json',
                        JSON.stringify(
                          [
                            {
                              relation: ['delegate_permission/common.handle_all_urls'],
                              target: {
                                namespace: 'android_app',
                                package_name: playListing.packageName,
                                sha256_cert_fingerprints: [playListing.sha256Fingerprint]
                              }
                            }
                          ],
                          null,
                          2
                        ),
                        'application/json'
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Download assetlinks.json</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: STORE LISTING METADATA */}
          {activeTab === 'metadata' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Copy and paste these verified values into your Google Play Console store listing:
              </p>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    App Name (Max 30 characters)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(playListing.title, 'title')}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> {copiedKey === 'title' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="font-semibold text-sm bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  {playListing.title}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Short Description (Max 80 characters)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(playListing.shortDescription, 'short')}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> {copiedKey === 'short' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="font-medium text-xs bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                  {playListing.shortDescription}
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-800/40">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Full Description (Max 4,000 characters)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopy(playListing.fullDescription, 'full')}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> {copiedKey === 'full' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={6}
                  value={playListing.fullDescription}
                  className="w-full text-xs font-sans bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 resize-none text-slate-700 dark:text-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 text-[10px] block">Developer Contact Email</span>
                  <span className="font-mono font-medium">{playListing.supportEmail}</span>
                </div>
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 text-[10px]">Google Play Console Privacy Policy URL</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(playListing.privacyPolicy, 'privacy_policy_url')}
                        className="text-indigo-600 dark:text-indigo-400 font-bold text-[10px] hover:underline cursor-pointer"
                      >
                        {copiedKey === 'privacy_policy_url' ? 'Copied!' : 'Copy URL'}
                      </button>
                      <a
                        href="/privacy-policy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px] hover:underline"
                      >
                        Preview
                      </a>
                    </div>
                  </div>
                  <span className="font-mono font-medium break-all block text-[11px]">
                    {playListing.privacyPolicy}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GRAPHICS & ICONS */}
          {activeTab === 'assets' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-1">
                  Play Store Graphic Assets
                </h3>
                <p className="text-xs text-slate-500">
                  Google Play requires a 512x512 app icon and a 1024x500 feature banner.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 flex flex-col items-center text-center">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-md mb-3 border border-slate-200 dark:border-slate-700">
                    <img
                      src="/pwa-512x512.png"
                      alt="DoWith Play Icon"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    App Icon (512 × 512 px)
                  </h4>
                  <p className="text-[11px] text-slate-500 mb-3">
                    PNG 32-bit with alpha, compliant with Play Store squircle mask.
                  </p>
                  <a
                    href="/pwa-512x512.png"
                    download="dowith_playstore_icon_512.png"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download 512px Icon</span>
                  </a>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 flex flex-col items-center text-center">
                  <div className="w-full h-24 rounded-xl bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-900 flex items-center justify-center p-3 text-white mb-3 shadow-md relative overflow-hidden">
                    <div className="relative z-10 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center font-bold">
                        🛒
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-black tracking-wider uppercase">
                          DoWith Shopping
                        </div>
                        <div className="text-[10px] text-slate-300">
                          Two-Way Store Hub • Official App
                        </div>
                      </div>
                    </div>
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    Feature Graphic (1024 × 500 px)
                  </h4>
                  <p className="text-[11px] text-slate-500 mb-3">
                    Banner displayed at the top of the Google Play store listing.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const canvas = document.createElement('canvas');
                      canvas.width = 1024;
                      canvas.height = 500;
                      const ctx = canvas.getContext('2d');
                      if (ctx) {
                        const grad = ctx.createLinearGradient(0, 0, 1024, 500);
                        grad.addColorStop(0, '#0f172a');
                        grad.addColorStop(0.5, '#1e293b');
                        grad.addColorStop(1, '#020617');
                        ctx.fillStyle = grad;
                        ctx.fillRect(0, 0, 1024, 500);
                        ctx.fillStyle = '#ffffff';
                        ctx.font = 'bold 56px system-ui, sans-serif';
                        ctx.fillText('DoWith: Online Shopping', 80, 240);
                        ctx.font = '32px system-ui, sans-serif';
                        ctx.fillStyle = '#94a3b8';
                        ctx.fillText('Two-Way Shopping & Store Hub • Official App', 80, 300);
                        const a = document.createElement('a');
                        a.download = 'dowith_feature_graphic_1024x500.png';
                        a.href = canvas.toDataURL('image/png');
                        a.click();
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Download 1024x500 Banner</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TWA BUILD COMMANDS */}
          {activeTab === 'twa_build' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs">
                <span className="font-bold text-amber-900 dark:text-amber-200">
                  Google&apos;s Official Bubblewrap CLI:
                </span>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  Turn your live HTTPS PWA ({liveOrigin}) into a signed Android App Bundle (.aab) ready for Google Play Console.
                </p>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-sans font-bold text-slate-600 dark:text-slate-300 mb-1">
                    <span>1. Install Google Bubblewrap CLI</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('npm install -g @bubblewrap/cli', 'c1')}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-mono cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> {copiedKey === 'c1' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="bg-slate-900 text-emerald-400 p-3 rounded-xl overflow-x-auto">
                    npm install -g @bubblewrap/cli
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-sans font-bold text-slate-600 dark:text-slate-300 mb-1">
                    <span>2. Initialize TWA Project from Live Manifest</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(`bubblewrap init --manifest="${liveOrigin}/manifest.webmanifest"`, 'c2')
                      }
                      className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-mono cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> {copiedKey === 'c2' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="bg-slate-900 text-emerald-400 p-3 rounded-xl overflow-x-auto">
                    bubblewrap init --manifest=&quot;{liveOrigin}/manifest.webmanifest&quot;
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-sans font-bold text-slate-600 dark:text-slate-300 mb-1">
                    <span>3. Build Android App Bundle (.aab)</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('bubblewrap build', 'c3')}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-mono cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> {copiedKey === 'c3' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="bg-slate-900 text-emerald-400 p-3 rounded-xl overflow-x-auto">
                    bubblewrap build
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white">
                    Pre-Configured twa-manifest.json
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Points to {cleanHost} with package {playListing.packageName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      'twa-manifest.json',
                      JSON.stringify(twaManifest, null, 2),
                      'application/json'
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download twa-manifest.json</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: PLAY CONSOLE CHECKLIST */}
          {activeTab === 'checklist' && (
            <div className="space-y-3 text-xs">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Google Play Console Submission Checklist
              </h4>
              <div className="space-y-2">
                {[
                  {
                    title: 'Google Play Developer Account',
                    desc: 'Sign in at play.google.com/console and create "DoWith: Online Shopping" (Free).'
                  },
                  {
                    title: 'Upload Android App Bundle (.aab)',
                    desc: 'Run "bubblewrap build" from Tab 4 and upload app-release-bundle.aab under Production or Closed Testing.'
                  },
                  {
                    title: 'Paste Privacy Policy URL & Data Safety',
                    desc: `Use ${privacyPolicyUrl} in App Content → Privacy Policy and Data Safety.`
                  },
                  {
                    title: 'Set Store Listing & Graphics',
                    desc: 'Paste the title, descriptions, 512x512 icon, and 1024x500 feature banner from Tab 2 & Tab 3.'
                  },
                  {
                    title: 'Verify Digital Asset Links (assetlinks.json)',
                    desc: `Update your real Play App Signing SHA-256 in Tab 1 and verify ${liveOrigin}/.well-known/assetlinks.json returns HTTP 200.`
                  },
                  {
                    title: 'Submit for Review',
                    desc: 'Submit your release in Google Play Console — review typically completes within 1–3 business days.'
                  }
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800"
                  >
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center shrink-0 text-[10px]">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-200">{item.title}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-900 flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs text-slate-500">
            Registered:{' '}
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
              {playListing.packageName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlayStoreModalOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-semibold transition cursor-pointer"
            >
              Close
            </button>
            <a
              href="https://play.google.com/console"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
            >
              <span>Open Play Console</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
