import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import type {
  Exercise,
  PerformedSet,
  SessionExercise,
  TargetSet,
  TemplateExercise,
  WorkoutSession,
  WorkoutTemplate,
} from '@/domain/workout/types';
import type { MissedBehavior, PeriodizationProgram, Schedule } from '@/domain/scheduling/types';
import { resolveDay, resolveRange } from '@/domain/scheduling/resolveDay';
import { analyseProgression, sessionVolume, estimate1RM } from '@/domain/progression/progression';
import { computeStreak } from '@/domain/streak';
import { todayISO, type ISODate } from '@/domain/scheduling/dateUtils';
import { registerExercises, exerciseName as registryName } from './exerciseRegistry';
import { SEED_SCHEDULE, SEED_SESSIONS, SEED_TEMPLATES } from './seed';
import { makeId } from './ids';
import { usePersistedReducer, type HydrateAction } from './persist';
import { track } from '@/services/analytics';
import { isDemoMode } from '@/config/env';

/**
 * Training store (§12, §66). Local-first source of truth for the whole training
 * domain: templates, schedule, periodization, sessions, body weight, streak and
 * training settings. Persisted so an in-progress workout survives reload/lock.
 * This is the swap-in point for Supabase repositories.
 */

export interface BodyWeightLog {
  id: string;
  date: ISODate;
  weightKg: number;
}

export interface TrainingSettings {
  weightUnit: 'kg' | 'lb';
  restDefaultSeconds: number;
  autoStartTimer: boolean;
  sounds: boolean;
  haptics: boolean;
  missedBehavior: MissedBehavior;
}

interface StoreState {
  templates: WorkoutTemplate[];
  schedule: Schedule | null;
  periodization: PeriodizationProgram | null;
  sessions: WorkoutSession[];
  bodyWeightLogs: BodyWeightLog[];
  customExercises: Exercise[];
  settings: TrainingSettings;
  activeSessionId: string | null;
  /** Ids deleted locally (tombstones) so a merge pull doesn't resurrect them (§32). */
  deletedIds: string[];
}

const defaultSettings: TrainingSettings = {
  weightUnit: 'kg',
  restDefaultSeconds: 90,
  autoStartTimer: true,
  sounds: true,
  haptics: true,
  missedBehavior: 'keep_calendar',
};

const demoInitialState: StoreState = {
  templates: SEED_TEMPLATES,
  schedule: SEED_SCHEDULE,
  periodization: null,
  sessions: SEED_SESSIONS,
  bodyWeightLogs: [
    { id: 'bw1', date: '2026-08-10', weightKg: 90.0 },
    { id: 'bw2', date: '2026-08-17', weightKg: 89.4 },
    { id: 'bw3', date: '2026-08-24', weightKg: 88.9 },
  ],
  customExercises: [],
  settings: defaultSettings,
  activeSessionId: null,
  deletedIds: [],
};

const emptyInitialState: StoreState = {
  templates: [],
  schedule: null,
  periodization: null,
  sessions: [],
  bodyWeightLogs: [],
  customExercises: [],
  settings: defaultSettings,
  activeSessionId: null,
  deletedIds: [],
};

// Real mode starts empty and hydrates from Supabase; demo mode uses local seed.
const initialState: StoreState = isDemoMode() ? demoInitialState : emptyInitialState;

type Action =
  | HydrateAction<StoreState>
  | { type: 'patch'; payload: Partial<StoreState> }
  | { type: 'upsertSession'; session: WorkoutSession }
  | { type: 'setTemplates'; templates: WorkoutTemplate[] };

function reducer(state: StoreState, action: Action): StoreState {
  switch (action.type) {
    case '@hydrate':
      return { ...state, ...action.payload, settings: { ...defaultSettings, ...action.payload.settings } };
    case 'patch':
      return { ...state, ...action.payload };
    case 'setTemplates':
      return { ...state, templates: action.templates };
    case 'upsertSession': {
      const idx = state.sessions.findIndex((s) => s.id === action.session.id);
      const sessions =
        idx >= 0
          ? state.sessions.map((s) => (s.id === action.session.id ? action.session : s))
          : [...state.sessions, action.session];
      return { ...state, sessions };
    }
    default:
      return state;
  }
}

function defaultTargetSets(rest: number): TargetSet[] {
  return Array.from({ length: 3 }, () => ({
    type: 'working' as const,
    repRangeMin: 8,
    repRangeMax: 12,
    restSeconds: rest,
  }));
}

interface StoreContextValue extends StoreState {
  hydrated: boolean;
  // reads
  getTemplate: (id: string) => WorkoutTemplate | undefined;
  planForRange: (start: ISODate, days: number) => ReturnType<typeof resolveRange>;
  planForDay: (date: ISODate) => ReturnType<typeof resolveDay>;
  activeSession: () => WorkoutSession | undefined;
  lastPerformance: (exerciseId: string, beforeDate?: ISODate) => PerformedSet[] | null;
  bestSet: (exerciseId: string) => PerformedSet | null;
  best1RM: (exerciseId: string) => number;
  progressionFor: (templateId: string, exerciseId: string) => ReturnType<typeof analyseProgression>;
  sessionsForTemplate: (templateId: string) => WorkoutSession[];
  completedSessions: () => WorkoutSession[];
  streak: () => number;
  // session lifecycle
  startSession: (templateId: string, date?: ISODate) => WorkoutSession;
  updateSet: (sessionId: string, exerciseId: string, setId: string, patch: Partial<PerformedSet>) => void;
  addSet: (sessionId: string, exerciseId: string) => void;
  removeSet: (sessionId: string, exerciseId: string, setId: string) => void;
  substituteToday: (sessionId: string, sessionExerciseId: string, newExerciseId: string, reason?: string) => void;
  finishSession: (sessionId: string, meta?: { feeling?: WorkoutSession['feeling']; note?: string }) => WorkoutSession | undefined;
  discardActiveSession: () => void;
  // template CRUD
  createTemplate: (name: string, label?: string) => WorkoutTemplate;
  updateTemplateMeta: (id: string, patch: { name?: string; label?: string }) => void;
  deleteTemplate: (id: string) => void;
  duplicateTemplate: (id: string) => WorkoutTemplate | undefined;
  addTemplateExercise: (templateId: string, exerciseId: string) => void;
  removeTemplateExercise: (templateId: string, teId: string) => void;
  reorderTemplateExercise: (templateId: string, teId: string, dir: -1 | 1) => void;
  updateTemplateExercise: (templateId: string, teId: string, patch: Partial<TemplateExercise>) => void;
  substitutePermanent: (templateId: string, teId: string, newExerciseId: string) => void;
  setSuperset: (templateId: string, teIds: string[], group: string | null) => void;
  // scheduling
  setSchedule: (schedule: Schedule) => void;
  setPeriodization: (program: PeriodizationProgram | null) => void;
  // body & settings
  addBodyWeight: (weightKg: number, date?: ISODate) => void;
  updateSettings: (patch: Partial<TrainingSettings>) => void;
  addCustomExercise: (ex: Omit<Exercise, 'id' | 'isCustom'>) => Exercise;
  /** Replace slices from a remote pull (sync engine). */
  replaceState: (partial: Partial<StoreState>) => void;
  /** Raw persisted slices, for the sync engine to push. */
  snapshot: () => StoreState;
  /** Clear delete tombstones after a successful push. */
  clearDeleted: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // Demo and real data are persisted under separate keys so they never mix.
  const persistKey = isDemoMode() ? 'fittrack.training.demo' : 'fittrack.training.real';
  const [state, dispatch, hydrated] = usePersistedReducer(persistKey, reducer, initialState, 3);

  // Keep the exercise registry in sync with custom exercises.
  useEffect(() => {
    registerExercises(state.customExercises);
  }, [state.customExercises]);

  const patch = useCallback((p: Partial<StoreState>) => dispatch({ type: 'patch', payload: p }), [dispatch]);

  const getTemplate = useCallback(
    (id: string) => state.templates.find((t) => t.id === id),
    [state.templates],
  );

  const completedWorkoutDates = useMemo(
    () => state.sessions.filter((s) => s.status === 'completed').map((s) => s.date),
    [state.sessions],
  );

  const planForRange = useCallback(
    (start: ISODate, days: number) =>
      state.schedule
        ? resolveRange(start, days, { schedule: state.schedule, periodization: state.periodization, completedWorkoutDates })
        : [],
    [state.schedule, state.periodization, completedWorkoutDates],
  );

  const planForDay = useCallback(
    (date: ISODate) =>
      state.schedule
        ? resolveDay(date, { schedule: state.schedule, periodization: state.periodization, completedWorkoutDates })
        : { date, templateIds: [], isRest: true, periodization: null },
    [state.schedule, state.periodization, completedWorkoutDates],
  );

  const activeSession = useCallback(
    () => state.sessions.find((s) => s.id === state.activeSessionId),
    [state.sessions, state.activeSessionId],
  );

  const lastPerformance = useCallback(
    (exerciseId: string, beforeDate?: ISODate): PerformedSet[] | null => {
      const candidates = state.sessions
        .filter((s) => s.status === 'completed' && (!beforeDate || s.date < beforeDate))
        .sort((a, b) => (a.date < b.date ? 1 : -1));
      for (const s of candidates) {
        const ex = s.exercises.find((e) => e.performedExerciseId === exerciseId);
        if (ex) {
          const done = ex.sets.filter((st) => st.completed && st.type === 'working');
          if (done.length) return done;
        }
      }
      return null;
    },
    [state.sessions],
  );

  const bestSet = useCallback(
    (exerciseId: string): PerformedSet | null => {
      let best: PerformedSet | null = null;
      let best1rm = -1;
      for (const s of state.sessions) {
        for (const ex of s.exercises) {
          if (ex.performedExerciseId !== exerciseId) continue;
          for (const set of ex.sets) {
            if (!set.completed || set.weight == null || set.reps == null) continue;
            const e = estimate1RM(set.weight, set.reps);
            if (e > best1rm) {
              best1rm = e;
              best = set;
            }
          }
        }
      }
      return best;
    },
    [state.sessions],
  );

  const best1RM = useCallback(
    (exerciseId: string): number => {
      const b = bestSet(exerciseId);
      return b && b.weight != null && b.reps != null ? estimate1RM(b.weight, b.reps) : 0;
    },
    [bestSet],
  );

  const progressionFor = useCallback(
    (templateId: string, exerciseId: string) => {
      const tpl = state.templates.find((t) => t.id === templateId);
      const te = tpl?.exercises.find((e) => e.exerciseId === exerciseId);
      const last = lastPerformance(exerciseId);
      return analyseProgression(last ?? [], te?.targetSets ?? []);
    },
    [state.templates, lastPerformance],
  );

  const sessionsForTemplate = useCallback(
    (templateId: string) =>
      state.sessions
        .filter((s) => s.templateId === templateId && s.status === 'completed')
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [state.sessions],
  );

  const completedSessions = useCallback(
    () => state.sessions.filter((s) => s.status === 'completed').sort((a, b) => (a.date < b.date ? 1 : -1)),
    [state.sessions],
  );

  const streak = useCallback(() => {
    const done = new Set(completedWorkoutDates);
    return computeStreak({
      today: todayISO(),
      didWorkout: (d) => done.has(d),
      isRestDay: (d) => planForDay(d).isRest,
    });
  }, [completedWorkoutDates, planForDay]);

  // --- session lifecycle -----------------------------------------------------

  const startSession = useCallback(
    (templateId: string, date: ISODate = todayISO()): WorkoutSession => {
      const tpl = state.templates.find((t) => t.id === templateId)!;
      const exercises: SessionExercise[] = tpl.exercises
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((te) => {
          const prev = lastPerformance(te.exerciseId, date);
          const sets: PerformedSet[] = te.targetSets.map((ts, i) => {
            const ref = prev?.[i] ?? prev?.[prev.length - 1];
            return { id: makeId('ps'), type: ts.type, weight: ref?.weight, reps: undefined, completed: false };
          });
          return {
            id: makeId('se'),
            plannedExerciseId: te.exerciseId,
            performedExerciseId: te.exerciseId,
            order: te.order,
            supersetGroup: te.supersetGroup ?? null,
            sets,
            notes: te.notes,
          };
        });
      const session: WorkoutSession = {
        id: makeId('sess'),
        templateId,
        templateName: tpl.name,
        date,
        startedAt: new Date().toISOString(),
        status: 'in_progress',
        exercises,
      };
      dispatch({ type: 'upsertSession', session });
      patch({ activeSessionId: session.id });
      track('workout_started');
      return session;
    },
    [state.templates, lastPerformance, dispatch, patch],
  );

  const withSession = useCallback(
    (sessionId: string, fn: (s: WorkoutSession) => WorkoutSession) => {
      const s = state.sessions.find((x) => x.id === sessionId);
      if (s) dispatch({ type: 'upsertSession', session: fn(s) });
    },
    [state.sessions, dispatch],
  );

  const updateSet: StoreContextValue['updateSet'] = useCallback(
    (sessionId, exerciseId, setId, p) => {
      withSession(sessionId, (s) => ({
        ...s,
        exercises: s.exercises.map((ex) =>
          ex.id !== exerciseId ? ex : { ...ex, sets: ex.sets.map((st) => (st.id === setId ? { ...st, ...p } : st)) },
        ),
      }));
    },
    [withSession],
  );

  const addSet: StoreContextValue['addSet'] = useCallback(
    (sessionId, exerciseId) => {
      withSession(sessionId, (s) => ({
        ...s,
        exercises: s.exercises.map((ex) => {
          if (ex.id !== exerciseId) return ex;
          const last = ex.sets[ex.sets.length - 1];
          return {
            ...ex,
            sets: [...ex.sets, { id: makeId('ps'), type: 'working', weight: last?.weight, reps: undefined, completed: false }],
          };
        }),
      }));
    },
    [withSession],
  );

  const removeSet: StoreContextValue['removeSet'] = useCallback(
    (sessionId, exerciseId, setId) => {
      withSession(sessionId, (s) => ({
        ...s,
        exercises: s.exercises.map((ex) =>
          ex.id !== exerciseId ? ex : { ...ex, sets: ex.sets.filter((st) => st.id !== setId) },
        ),
      }));
    },
    [withSession],
  );

  const substituteToday: StoreContextValue['substituteToday'] = useCallback(
    (sessionId, sessionExerciseId, newExerciseId, reason) => {
      withSession(sessionId, (s) => ({
        ...s,
        exercises: s.exercises.map((ex) => {
          if (ex.id !== sessionExerciseId) return ex;
          const prev = lastPerformance(newExerciseId, s.date);
          return {
            ...ex,
            performedExerciseId: newExerciseId,
            substitutionReason: reason,
            sets: ex.sets.map((st, i) => ({ ...st, weight: prev?.[i]?.weight ?? undefined, reps: undefined, completed: false })),
          };
        }),
      }));
    },
    [withSession, lastPerformance],
  );

  const finishSession: StoreContextValue['finishSession'] = useCallback(
    (sessionId, meta) => {
      const s = state.sessions.find((x) => x.id === sessionId);
      if (!s) return undefined;
      const finished: WorkoutSession = {
        ...s,
        status: 'completed',
        finishedAt: new Date().toISOString(),
        feeling: meta?.feeling ?? s.feeling,
        note: meta?.note ?? s.note,
      };
      dispatch({ type: 'upsertSession', session: finished });
      patch({ activeSessionId: null });
      track('workout_finished');
      return finished;
    },
    [state.sessions, dispatch, patch],
  );

  const discardActiveSession = useCallback(() => {
    if (!state.activeSessionId) return;
    patch({
      sessions: state.sessions.filter((s) => s.id !== state.activeSessionId),
      activeSessionId: null,
    });
  }, [state.activeSessionId, state.sessions, patch]);

  // --- template CRUD ---------------------------------------------------------

  const setTemplates = useCallback((templates: WorkoutTemplate[]) => dispatch({ type: 'setTemplates', templates }), [dispatch]);

  const createTemplate = useCallback(
    (name: string, label?: string): WorkoutTemplate => {
      const tpl: WorkoutTemplate = { id: makeId('tpl'), name, label, exercises: [] };
      setTemplates([...state.templates, tpl]);
      track('workout_created');
      return tpl;
    },
    [state.templates, setTemplates],
  );

  const mapTemplate = useCallback(
    (id: string, fn: (t: WorkoutTemplate) => WorkoutTemplate) =>
      setTemplates(state.templates.map((t) => (t.id === id ? fn(t) : t))),
    [state.templates, setTemplates],
  );

  const updateTemplateMeta: StoreContextValue['updateTemplateMeta'] = useCallback(
    (id, p) => mapTemplate(id, (t) => ({ ...t, ...p })),
    [mapTemplate],
  );

  const deleteTemplate = useCallback(
    (id: string) => patch({ templates: state.templates.filter((t) => t.id !== id), deletedIds: [...state.deletedIds, id] }),
    [state.templates, state.deletedIds, patch],
  );

  const duplicateTemplate = useCallback(
    (id: string): WorkoutTemplate | undefined => {
      const src = state.templates.find((t) => t.id === id);
      if (!src) return undefined;
      const copy: WorkoutTemplate = {
        ...src,
        id: makeId('tpl'),
        name: `${src.name} (cópia)`,
        exercises: src.exercises.map((e) => ({ ...e, id: makeId('te') })),
      };
      setTemplates([...state.templates, copy]);
      return copy;
    },
    [state.templates, setTemplates],
  );

  const addTemplateExercise: StoreContextValue['addTemplateExercise'] = useCallback(
    (templateId, exerciseId) => {
      mapTemplate(templateId, (t) => ({
        ...t,
        exercises: [
          ...t.exercises,
          { id: makeId('te'), exerciseId, order: t.exercises.length, targetSets: defaultTargetSets(state.settings.restDefaultSeconds) },
        ],
      }));
      track('exercise_added');
    },
    [mapTemplate, state.settings.restDefaultSeconds],
  );

  const removeTemplateExercise: StoreContextValue['removeTemplateExercise'] = useCallback(
    (templateId, teId) =>
      mapTemplate(templateId, (t) => ({
        ...t,
        exercises: t.exercises.filter((e) => e.id !== teId).map((e, i) => ({ ...e, order: i })),
      })),
    [mapTemplate],
  );

  const reorderTemplateExercise: StoreContextValue['reorderTemplateExercise'] = useCallback(
    (templateId, teId, dir) =>
      mapTemplate(templateId, (t) => {
        const list = [...t.exercises].sort((a, b) => a.order - b.order);
        const i = list.findIndex((e) => e.id === teId);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return t;
        [list[i], list[j]] = [list[j]!, list[i]!];
        return { ...t, exercises: list.map((e, idx) => ({ ...e, order: idx })) };
      }),
    [mapTemplate],
  );

  const updateTemplateExercise: StoreContextValue['updateTemplateExercise'] = useCallback(
    (templateId, teId, p) =>
      mapTemplate(templateId, (t) => ({
        ...t,
        exercises: t.exercises.map((e) => (e.id === teId ? { ...e, ...p } : e)),
      })),
    [mapTemplate],
  );

  const substitutePermanent: StoreContextValue['substitutePermanent'] = useCallback(
    (templateId, teId, newExerciseId) =>
      mapTemplate(templateId, (t) => ({
        ...t,
        exercises: t.exercises.map((e) => (e.id === teId ? { ...e, exerciseId: newExerciseId } : e)),
      })),
    [mapTemplate],
  );

  const setSuperset: StoreContextValue['setSuperset'] = useCallback(
    (templateId, teIds, group) =>
      mapTemplate(templateId, (t) => ({
        ...t,
        exercises: t.exercises.map((e) => (teIds.includes(e.id) ? { ...e, supersetGroup: group } : e)),
      })),
    [mapTemplate],
  );

  // --- scheduling / periodization -------------------------------------------

  const setSchedule = useCallback((schedule: Schedule) => patch({ schedule }), [patch]);
  const setPeriodization = useCallback((program: PeriodizationProgram | null) => patch({ periodization: program }), [patch]);

  // --- body weight / settings / custom exercises ----------------------------

  const addBodyWeight: StoreContextValue['addBodyWeight'] = useCallback(
    (weightKg, date = todayISO()) => {
      const others = state.bodyWeightLogs.filter((l) => l.date !== date);
      patch({ bodyWeightLogs: [...others, { id: makeId('bw'), date, weightKg }].sort((a, b) => (a.date < b.date ? -1 : 1)) });
    },
    [state.bodyWeightLogs, patch],
  );

  const updateSettings: StoreContextValue['updateSettings'] = useCallback(
    (p) => patch({ settings: { ...state.settings, ...p } }),
    [state.settings, patch],
  );

  const addCustomExercise: StoreContextValue['addCustomExercise'] = useCallback(
    (ex) => {
      const created: Exercise = { ...ex, id: makeId('cex'), isCustom: true };
      registerExercises([created]);
      patch({ customExercises: [...state.customExercises, created] });
      return created;
    },
    [state.customExercises, patch],
  );

  const replaceState = useCallback((partial: Partial<StoreState>) => patch(partial), [patch]);
  const snapshot = useCallback(() => state, [state]);
  const clearDeleted = useCallback(() => patch({ deletedIds: [] }), [patch]);

  const value = useMemo<StoreContextValue>(
    () => ({
      ...state,
      hydrated,
      getTemplate,
      planForRange,
      planForDay,
      activeSession,
      lastPerformance,
      bestSet,
      best1RM,
      progressionFor,
      sessionsForTemplate,
      completedSessions,
      streak,
      startSession,
      updateSet,
      addSet,
      removeSet,
      substituteToday,
      finishSession,
      discardActiveSession,
      createTemplate,
      updateTemplateMeta,
      deleteTemplate,
      duplicateTemplate,
      addTemplateExercise,
      removeTemplateExercise,
      reorderTemplateExercise,
      updateTemplateExercise,
      substitutePermanent,
      setSuperset,
      setSchedule,
      setPeriodization,
      addBodyWeight,
      updateSettings,
      addCustomExercise,
      replaceState,
      snapshot,
      clearDeleted,
    }),
    [
      state, hydrated, getTemplate, planForRange, planForDay, activeSession, lastPerformance, bestSet, best1RM,
      progressionFor, sessionsForTemplate, completedSessions, streak, startSession, updateSet, addSet, removeSet,
      substituteToday, finishSession, discardActiveSession, createTemplate, updateTemplateMeta, deleteTemplate,
      duplicateTemplate, addTemplateExercise, removeTemplateExercise, reorderTemplateExercise, updateTemplateExercise,
      substitutePermanent, setSuperset, setSchedule, setPeriodization, addBodyWeight, updateSettings, addCustomExercise,
      replaceState, snapshot, clearDeleted,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

export { sessionVolume };
export const exerciseName = registryName;
