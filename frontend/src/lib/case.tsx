/**
 * The current check lives in sessionStorage: it survives a refresh and disappears when the tab closes.
 * localStorage only ever holds the keys of cases the user chose to save, never the answers.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { emptyValues, type FormValues } from "./form";
import type { AnalysisResult, CaseCreated } from "./types";

const DRAFT_KEY = "bantudata:draft";
const SAVED_KEY = "bantudata:saved";

interface State {
  values: FormValues;
  result: AnalysisResult | null;
  simulation: boolean;
}

const initial: State = { values: emptyValues, result: null, simulation: false };

function load(): State {
  try {
    const stored = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");
    return stored ? { ...initial, ...stored, values: { ...emptyValues, ...stored.values } } : initial;
  } catch {
    return initial;
  }
}

interface CaseContextValue extends State {
  update: (patch: Partial<State>) => void;
  reset: () => void;
}

const CaseContext = createContext<CaseContextValue | null>(null);

export function CaseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(load);
  const actions = useMemo(
    () => ({
      update: (patch: Partial<State>) =>
        setState((previous) => {
          const next = { ...previous, ...patch };
          sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
          return next;
        }),
      reset: () => {
        sessionStorage.removeItem(DRAFT_KEY);
        setState(initial);
      },
    }),
    [],
  );
  return <CaseContext.Provider value={{ ...state, ...actions }}>{children}</CaseContext.Provider>;
}

export function useCase() {
  const context = useContext(CaseContext);
  if (!context) throw new Error("CaseProvider is missing");
  return context;
}

export function savedCases(): CaseCreated[] {
  try {
    const list: CaseCreated[] = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
    return list.filter((c) => new Date(c.expires_at) > new Date());
  } catch {
    return [];
  }
}

export function storeSavedCases(list: CaseCreated[]) {
  localStorage.setItem(SAVED_KEY, JSON.stringify(list));
}
