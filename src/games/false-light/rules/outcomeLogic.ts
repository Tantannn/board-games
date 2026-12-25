import { MIN_VOTES_TO_DROWN, type Role } from '../constants';
import type { Outcome, Team } from '../types';

export interface FinalTable {
  readonly order: readonly string[];
  readonly cards: Readonly<Record<string, Role>>;
  readonly echoRole: Role | null;
  readonly votes: Readonly<Record<string, string>>;
}

/** The Echo card counts as what it copied, whoever holds it. Never used (it lay in the tide): an Islander. */
export const finalRole = (card: Role | undefined, echoRole: Role | null): Role => {
  if (card === undefined) return 'islander';
  return card === 'echo' ? echoRole ?? 'islander' : card;
};

export const countVotes = (votes: Readonly<Record<string, string>>): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const target of Object.values(votes)) counts[target] = (counts[target] ?? 0) + 1;
  return counts;
};

/** Everyone tied for the most votes, as long as that is at least two votes. */
export const votedOut = (order: readonly string[], votes: Readonly<Record<string, string>>): string[] => {
  const counts = countVotes(votes);
  const most = Math.max(0, ...Object.values(counts));
  return most < MIN_VOTES_TO_DROWN ? [] : order.filter((id) => counts[id] === most);
};

const winningTeams = (inPlay: readonly Role[], drowned: readonly Role[]): Team[] => {
  const teams: Team[] = [];
  const captainDrowned = drowned.includes('captain');
  const wreckerDrowned = drowned.includes('wrecker');
  if (captainDrowned) teams.push('captain');
  if (wreckerDrowned) teams.push('village');
  // A drowned Captain without a drowned Wrecker wins alone.
  if (captainDrowned || wreckerDrowned) return teams;
  if (inPlay.includes('wrecker')) return ['wreckers'];
  if (drowned.length === 0 || drowned.includes('smuggler')) return ['village'];
  return inPlay.includes('smuggler') ? ['wreckers'] : [];
};

const teamOf = (role: Role): Team => {
  if (role === 'wrecker' || role === 'smuggler') return 'wreckers';
  return role === 'captain' ? 'captain' : 'village';
};

export const resolveOutcome = ({ order, cards, echoRole, votes }: FinalTable): Outcome => {
  const roleOf = (id: string): Role => finalRole(cards[id], echoRole);
  const voted = votedOut(order, votes);
  // A drowning Harpooner takes their own vote target along; the list grows while we walk it, so shots can chain.
  const drowned = [...voted];
  for (const id of drowned) {
    const target = votes[id];
    if (roleOf(id) === 'harpooner' && target !== undefined && !drowned.includes(target)) drowned.push(target);
  }
  const teams = winningTeams(order.map(roleOf), drowned.map(roleOf));
  const winners = order.filter((id) => {
    const team = teamOf(roleOf(id));
    // Each Captain plays alone: only the ones who drowned win.
    return teams.includes(team) && (team !== 'captain' || drowned.includes(id));
  });
  return { voted, drowned, teams, winners };
};
