import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useShopping } from './ShoppingContext';

export type CallRole = 'customer' | 'owner';

export type CallStateStatus = 'idle' | 'calling' | 'ringing' | 'connecting' | 'connected';

export type ConnectionStrength = 'excellent' | 'good' | 'fair' | 'poor' | 'reconnecting';

export interface CallQualityMetrics {
  latencyMs: number | null;
  wsPingMs: number | null;
  jitterMs: number | null;
  packetLossPct: number | null;
  strength: ConnectionStrength;
  bars: 0 | 1 | 2 | 3 | 4;
  iceState: string;
  micAvailable: boolean;
}

export interface OnlineDeviceInfo {
  deviceId: string;
  role: CallRole;
  name: string;
  email: string;
  connectedAt: string;
}

export interface ActiveCallInfo {
  callId: string;
  direction: 'outgoing' | 'incoming';
  peerDeviceId?: string;
  peerName: string;
  peerEmail: string;
  peerRole: CallRole;
  startedAt?: number;
}

interface CallContextType {
  wsConnected: boolean;
  deviceId: string;
  isOwnerReceiverMode: boolean;
  setIsOwnerReceiverMode: (enabled: boolean) => void;
  onlineOwnerCount: number;
  onlineCustomers: OnlineDeviceInfo[];
  callStatus: CallStateStatus;
  activeCall: ActiveCallInfo | null;
  callDurationSec: number;
  isMuted: boolean;
  callNotice: string | null;
  callQuality: CallQualityMetrics;
  clearCallNotice: () => void;
  startCallToOwner: (callerName?: string, callerEmail?: string) => Promise<void>;
  startCallToCustomer: (targetDeviceId: string, targetName: string, targetEmail: string) => Promise<void>;
  acceptIncomingCall: () => Promise<void>;
  rejectIncomingCall: () => void;
  endActiveCall: () => void;
  toggleMute: () => void;
  retryMicrophone: () => Promise<void>;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

const OWNER_EMAIL = 'a.k.solanki746@gmail.com';
const DEVICE_ID_SESSION_KEY = 'dowith_call_tab_device_id_v2';
const OWNER_RECEIVER_STORAGE_KEY = 'dowith_owner_call_receiver_v1';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' }
];

// CRITICAL FIX: Use sessionStorage (per-tab unique ID) instead of localStorage so
// opening two tabs/windows on the same browser never collides on deviceId and kicks each other offline!
function getOrCreateTabCallDeviceId(): string {
  try {
    const saved = sessionStorage.getItem(DEVICE_ID_SESSION_KEY);
    if (saved && saved.length > 6) return saved;
    const created = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    sessionStorage.setItem(DEVICE_ID_SESSION_KEY, created);
    return created;
  } catch {
    return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
  }
}

function computeConnectionStrength(
  wsConnected: boolean,
  latencyMs: number | null,
  packetLossPct: number | null,
  iceState: string
): { strength: ConnectionStrength; bars: 0 | 1 | 2 | 3 | 4 } {
  if (!wsConnected || iceState === 'disconnected' || iceState === 'failed') {
    return { strength: 'reconnecting', bars: 0 };
  }
  const loss = packetLossPct ?? 0;
  if (latencyMs === null) {
    return { strength: 'good', bars: 3 };
  }
  if (latencyMs <= 95 && loss < 1.5) {
    return { strength: 'excellent', bars: 4 };
  }
  if (latencyMs <= 190 && loss < 4) {
    return { strength: 'good', bars: 3 };
  }
  if (latencyMs <= 360 && loss < 9) {
    return { strength: 'fair', bars: 2 };
  }
  return { strength: 'poor', bars: 1 };
}

export const CallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentCustomerUser, isAdminAuthenticated } = useShopping();

  const [deviceId] = useState<string>(() => getOrCreateTabCallDeviceId());
  const [wsConnected, setWsConnected] = useState(false);
  const [ownerReceiverOverride, setOwnerReceiverOverride] = useState<'true' | 'false' | null>(() => {
    try {
      const saved = localStorage.getItem(OWNER_RECEIVER_STORAGE_KEY);
      if (saved === 'true' || saved === 'false') return saved;
      return null;
    } catch {
      return null;
    }
  });

  const isOwnerEmailSignedIn =
    (currentCustomerUser?.email || '').trim().toLowerCase() === OWNER_EMAIL;

  // Owner receiver is ON if explicitly enabled, OR if admin/owner email is signed in and not explicitly turned OFF
  const isOwnerReceiverMode =
    ownerReceiverOverride === 'true' ||
    (ownerReceiverOverride !== 'false' && (isAdminAuthenticated || isOwnerEmailSignedIn));

  const effectiveRole: CallRole = isOwnerReceiverMode ? 'owner' : 'customer';

  const [onlineOwnerCount, setOnlineOwnerCount] = useState(0);
  const [onlineCustomers, setOnlineCustomers] = useState<OnlineDeviceInfo[]>([]);
  const [callStatus, setCallStatus] = useState<CallStateStatus>('idle');
  const [activeCall, setActiveCall] = useState<ActiveCallInfo | null>(null);
  const [callDurationSec, setCallDurationSec] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [callNotice, setCallNotice] = useState<string | null>(null);
  const [micAvailable, setMicAvailable] = useState(true);

  // Live Call Quality Metrics state
  const [wsPingMs, setWsPingMs] = useState<number | null>(null);
  const [webrtcRttMs, setWebrtcRttMs] = useState<number | null>(null);
  const [jitterMs, setJitterMs] = useState<number | null>(null);
  const [packetLossPct, setPacketLossPct] = useState<number | null>(null);
  const [iceState, setIceState] = useState<string>('idle');

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const activeCallRef = useRef<ActiveCallInfo | null>(null);
  const callStatusRef = useRef<CallStateStatus>('idle');
  const ringIntervalRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const handleWsMessageRef = useRef<(raw: string) => void>(() => {});
  const registerPayloadRef = useRef<Record<string, unknown>>({});
  const lastPacketStatsRef = useRef<{ received: number; lost: number } | null>(null);

  // Synchronous state + ref updaters to eliminate race conditions between state updates and immediate WS events
  const setActiveCallSync = useCallback(
    (next: ActiveCallInfo | null | ((prev: ActiveCallInfo | null) => ActiveCallInfo | null)) => {
      if (typeof next === 'function') {
        const updated = next(activeCallRef.current);
        activeCallRef.current = updated;
        setActiveCall(updated);
      } else {
        activeCallRef.current = next;
        setActiveCall(next);
      }
    },
    []
  );

  const setCallStatusSync = useCallback((next: CallStateStatus) => {
    callStatusRef.current = next;
    setCallStatus(next);
  }, []);

  // Keep latest registration payload in ref for immediate use on ws.onopen
  useEffect(() => {
    registerPayloadRef.current = {
      type: 'register',
      deviceId,
      role: effectiveRole,
      name:
        effectiveRole === 'owner'
          ? 'Store Owner'
          : currentCustomerUser?.name || 'Customer Device',
      email:
        effectiveRole === 'owner'
          ? OWNER_EMAIL
          : currentCustomerUser?.email || ''
    };
  }, [deviceId, effectiveRole, currentCustomerUser?.name, currentCustomerUser?.email]);

  const setIsOwnerReceiverMode = useCallback((enabled: boolean) => {
    const val = enabled ? 'true' : 'false';
    setOwnerReceiverOverride(val);
    try {
      localStorage.setItem(OWNER_RECEIVER_STORAGE_KEY, val);
    } catch {}
  }, []);

  const clearCallNotice = useCallback(() => setCallNotice(null), []);

  // Synthesized ringtone using Web Audio API
  const stopRingtone = useCallback(() => {
    if (ringIntervalRef.current) {
      window.clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
  }, []);

  const startRingtone = useCallback(
    (incoming: boolean) => {
      stopRingtone();
      const playPulse = () => {
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (!AudioCtx) return;
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          const ctx = audioCtxRef.current;
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          const now = ctx.currentTime;
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'sine';
          osc2.type = 'sine';
          osc1.frequency.setValueAtTime(incoming ? 440 : 400, now);
          osc2.frequency.setValueAtTime(incoming ? 480 : 450, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(incoming ? 0.14 : 0.06, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + (incoming ? 0.65 : 0.45));

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + (incoming ? 0.7 : 0.5));
          osc2.stop(now + (incoming ? 0.7 : 0.5));
        } catch {
          // Ignore autoplay restrictions before user gesture
        }
      };

      playPulse();
      ringIntervalRef.current = window.setInterval(playPulse, incoming ? 1600 : 2400);
    },
    [stopRingtone]
  );

  // Clean up WebRTC media & connection
  const cleanupMediaAndPeer = useCallback(() => {
    stopRingtone();
    pendingIceRef.current = [];
    lastPacketStatsRef.current = null;
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.oniceconnectionstatechange = null;
        pcRef.current.close();
      } catch {}
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      localStreamRef.current = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
    setIsMuted(false);
    setCallDurationSec(0);
    setWebrtcRttMs(null);
    setJitterMs(null);
    setPacketLossPct(null);
    setIceState('idle');
    setMicAvailable(true);
  }, [stopRingtone]);

  // Live duration timer while connected
  useEffect(() => {
    if (callStatus !== 'connected') {
      setCallDurationSec(0);
      return;
    }
    const startMs = activeCall?.startedAt || Date.now();
    const timer = window.setInterval(() => {
      setCallDurationSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callStatus, activeCall?.startedAt]);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  // Periodic WS ping/pong to measure real latency AND keep connection alive across proxies
  useEffect(() => {
    if (!wsConnected) return;
    const sendPing = () => {
      sendWs({ type: 'ping', sentAt: Date.now() });
    };
    sendPing();
    const intervalMs = callStatus !== 'idle' ? 2500 : 15000;
    const timer = window.setInterval(sendPing, intervalMs);
    return () => window.clearInterval(timer);
  }, [wsConnected, callStatus, sendWs]);

  // Poll real WebRTC RTCPeerConnection.getStats() every 2s during active call for latency/jitter/packet loss
  useEffect(() => {
    if (callStatus !== 'connecting' && callStatus !== 'connected') return;

    const sampleStats = async () => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        const stats = await pc.getStats();
        let measuredRttMs: number | null = null;
        let measuredJitterMs: number | null = null;
        let measuredLossPct: number | null = null;

        stats.forEach((report: any) => {
          if (
            report.type === 'candidate-pair' &&
            (report.state === 'succeeded' || report.nominated) &&
            typeof report.currentRoundTripTime === 'number'
          ) {
            measuredRttMs = Math.max(1, Math.round(report.currentRoundTripTime * 1000));
          }

          if (report.type === 'inbound-rtp' && report.kind === 'audio') {
            if (typeof report.jitter === 'number') {
              measuredJitterMs = Math.round(report.jitter * 1000);
            }
            const received = Number(report.packetsReceived || 0);
            const lost = Math.max(0, Number(report.packetsLost || 0));
            const prev = lastPacketStatsRef.current;
            if (prev) {
              const dRecv = Math.max(0, received - prev.received);
              const dLost = Math.max(0, lost - prev.lost);
              const dTotal = dRecv + dLost;
              if (dTotal > 0) {
                measuredLossPct = Number(((dLost / dTotal) * 100).toFixed(1));
              } else {
                measuredLossPct = 0;
              }
            }
            lastPacketStatsRef.current = { received, lost };
          }
        });

        if (measuredRttMs !== null) setWebrtcRttMs(measuredRttMs);
        if (measuredJitterMs !== null) setJitterMs(measuredJitterMs);
        if (measuredLossPct !== null) setPacketLossPct(measuredLossPct);
      } catch {
        // Ignore transient getStats error
      }
    };

    sampleStats();
    const timer = window.setInterval(sampleStats, 2000);
    return () => window.clearInterval(timer);
  }, [callStatus]);

  // Graceful microphone acquisition — never crashes or auto-closes a call if mic permission is denied!
  const acquireMicrophone = useCallback(async (): Promise<MediaStream | null> => {
    if (localStreamRef.current) {
      setMicAvailable(true);
      return localStreamRef.current;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicAvailable(false);
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });
      localStreamRef.current = stream;
      setMicAvailable(true);
      return stream;
    } catch {
      setMicAvailable(false);
      return null;
    }
  }, []);

  const markConnected = useCallback(() => {
    stopRingtone();
    if (callStatusRef.current !== 'connected') {
      setCallStatusSync('connected');
      setActiveCallSync((prev) => (prev ? { ...prev, startedAt: prev.startedAt || Date.now() } : prev));
    }
  }, [setActiveCallSync, setCallStatusSync, stopRingtone]);

  const createPeerConnection = useCallback(
    (callId: string, targetDeviceId: string, stream: MediaStream | null) => {
      if (pcRef.current) {
        try {
          pcRef.current.onicecandidate = null;
          pcRef.current.ontrack = null;
          pcRef.current.onconnectionstatechange = null;
          pcRef.current.oniceconnectionstatechange = null;
          pcRef.current.close();
        } catch {}
      }
      const pc = new RTCPeerConnection({
        iceServers: ICE_SERVERS,
        iceCandidatePoolSize: 4
      });
      pcRef.current = pc;
      setIceState('checking');

      if (stream && stream.getAudioTracks().length > 0) {
        stream.getAudioTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      } else {
        // CRITICAL FIX: Allow listen-only audio transceiver so the call stays OPEN even if mic permission failed!
        try {
          pc.addTransceiver('audio', { direction: 'recvonly' });
        } catch {}
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendWs({
            type: 'call:ice_candidate',
            callId,
            targetDeviceId,
            candidate: event.candidate.toJSON()
          });
        }
      };

      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        if (remoteAudioRef.current && remoteStream) {
          remoteAudioRef.current.srcObject = remoteStream;
          remoteAudioRef.current.play().catch(() => {});
        }
        markConnected();
      };

      pc.oniceconnectionstatechange = () => {
        const state = pc.iceConnectionState;
        setIceState(state);
        if (state === 'connected' || state === 'completed') {
          markConnected();
        }
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        setIceState(state);
        if (state === 'connected') {
          markConnected();
        }
      };

      return pc;
    },
    [markConnected, sendWs]
  );

  // Allow user to retry/enable microphone mid-call if they initially blocked it
  const retryMicrophone = useCallback(async () => {
    const stream = await acquireMicrophone();
    if (!stream) {
      setCallNotice('Microphone permission is blocked in browser settings. Allow microphone access to speak.');
      return;
    }
    const pc = pcRef.current;
    const current = activeCallRef.current;
    if (pc && current && current.peerDeviceId) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'audio' || s.track === null);
        if (sender) {
          await sender.replaceTrack(audioTrack).catch(() => {});
        } else {
          pc.addTrack(audioTrack, stream);
        }
        // Trigger clean renegotiation so the peer hears the newly enabled mic
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          sendWs({
            type: 'call:webrtc_offer',
            callId: current.callId,
            targetDeviceId: current.peerDeviceId,
            sdp: offer
          });
        } catch {}
      }
    }
  }, [acquireMicrophone, sendWs]);

  // Handle incoming signaling messages from server
  const handleWsMessage = useCallback(
    async (raw: string) => {
      let msg: any;
      try {
        msg = JSON.parse(raw);
      } catch {
        return;
      }

      switch (msg.type) {
        case 'pong': {
          if (typeof msg.sentAt === 'number') {
            const rtt = Math.max(1, Date.now() - msg.sentAt);
            setWsPingMs(rtt);
          }
          break;
        }

        case 'presence:update': {
          setOnlineOwnerCount(Number(msg.onlineOwnerCount || 0));
          setOnlineCustomers(Array.isArray(msg.onlineCustomers) ? msg.onlineCustomers : []);
          break;
        }

        case 'call:incoming': {
          // If already ringing for the exact same callId (e.g. after reconnect), ignore duplicate
          if (activeCallRef.current?.callId === msg.callId) {
            return;
          }
          if (callStatusRef.current !== 'idle') {
            sendWs({
              type: 'call:reject',
              callId: msg.callId,
              reason: 'Device is busy on another call'
            });
            return;
          }
          const incomingInfo: ActiveCallInfo = {
            callId: msg.callId,
            direction: 'incoming',
            peerDeviceId: msg.callerDeviceId,
            peerName: msg.callerName || 'Customer',
            peerEmail: msg.callerEmail || '',
            peerRole: msg.callerRole === 'owner' ? 'owner' : 'customer'
          };
          setActiveCallSync(incomingInfo);
          setCallStatusSync('ringing');
          setCallNotice(null);
          startRingtone(true);
          break;
        }

        case 'call:ringing_started': {
          if (msg.callId) {
            setActiveCallSync((prev) => (prev ? { ...prev, callId: msg.callId } : prev));
          }
          break;
        }

        case 'call:unavailable': {
          cleanupMediaAndPeer();
          setActiveCallSync(null);
          setCallStatusSync('idle');
          setCallNotice(
            msg.reason ||
              'No Owner device is currently open in the app. Tap "Dial +91-9084012072" to call the Owner directly.'
          );
          break;
        }

        case 'call:accepted': {
          // Caller receives confirmation that target attended the call -> create WebRTC Offer
          stopRingtone();
          const current = activeCallRef.current;
          if (!current || current.callId !== msg.callId) return;

          const peerDevId = msg.calleeDeviceId;
          setActiveCallSync((prev) =>
            prev
              ? {
                  ...prev,
                  peerDeviceId: peerDevId,
                  peerName: msg.calleeName || prev.peerName
                }
              : prev
          );
          setCallStatusSync('connecting');

          // Try mic, but NEVER kill the call if mic fails — continue with listen-only audio!
          const stream = await acquireMicrophone();
          const pc = createPeerConnection(msg.callId, peerDevId, stream);
          try {
            const offer = await pc.createOffer({ offerToReceiveAudio: true });
            await pc.setLocalDescription(offer);
            sendWs({
              type: 'call:webrtc_offer',
              callId: msg.callId,
              targetDeviceId: peerDevId,
              sdp: offer
            });
          } catch {
            setCallNotice('Could not negotiate audio stream. Please try again or dial +91-9084012072.');
            cleanupMediaAndPeer();
            setActiveCallSync(null);
            setCallStatusSync('idle');
          }
          break;
        }

        case 'call:webrtc_offer': {
          const current = activeCallRef.current;
          if (!current || current.callId !== msg.callId) return;

          setCallStatusSync('connecting');

          // Reuse existing peer connection on renegotiation, or create a fresh one
          let pc = pcRef.current;
          if (!pc) {
            const stream = await acquireMicrophone();
            pc = createPeerConnection(msg.callId, msg.fromDeviceId, stream);
          }

          try {
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            for (const cand of pendingIceRef.current) {
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
            pendingIceRef.current = [];

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendWs({
              type: 'call:webrtc_answer',
              callId: msg.callId,
              targetDeviceId: msg.fromDeviceId,
              sdp: answer
            });
            // Mark connected cleanly once SDP answer is sent so Owner screen stays open & live!
            markConnected();
          } catch {
            setCallNotice('Voice handshake failed. Please try calling again.');
            cleanupMediaAndPeer();
            setActiveCallSync(null);
            setCallStatusSync('idle');
          }
          break;
        }

        case 'call:webrtc_answer': {
          const pc = pcRef.current;
          if (!pc) return;
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            for (const cand of pendingIceRef.current) {
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
            pendingIceRef.current = [];
            markConnected();
          } catch {
            setCallNotice('Voice connection could not complete.');
          }
          break;
        }

        case 'call:ice_candidate': {
          if (!msg.candidate) return;
          const pc = pcRef.current;
          if (pc && pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
          } else {
            pendingIceRef.current.push(msg.candidate);
          }
          break;
        }

        case 'call:answered_elsewhere': {
          if (activeCallRef.current?.callId === msg.callId) {
            cleanupMediaAndPeer();
            setActiveCallSync(null);
            setCallStatusSync('idle');
            setCallNotice('Call was answered on another Owner device.');
          }
          break;
        }

        case 'call:rejected': {
          if (activeCallRef.current?.callId === msg.callId) {
            cleanupMediaAndPeer();
            setActiveCallSync(null);
            setCallStatusSync('idle');
            setCallNotice(msg.reason || 'Call was declined.');
          }
          break;
        }

        case 'call:ended': {
          if (!msg.callId || activeCallRef.current?.callId === msg.callId) {
            cleanupMediaAndPeer();
            setActiveCallSync(null);
            setCallStatusSync('idle');
            setCallNotice(msg.reason || 'Call ended.');
          }
          break;
        }

        default:
          break;
      }
    },
    [
      acquireMicrophone,
      cleanupMediaAndPeer,
      createPeerConnection,
      markConnected,
      sendWs,
      setActiveCallSync,
      setCallStatusSync,
      startRingtone,
      stopRingtone
    ]
  );

  // Always point ref at the latest handleWsMessage so ws.onmessage never uses a stale closure
  useEffect(() => {
    handleWsMessageRef.current = handleWsMessage;
  }, [handleWsMessage]);

  // Connect & auto-reconnect WebSocket to /ws/calls
  useEffect(() => {
    let closedByUnmount = false;

    const connect = () => {
      if (closedByUnmount) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/calls`;
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setWsConnected(true);
          ws.send(JSON.stringify(registerPayloadRef.current));
          ws.send(JSON.stringify({ type: 'ping', sentAt: Date.now() }));
        };

        ws.onmessage = (event) => {
          handleWsMessageRef.current(String(event.data || ''));
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (wsRef.current === ws) {
            wsRef.current = null;
          }
          if (!closedByUnmount) {
            reconnectTimerRef.current = window.setTimeout(connect, 1500);
          }
        };

        ws.onerror = () => {
          // Will trigger onclose -> auto reconnect
        };
      } catch {
        if (!closedByUnmount) {
          reconnectTimerRef.current = window.setTimeout(connect, 2000);
        }
      }
    };

    connect();

    return () => {
      closedByUnmount = true;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {}
        wsRef.current = null;
      }
      cleanupMediaAndPeer();
    };
  }, [deviceId, cleanupMediaAndPeer]);

  // Re-register whenever role or user profile updates
  useEffect(() => {
    if (!wsConnected) return;
    sendWs(registerPayloadRef.current);
  }, [deviceId, effectiveRole, currentCustomerUser?.name, currentCustomerUser?.email, wsConnected, sendWs]);

  const startCallToOwner = useCallback(
    async (callerName?: string, callerEmail?: string) => {
      setCallNotice(null);
      if (callStatusRef.current !== 'idle') return;

      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        setCallNotice('Call server is reconnecting. Please wait 2 seconds or tap Dial +91-9084012072.');
        return;
      }

      // Request microphone gracefully — even if unavailable, still allow placing the call in listen-only mode
      await acquireMicrophone();

      const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setActiveCallSync({
        callId,
        direction: 'outgoing',
        peerName: 'Store Owner',
        peerEmail: OWNER_EMAIL,
        peerRole: 'owner'
      });
      setCallStatusSync('calling');
      startRingtone(false);

      sendWs({
        type: 'call:initiate',
        callId,
        targetRole: 'owner',
        callerName: callerName?.trim() || currentCustomerUser?.name || 'Customer',
        callerEmail: callerEmail?.trim() || currentCustomerUser?.email || ''
      });
    },
    [
      acquireMicrophone,
      currentCustomerUser?.email,
      currentCustomerUser?.name,
      sendWs,
      setActiveCallSync,
      setCallStatusSync,
      startRingtone
    ]
  );

  const startCallToCustomer = useCallback(
    async (targetDeviceId: string, targetName: string, targetEmail: string) => {
      setCallNotice(null);
      if (callStatusRef.current !== 'idle') return;
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        setCallNotice('Call server is reconnecting. Please try again in a moment.');
        return;
      }

      await acquireMicrophone();

      const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setActiveCallSync({
        callId,
        direction: 'outgoing',
        peerDeviceId: targetDeviceId,
        peerName: targetName || 'Customer Device',
        peerEmail: targetEmail || '',
        peerRole: 'customer'
      });
      setCallStatusSync('calling');
      startRingtone(false);

      sendWs({
        type: 'call:initiate',
        callId,
        targetRole: 'customer',
        targetDeviceId,
        callerName: 'Store Owner',
        callerEmail: OWNER_EMAIL
      });
    },
    [acquireMicrophone, sendWs, setActiveCallSync, setCallStatusSync, startRingtone]
  );

  const acceptIncomingCall = useCallback(async () => {
    const current = activeCallRef.current;
    if (!current || callStatusRef.current !== 'ringing') return;

    stopRingtone();
    // Move to 'connecting' immediately so tapping Attend Call gives instant feedback and never auto-closes!
    setCallStatusSync('connecting');

    // Acquire mic gracefully — if blocked/missing on owner device, STILL attend the call in listen-only mode
    await acquireMicrophone();

    sendWs({
      type: 'call:accept',
      callId: current.callId,
      calleeName: effectiveRole === 'owner' ? 'Store Owner' : currentCustomerUser?.name || 'Customer'
    });
  }, [acquireMicrophone, currentCustomerUser?.name, effectiveRole, sendWs, setCallStatusSync, stopRingtone]);

  const rejectIncomingCall = useCallback(() => {
    const current = activeCallRef.current;
    if (current) {
      sendWs({ type: 'call:reject', callId: current.callId, reason: 'Call declined' });
    }
    cleanupMediaAndPeer();
    setActiveCallSync(null);
    setCallStatusSync('idle');
  }, [cleanupMediaAndPeer, sendWs, setActiveCallSync, setCallStatusSync]);

  const endActiveCall = useCallback(() => {
    const current = activeCallRef.current;
    if (current) {
      sendWs({ type: 'call:hangup', callId: current.callId });
    }
    cleanupMediaAndPeer();
    setActiveCallSync(null);
    setCallStatusSync('idle');
  }, [cleanupMediaAndPeer, sendWs, setActiveCallSync, setCallStatusSync]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const nextMuted = !isMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsMuted(nextMuted);
  }, [isMuted]);

  const effectiveLatencyMs = webrtcRttMs ?? wsPingMs;
  const { strength, bars } = computeConnectionStrength(
    wsConnected,
    effectiveLatencyMs,
    packetLossPct,
    iceState
  );

  const callQuality: CallQualityMetrics = {
    latencyMs: effectiveLatencyMs,
    wsPingMs,
    jitterMs,
    packetLossPct,
    strength,
    bars,
    iceState,
    micAvailable
  };

  return (
    <CallContext.Provider
      value={{
        wsConnected,
        deviceId,
        isOwnerReceiverMode,
        setIsOwnerReceiverMode,
        onlineOwnerCount,
        onlineCustomers,
        callStatus,
        activeCall,
        callDurationSec,
        isMuted,
        callNotice,
        callQuality,
        clearCallNotice,
        startCallToOwner,
        startCallToCustomer,
        acceptIncomingCall,
        rejectIncomingCall,
        endActiveCall,
        toggleMute,
        retryMicrophone
      }}
    >
      {children}
      {/* Hidden audio element that plays the remote peer's real WebRTC voice stream */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
    </CallContext.Provider>
  );
};

export const useCall = () => {
  const ctx = useContext(CallContext);
  if (!ctx) {
    throw new Error('useCall must be used inside a CallProvider');
  }
  return ctx;
};
