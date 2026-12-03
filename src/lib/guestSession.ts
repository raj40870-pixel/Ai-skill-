const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const GUEST_SESSION_KEY = 'careernav_guest_session';
const GUEST_ANALYSIS_CACHE_KEY = 'careernav_guest_analysis_state';
const GUEST_USED_LS_KEY = 'careernav_guest_free_scan_used';
const GUEST_USED_COOKIE = 'careernav_guest_used';
const GUEST_PENDING_COOKIE = 'careernav_guest_pending_resume';

export interface EphemeralGuestUser {
  uid: string;
  email: string;
  displayName: string;
  isGuest: true;
  xpPoints: number;
  streak: number;
  plan: string;
  freeScanCompleted: boolean;
  createdAt: string;
}

/**
 * Generates a deterministic browser/device fingerprint combining User-Agent,
 * screen resolution, color depth, timezone, language, and CPU concurrency.
 */
export function getDeviceFingerprint(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const ua = navigator.userAgent || '';
    const res = `${window.screen?.width || 0}x${window.screen?.height || 0}x${window.screen?.colorDepth || 24}`;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const lang = navigator.language || 'en';
    const cores = navigator.hardwareConcurrency || 2;
    const plat = (navigator as any).platform || '';
    return `${ua}|${res}|${tz}|${lang}|${cores}|${plat}`;
  } catch {
    return 'fallback-device';
  }
}

export function setCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function hasLocalGuestScanUsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(GUEST_USED_LS_KEY) === 'true') return true;
    if (getCookie(GUEST_USED_COOKIE) === '1') return true;
  } catch {}
  return false;
}

export function markLocalGuestScanUsed() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_USED_LS_KEY, 'true');
  } catch {}
  setCookie(GUEST_USED_COOKIE, '1', 30 * 24 * 60 * 60); // 30 days
}

export function setPendingGuestCookieMarker(filename: string) {
  setCookie(GUEST_PENDING_COOKIE, filename || 'pending', 3600);
}

/**
 * Creates or retrieves an ephemeral session-only Guest Account stored in sessionStorage.
 * Automatically clears when the browser/tab session closes.
 */
export function getOrCreateGuestSession(): EphemeralGuestUser {
  const existing = getActiveGuestSession();
  if (existing) return existing;

  const guestUid = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const guestUser: EphemeralGuestUser = {
    uid: guestUid,
    email: 'guest@careernav.ai',
    displayName: 'Guest Explorer',
    isGuest: true,
    xpPoints: 1250,
    streak: 1,
    plan: 'GUEST_TRIAL',
    freeScanCompleted: hasLocalGuestScanUsed(),
    createdAt: new Date().toISOString()
  };

  try {
    sessionStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(guestUser));
  } catch {}

  return guestUser;
}

export function getActiveGuestSession(): EphemeralGuestUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(GUEST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.uid && parsed.isGuest) return parsed;
  } catch {}
  return null;
}

export function updateGuestSessionCompleted(completed: boolean = true) {
  const current = getActiveGuestSession();
  if (!current) return;
  const updated: EphemeralGuestUser = { ...current, freeScanCompleted: completed };
  try {
    sessionStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(updated));
  } catch {}
}

export function saveGuestAnalysisState(state: {
  resumeData: any;
  atsData: any;
  roadmap: any;
  marketAnalysis: any;
  targetRole: string;
  targetRegion: string;
}) {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(GUEST_ANALYSIS_CACHE_KEY, JSON.stringify(state));
  } catch {}
}

export function loadGuestAnalysisState(): any | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(GUEST_ANALYSIS_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearGuestSession() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(GUEST_SESSION_KEY);
    sessionStorage.removeItem(GUEST_ANALYSIS_CACHE_KEY);
    sessionStorage.removeItem('pending_guest_resume');
  } catch {}
}

/**
 * Checks BOTH client flags (cookie/localStorage) and server-side MongoDB GuestTracker (IP + device fingerprint hash).
 */
export async function checkGuestEligibility(): Promise<{ allowed: boolean; guest_free_scan_used: boolean }> {
  if (hasLocalGuestScanUsed()) {
    return { allowed: false, guest_free_scan_used: true };
  }

  try {
    const fp = getDeviceFingerprint();
    const res = await fetch(`${BASE_URL}/api/guest/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-fingerprint': fp
      },
      body: JSON.stringify({ deviceFingerprint: fp })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.guest_free_scan_used || data.allowed === false) {
        markLocalGuestScanUsed();
        return { allowed: false, guest_free_scan_used: true };
      }
      return { allowed: true, guest_free_scan_used: false };
    }
  } catch (err) {
    console.warn('[guestSession] Eligibility check network notice:', err);
  }

  return { allowed: true, guest_free_scan_used: false };
}
