import React, { useState, useEffect } from 'react';
import {
  Phone,
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Radio,
  Activity,
  WifiOff,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import { useCall, ConnectionStrength } from '../context/CallContext';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const STRENGTH_META: Record<
  ConnectionStrength,
  {
    label: string;
    badgeClass: string;
    barActiveClass: string;
    hint: string;
  }
> = {
  excellent: {
    label: 'Excellent',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    barActiveClass: 'bg-emerald-400',
    hint: 'Crystal-clear low-latency audio link.'
  },
  good: {
    label: 'Good',
    badgeClass: 'bg-teal-500/20 text-teal-200 border-teal-400/40',
    barActiveClass: 'bg-teal-400',
    hint: 'Stable two-way connection.'
  },
  fair: {
    label: 'Fair',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    barActiveClass: 'bg-amber-400',
    hint: 'Moderate network latency. Stay close to Wi-Fi or move to stronger signal.'
  },
  poor: {
    label: 'Poor',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    barActiveClass: 'bg-rose-400',
    hint: 'High ping or packet loss detected. If audio breaks up, switch networks or dial +91-9084012072.'
  },
  reconnecting: {
    label: 'Reconnecting',
    badgeClass: 'bg-rose-600/25 text-rose-200 border-rose-400/50 animate-pulse',
    barActiveClass: 'bg-rose-500',
    hint: 'Network dropped briefly — holding call open while reconnecting...'
  }
};

const SignalBars: React.FC<{ bars: 0 | 1 | 2 | 3 | 4; activeClass: string }> = ({
  bars,
  activeClass
}) => {
  const heights = ['h-1.5', 'h-2.5', 'h-3.5', 'h-4'];
  return (
    <div className="inline-flex items-end gap-0.5" aria-label={`Signal strength ${bars} of 4`}>
      {heights.map((h, idx) => {
        const isActive = idx + 1 <= bars;
        return (
          <span
            key={idx}
            className={`w-1 rounded-xs transition-all duration-300 ${h} ${
              isActive ? activeClass : 'bg-slate-600/70'
            }`}
          />
        );
      })}
    </div>
  );
};

export const LiveCallOverlay: React.FC = () => {
  const {
    callStatus,
    activeCall,
    callDurationSec,
    isMuted,
    callNotice,
    callQuality,
    clearCallNotice,
    acceptIncomingCall,
    rejectIncomingCall,
    endActiveCall,
    toggleMute,
    retryMicrophone
  } = useCall();

  const [showQualityDetails, setShowQualityDetails] = useState(false);

  // Auto-dismiss idle call notice toast after 9 seconds
  useEffect(() => {
    if (callStatus !== 'idle' || !callNotice) return;
    const t = window.setTimeout(() => {
      clearCallNotice();
    }, 9000);
    return () => window.clearTimeout(t);
  }, [callStatus, callNotice, clearCallNotice]);

  // Global floating call status notice when idle so users always know why a call ended or was unavailable
  if (callStatus === 'idle' || !activeCall) {
    if (!callNotice) return null;
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[125] w-[94%] max-w-md animate-in slide-in-from-top-3 duration-200">
        <div className="rounded-2xl bg-slate-900/95 text-white border border-amber-400/50 shadow-2xl shadow-slate-950/80 p-3.5 backdrop-blur-md space-y-2.5">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0 text-amber-300">
                <Phone className="w-4 h-4" />
              </div>
              <div className="text-xs leading-snug">
                <div className="font-bold text-amber-200">Live Call Status</div>
                <p className="text-slate-200 mt-0.5">{callNotice}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearCallNotice}
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
              aria-label="Dismiss notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800">
            <a
              href="tel:+919084012072"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] transition"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Dial Owner +91-9084012072</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const isIncomingRinging = callStatus === 'ringing' && activeCall.direction === 'incoming';
  const isOutgoingCalling = callStatus === 'calling' && activeCall.direction === 'outgoing';
  const isConnecting = callStatus === 'connecting';
  const isConnected = callStatus === 'connected';

  const meta = STRENGTH_META[callQuality.strength];
  const needsTroubleshooting =
    callQuality.strength === 'poor' ||
    callQuality.strength === 'reconnecting' ||
    callQuality.strength === 'fair';

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-slate-900 via-slate-900 to-emerald-950/90 border border-emerald-500/40 shadow-2xl shadow-emerald-950/70 p-5 sm:p-6 text-center text-white space-y-5">
        {/* Top Call Status + Call Quality Indicators HUD */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-center">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                isConnected
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : isIncomingRinging
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 animate-pulse'
                  : 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {isIncomingRinging && 'Incoming Real Device Call'}
              {isOutgoingCalling && 'Ringing Device...'}
              {isConnecting && 'Connecting Audio...'}
              {isConnected && `Live Call • ${formatDuration(callDurationSec)}`}
            </span>
          </div>

          {/* CALL QUALITY INDICATORS OVERLAY PANEL */}
          <div className="rounded-2xl bg-slate-950/75 border border-slate-700/80 px-3 py-2 text-left">
            <button
              type="button"
              onClick={() => setShowQualityDetails((prev) => !prev)}
              className="w-full flex items-center justify-between gap-2 cursor-pointer"
              title="Toggle Call Quality Details"
            >
              <div className="flex items-center gap-2 min-w-0">
                {callQuality.strength === 'reconnecting' ? (
                  <WifiOff className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                ) : (
                  <SignalBars bars={callQuality.bars} activeClass={meta.barActiveClass} />
                )}
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border ${meta.badgeClass}`}
                >
                  {meta.label}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-slate-200">
                  <Activity className="w-3 h-3 text-emerald-400" />
                  {callQuality.latencyMs !== null ? `${callQuality.latencyMs} ms` : 'Measuring...'}
                </span>
                {showQualityDetails ? (
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </div>
            </button>

            {(showQualityDetails || needsTroubleshooting) && (
              <div className="mt-2 pt-2 border-t border-slate-800 space-y-2 text-[10.5px]">
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-1.5 py-1">
                    <div className="text-[9px] uppercase text-slate-400 font-semibold">Ping</div>
                    <div className="font-mono font-bold text-white">
                      {callQuality.latencyMs !== null ? `${callQuality.latencyMs}ms` : '--'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-1.5 py-1">
                    <div className="text-[9px] uppercase text-slate-400 font-semibold">Jitter</div>
                    <div className="font-mono font-bold text-white">
                      {callQuality.jitterMs !== null ? `${callQuality.jitterMs}ms` : '--'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-1.5 py-1">
                    <div className="text-[9px] uppercase text-slate-400 font-semibold">Loss</div>
                    <div className="font-mono font-bold text-white">
                      {callQuality.packetLossPct !== null ? `${callQuality.packetLossPct}%` : '0%'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>
                    Link: <strong className="text-slate-200 capitalize">{callQuality.iceState}</strong>
                  </span>
                  <span>
                    Server Ping:{' '}
                    <strong className="font-mono text-slate-200">
                      {callQuality.wsPingMs !== null ? `${callQuality.wsPingMs}ms` : '--'}
                    </strong>
                  </span>
                </div>

                <p
                  className={`leading-snug ${
                    needsTroubleshooting ? 'text-amber-200' : 'text-slate-400'
                  }`}
                >
                  {meta.hint}
                </p>

                {needsTroubleshooting && (
                  <a
                    href="tel:+919084012072"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-bold text-[10.5px] transition"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Fallback: Dial +91-9084012072</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Caller / Peer Avatar */}
        <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
          {(isIncomingRinging || isOutgoingCalling) && (
            <>
              <span className="absolute inset-0 rounded-full bg-emerald-500/30 animate-ping" />
              <span className="absolute -inset-2 rounded-full border-2 border-emerald-400/30 animate-pulse" />
            </>
          )}
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-3xl font-black shadow-lg border-2 border-emerald-300/40">
            {(activeCall.peerName || 'U').charAt(0).toUpperCase()}
          </div>
        </div>

        {/* Peer Identity */}
        <div className="space-y-1">
          <h3 className="text-xl font-black tracking-tight text-white">
            {activeCall.peerName}
          </h3>
          {activeCall.peerEmail && (
            <p className="text-xs font-mono text-emerald-200/80 break-all">
              {activeCall.peerEmail}
            </p>
          )}
          <p className="text-xs text-slate-300 pt-1">
            {isIncomingRinging
              ? 'Tap "Attend Call" below to start live two-way voice audio'
              : isOutgoingCalling
              ? 'Ringing the other device — waiting to attend...'
              : isConnecting
              ? 'Establishing live encrypted WebRTC audio...'
              : 'Live two-way voice audio active'}
          </p>
        </div>

        {/* Listen-Only Microphone Warning Banner (Keeps call alive instead of auto-closing!) */}
        {!callQuality.micAvailable && !isIncomingRinging && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-left flex items-center justify-between gap-2 text-[11px] text-amber-100">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="leading-snug">
                Listen-only mode: microphone permission is blocked.
              </span>
            </div>
            <button
              type="button"
              onClick={retryMicrophone}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0 cursor-pointer"
            >
              Enable Mic
            </button>
          </div>
        )}

        {/* Action Buttons */}
        {isIncomingRinging ? (
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={rejectIncomingCall}
              className="py-3.5 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Decline</span>
            </button>
            <button
              type="button"
              onClick={acceptIncomingCall}
              className="py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/30 transition cursor-pointer"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Attend Call</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              type="button"
              onClick={callQuality.micAvailable ? toggleMute : retryMicrophone}
              className={`p-4 rounded-full border transition cursor-pointer ${
                !callQuality.micAvailable || isMuted
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
              }`}
              title={
                !callQuality.micAvailable
                  ? 'Enable Microphone'
                  : isMuted
                  ? 'Unmute Microphone'
                  : 'Mute Microphone'
              }
            >
              {!callQuality.micAvailable || isMuted ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={endActiveCall}
              className="px-7 py-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-black text-sm flex items-center gap-2 shadow-lg shadow-rose-600/40 transition cursor-pointer"
              title="End Call"
            >
              <PhoneOff className="w-5 h-5" />
              <span>End Call</span>
            </button>

            <div
              className="p-4 rounded-full bg-slate-800/80 border border-slate-700 text-emerald-400"
              title="Live Audio Active"
            >
              {isConnected ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <Phone className="w-5 h-5 animate-pulse" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
