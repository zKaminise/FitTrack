import type { Strings } from './index';

/** Spanish strings (§39). Mirrors the pt-BR shape. */
export const es: Strings = {
  app: { name: 'FitTrack' },
  tabs: { feed: 'Feed', workouts: 'Entrenos', clubs: 'Clubes', meals: 'Comidas', profile: 'Perfil' },
  weekday: { short: ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'] },
  today: {
    title: 'Entreno de hoy',
    rest: 'Hoy es descanso',
    nextWorkout: 'Próximo entreno',
    lastWorkout: 'Último entreno',
    start: 'Iniciar entreno',
    exercisesCount: (n: number) => `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}`,
    estimate: (min: number) => `Estimado: ${min} min`,
    noProgram: 'Aún no creaste ningún entreno.',
    noProgramHint: 'Arma tu primer programa y empieza a seguir tu evolución.',
    createWorkout: 'Crear entreno',
  },
  session: {
    previous: 'Anterior', weight: 'Peso', reps: 'Reps', set: 'Serie', lastTime: 'Última vez', bestSet: 'Mejor serie',
    addSet: 'Agregar serie', finish: 'Finalizar entreno', rest: 'Descanso', skip: 'Saltar', substituteToday: 'Sustituir solo hoy',
    substitutedFrom: (name: string) => `Sustituyendo: ${name}`, nextExercise: 'Próximo ejercicio', done: 'Hecho',
    completed: 'Entreno completado', duration: 'Duración', volume: 'Volumen total', prs: 'Nuevos récords',
    howWas: '¿Cómo estuvo el entreno?', hard: 'Muy difícil', normal: 'Normal', great: 'Muy bueno', newPR: 'Nuevo récord personal',
  },
  progression: {
    increase: 'Listo para progresar la carga', maintain: 'Mantén la carga', reduce: 'Considera reducir la carga',
    suggestionTitle: 'Sugerencia para hoy', apply: 'Aplicar sugerencia', keep: 'Mantener mi entreno',
  },
  disclaimer:
    'Las sugerencias de la app son informativas y no sustituyen la evaluación de un médico, nutricionista o profesional de educación física.',
  common: {
    cancel: 'Cancelar', confirm: 'Confirmar', save: 'Guardar', search: 'Buscar ejercicio...', all: 'Todos',
    myExercises: 'Mis ejercicios', empty: 'Nada por aquí todavía.', loading: 'Cargando...', error: 'Algo salió mal.', retry: 'Reintentar',
  },
  feed: {
    explore: 'Explorar', following: 'Siguiendo', clubs: 'Clubes', emptyFollowing: 'Aún no hay publicaciones.',
    emptyFollowingHint: 'Cuando las personas que sigues publiquen algo, aparecerá aquí.',
  },
  clubs: {
    explore: 'Explorar', mine: 'Mis clubes', join: 'Únete a un club',
    joinHint: 'Conéctate con personas que entrenan contigo y sigue las publicaciones de los miembros.',
    exploreClubs: 'Explorar clubes', create: 'Crear club',
  },
  meals: {
    calories: 'Calorías', protein: 'Proteínas', carbs: 'Carbohidratos', fat: 'Grasas', consumed: 'Consumidas', goal: 'Meta', weight: 'Peso',
  },
  profile: {
    followers: 'Seguidores', following: 'Siguiendo', workouts: 'Entrenos', streak: 'Racha', settings: 'Configuración', edit: 'Editar perfil',
  },
};
