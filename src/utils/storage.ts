import { SEED_REPORTS } from '../data/samples';
import type { VerificationReport } from '../types/verification';

const GUEST_REPORTS_KEY = 'veriradar_guest_reports_v2';
const PRO_KEY = 'veriradar_pro_v1';

export function loadGuestReports(): VerificationReport[] {
  try {
    const raw = window.localStorage.getItem(GUEST_REPORTS_KEY);
    if (!raw) return SEED_REPORTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_REPORTS;
    return parsed as VerificationReport[];
  } catch {
    return SEED_REPORTS;
  }
}

export function saveGuestReports(reports: VerificationReport[]): void {
  try {
    // Only persist non-owned guest reports and sample reports locally
    const guestOnly = reports.filter((r) => !r.ownerId);
    window.localStorage.setItem(GUEST_REPORTS_KEY, JSON.stringify(guestOnly));
  } catch {
    try {
      const guestOnly = reports
        .filter((r) => !r.ownerId)
        .map((r, idx) =>
          idx > 2 && r.mediaUrl?.startsWith('data:') ? { ...r, mediaUrl: undefined } : r
        );
      window.localStorage.setItem(GUEST_REPORTS_KEY, JSON.stringify(guestOnly));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
}

export function loadProUnlocked(): boolean {
  try {
    return window.localStorage.getItem(PRO_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveProUnlocked(unlocked: boolean): void {
  try {
    window.localStorage.setItem(PRO_KEY, unlocked ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}
