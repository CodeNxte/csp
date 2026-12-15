import { create } from "zustand";

export type SessionType =
  | "skill_test"
  | "interview"
  | "live_call"
  | "voice_practice"
  | "document_processing";

export type ActiveSessionStatus =
  | "IDLE"
  | "INITIALIZING"
  | "ACTIVE"
  | "ENDING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED";

export interface PendingNavigation {
  type: "url" | "popstate";
  targetUrl?: string;
}

export interface ActiveSessionRegisterInput {
  type: SessionType;
  id?: string | number | null;
  title: string;
  metadata?: Record<string, unknown>;
  onTerminate?: () => Promise<boolean | void>;
}

export interface ActiveSessionState {
  status: ActiveSessionStatus;
  sessionType: SessionType | null;
  sessionId: string | number | null;
  title: string;
  metadata: Record<string, unknown>;
  showGuardModal: boolean;
  pendingNavigation: PendingNavigation | null;
  isTerminating: boolean;
  terminationError: string | null;
  onTerminateCallback: (() => Promise<boolean | void>) | null;

  // Actions
  registerSession: (input: ActiveSessionRegisterInput) => void;
  updateStatus: (status: ActiveSessionStatus) => void;
  unregisterSession: () => void;
  requestNavigation: (nav: PendingNavigation) => boolean;
  confirmEndSessionAndLeave: (onNavigate?: (nav: PendingNavigation) => void) => Promise<void>;
  cancelLeave: () => void;
  isSessionActive: () => boolean;
}

export const useActiveSessionStore = create<ActiveSessionState>((set, get) => ({
  status: "IDLE",
  sessionType: null,
  sessionId: null,
  title: "",
  metadata: {},
  showGuardModal: false,
  pendingNavigation: null,
  isTerminating: false,
  terminationError: null,
  onTerminateCallback: null,

  isSessionActive: () => {
    const s = get().status;
    return s === "ACTIVE" || s === "INITIALIZING" || s === "ENDING";
  },

  registerSession: ({ type, id = null, title, metadata = {}, onTerminate }) => {
    set({
      status: "ACTIVE",
      sessionType: type,
      sessionId: id,
      title,
      metadata,
      onTerminateCallback: onTerminate ?? null,
      showGuardModal: false,
      pendingNavigation: null,
      isTerminating: false,
      terminationError: null,
    });
  },

  updateStatus: (status) => {
    set({ status });
    if (status === "COMPLETED" || status === "CANCELLED" || status === "FAILED" || status === "EXPIRED" || status === "IDLE") {
      set({ showGuardModal: false, isTerminating: false });
    }
  },

  unregisterSession: () => {
    set({
      status: "IDLE",
      sessionType: null,
      sessionId: null,
      title: "",
      metadata: {},
      showGuardModal: false,
      pendingNavigation: null,
      isTerminating: false,
      terminationError: null,
      onTerminateCallback: null,
    });
  },

  requestNavigation: (nav: PendingNavigation) => {
    const active = get().isSessionActive();
    if (!active) {
      return true; // Navigation allowed
    }
    // Block navigation and trigger confirmation modal
    set({
      showGuardModal: true,
      pendingNavigation: nav,
    });
    return false;
  },

  confirmEndSessionAndLeave: async (onNavigate) => {
    const { onTerminateCallback, pendingNavigation } = get();
    set({ isTerminating: true, terminationError: null, status: "ENDING" });

    try {
      if (onTerminateCallback) {
        await onTerminateCallback();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("[active-session] Termination callback warning:", msg);
      // Gracefully continue termination even if cleanup had non-fatal errors
    } finally {
      // Transition session state to CANCELLED and reset modal
      set({
        status: "CANCELLED",
        sessionType: null,
        sessionId: null,
        title: "",
        metadata: {},
        showGuardModal: false,
        isTerminating: false,
        onTerminateCallback: null,
      });

      // Execute requested pending navigation
      if (pendingNavigation && onNavigate) {
        onNavigate(pendingNavigation);
      }
      set({ pendingNavigation: null });
    }
  },

  cancelLeave: () => {
    set({
      showGuardModal: false,
      pendingNavigation: null,
    });
  },
}));

