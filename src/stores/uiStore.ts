import { create } from 'zustand';
import type { Recitation } from '../types';

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: ToastTone;
  durationMs: number;
  action?: ToastAction;
}

export interface MiniVideoItem {
  videoId: string;
  title: string;
  author: string;
  channelId: string;
  thumbnailUrl: string;
  watchUrl: string;
  publishedAt?: string;
  description?: string;
  views?: number;
  isShort?: boolean;
  category?: string;
  categories?: string[];
  updatedAt?: string;
}

export interface ShareSheetPayload {
  title: string;
  message: string;
  url: string;
  subtitle?: string;
}

interface UiStoreState {
  toasts: ToastMessage[];
  authSheetOpen: boolean;
  logoutModalOpen: boolean;
  legalDoc: 'privacy' | 'terms' | null;
  syncModalRecitation: Recitation | null;
  onboardingOpen: boolean;
  sleepOverlayOpen: boolean;
  miniVideo: MiniVideoItem | null;
  pendingExpandMiniVideo: MiniVideoItem | null;
  shareSheetPayload: ShareSheetPayload | null;
  showToast: (text: string, tone?: ToastTone, durationMs?: number, action?: ToastAction) => void;
  dismissToast: (id: string) => void;
  setAuthSheetOpen: (open: boolean) => void;
  setLogoutModalOpen: (open: boolean) => void;
  setLegalDoc: (doc: 'privacy' | 'terms' | null) => void;
  setSyncModalRecitation: (rec: Recitation | null) => void;
  setOnboardingOpen: (open: boolean) => void;
  setSleepOverlayOpen: (open: boolean) => void;
  setMiniVideo: (video: MiniVideoItem | null) => void;
  clearMiniVideo: () => void;
  requestExpandMiniVideo: () => void;
  clearPendingExpandMiniVideo: () => void;
  openShareSheet: (payload: ShareSheetPayload) => void;
  closeShareSheet: () => void;
}

export const useUiStore = create<UiStoreState>((set, get) => ({
  toasts: [],
  authSheetOpen: false,
  logoutModalOpen: false,
  legalDoc: null,
  syncModalRecitation: null,
  onboardingOpen: false,
  sleepOverlayOpen: false,
  miniVideo: null,
  pendingExpandMiniVideo: null,
  shareSheetPayload: null,

  showToast: (text, tone = 'info', durationMs = 3800, action) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone, durationMs, action }] }));
    if (durationMs > 0 && typeof window !== 'undefined') {
      window.setTimeout(() => {
        get().dismissToast(id);
      }, durationMs);
    }
  },

  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  setAuthSheetOpen: (authSheetOpen) => set({ authSheetOpen }),
  setLogoutModalOpen: (logoutModalOpen) => set({ logoutModalOpen }),
  setLegalDoc: (legalDoc) => set({ legalDoc }),
  setSyncModalRecitation: (syncModalRecitation) => set({ syncModalRecitation }),
  setOnboardingOpen: (onboardingOpen) => set({ onboardingOpen }),
  setSleepOverlayOpen: (sleepOverlayOpen) => set({ sleepOverlayOpen }),
  setMiniVideo: (miniVideo) => set({ miniVideo }),
  clearMiniVideo: () => set({ miniVideo: null }),
  requestExpandMiniVideo: () =>
    set((s) =>
      s.miniVideo ? { pendingExpandMiniVideo: s.miniVideo, miniVideo: null } : {}
    ),
  clearPendingExpandMiniVideo: () => set({ pendingExpandMiniVideo: null }),
  openShareSheet: (shareSheetPayload) => set({ shareSheetPayload }),
  closeShareSheet: () => set({ shareSheetPayload: null }),
}));
