import { useSyncExternalStore } from "react";
import { buildSeed, STATE_VERSION } from "@/data/seed";
import type { DemoState, User } from "@/data/types";

// ── Repository ──────────────────────────────────────────────────────────────
// The UI only talks to the store through actions. In production this repository
// is replaced by Lovable Cloud queries protected by row-level security; the
// action names map 1:1 to server functions (see README → "Production mapping").

export interface DemoRepository {
  load(): DemoState | null;
  save(state: DemoState): void;
  clear(): void;
}

const KEY = "plecs-portal-demo";

export const localRepository: DemoRepository = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as DemoState;
      return parsed.version === STATE_VERSION ? parsed : null;
    } catch {
      return null;
    }
  },
  save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or unavailable: keep working in memory */
    }
  },
  clear() {
    localStorage.removeItem(KEY);
  },
};

// ── Store ───────────────────────────────────────────────────────────────────
let repo: DemoRepository = localRepository;
let state: DemoState = repo.load() ?? buildSeed();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function getState() {
  return state;
}

/** Apply a mutation to a draft copy, persist, and notify subscribers. */
export function mutate<T>(fn: (draft: DemoState) => T): T {
  const draft = structuredClone(state);
  const result = fn(draft);
  state = draft;
  repo.save(state);
  emit();
  return result;
}

export function resetDemo() {
  state = buildSeed();
  repo.save(state);
  emit();
}

export function useDemo(): DemoState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

// Keep tabs in sync (e.g. parent view in one tab, practitioner in another)
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      const next = repo.load();
      if (next) {
        state = next;
        emit();
      }
    }
    if (e.key === PERSONA_KEY) {
      persona = localStorage.getItem(PERSONA_KEY) ?? DEFAULT_PERSONA;
      emitPersona();
    }
  });
}
// first load: persist the seed so a refresh keeps the same generated data
repo.save(state);

// ── Demo session (persona) ──────────────────────────────────────────────────
const PERSONA_KEY = "plecs-portal-demo-persona";
const DEFAULT_PERSONA = "u-sarah";
let persona: string = (typeof localStorage !== "undefined" && localStorage.getItem(PERSONA_KEY)) || DEFAULT_PERSONA;
const personaListeners = new Set<() => void>();
const emitPersona = () => personaListeners.forEach((l) => l());

export function setPersona(userId: string) {
  persona = userId;
  localStorage.setItem(PERSONA_KEY, userId);
  emitPersona();
}

export function usePersonaId() {
  return useSyncExternalStore(
    (cb) => {
      personaListeners.add(cb);
      return () => personaListeners.delete(cb);
    },
    () => persona,
  );
}

export function useCurrentUser(): User {
  const s = useDemo();
  const id = usePersonaId();
  return s.users.find((u) => u.id === id) ?? s.users.find((u) => u.id === DEFAULT_PERSONA)!;
}

export function setRepository(r: DemoRepository) {
  repo = r;
  state = r.load() ?? buildSeed();
  emit();
}
