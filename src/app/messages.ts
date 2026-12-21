import { createT } from '@/lib';

const en = {
  appTitle: 'Board Games',
  game: 'Game',
  players: 'Players',
  fewerPlayers: 'Fewer players',
  morePlayers: 'More players',
  createRoom: 'Create room',
  creating: 'Creating…',
  createFailed: 'Could not create room',
  shareLink: 'Share this link with friends:',
  yourName: 'Your name',
  defaultPlayerName: 'Player',
  join: 'Join',
  joining: 'Joining…',
  joinFailed: 'Room full or not found',
  crashTitle: 'Something broke.',
  reload: 'Reload',
} as const;

export const t = createT(en);
