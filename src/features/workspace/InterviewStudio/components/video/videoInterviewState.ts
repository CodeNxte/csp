"use client";
// Video Interview State Machine and Types
// This file defines the canonical state machine for the video interview room

export const CALL_STATES = {
  PRE_JOIN: 'PRE_JOIN',
  CONNECTING: 'CONNECTING',
  READY: 'READY',
  SPEAKING: 'SPEAKING',
  LISTENING: 'LISTENING',
  PROCESSING: 'PROCESSING',
  NEXT_QUESTION: 'NEXT_QUESTION',
  WRAPPING_UP: 'WRAPPING_UP',
  COMPLETED: 'COMPLETED',
  RECONNECTING: 'RECONNECTING',
  DEGRADED_READY: 'DEGRADED_READY',
  ENDED_EARLY: 'ENDED_EARLY',
  ERROR_RETRY: 'ERROR_RETRY',
} as const;

export const MEDIA_PERMISSIONS = {
  GRANTED: 'granted',
  DENIED: 'denied',
  UNAVAILABLE: 'unavailable',
  PROBING: 'probing',
} as const;

export const VOICE_ENGINE_STATES = {
  IDLE: 'idle',
  CONNECTING: 'connecting',
  READY: 'ready',
  DISCONNECTED: 'disconnected',
  STOPPED: 'stopped',
} as const;

export const NETWORK_STATES = {
  ONLINE: 'online',
  OFFLINE: 'offline',
  DEGRADED: 'degraded',
} as const;

/** Top-level screen the room is showing. */
export type RoomPhase = 'setup' | 'session' | 'report';

export type CallState = (typeof CALL_STATES)[keyof typeof CALL_STATES];
export type MediaPermission = (typeof MEDIA_PERMISSIONS)[keyof typeof MEDIA_PERMISSIONS];
export type VoiceEngineState = (typeof VOICE_ENGINE_STATES)[keyof typeof VOICE_ENGINE_STATES];
export type NetworkState = (typeof NETWORK_STATES)[keyof typeof NETWORK_STATES];

/** Progress through the question list, including follow-up depth. */
export interface RoomTurn {
  questionIndex: number;
  totalQuestions: number;
  /** 0 on a root question, 1+ on a follow-up. */
  followUpDepth: number;
  isFollowUp: boolean;
}

/** Local media toggles. */
export interface RoomMedia {
  micOn: boolean;
  cameraOn: boolean;
  captionsOn: boolean;
  transcriptVisible: boolean;
}

/** Device/speech capability probe results. */
export interface RoomPermissions {
  mic: MediaPermission;
  camera: MediaPermission;
  /** Gemini Live voice engine session state. */
  voiceEngine: VoiceEngineState;
}

export interface RoomState {
  phase: RoomPhase;
  call: CallState;
  turn: RoomTurn;
  media: RoomMedia;
  permissions: RoomPermissions;
  network: NetworkState;
  lastError: string | null;
  draftAnswer: string;
  /** Answer captured before the mic opened, replayed once ready. */
  queuedAnswer: unknown;
  interviewConfig: unknown;
  questions: unknown[];
  transcript: unknown[];
  report: unknown;
}

export const TRANSITION_LABELS: Record<CallState, string> = {
  [CALL_STATES.PRE_JOIN]: 'Preparing…',
  [CALL_STATES.CONNECTING]: 'Connecting…',
  [CALL_STATES.READY]: 'Ready',
  [CALL_STATES.SPEAKING]: 'Interviewer speaking…',
  [CALL_STATES.LISTENING]: 'Listening… (Speak your answer)',
  [CALL_STATES.PROCESSING]: 'Reviewing…',
  [CALL_STATES.NEXT_QUESTION]: 'Next question…',
  [CALL_STATES.WRAPPING_UP]: 'Wrapping up…',
  [CALL_STATES.COMPLETED]: 'Completed',
  [CALL_STATES.RECONNECTING]: 'Reconnecting…',
  [CALL_STATES.DEGRADED_READY]: 'Audio only',
  [CALL_STATES.ENDED_EARLY]: 'Ended',
  [CALL_STATES.ERROR_RETRY]: 'Error - retry',
};

// Valid state transitions
export const VALID_TRANSITIONS: Partial<Record<CallState, CallState[]>> = {
  [CALL_STATES.PRE_JOIN]: [CALL_STATES.CONNECTING, CALL_STATES.DEGRADED_READY],
  [CALL_STATES.CONNECTING]: [CALL_STATES.READY, CALL_STATES.ERROR_RETRY, CALL_STATES.DEGRADED_READY],
  [CALL_STATES.READY]: [CALL_STATES.SPEAKING],
  [CALL_STATES.SPEAKING]: [CALL_STATES.LISTENING, CALL_STATES.NEXT_QUESTION],
  [CALL_STATES.LISTENING]: [CALL_STATES.PROCESSING, CALL_STATES.SPEAKING], // barge-in
  [CALL_STATES.PROCESSING]: [CALL_STATES.NEXT_QUESTION, CALL_STATES.LISTENING, CALL_STATES.WRAPPING_UP],
  [CALL_STATES.NEXT_QUESTION]: [CALL_STATES.SPEAKING],
  [CALL_STATES.WRAPPING_UP]: [CALL_STATES.COMPLETED],
  [CALL_STATES.RECONNECTING]: [CALL_STATES.READY, CALL_STATES.SPEAKING, CALL_STATES.LISTENING, CALL_STATES.PROCESSING],
  [CALL_STATES.DEGRADED_READY]: [CALL_STATES.SPEAKING],
  [CALL_STATES.ERROR_RETRY]: [CALL_STATES.CONNECTING, CALL_STATES.ENDED_EARLY],
  // Any state can go to ENDED_EARLY
};

// Initial room state
export const createInitialRoomState = (): RoomState => ({
  phase: 'setup', // 'setup' | 'session' | 'report'
  call: CALL_STATES.PRE_JOIN,
  turn: {
    questionIndex: 0,
    totalQuestions: 0,
    followUpDepth: 0,
    isFollowUp: false,
  },
  media: {
    micOn: true,
    cameraOn: true,
    captionsOn: true,
    transcriptVisible: true,
  },
  permissions: {
    mic: MEDIA_PERMISSIONS.PROBING,
    camera: MEDIA_PERMISSIONS.PROBING,
    voiceEngine: VOICE_ENGINE_STATES.IDLE,
  },
  network: NETWORK_STATES.ONLINE,
  lastError: null,
  draftAnswer: '',
  queuedAnswer: null,
  interviewConfig: null,
  questions: [],
  transcript: [],
  report: null,
});

// Action types for reducer
export const ACTIONS = {
  SET_PHASE: 'SET_PHASE',
  SET_CALL_STATE: 'SET_CALL_STATE',
  SET_TURN: 'SET_TURN',
  SET_MEDIA: 'SET_MEDIA',
  SET_PERMISSIONS: 'SET_PERMISSIONS',
  SET_NETWORK: 'SET_NETWORK',
  SET_ERROR: 'SET_ERROR',
  SET_CONFIG: 'SET_CONFIG',
  SET_QUESTIONS: 'SET_QUESTIONS',
  SET_TRANSCRIPT: 'SET_TRANSCRIPT',
  ADD_TRANSCRIPT_ENTRY: 'ADD_TRANSCRIPT_ENTRY',
  SET_REPORT: 'SET_REPORT',
  SET_DRAFT_ANSWER: 'SET_DRAFT_ANSWER',
  SET_QUEUED_ANSWER: 'SET_QUEUED_ANSWER',
  INCREMENT_QUESTION: 'INCREMENT_QUESTION',
  SET_FOLLOW_UP_DEPTH: 'SET_FOLLOW_UP_DEPTH',
  RESET_ROOM: 'RESET_ROOM',
} as const;

// Reducer for room state
/** Every action the room reducer understands. */
export type RoomAction =
  | { type: typeof ACTIONS.SET_PHASE; payload: RoomPhase }
  | { type: typeof ACTIONS.SET_CALL_STATE; payload: CallState }
  | { type: typeof ACTIONS.SET_TURN; payload: Partial<RoomTurn> }
  | { type: typeof ACTIONS.SET_MEDIA; payload: Partial<RoomMedia> }
  | { type: typeof ACTIONS.SET_PERMISSIONS; payload: Partial<RoomPermissions> }
  | { type: typeof ACTIONS.SET_NETWORK; payload: NetworkState }
  | { type: typeof ACTIONS.SET_ERROR; payload: string | null }
  | { type: typeof ACTIONS.SET_CONFIG; payload: unknown }
  | { type: typeof ACTIONS.SET_QUESTIONS; payload: unknown[] }
  | { type: typeof ACTIONS.SET_TRANSCRIPT; payload: unknown[] }
  | { type: typeof ACTIONS.ADD_TRANSCRIPT_ENTRY; payload: unknown }
  | { type: typeof ACTIONS.SET_REPORT; payload: unknown }
  | { type: typeof ACTIONS.SET_DRAFT_ANSWER; payload: string }
  | { type: typeof ACTIONS.SET_QUEUED_ANSWER; payload: unknown }
  | { type: typeof ACTIONS.INCREMENT_QUESTION; payload?: undefined }
  | { type: typeof ACTIONS.SET_FOLLOW_UP_DEPTH; payload: number }
  | { type: typeof ACTIONS.RESET_ROOM; payload?: undefined };

export function roomReducer(state: RoomState, action: RoomAction): RoomState {
  switch (action.type) {
    case ACTIONS.SET_PHASE:
      return { ...state, phase: action.payload };

    case ACTIONS.SET_CALL_STATE: {
      const newCall = action.payload;
      // Validate transition
      const validNext = VALID_TRANSITIONS[state.call] || [];
      if (newCall !== state.call && !validNext.includes(newCall) && newCall !== CALL_STATES.ENDED_EARLY) {
        console.warn(`Invalid state transition: ${state.call} → ${newCall}`);
        return state;
      }
      return { ...state, call: newCall };
    }

    case ACTIONS.SET_TURN:
      return { ...state, turn: { ...state.turn, ...action.payload } };

    case ACTIONS.SET_MEDIA:
      return { ...state, media: { ...state.media, ...action.payload } };

    case ACTIONS.SET_PERMISSIONS:
      return { ...state, permissions: { ...state.permissions, ...action.payload } };

    case ACTIONS.SET_NETWORK:
      return { ...state, network: action.payload };

    case ACTIONS.SET_ERROR:
      return { ...state, lastError: action.payload };

    case ACTIONS.SET_CONFIG:
      return { ...state, interviewConfig: action.payload };

    case ACTIONS.SET_QUESTIONS:
      return { ...state, questions: action.payload, turn: { ...state.turn, totalQuestions: action.payload.length } };

    case ACTIONS.SET_TRANSCRIPT:
      return { ...state, transcript: action.payload };

    case ACTIONS.ADD_TRANSCRIPT_ENTRY:
      return { ...state, transcript: [...state.transcript, action.payload] };

    case ACTIONS.SET_REPORT:
      return { ...state, report: action.payload, phase: 'report' };

    case ACTIONS.SET_DRAFT_ANSWER:
      return { ...state, draftAnswer: action.payload };

    case ACTIONS.SET_QUEUED_ANSWER:
      return { ...state, queuedAnswer: action.payload };

    case ACTIONS.INCREMENT_QUESTION:
      return {
        ...state,
        turn: {
          ...state.turn,
          questionIndex: state.turn.questionIndex + 1,
          followUpDepth: 0,
          isFollowUp: false,
        },
      };

    case ACTIONS.SET_FOLLOW_UP_DEPTH:
      return {
        ...state,
        turn: {
          ...state.turn,
          followUpDepth: action.payload,
          isFollowUp: action.payload > 0,
        },
      };

    case ACTIONS.RESET_ROOM:
      return createInitialRoomState();

    default:
      return state;
  }
}

// Helper to check if a state is a "live" call state
const LIVE_CALL_STATES: CallState[] = [
  CALL_STATES.CONNECTING,
  CALL_STATES.READY,
  CALL_STATES.SPEAKING,
  CALL_STATES.LISTENING,
  CALL_STATES.PROCESSING,
  CALL_STATES.NEXT_QUESTION,
  CALL_STATES.WRAPPING_UP,
  CALL_STATES.RECONNECTING,
  CALL_STATES.DEGRADED_READY,
];

export const isLiveCallState = (call: CallState): boolean => LIVE_CALL_STATES.includes(call);

// Helper to check if composer should be enabled
const COMPOSER_STATES: CallState[] = [CALL_STATES.LISTENING, CALL_STATES.ERROR_RETRY];

export const isComposerEnabled = (call: CallState): boolean => COMPOSER_STATES.includes(call);

// Helper to check if we can leave without confirm
export const canLeaveQuietly = (state: RoomState): boolean => state.transcript.length === 0 && state.turn.questionIndex === 0;