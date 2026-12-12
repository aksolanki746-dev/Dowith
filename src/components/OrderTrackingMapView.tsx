import React, { useEffect, useState, useRef, useMemo, useCallback, Component, ErrorInfo, ReactNode } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary
} from '@vis.gl/react-google-maps';
import {
  Truck,
  Store,
  MapPin,
  Navigation,
  CheckCircle2,
  Play,
  Pause,
  RotateCcw,
  Compass,
  Radio,
  X,
  ArrowRight,
  Clock
} from 'lucide-react';

export interface TrackingCheckpointItem {
  id: string;
  location: string;
  status: string;
  note?: string;
  timestamp: string;
  updatedBy?: string;
}

export interface TrackingChatItem {
  id: string;
  senderRole: 'seller' | 'customer';
  senderName: string;
  message: string;
  location?: string;
  statusUpdate?: string;
  timestamp: string;
}

export interface OrderTrackingMapProps {
  orderNumber: string;
  trackingNumber: string;
  activeStep: 0 | 1 | 2 | 3 | 4 | 5;
  customerName?: string;
  customerAddress?: string;
  customerCity?: string;
  currentLocationLabel?: string;
  sellerLocationLabel?: string;
  carrierName?: string;
  locationHistory?: TrackingCheckpointItem[];
  trackingChatMessages?: TrackingChatItem[];
  onClose?: () => void;
}

interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface ResolvedCheckpoint {
  id: string;
  name: string;
  coords: LatLngPoint;
  status: string;
  note?: string;
  timestamp?: string;
  isCurrentLive: boolean;
}

/**
 * Comprehensive dictionary of Indian & Global logistics cities/hubs
 * so seller-informed locations (like "Jabalpur", "Bhopal", "Indore", "Mathura", "Gurgaon", etc.)
 * resolve instantaneously on the Google Map, with dynamic Google Places fallback for any other place.
 */
const KNOWN_PLACE_COORDINATES: Record<string, { coords: LatLngPoint; label: string }> = {
  jabalpur: { coords: { lat: 23.1815, lng: 79.9864 }, label: 'Jabalpur, Madhya Pradesh' },
  bhopal: { coords: { lat: 23.2599, lng: 77.4126 }, label: 'Bhopal, Madhya Pradesh' },
  indore: { coords: { lat: 22.7196, lng: 75.8577 }, label: 'Indore, Madhya Pradesh' },
  gwalior: { coords: { lat: 26.2183, lng: 78.1828 }, label: 'Gwalior, Madhya Pradesh' },
  ujjain: { coords: { lat: 23.1765, lng: 75.7885 }, label: 'Ujjain, Madhya Pradesh' },
  sagar: { coords: { lat: 23.8388, lng: 78.7378 }, label: 'Sagar, Madhya Pradesh' },
  rewa: { coords: { lat: 24.5362, lng: 81.3037 }, label: 'Rewa, Madhya Pradesh' },
  satna: { coords: { lat: 24.6005, lng: 80.8322 }, label: 'Satna, Madhya Pradesh' },
  katni: { coords: { lat: 23.8343, lng: 80.3894 }, label: 'Katni, Madhya Pradesh' },
  chhindwara: { coords: { lat: 22.0574, lng: 78.9382 }, label: 'Chhindwara, Madhya Pradesh' },
  itarsi: { coords: { lat: 22.6148, lng: 77.7625 }, label: 'Itarsi, Madhya Pradesh' },
  pipariya: { coords: { lat: 22.7629, lng: 78.3522 }, label: 'Pipariya, Madhya Pradesh' },
  narsinghpur: { coords: { lat: 22.9463, lng: 79.1932 }, label: 'Narsinghpur, Madhya Pradesh' },
  mandla: { coords: { lat: 22.5979, lng: 80.3714 }, label: 'Mandla, Madhya Pradesh' },
  seoni: { coords: { lat: 22.0869, lng: 79.5435 }, label: 'Seoni, Madhya Pradesh' },
  balaghat: { coords: { lat: 21.8129, lng: 80.1838 }, label: 'Balaghat, Madhya Pradesh' },
  shahdol: { coords: { lat: 23.3002, lng: 81.3563 }, label: 'Shahdol, Madhya Pradesh' },
  singrauli: { coords: { lat: 24.1997, lng: 82.6645 }, label: 'Singrauli, Madhya Pradesh' },
  ratlam: { coords: { lat: 23.3315, lng: 75.0367 }, label: 'Ratlam, Madhya Pradesh' },
  dewas: { coords: { lat: 22.9676, lng: 76.0534 }, label: 'Dewas, Madhya Pradesh' },
  khandwa: { coords: { lat: 21.8314, lng: 76.3498 }, label: 'Khandwa, Madhya Pradesh' },
  burhanpur: { coords: { lat: 21.3104, lng: 76.2294 }, label: 'Burhanpur, Madhya Pradesh' },
  vidisha: { coords: { lat: 23.5251, lng: 77.8081 }, label: 'Vidisha, Madhya Pradesh' },
  narmadapuram: { coords: { lat: 22.7483, lng: 77.7366 }, label: 'Narmadapuram, Madhya Pradesh' },
  hoshangabad: { coords: { lat: 22.7483, lng: 77.7366 }, label: 'Hoshangabad, Madhya Pradesh' },
  betul: { coords: { lat: 21.9012, lng: 77.8961 }, label: 'Betul, Madhya Pradesh' },
  damoh: { coords: { lat: 23.8323, lng: 79.4387 }, label: 'Damoh, Madhya Pradesh' },
  chhatarpur: { coords: { lat: 24.9164, lng: 79.5861 }, label: 'Chhatarpur, Madhya Pradesh' },
  morena: { coords: { lat: 26.4947, lng: 77.994 }, label: 'Morena, Madhya Pradesh' },
  bhind: { coords: { lat: 26.5646, lng: 78.7871 }, label: 'Bhind, Madhya Pradesh' },
  shivpuri: { coords: { lat: 25.4322, lng: 77.6644 }, label: 'Shivpuri, Madhya Pradesh' },
  guna: { coords: { lat: 24.647, lng: 77.3122 }, label: 'Guna, Madhya Pradesh' },
  mathura: { coords: { lat: 27.4924, lng: 77.6737 }, label: 'Mathura, Uttar Pradesh' },
  vrindavan: { coords: { lat: 27.565, lng: 77.6593 }, label: 'Vrindavan, Uttar Pradesh' },
  govardhan: { coords: { lat: 27.4959, lng: 77.4653 }, label: 'Govardhan, Uttar Pradesh' },
  'kosi kalan': { coords: { lat: 27.7944, lng: 77.4397 }, label: 'Kosi Kalan, Uttar Pradesh' },
  chhata: { coords: { lat: 27.7219, lng: 77.5067 }, label: 'Chhata, Uttar Pradesh' },
  palwal: { coords: { lat: 28.1487, lng: 77.332 }, label: 'Palwal, Haryana' },
  hodal: { coords: { lat: 27.8937, lng: 77.3693 }, label: 'Hodal, Haryana' },
  ballabhgarh: { coords: { lat: 28.3383, lng: 77.3211 }, label: 'Ballabhgarh, Haryana' },
  prithla: { coords: { lat: 28.221, lng: 77.319 }, label: 'Prithla, Haryana' },
  sohna: { coords: { lat: 28.2487, lng: 77.0635 }, label: 'Sohna, Haryana' },
  nuh: { coords: { lat: 28.1024, lng: 76.993 }, label: 'Nuh (Mewat), Haryana' },
  mewat: { coords: { lat: 28.1024, lng: 76.993 }, label: 'Mewat, Haryana' },
  manesar: { coords: { lat: 28.3515, lng: 76.9428 }, label: 'Manesar, Haryana' },
  rewari: { coords: { lat: 28.192, lng: 76.6191 }, label: 'Rewari, Haryana' },
  dharuhera: { coords: { lat: 28.206, lng: 76.7955 }, label: 'Dharuhera, Haryana' },
  bhiwadi: { coords: { lat: 28.2088, lng: 76.8446 }, label: 'Bhiwadi, Rajasthan' },
  sonipat: { coords: { lat: 28.9931, lng: 77.0151 }, label: 'Sonipat, Haryana' },
  panipat: { coords: { lat: 29.3909, lng: 76.9635 }, label: 'Panipat, Haryana' },
  karnal: { coords: { lat: 29.6857, lng: 76.9905 }, label: 'Karnal, Haryana' },
  kurukshetra: { coords: { lat: 29.9695, lng: 76.8783 }, label: 'Kurukshetra, Haryana' },
  ambala: { coords: { lat: 30.3782, lng: 76.7767 }, label: 'Ambala, Haryana' },
  yamunanagar: { coords: { lat: 30.129, lng: 77.2674 }, label: 'Yamunanagar, Haryana' },
  rohtak: { coords: { lat: 28.8955, lng: 76.6066 }, label: 'Rohtak, Haryana' },
  jhajjar: { coords: { lat: 28.6063, lng: 76.6565 }, label: 'Jhajjar, Haryana' },
  bahadurgarh: { coords: { lat: 28.6924, lng: 76.9239 }, label: 'Bahadurgarh, Haryana' },
  hisar: { coords: { lat: 29.1492, lng: 75.7217 }, label: 'Hisar, Haryana' },
  bhiwani: { coords: { lat: 28.7975, lng: 76.1322 }, label: 'Bhiwani, Haryana' },
  sirsa: { coords: { lat: 29.5321, lng: 75.0318 }, label: 'Sirsa, Haryana' },
  jind: { coords: { lat: 29.3164, lng: 76.3143 }, label: 'Jind, Haryana' },
  kaithal: { coords: { lat: 29.8015, lng: 76.3998 }, label: 'Kaithal, Haryana' },
  narnaul: { coords: { lat: 28.0444, lng: 76.1083 }, label: 'Narnaul, Haryana' },
  panchkula: { coords: { lat: 30.6942, lng: 76.8606 }, label: 'Panchkula, Haryana' },
  agra: { coords: { lat: 27.1767, lng: 78.0081 }, label: 'Agra, Uttar Pradesh' },
  hathras: { coords: { lat: 27.595, lng: 78.0524 }, label: 'Hathras, Uttar Pradesh' },
  firozabad: { coords: { lat: 27.1591, lng: 78.3957 }, label: 'Firozabad, Uttar Pradesh' },
  etawah: { coords: { lat: 26.7856, lng: 79.0158 }, label: 'Etawah, Uttar Pradesh' },
  mainpuri: { coords: { lat: 27.2356, lng: 79.0252 }, label: 'Mainpuri, Uttar Pradesh' },
  etah: { coords: { lat: 27.5586, lng: 78.6626 }, label: 'Etah, Uttar Pradesh' },
  kasganj: { coords: { lat: 27.808, lng: 78.6458 }, label: 'Kasganj, Uttar Pradesh' },
  bulandshahr: { coords: { lat: 28.407, lng: 77.8498 }, label: 'Bulandshahr, Uttar Pradesh' },
  khurja: { coords: { lat: 28.2547, lng: 77.854 }, label: 'Khurja, Uttar Pradesh' },
  hapur: { coords: { lat: 28.7306, lng: 77.7759 }, label: 'Hapur, Uttar Pradesh' },
  moradabad: { coords: { lat: 28.8386, lng: 78.7733 }, label: 'Moradabad, Uttar Pradesh' },
  rampur: { coords: { lat: 28.7983, lng: 79.022 }, label: 'Rampur, Uttar Pradesh' },
  saharanpur: { coords: { lat: 29.968, lng: 77.5552 }, label: 'Saharanpur, Uttar Pradesh' },
  muzaffarnagar: { coords: { lat: 29.4727, lng: 77.7085 }, label: 'Muzaffarnagar, Uttar Pradesh' },
  'greater noida': { coords: { lat: 28.4744, lng: 77.504 }, label: 'Greater Noida, Uttar Pradesh' },
  jewar: { coords: { lat: 28.1268, lng: 77.5618 }, label: 'Jewar, Uttar Pradesh' },
  bharatpur: { coords: { lat: 27.2152, lng: 77.503 }, label: 'Bharatpur, Rajasthan' },
  alwar: { coords: { lat: 27.553, lng: 76.6346 }, label: 'Alwar, Rajasthan' },
  dausa: { coords: { lat: 26.8932, lng: 76.3375 }, label: 'Dausa, Rajasthan' },
  bikaner: { coords: { lat: 28.0229, lng: 73.3119 }, label: 'Bikaner, Rajasthan' },
  sikar: { coords: { lat: 27.6094, lng: 75.1399 }, label: 'Sikar, Rajasthan' },
  bhilwara: { coords: { lat: 25.3407, lng: 74.6313 }, label: 'Bhilwara, Rajasthan' },
  delhi: { coords: { lat: 28.6139, lng: 77.209 }, label: 'New Delhi, NCR' },
  'new delhi': { coords: { lat: 28.6139, lng: 77.209 }, label: 'New Delhi, NCR' },
  noida: { coords: { lat: 28.5355, lng: 77.391 }, label: 'Noida, Uttar Pradesh' },
  gurgaon: { coords: { lat: 28.4595, lng: 77.0266 }, label: 'Gurgaon (Gurugram), Haryana' },
  gurugram: { coords: { lat: 28.4595, lng: 77.0266 }, label: 'Gurugram, Haryana' },
  faridabad: { coords: { lat: 28.4089, lng: 77.3178 }, label: 'Faridabad, Haryana' },
  ghaziabad: { coords: { lat: 28.6692, lng: 77.4538 }, label: 'Ghaziabad, Uttar Pradesh' },
  lucknow: { coords: { lat: 26.8467, lng: 80.9462 }, label: 'Lucknow, Uttar Pradesh' },
  kanpur: { coords: { lat: 26.4499, lng: 80.3319 }, label: 'Kanpur, Uttar Pradesh' },
  varanasi: { coords: { lat: 25.3176, lng: 82.9739 }, label: 'Varanasi, Uttar Pradesh' },
  prayagraj: { coords: { lat: 25.4358, lng: 81.8463 }, label: 'Prayagraj, Uttar Pradesh' },
  allahabad: { coords: { lat: 25.4358, lng: 81.8463 }, label: 'Prayagraj, Uttar Pradesh' },
  jhansi: { coords: { lat: 25.4484, lng: 78.5685 }, label: 'Jhansi, Uttar Pradesh' },
  meerut: { coords: { lat: 28.9845, lng: 77.7064 }, label: 'Meerut, Uttar Pradesh' },
  bareilly: { coords: { lat: 28.367, lng: 79.4304 }, label: 'Bareilly, Uttar Pradesh' },
  aligarh: { coords: { lat: 27.8974, lng: 78.088 }, label: 'Aligarh, Uttar Pradesh' },
  gorakhpur: { coords: { lat: 26.7606, lng: 83.3732 }, label: 'Gorakhpur, Uttar Pradesh' },
  nagpur: { coords: { lat: 21.1458, lng: 79.0882 }, label: 'Nagpur, Maharashtra' },
  mumbai: { coords: { lat: 19.076, lng: 72.8777 }, label: 'Mumbai, Maharashtra' },
  pune: { coords: { lat: 18.5204, lng: 73.8567 }, label: 'Pune, Maharashtra' },
  thane: { coords: { lat: 19.2183, lng: 72.9781 }, label: 'Thane, Maharashtra' },
  nashik: { coords: { lat: 19.9975, lng: 73.7898 }, label: 'Nashik, Maharashtra' },
  aurangabad: { coords: { lat: 19.8762, lng: 75.3433 }, label: 'Aurangabad, Maharashtra' },
  raipur: { coords: { lat: 21.2514, lng: 81.6296 }, label: 'Raipur, Chhattisgarh' },
  bilaspur: { coords: { lat: 22.0797, lng: 82.1409 }, label: 'Bilaspur, Chhattisgarh' },
  durg: { coords: { lat: 21.1904, lng: 81.2849 }, label: 'Durg-Bhilai, Chhattisgarh' },
  bhilai: { coords: { lat: 21.1938, lng: 81.3509 }, label: 'Bhilai, Chhattisgarh' },
  jaipur: { coords: { lat: 26.9124, lng: 75.7873 }, label: 'Jaipur, Rajasthan' },
  jodhpur: { coords: { lat: 26.2389, lng: 73.0243 }, label: 'Jodhpur, Rajasthan' },
  udaipur: { coords: { lat: 24.5854, lng: 73.7125 }, label: 'Udaipur, Rajasthan' },
  kota: { coords: { lat: 25.2138, lng: 75.8648 }, label: 'Kota, Rajasthan' },
  ajmer: { coords: { lat: 26.4499, lng: 74.6399 }, label: 'Ajmer, Rajasthan' },
  ahmedabad: { coords: { lat: 23.0225, lng: 72.5714 }, label: 'Ahmedabad, Gujarat' },
  surat: { coords: { lat: 21.1702, lng: 72.8311 }, label: 'Surat, Gujarat' },
  vadodara: { coords: { lat: 22.3072, lng: 73.1812 }, label: 'Vadodara, Gujarat' },
  rajkot: { coords: { lat: 22.3039, lng: 70.8022 }, label: 'Rajkot, Gujarat' },
  bengaluru: { coords: { lat: 12.9716, lng: 77.5946 }, label: 'Bengaluru, Karnataka' },
  bangalore: { coords: { lat: 12.9716, lng: 77.5946 }, label: 'Bengaluru, Karnataka' },
  mysuru: { coords: { lat: 12.2958, lng: 76.6394 }, label: 'Mysuru, Karnataka' },
  mysore: { coords: { lat: 12.2958, lng: 76.6394 }, label: 'Mysuru, Karnataka' },
  hyderabad: { coords: { lat: 17.385, lng: 78.4867 }, label: 'Hyderabad, Telangana' },
  chennai: { coords: { lat: 13.0827, lng: 80.2707 }, label: 'Chennai, Tamil Nadu' },
  coimbatore: { coords: { lat: 11.0168, lng: 76.9558 }, label: 'Coimbatore, Tamil Nadu' },
  madurai: { coords: { lat: 9.9252, lng: 78.1198 }, label: 'Madurai, Tamil Nadu' },
  visakhapatnam: { coords: { lat: 17.6868, lng: 83.2185 }, label: 'Visakhapatnam, Andhra Pradesh' },
  vijayawada: { coords: { lat: 16.5062, lng: 80.648 }, label: 'Vijayawada, Andhra Pradesh' },
  kochi: { coords: { lat: 9.9312, lng: 76.2673 }, label: 'Kochi, Kerala' },
  thiruvananthapuram: { coords: { lat: 8.5241, lng: 76.9366 }, label: 'Thiruvananthapuram, Kerala' },
  kolkata: { coords: { lat: 22.5726, lng: 88.3639 }, label: 'Kolkata, West Bengal' },
  patna: { coords: { lat: 25.5941, lng: 85.1376 }, label: 'Patna, Bihar' },
  ranchi: { coords: { lat: 23.3441, lng: 85.3096 }, label: 'Ranchi, Jharkhand' },
  jamshedpur: { coords: { lat: 22.8046, lng: 86.2029 }, label: 'Jamshedpur, Jharkhand' },
  bhubaneswar: { coords: { lat: 20.2961, lng: 85.8245 }, label: 'Bhubaneswar, Odisha' },
  chandigarh: { coords: { lat: 30.7333, lng: 76.7794 }, label: 'Chandigarh' },
  ludhiana: { coords: { lat: 30.901, lng: 75.8573 }, label: 'Ludhiana, Punjab' },
  amritsar: { coords: { lat: 31.634, lng: 74.8723 }, label: 'Amritsar, Punjab' },
  dehradun: { coords: { lat: 30.3165, lng: 78.0322 }, label: 'Dehradun, Uttarakhand' },
  haridwar: { coords: { lat: 29.9457, lng: 78.1642 }, label: 'Haridwar, Uttarakhand' },
  guwahati: { coords: { lat: 26.1445, lng: 91.7362 }, label: 'Guwahati, Assam' },
  'san francisco': { coords: { lat: 37.7749, lng: -122.4194 }, label: 'San Francisco, CA' },
  'new york': { coords: { lat: 40.7128, lng: -74.006 }, label: 'New York, NY' }
};

const SYSTEM_STATUS_LOCATION_STRINGS = new Set([
  'order desk',
  'store order desk',
  'payment gateway desk',
  'customer order portal',
  'seller order desk',
  'seller fulfillment hub',
  'store warehouse / preparation hub',
  'origin courier logistics facility',
  'origin hub',
  'order placed — awaiting owner acceptance',
  'order placed — awaiting seller confirmation',
  'order accepted by seller — processing for shipment',
  'order declined by seller (auto-deleting in 5 minutes)',
  'india'
]);

export function isSystemPlaceholderLocation(loc?: string): boolean {
  if (!loc) return true;
  const clean = loc.trim().toLowerCase();
  if (!clean) return true;
  if (SYSTEM_STATUS_LOCATION_STRINGS.has(clean)) return true;
  if (
    clean.startsWith('order placed') ||
    clean.startsWith('order accepted') ||
    clean.startsWith('order declined') ||
    clean.startsWith('seller selected option') ||
    clean.startsWith('seller updated order') ||
    clean.startsWith('order tracking status')
  ) {
    return true;
  }
  return false;
}

const NON_LOCATION_PHRASES = new Set([
  'good condition',
  'safe condition',
  'sealed condition',
  'sealed good condition',
  '100% good condition',
  'order',
  'portal',
  'seller portal',
  'transit',
  'in transit',
  'out for delivery',
  'delivered',
  'accepted',
  'order placed',
  'time',
  'morning',
  'evening',
  'progress',
  'process',
  'processing',
  'shipping',
  'shipment',
  'delivery'
]);

/**
 * Extracts a destination/city name from free-text seller messages such as
 * "order is in palwal", "the shipment in the Jabalpur", "reached Bhopal", "Palwal", etc.
 */
export function extractDestinationFromText(rawText?: string): string | null {
  if (!rawText) return null;
  const text = rawText.trim();
  if (!text || isSystemPlaceholderLocation(text)) return null;

  // 1. Check known cities first (longest keys first so "new delhi" matches before "delhi")
  const keys = Object.keys(KNOWN_PLACE_COORDINATES).sort((a, b) => b.length - a.length);
  const lower = text.toLowerCase();
  for (const key of keys) {
    const regex = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(lower)) {
      return KNOWN_PLACE_COORDINATES[key].label.split(',')[0].replace(/\s*\(.*?\)/, '').trim();
    }
  }

  // 2. Regex for "order is in <Place>", "shipment in <Place>", "package at <Place>", "in <Place>", "reached <Place>"
  const match = text.match(
    /(?:(?:order|shipment|parcel|package|product|item|delivery|courier)\s+(?:is\s+|has\s+)?(?:currently\s+)?(?:in|at|near|reached|crossed|departed|arrived\s+in|arrived\s+at)\s+(?:the\s+)?|arrived\s+(?:in|at)\s+(?:the\s+)?|reached\s+(?:the\s+)?|dispatched\s+(?:from|to)\s+(?:the\s+)?|currently\s+(?:in|at)\s+(?:the\s+)?|location\s*[:\-]\s*|place\s*[:\-]\s*|city\s*[:\-]\s*|checkpoint\s*[:\-]\s*|\b(?:in|at)\s+(?:the\s+)?)([A-Za-z][A-Za-z\s.-]{2,30}?)(?:\s+(?:now|today|yesterday|currently|please|so|and|for\s+order|hub|checkpoint)|[,.;!?]|$)/i
  );
  if (match && match[1]) {
    const candidate = match[1].trim().replace(/[,.!?;]+$/, '');
    const candidateLower = candidate.toLowerCase();
    if (
      candidate.length >= 3 &&
      !isSystemPlaceholderLocation(candidate) &&
      !NON_LOCATION_PHRASES.has(candidateLower)
    ) {
      return candidate
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }

  // 3. If the seller typed a short 1-3 word place name directly (e.g. "Palwal" or "Palwal Haryana")
  const cleanWords = text.replace(/[,.!?;]+$/, '').trim();
  const wordCount = cleanWords.split(/\s+/).length;
  if (
    wordCount >= 1 &&
    wordCount <= 3 &&
    /^[A-Za-z][A-Za-z\s.-]{2,28}$/.test(cleanWords) &&
    !NON_LOCATION_PHRASES.has(cleanWords.toLowerCase()) &&
    !isSystemPlaceholderLocation(cleanWords)
  ) {
    return cleanWords
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  return null;
}

function lookupStaticCoords(placeText?: string): { coords: LatLngPoint; label: string } | null {
  if (!placeText) return null;
  const clean = placeText.trim().toLowerCase();
  if (!clean || isSystemPlaceholderLocation(clean)) return null;

  if (KNOWN_PLACE_COORDINATES[clean]) {
    return KNOWN_PLACE_COORDINATES[clean];
  }

  const keys = Object.keys(KNOWN_PLACE_COORDINATES).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    const regex = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(clean)) {
      return KNOWN_PLACE_COORDINATES[key];
    }
  }
  return null;
}

function interpolateAlongPath(path: LatLngPoint[], fraction: number): LatLngPoint {
  if (!path || path.length === 0) return { lat: 23.1815, lng: 79.9864 };
  if (path.length === 1 || fraction <= 0) return path[0];
  if (fraction >= 1) return path[path.length - 1];

  const exactIndex = fraction * (path.length - 1);
  const lowerIdx = Math.floor(exactIndex);
  const upperIdx = Math.min(path.length - 1, lowerIdx + 1);
  const localT = exactIndex - lowerIdx;

  const p1 = path[lowerIdx];
  const p2 = path[upperIdx];
  return {
    lat: p1.lat + (p2.lat - p1.lat) * localT,
    lng: p1.lng + (p2.lng - p1.lng) * localT
  };
}

interface DynamicPlacesAndRouteLayerProps {
  origin: LatLngPoint;
  destination: LatLngPoint;
  rawPlaceQueries: string[];
  resolvedDynamicCoords: Record<string, LatLngPoint>;
  onDynamicCoordsResolved: (placeKey: string, coords: LatLngPoint) => void;
  activeCourierTarget: LatLngPoint | null;
  checkpoints: ResolvedCheckpoint[];
  progressFraction: number;
  onRouteCalculated: (summary: {
    distanceKm: string;
    durationMinutes: number;
    interpolatedCourierPosition: LatLngPoint;
  }) => void;
}

/**
 * Resolves any custom seller-informed destination names via Google Maps Places library (`Place.searchByText`)
 * and renders the real road route via `Route.computeRoutes`, fitting the map to show all seller checkpoints.
 */
const DynamicPlacesAndRouteLayer: React.FC<DynamicPlacesAndRouteLayerProps> = ({
  origin,
  destination,
  rawPlaceQueries,
  resolvedDynamicCoords,
  onDynamicCoordsResolved,
  activeCourierTarget,
  checkpoints,
  progressFraction,
  onRouteCalculated
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const placesLib = useMapsLibrary('places');
  const polylinesRef = useRef<Array<{ setMap: (m: any) => void; setOptions: (o: any) => void }>>([]);
  const requestedPlacesRef = useRef<Set<string>>(new Set());
  const onDynamicCoordsResolvedRef = useRef(onDynamicCoordsResolved);
  onDynamicCoordsResolvedRef.current = onDynamicCoordsResolved;
  const onRouteCalculatedRef = useRef(onRouteCalculated);
  onRouteCalculatedRef.current = onRouteCalculated;

  // 1. Dynamically geocode any seller-informed destination not in static lookup using Places API (New)
  useEffect(() => {
    if (!placesLib) return;
    const PlaceClass = (placesLib as any).Place;
    if (!PlaceClass || typeof PlaceClass.searchByText !== 'function') return;

    rawPlaceQueries.forEach((rawPlace) => {
      const key = rawPlace.trim().toLowerCase();
      if (!key || lookupStaticCoords(key) || resolvedDynamicCoords[key] || requestedPlacesRef.current.has(key)) {
        return;
      }
      requestedPlacesRef.current.add(key);

      PlaceClass.searchByText({
        textQuery: `${rawPlace}, India`,
        fields: ['location', 'displayName']
      })
        .then((res: any) => {
          const loc = res?.places?.[0]?.location;
          if (loc) {
            const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
            const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
            if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
              onDynamicCoordsResolvedRef.current(key, { lat, lng });
            }
          }
        })
        .catch(() => {});
    });
  }, [placesLib, rawPlaceQueries, resolvedDynamicCoords]);

  // 2. Compute road route and pan/fit map whenever seller updates checkpoint location
  useEffect(() => {
    if (!map) return;

    // Clean up existing polylines
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    const orderedWaypoints: LatLngPoint[] = [
      origin,
      ...checkpoints.map((cp) => cp.coords),
      destination
    ];

    const RouteClass = routesLib ? (routesLib as any).Route : null;
    const currentLivePos =
      activeCourierTarget || interpolateAlongPath(orderedWaypoints, progressFraction);

    if (!RouteClass || typeof RouteClass.computeRoutes !== 'function') {
      onRouteCalculatedRef.current({
        distanceKm: '420.0',
        durationMinutes: 380,
        interpolatedCourierPosition: currentLivePos
      });
      if (activeCourierTarget) {
        try {
          map.panTo(activeCourierTarget);
        } catch {}
      }
      return;
    }

    // Route from origin through latest seller checkpoint to customer destination
    const routeOrigin = origin;
    const routeDestination = destination;
    const intermediates = checkpoints.slice(-3).map((cp) => ({ location: cp.coords }));

    const request: any = {
      origin: routeOrigin,
      destination: routeDestination,
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport']
    };
    if (intermediates.length > 0) {
      request.intermediates = intermediates;
    }

    let cancelled = false;

    RouteClass.computeRoutes(request)
      .then((res: any) => {
        if (cancelled) return;
        const primaryRoute = res?.routes?.[0];
        if (!primaryRoute) return;

        if (typeof primaryRoute.createPolylines === 'function') {
          const createdPolylines: Array<{ setMap: (m: any) => void; setOptions: (o: any) => void }> =
            primaryRoute.createPolylines();
          createdPolylines.forEach((polyline) => {
            polyline.setOptions({
              strokeColor: '#4f46e5',
              strokeOpacity: 0.9,
              strokeWeight: 5
            });
            polyline.setMap(map);
          });
          polylinesRef.current = createdPolylines;
        }

        if (primaryRoute.viewport) {
          try {
            map.fitBounds(primaryRoute.viewport, 52);
          } catch {}
        }

        const rawPath: any[] = Array.isArray(primaryRoute.path) ? primaryRoute.path : [];
        const normalizedPath: LatLngPoint[] =
          rawPath.length > 1
            ? rawPath.map((pt: any) => ({
                lat: typeof pt.lat === 'function' ? pt.lat() : Number(pt.lat),
                lng: typeof pt.lng === 'function' ? pt.lng() : Number(pt.lng)
              }))
            : orderedWaypoints;

        const distKm = primaryRoute.distanceMeters
          ? (primaryRoute.distanceMeters / 1000).toFixed(1)
          : '145.0';
        const durMins = primaryRoute.durationMillis
          ? Math.max(1, Math.round(primaryRoute.durationMillis / 60000))
          : 180;

        // If seller informed a live checkpoint (e.g., Jabalpur), pin courier directly at that destination!
        const finalCourierPos =
          activeCourierTarget || interpolateAlongPath(normalizedPath, progressFraction);

        onRouteCalculatedRef.current({
          distanceKm: distKm,
          durationMinutes: durMins,
          interpolatedCourierPosition: finalCourierPos
        });
      })
      .catch(() => {
        if (cancelled) return;
        onRouteCalculatedRef.current({
          distanceKm: '145.0',
          durationMinutes: 180,
          interpolatedCourierPosition: currentLivePos
        });
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => {
        try {
          p.setMap(null);
        } catch {}
      });
      polylinesRef.current = [];
    };
  }, [
    routesLib,
    map,
    origin.lat,
    origin.lng,
    destination.lat,
    destination.lng,
    activeCourierTarget?.lat,
    activeCourierTarget?.lng,
    checkpoints.length,
    progressFraction
  ]);

  return null;
};

interface MapBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}
interface MapBoundaryState {
  hasError: boolean;
}
class LocalMapErrorBoundary extends Component<MapBoundaryProps, MapBoundaryState> {
  public state: MapBoundaryState = { hasError: false };
  public static getDerivedStateFromError(): MapBoundaryState {
    return { hasError: true };
  }
  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('OrderTrackingMapView switched to Live Google Maps Embed:', error?.message, info?.componentStack);
  }
  public render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const OrderTrackingMapViewInner: React.FC<OrderTrackingMapProps> = ({
  orderNumber,
  trackingNumber,
  activeStep,
  customerName = 'Customer',
  customerAddress,
  customerCity,
  currentLocationLabel,
  sellerLocationLabel,
  carrierName = 'DoWith Express Courier',
  locationHistory = [],
  trackingChatMessages = [],
  onClose
}) => {
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || ''
  );
  const [mapsConfigChecked, setMapsConfigChecked] = useState<boolean>(
    () => Boolean((import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '')
  );
  const [useEmbedFallback, setUseEmbedFallback] = useState<boolean>(false);
  const [selectedPinInfo, setSelectedPinInfo] = useState<string | null>(null);
  const [isLiveSimulating, setIsLiveSimulating] = useState<boolean>(false);
  const [simulatedProgress, setSimulatedProgress] = useState<number | null>(null);
  const [dynamicCoordsMap, setDynamicCoordsMap] = useState<Record<string, LatLngPoint>>({});
  const [routeMetrics, setRouteMetrics] = useState<{
    distanceKm: string;
    durationMinutes: number;
  }>({
    distanceKm: '145.0',
    durationMinutes: 180
  });

  useEffect(() => {
    const onQuotaOrAuthFailure = () => setUseEmbedFallback(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaOrAuthFailure);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaOrAuthFailure);
  }, []);

  useEffect(() => {
    if (mapsApiKey) {
      setMapsConfigChecked(true);
      return;
    }
    let active = true;
    const timeoutId = setTimeout(() => {
      if (active) setMapsConfigChecked(true);
    }, 1500);

    fetch('/api/config/maps')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data?.apiKey) {
          setMapsApiKey(data.apiKey);
        }
        setMapsConfigChecked(true);
      })
      .catch(() => {
        if (active) setMapsConfigChecked(true);
      });
    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [mapsApiKey]);

  const handleDynamicCoordsResolved = useCallback((placeKey: string, coords: LatLngPoint) => {
    setDynamicCoordsMap((prev) => ({ ...prev, [placeKey]: coords }));
  }, []);

  const handleRouteCalculated = useCallback(
    ({
      distanceKm,
      durationMinutes,
      interpolatedCourierPosition
    }: {
      distanceKm: string;
      durationMinutes: number;
      interpolatedCourierPosition: LatLngPoint;
    }) => {
      setRouteMetrics({ distanceKm, durationMinutes });
      setCourierCoords(interpolatedCourierPosition);
    },
    []
  );

  const stepProgressFraction = useMemo(() => {
    if (activeStep === 5) return 1.0;
    if (activeStep === 4) return 0.84;
    if (activeStep === 3) return 0.56;
    if (activeStep === 2) return 0.24;
    if (activeStep === 1) return 0.08;
    return 0;
  }, [activeStep]);

  const effectiveProgress = simulatedProgress !== null ? simulatedProgress : stepProgressFraction;

  // Collect all seller-informed destinations in chronological order from locationHistory, trackingChatMessages, and currentLocationLabel
  const sellerInformedDestinations = useMemo(() => {
    const entries: Array<{
      id: string;
      placeName: string;
      status: string;
      note?: string;
      timestamp?: string;
    }> = [];

    // 1. From locationHistory
    for (const h of locationHistory) {
      let place = !isSystemPlaceholderLocation(h.location) ? h.location.trim() : null;
      if (!place && h.note) {
        place = extractDestinationFromText(h.note);
      }
      if (place && !isSystemPlaceholderLocation(place)) {
        entries.push({
          id: h.id || `hist-${entries.length}`,
          placeName: place,
          status: h.status || 'in_transit',
          note: h.note,
          timestamp: h.timestamp
        });
      }
    }

    // 2. From trackingChatMessages sent by seller
    for (const msg of trackingChatMessages) {
      if (msg.senderRole !== 'seller') continue;
      let place = !isSystemPlaceholderLocation(msg.location) ? msg.location!.trim() : null;
      const fromText = extractDestinationFromText(msg.message);
      if (fromText) {
        place = fromText;
      }
      if (place && !isSystemPlaceholderLocation(place)) {
        entries.push({
          id: msg.id || `chat-${entries.length}`,
          placeName: place,
          status: msg.statusUpdate || 'in_transit',
          note: msg.message,
          timestamp: msg.timestamp
        });
      }
    }

    // 3. Ensure currentLocationLabel is included as the latest destination if informed by seller
    if (currentLocationLabel && !isSystemPlaceholderLocation(currentLocationLabel)) {
      const extracted = extractDestinationFromText(currentLocationLabel) || currentLocationLabel.trim();
      if (!isSystemPlaceholderLocation(extracted)) {
        entries.push({
          id: 'current-live-loc',
          placeName: extracted,
          status: 'in_transit',
          note: `Latest Seller Checkpoint: ${extracted}`
        });
      }
    }

    // Deduplicate consecutive identical place names while keeping chronological progression
    const deduped: typeof entries = [];
    for (const item of entries) {
      const prev = deduped[deduped.length - 1];
      if (!prev || prev.placeName.toLowerCase() !== item.placeName.toLowerCase()) {
        deduped.push(item);
      } else {
        deduped[deduped.length - 1] = item;
      }
    }
    return deduped;
  }, [locationHistory, trackingChatMessages, currentLocationLabel]);

  const resolvePlaceCoords = (placeText?: string, fallback?: LatLngPoint): { coords: LatLngPoint; label: string } => {
    if (placeText) {
      const staticMatch = lookupStaticCoords(placeText);
      if (staticMatch) return staticMatch;

      const key = placeText.trim().toLowerCase();
      if (dynamicCoordsMap[key]) {
        return { coords: dynamicCoordsMap[key], label: placeText.trim() };
      }
    }
    return {
      coords: fallback || { lat: 23.1815, lng: 79.9864 },
      label: placeText && !isSystemPlaceholderLocation(placeText) ? placeText.trim() : 'Mathura Fulfillment Hub'
    };
  };

  // Origin Store Coordinates
  const { storeCoords, hubLabel } = useMemo(() => {
    const resolved = resolvePlaceCoords(sellerLocationLabel || 'Mathura', { lat: 27.4924, lng: 77.6737 });
    return {
      storeCoords: resolved.coords,
      hubLabel: resolved.label
    };
  }, [sellerLocationLabel, dynamicCoordsMap]);

  // Customer Delivery Destination Coordinates
  const { customerCoords, customerLabel } = useMemo(() => {
    const query = customerCity || customerAddress || 'Mumbai';
    const resolved = resolvePlaceCoords(query, { lat: 19.076, lng: 72.8777 });
    return {
      customerCoords: resolved.coords,
      customerLabel: customerCity || customerAddress || resolved.label
    };
  }, [customerCity, customerAddress, dynamicCoordsMap]);

  // Resolved Checkpoints Informed by Seller
  const resolvedCheckpoints: ResolvedCheckpoint[] = useMemo(() => {
    return sellerInformedDestinations.map((item, idx) => {
      const resolved = resolvePlaceCoords(item.placeName, {
        lat: storeCoords.lat + (customerCoords.lat - storeCoords.lat) * ((idx + 1) / (sellerInformedDestinations.length + 1)),
        lng: storeCoords.lng + (customerCoords.lng - storeCoords.lng) * ((idx + 1) / (sellerInformedDestinations.length + 1))
      });
      return {
        id: item.id,
        name: item.placeName,
        coords: resolved.coords,
        status: item.status,
        note: item.note,
        timestamp: item.timestamp,
        isCurrentLive: idx === sellerInformedDestinations.length - 1
      };
    });
  }, [sellerInformedDestinations, storeCoords, customerCoords, dynamicCoordsMap]);

  const latestSellerCheckpoint =
    resolvedCheckpoints.length > 0 ? resolvedCheckpoints[resolvedCheckpoints.length - 1] : null;

  const rawPlaceQueries = useMemo(() => {
    const list: string[] = [];
    if (sellerLocationLabel && !isSystemPlaceholderLocation(sellerLocationLabel)) list.push(sellerLocationLabel);
    if (customerCity) list.push(customerCity);
    else if (customerAddress) list.push(customerAddress);
    sellerInformedDestinations.forEach((d) => list.push(d.placeName));
    return list;
  }, [sellerLocationLabel, customerCity, customerAddress, sellerInformedDestinations]);

  const [courierCoords, setCourierCoords] = useState<LatLngPoint>(() =>
    latestSellerCheckpoint
      ? latestSellerCheckpoint.coords
      : activeStep === 5
      ? customerCoords
      : storeCoords
  );

  // Immediately snap and lock courier position whenever seller updates the latest checkpoint (e.g. "Palwal")
  useEffect(() => {
    if (simulatedProgress === null) {
      if (latestSellerCheckpoint) {
        setCourierCoords(latestSellerCheckpoint.coords);
      } else if (activeStep === 5) {
        setCourierCoords(customerCoords);
      } else {
        setCourierCoords(storeCoords);
      }
    }
  }, [
    latestSellerCheckpoint?.name,
    latestSellerCheckpoint?.coords.lat,
    latestSellerCheckpoint?.coords.lng,
    simulatedProgress,
    activeStep,
    storeCoords.lat,
    storeCoords.lng,
    customerCoords.lat,
    customerCoords.lng
  ]);

  // Live delivery simulation animation along the route
  useEffect(() => {
    if (!isLiveSimulating) return;
    const interval = setInterval(() => {
      setSimulatedProgress((prev) => {
        const current = prev !== null ? prev : stepProgressFraction;
        if (current >= 1) {
          setIsLiveSimulating(false);
          return 1;
        }
        return Number(Math.min(1, current + 0.02).toFixed(3));
      });
    }, 350);
    return () => clearInterval(interval);
  }, [isLiveSimulating, stepProgressFraction]);

  const remainingEtaMins = Math.max(
    0,
    Math.ceil(routeMetrics.durationMinutes * (1 - effectiveProgress))
  );

  const liveLocationTitle = latestSellerCheckpoint
    ? `🔒 Locked at Seller Place: ${latestSellerCheckpoint.name}`
    : effectiveProgress >= 0.99 || activeStep === 5
    ? `Delivered at ${customerLabel}`
    : effectiveProgress >= 0.75 || activeStep === 4
    ? `Out for Delivery in ${customerLabel}`
    : effectiveProgress >= 0.4 || activeStep === 3
    ? `Dispatched from ${hubLabel}`
    : activeStep === 2
    ? `Packed at ${hubLabel}`
    : `Order Placed at ${hubLabel}`;

  return (
    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xl">
      {/* Top Map Header & Live Telemetry Bar */}
      <div className="px-4 py-3 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-950 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
            <Navigation className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <span className="tracking-wide uppercase text-emerald-300">
                GOOGLE MAP SHIPPING LIVE TRACKER
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 font-extrabold text-[10px]">
                📍 {liveLocationTitle.toUpperCase()}
              </span>
              {latestSellerCheckpoint && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-extrabold text-[10px]">
                  🔒 Locked until Seller informs next destination
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 flex flex-wrap items-center gap-1">
              <span>Origin: <strong>{hubLabel}</strong></span>
              {resolvedCheckpoints.map((cp) => (
                <React.Fragment key={cp.id}>
                  <span className="text-emerald-400 font-bold">&rarr;</span>
                  <span className="px-1.5 py-0.2 rounded bg-indigo-500/30 border border-indigo-400/40 text-cyan-200 font-bold">
                    🔒 {cp.name}
                  </span>
                </React.Fragment>
              ))}
              <span className="text-slate-400">&rarr;</span>
              <span>Customer: <strong>{customerLabel}</strong></span>
            </p>
          </div>
        </div>

        {/* Interactive Route Replay & Close Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (effectiveProgress >= 1) {
                setSimulatedProgress(0.05);
              }
              setIsLiveSimulating((prev) => !prev);
            }}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              isLiveSimulating
                ? 'bg-amber-400 text-slate-950'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            {isLiveSimulating ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Pause Drive</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>Simulate Drive</span>
              </>
            )}
          </button>

          {simulatedProgress !== null && (
            <button
              type="button"
              onClick={() => {
                setIsLiveSimulating(false);
                setSimulatedProgress(null);
              }}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
              title="Reset to Seller-Informed Live Location"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shadow"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close Map</span>
            </button>
          )}
        </div>
      </div>

      {/* Google Map Viewport Container */}
      <div className="relative w-full h-80 sm:h-96 bg-slate-900">
        {(() => {
          const embedFocusQuery = latestSellerCheckpoint
            ? `${latestSellerCheckpoint.name}, India`
            : activeStep === 5
            ? `${customerLabel}, India`
            : `${hubLabel}, India`;
          const embedMapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(embedFocusQuery)}&t=m&z=10&ie=UTF8&iwloc=B&output=embed`;
          const liveEmbedFallback = (
            <div className="relative w-full h-full bg-slate-900">
              <iframe
                title={`Google Live Map - Order #${orderNumber}`}
                src={embedMapUrl}
                className="w-full h-full border-0"
                loading="eager"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="pointer-events-none absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl bg-slate-950/90 text-white border border-emerald-400/50 shadow-lg flex items-center gap-2 text-[11px] font-extrabold">
                <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse shrink-0" />
                <span>{liveLocationTitle.toUpperCase()}</span>
              </div>
              <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 bg-slate-950/85 backdrop-blur-sm border border-slate-700/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-[10px] text-slate-200">
                <span className="font-bold text-indigo-300 truncate">{hubLabel}</span>
                <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden mx-2">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 via-amber-400 to-emerald-400 transition-all duration-300"
                    style={{ width: `${Math.max(8, Math.round(effectiveProgress * 100))}%` }}
                  />
                </div>
                <span className="font-bold text-emerald-300 truncate">{customerLabel}</span>
              </div>
            </div>
          );

          if (!mapsConfigChecked) {
            return (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 p-4 text-center bg-slate-900">
                <Compass className="w-8 h-8 text-indigo-400 mb-2 animate-spin" />
                <p className="text-xs font-semibold">Loading Google Live Shipping Map...</p>
              </div>
            );
          }

          if (!mapsApiKey || useEmbedFallback) {
            return liveEmbedFallback;
          }

          return (
            <LocalMapErrorBoundary fallback={liveEmbedFallback}>
              <APIProvider apiKey={mapsApiKey}>
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  defaultCenter={courierCoords}
                  defaultZoom={6}
                  gestureHandling="greedy"
                  disableDefaultUI={false}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  className="w-full h-full"
                >
                  <DynamicPlacesAndRouteLayer
                    origin={storeCoords}
                    destination={customerCoords}
                    rawPlaceQueries={rawPlaceQueries}
                    resolvedDynamicCoords={dynamicCoordsMap}
                    onDynamicCoordsResolved={handleDynamicCoordsResolved}
                    activeCourierTarget={
                      simulatedProgress === null && latestSellerCheckpoint
                        ? latestSellerCheckpoint.coords
                        : activeStep === 5 && simulatedProgress === null
                        ? customerCoords
                        : null
                    }
                    checkpoints={resolvedCheckpoints}
                    progressFraction={effectiveProgress}
                    onRouteCalculated={handleRouteCalculated}
                  />

                  {/* 1. Store Origin AdvancedMarker */}
                  <AdvancedMarker
                    position={storeCoords}
                    title={`Origin Store (${hubLabel})`}
                    onClick={() => setSelectedPinInfo('store')}
                  >
                    <Pin background="#4f46e5" borderColor="#312e81" glyphColor="#ffffff" />
                  </AdvancedMarker>

                  {/* 2. Every Seller-Informed Checkpoint Marker */}
                  {resolvedCheckpoints.map((cp, idx) => (
                    <AdvancedMarker
                      key={cp.id}
                      position={cp.coords}
                      title={`Seller Informed Checkpoint #${idx + 1}: ${cp.name}`}
                      onClick={() => setSelectedPinInfo(`cp-${cp.id}`)}
                    >
                      <div className="px-2 py-0.5 rounded-lg bg-indigo-950/90 text-cyan-300 border border-cyan-400 shadow-md font-bold text-[10px] flex items-center gap-1 whitespace-nowrap">
                        <Radio className="w-2.5 h-2.5 text-emerald-400 animate-pulse shrink-0" />
                        <span>#{idx + 1} {cp.name}</span>
                      </div>
                    </AdvancedMarker>
                  ))}

                  {/* 3. Live Delivery Shipment AdvancedMarker */}
                  <AdvancedMarker
                    position={courierCoords}
                    title={`${carrierName} • ${liveLocationTitle}`}
                    onClick={() => setSelectedPinInfo('courier')}
                  >
                    <div className="px-3 py-1.5 rounded-2xl bg-amber-400 text-slate-950 border-2 border-slate-950 shadow-xl font-extrabold text-[11px] flex items-center gap-1.5 whitespace-nowrap ring-4 ring-amber-400/30">
                      <Truck className="w-4 h-4 text-slate-950 shrink-0" />
                      <span>
                        {latestSellerCheckpoint && simulatedProgress === null
                          ? `LIVE: ${latestSellerCheckpoint.name.toUpperCase()}`
                          : `${Math.round(effectiveProgress * 100)}%`}
                      </span>
                    </div>
                  </AdvancedMarker>

                  {/* 4. Customer Destination AdvancedMarker */}
                  <AdvancedMarker
                    position={customerCoords}
                    title={`Customer Delivery Address (${customerName} - ${customerLabel})`}
                    onClick={() => setSelectedPinInfo('customer')}
                  >
                    <Pin background="#10b981" borderColor="#065f46" glyphColor="#ffffff" />
                  </AdvancedMarker>

                  {/* InfoWindow for Store */}
                  {selectedPinInfo === 'store' && (
                    <InfoWindow position={storeCoords} onCloseClick={() => setSelectedPinInfo(null)}>
                      <div className="text-slate-900 text-xs p-1 max-w-[200px]">
                        <div className="font-bold text-indigo-700">Seller Fulfillment Origin</div>
                        <div className="text-[11px] text-slate-600">{hubLabel}</div>
                      </div>
                    </InfoWindow>
                  )}

                  {/* InfoWindow for Live Courier / Seller-Informed Location */}
                  {selectedPinInfo === 'courier' && (
                    <InfoWindow position={courierCoords} onCloseClick={() => setSelectedPinInfo(null)}>
                      <div className="text-slate-900 text-xs p-1 max-w-[230px] space-y-0.5">
                        <div className="font-extrabold text-indigo-700 flex items-center gap-1">
                          <span>📦 {liveLocationTitle}</span>
                        </div>
                        <div className="text-[11px] text-slate-700 font-semibold">
                          Carrier: {carrierName} (AWB: {trackingNumber})
                        </div>
                        {latestSellerCheckpoint?.note && (
                          <div className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-1">
                            Seller Portal Update: &ldquo;{latestSellerCheckpoint.note}&rdquo;
                          </div>
                        )}
                      </div>
                    </InfoWindow>
                  )}

                  {/* InfoWindow for any clicked Seller Checkpoint */}
                  {resolvedCheckpoints.map(
                    (cp, idx) =>
                      selectedPinInfo === `cp-${cp.id}` && (
                        <InfoWindow
                          key={`info-${cp.id}`}
                          position={cp.coords}
                          onCloseClick={() => setSelectedPinInfo(null)}
                        >
                          <div className="text-slate-900 text-xs p-1 max-w-[220px]">
                            <div className="font-bold text-indigo-700">
                              Seller Checkpoint #{idx + 1}: {cp.name}
                            </div>
                            {cp.note && <div className="text-[11px] text-slate-600 mt-0.5">{cp.note}</div>}
                            {cp.timestamp && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {new Date(cp.timestamp).toLocaleString()}
                              </div>
                            )}
                          </div>
                        </InfoWindow>
                      )
                  )}

                  {/* InfoWindow for Customer */}
                  {selectedPinInfo === 'customer' && (
                    <InfoWindow position={customerCoords} onCloseClick={() => setSelectedPinInfo(null)}>
                      <div className="text-slate-900 text-xs p-1 max-w-[210px]">
                        <div className="font-bold text-emerald-700">Customer Delivery Destination</div>
                        <div className="text-[11px] text-slate-600">
                          {customerName} · {customerAddress ? `${customerAddress}, ${customerCity || ''}` : customerLabel}
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            </LocalMapErrorBoundary>
          );
        })()}
      </div>

      {/* Bottom Seller-Informed Destination Trail & Telemetry Strip */}
      <div className="p-3.5 bg-slate-50 dark:bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 space-y-3">
        {/* Live Seller-Informed Checkpoints Trail */}
        <div className="p-2.5 rounded-2xl bg-indigo-950/90 text-white border border-indigo-800/80 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-cyan-300 font-bold uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>Live Destination Trail Informed by Seller in Portal</span>
            </span>
            <span className="font-mono text-indigo-200">Auto-Synced</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs pt-0.5">
            <span className="px-2.5 py-1 rounded-xl bg-slate-900 text-slate-200 border border-slate-700 font-semibold flex items-center gap-1">
              <Store className="w-3 h-3 text-indigo-400" />
              <span>Origin: {hubLabel}</span>
            </span>

            {resolvedCheckpoints.length === 0 ? (
              <>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                <span className="px-2.5 py-1 rounded-xl bg-indigo-900/60 text-indigo-200 border border-indigo-700/60 text-[11px]">
                  Awaiting next seller checkpoint update (e.g. Jabalpur, Bhopal...)
                </span>
              </>
            ) : (
              resolvedCheckpoints.map((cp, idx) => (
                <React.Fragment key={cp.id}>
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <button
                    type="button"
                    onClick={() => {
                      setCourierCoords(cp.coords);
                      setSelectedPinInfo(`cp-${cp.id}`);
                    }}
                    className={`px-2.5 py-1 rounded-xl font-bold flex items-center gap-1 transition cursor-pointer ${
                      cp.isCurrentLive
                        ? 'bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300'
                        : 'bg-indigo-900 text-cyan-200 border border-indigo-700 hover:bg-indigo-800'
                    }`}
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>
                      {cp.isCurrentLive ? `LIVE NOW: ${cp.name}` : `${idx + 1}. ${cp.name}`}
                    </span>
                  </button>
                </React.Fragment>
              ))
            )}

            <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="px-2.5 py-1 rounded-xl bg-emerald-950 text-emerald-300 border border-emerald-700/70 font-semibold flex items-center gap-1">
              <MapPin className="w-3 h-3 text-emerald-400" />
              <span>Customer: {customerLabel}</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center gap-2">
            <Store className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[9px] text-slate-400 uppercase font-semibold">Origin Store</div>
              <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{hubLabel}</div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 flex items-center gap-2">
            <Truck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[9px] text-amber-700 dark:text-amber-300 uppercase font-extrabold">
                Current Live Location (Seller Informed)
              </div>
              <div className="font-extrabold text-slate-900 dark:text-white truncate">
                {latestSellerCheckpoint ? latestSellerCheckpoint.name : liveLocationTitle}
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[9px] text-slate-400 uppercase font-semibold">Delivery Destination</div>
              <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                {customerLabel} ({routeMetrics.distanceKm} km · {remainingEtaMins === 0 ? 'Arrived' : `${remainingEtaMins}m`})
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 px-0.5">
          <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>{liveLocationTitle}</span>
          </span>
          <span className="font-mono tabular-nums flex items-center gap-1">
            <Clock className="w-3 h-3 text-indigo-400" />
            <span>Order #{orderNumber} · AWB {trackingNumber}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export const OrderTrackingMapView = React.memo(OrderTrackingMapViewInner);
