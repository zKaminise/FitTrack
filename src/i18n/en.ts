import type { Strings } from './index';

/** English strings (§39). Mirrors the pt-BR shape. */
export const en: Strings = {
  app: { name: 'FitTrack' },
  tabs: { feed: 'Feed', workouts: 'Workouts', clubs: 'Clubs', meals: 'Meals', profile: 'Profile' },
  weekday: { short: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] },
  today: {
    title: "Today's workout",
    rest: 'Today is a rest day',
    nextWorkout: 'Next workout',
    lastWorkout: 'Last workout',
    start: 'Start workout',
    exercisesCount: (n: number) => `${n} ${n === 1 ? 'exercise' : 'exercises'}`,
    estimate: (min: number) => `Estimate: ${min} min`,
    noProgram: "You haven't created any workout yet.",
    noProgramHint: 'Build your first program and start tracking your progress.',
    createWorkout: 'Create workout',
  },
  session: {
    previous: 'Previous', weight: 'Weight', reps: 'Reps', set: 'Set', lastTime: 'Last time', bestSet: 'Best set',
    addSet: 'Add set', finish: 'Finish workout', rest: 'Rest', skip: 'Skip', substituteToday: 'Substitute today only',
    substitutedFrom: (name: string) => `Substituting: ${name}`, nextExercise: 'Next exercise', done: 'Done',
    completed: 'Workout completed', duration: 'Duration', volume: 'Total volume', prs: 'New records',
    howWas: 'How was the workout?', hard: 'Very hard', normal: 'Normal', great: 'Great', newPR: 'New personal record',
  },
  progression: {
    increase: 'Ready to progress load', maintain: 'Keep the load', reduce: 'Consider reducing the load',
    suggestionTitle: 'Suggestion for today', apply: 'Apply suggestion', keep: 'Keep my workout',
  },
  disclaimer:
    'App suggestions are informational and do not replace evaluation by a physician, nutritionist or fitness professional.',
  common: {
    cancel: 'Cancel', confirm: 'Confirm', save: 'Save', search: 'Search exercise...', all: 'All',
    myExercises: 'My exercises', empty: 'Nothing here yet.', loading: 'Loading...', error: 'Something went wrong.', retry: 'Try again',
  },
  feed: {
    explore: 'Explore', following: 'Following', clubs: 'Clubs', emptyFollowing: 'No posts here yet.',
    emptyFollowingHint: 'When people you follow post something, it will show up here.',
  },
  clubs: {
    explore: 'Explore', mine: 'My clubs', join: 'Join a club',
    joinHint: 'Connect with people who train with you and follow members’ posts.',
    exploreClubs: 'Explore clubs', create: 'Create club',
  },
  meals: {
    calories: 'Calories', protein: 'Protein', carbs: 'Carbs', fat: 'Fat', consumed: 'Consumed', goal: 'Goal', weight: 'Weight',
  },
  profile: {
    followers: 'Followers', following: 'Following', workouts: 'Workouts', streak: 'Streak', settings: 'Settings', edit: 'Edit profile',
  },
};
