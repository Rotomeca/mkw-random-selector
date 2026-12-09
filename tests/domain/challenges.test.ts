import { describe, expect, it } from 'vitest';
import type { Challenge } from '../../src/domain/Challenge';
import { parseChallenges } from '../../src/domain/ChallengeParser';
import { DrawService } from '../../src/domain/DrawService';
import { EMPTY_DRAW_STATE } from '../../src/domain/DrawState';
import { StrategyRegistry } from '../../src/domain/strategies/StrategyRegistry';
import { makeCourses } from '../fixtures';

const challenges: Challenge[] = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
  { id: 'c', label: 'C' },
];
const pool = makeCourses(4);
const serviceWith = (value: number): DrawService =>
  new DrawService(StrategyRegistry.createDefault(), () => value, challenges);

describe('défi aléatoire', () => {
  it.each([0, 0.9999999])('reste dans la liste pour un aléa de %s', (value) => {
    const { challenge } = serviceWith(value).plan(pool, EMPTY_DRAW_STATE, 'pure', true);
    expect(challenge).not.toBeNull();
    expect(challenges).toContainEqual(challenge);
  });

  it('couvre toute la liste : 0 donne le premier, 0,999… le dernier', () => {
    expect(serviceWith(0).plan(pool, EMPTY_DRAW_STATE, 'pure', true).challenge?.id).toBe('a');
    expect(serviceWith(0.9999999).plan(pool, EMPTY_DRAW_STATE, 'pure', true).challenge?.id).toBe('c');
  });

  it('donne null quand l’option est désactivée ou sans défi défini', () => {
    expect(serviceWith(0.5).plan(pool, EMPTY_DRAW_STATE, 'pure').challenge).toBeNull();
    const empty = new DrawService(StrategyRegistry.createDefault(), () => 0.5);
    expect(empty.plan(pool, EMPTY_DRAW_STATE, 'pure', true).challenge).toBeNull();
  });

  it('enregistre le défi dans l’historique, et rien sans défi', () => {
    const service = serviceWith(0);
    const withChallenge = service.commit(EMPTY_DRAW_STATE, service.plan(pool, EMPTY_DRAW_STATE, 'pure', true), 'pure');
    expect(withChallenge.history[0]?.challengeId).toBe('a');
    const without = service.commit(EMPTY_DRAW_STATE, service.plan(pool, EMPTY_DRAW_STATE, 'pure'), 'pure');
    expect(without.history[0]).toEqual({ id: 'c0', num: 1 });
  });
});

describe('parseChallenges', () => {
  it('ignore et signale les entrées invalides et les doublons', () => {
    const reasons: string[] = [];
    const parsed = parseChallenges(
      [{ id: 'x', label: 'X' }, { id: 'x', label: 'Encore' }, { id: '', label: 'Vide' }, { id: 'y' }, 3],
      (_index, reason) => reasons.push(reason),
    );
    expect(parsed).toEqual([{ id: 'x', label: 'X' }]);
    expect(reasons).toHaveLength(4);
  });

  it('refuse une racine qui n’est pas un tableau', () => {
    const reasons: string[] = [];
    expect(parseChallenges({}, (_i, r) => reasons.push(r))).toEqual([]);
    expect(reasons).toHaveLength(1);
  });
});
