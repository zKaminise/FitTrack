import type { Club, ClubMember, Post, Profile } from './appTypes';

/** Current demo user (§ DADOS DEMO). Matches the demo auth account. */
export const DEMO_PROFILE: Profile = {
  userId: 'demo-user',
  username: 'gabriel',
  name: 'Gabriel',
  bio: 'Treinando por consistência, não por perfeição.',
  avatarUrl: null,
  isPrivate: false,
};

/** A few other users so the social graph is walkable. */
export const DEMO_USERS: Profile[] = [
  { userId: 'u_ana', username: 'ana.fit', name: 'Ana Souza', bio: 'Corrida & força', avatarUrl: null, isPrivate: false },
  { userId: 'u_bruno', username: 'bruno.lift', name: 'Bruno Lima', bio: 'Powerlifter', avatarUrl: null, isPrivate: false },
  { userId: 'u_carla', username: 'carla.move', name: 'Carla Dias', bio: 'Mobilidade', avatarUrl: null, isPrivate: true },
];

export const DEMO_CLUBS: Club[] = [
  {
    id: 'club_hipertrofia',
    ownerId: 'u_bruno',
    name: 'Hipertrofia BR',
    description: 'Comunidade focada em ganho de massa muscular.',
    category: 'hipertrofia',
    isPrivate: false,
    autoApprove: true,
    memberLimit: null,
    rules: 'Respeito sempre. Sem spam.',
    createdAt: '2026-07-01T12:00:00.000Z',
  },
  {
    id: 'club_corrida',
    ownerId: 'u_ana',
    name: 'Clube da Corrida',
    description: 'Bora correr! Check-ins diários.',
    category: 'corrida',
    isPrivate: false,
    autoApprove: true,
    memberLimit: 500,
    rules: 'Poste seus treinos de corrida.',
    createdAt: '2026-07-15T12:00:00.000Z',
  },
];

export const DEMO_CLUB_MEMBERS: ClubMember[] = [
  { clubId: 'club_hipertrofia', userId: 'u_bruno', userName: 'Bruno Lima', role: 'owner', approved: true },
  { clubId: 'club_hipertrofia', userId: 'u_ana', userName: 'Ana Souza', role: 'member', approved: true },
  { clubId: 'club_corrida', userId: 'u_ana', userName: 'Ana Souza', role: 'owner', approved: true },
];

export const DEMO_POSTS: Post[] = [
  {
    id: 'post_1',
    authorId: 'u_ana',
    authorName: 'Ana Souza',
    body: 'Fechei 5 km hoje em 27min. Progresso é progresso! 🏃‍♀️',
    kind: 'workout',
    visibility: 'public',
    clubId: null,
    createdAt: '2026-08-23T11:00:00.000Z',
    likedBy: ['u_bruno'],
    comments: [
      { id: 'c1', authorId: 'u_bruno', authorName: 'Bruno Lima', body: 'Voando! 🔥', createdAt: '2026-08-23T11:30:00.000Z' },
    ],
  },
  {
    id: 'post_2',
    authorId: 'u_bruno',
    authorName: 'Bruno Lima',
    body: 'Novo PR no agachamento: 160 kg x 3. ⭐',
    kind: 'record',
    visibility: 'public',
    clubId: 'club_hipertrofia',
    createdAt: '2026-08-22T18:00:00.000Z',
    likedBy: ['u_ana', 'demo-user'],
    comments: [],
  },
];
