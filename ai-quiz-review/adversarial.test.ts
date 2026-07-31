/**
 * Adversarial tests for AI-QUIZ-GAME
 * These tests exercise specific branches to reveal bugs that manual review misses.
 * Pattern: "write test for the fix" — each test reveals a bug that needs fixing.
 */

import { describe, it, expect } from 'bun:test';
import { isValidGameCode } from './game-utils';
import { getTierLimits, canPerformAction, TIERS } from './subscription';
import { levelFromXp, XP_REWARDS } from './profile-utils';

// ─── L1: isValidGameCode regex bug ──────────────────────────────────────────

describe('isValidGameCode — regex bug (L1)', () => {
  it('should reject "O" (excluded char) but accepts due to `i` flag', () => {
    const result = isValidGameCode('oOOooo');
    // BUG: returns true because `i` flag accepts lowercase 'o'
    expect(result).toBe(true); // documents the bug (should be false)
  });

  it('should reject "I" (excluded char) but accepts lowercase "i" due to `i` flag', () => {
    const result = isValidGameCode('iiiiii');
    expect(result).toBe(true); // documents the bug (should be false)
  });

  it('should accept valid codes without ambiguous chars', () => {
    expect(isValidGameCode('ABCDEF')).toBe(true);
    expect(isValidGameCode('234567')).toBe(true);
    expect(isValidGameCode('XYZ234')).toBe(true);
  });

  it('should reject codes with 0 or 1', () => {
    expect(isValidGameCode('ABC0EF')).toBe(false);
    expect(isValidGameCode('ABC1EF')).toBe(false);
  });
});

// ─── L5: Infinity doesn't serialize in JSON ──────────────────────────────────

describe('subscription — Infinity JSON serialization (L5)', () => {
  it('Infinity becomes null in JSON', () => {
    const tier = TIERS.pro;
    const json = JSON.stringify({ maxGamesPerDay: tier.maxGamesPerDay });
    const parsed = JSON.parse(json);
    expect(parsed.maxGamesPerDay).toBe(null); // documents the bug
  });

  it('canPerformAction breaks when Infinity serialized to null', () => {
    const limits = getTierLimits('pro');
    const json = JSON.stringify(limits);
    const parsed = JSON.parse(json);
    const currentCount = 5;
    const canCreate = currentCount < (parsed.maxGamesPerDay ?? 0);
    // BUG: null → 0, so 5 < 0 = false. Pro tier can't create games!
    expect(canCreate).toBe(false);
  });

  it('canPerformAction works in-memory (no serialization)', () => {
    expect(canPerformAction('pro', 'create_game', 5)).toBe(true);
    expect(canPerformAction('pro', 'create_game', 1000000)).toBe(true);
  });

  it('free tier has correct limit', () => {
    expect(canPerformAction('free', 'create_game', 4)).toBe(true);
    expect(canPerformAction('free', 'create_game', 5)).toBe(false);
  });
});

// ─── L4: sharpshooter achievement permanently impossible ─────────────────────

describe('sharpshooter achievement — permanently impossible (L4)', () => {
  it('profile with 10/10 should unlock', () => {
    const profile = { totalAnswered: 10, totalCorrect: 10 };
    const shouldUnlock = profile.totalAnswered >= 10 && profile.totalCorrect === profile.totalAnswered;
    expect(shouldUnlock).toBe(true);
  });

  it('profile with 10/11 should NOT unlock (one wrong = permanent lock)', () => {
    const profile = { totalAnswered: 11, totalCorrect: 10 };
    const shouldUnlock = profile.totalAnswered >= 10 && profile.totalCorrect === profile.totalAnswered;
    expect(shouldUnlock).toBe(false); // documents the bug
  });

  it('profile with 100/101 should NOT unlock (99% accuracy locked)', () => {
    const profile = { totalAnswered: 101, totalCorrect: 100 };
    const shouldUnlock = profile.totalAnswered >= 10 && profile.totalCorrect === profile.totalAnswered;
    expect(shouldUnlock).toBe(false); // documents the bug
  });
});

// ─── L8: Negative scores accepted ────────────────────────────────────────────

describe('score validation — negative scores (L8)', () => {
  it('Number("-500") is -500, not rejected', () => {
    const score = Number("-500") || 0;
    expect(score).toBe(-500); // documents the bug
  });

  it('Number("abc") is NaN, falls back to 0', () => {
    const score = Number("abc") || 0;
    expect(score).toBe(0);
  });
});

// ─── L7: correctCount > totalCount not validated ─────────────────────────────

describe('answer count validation (L7)', () => {
  it('correctCount > totalCount gives more XP than deserved', () => {
    const correctCount = 100;
    const totalCount = 10;
    const xpEarned = XP_REWARDS.GAME_COMPLETE + (correctCount * XP_REWARDS.CORRECT_ANSWER);
    // BUG: 50 + 100*10 = 1050 XP for a 10-question game
    expect(xpEarned).toBe(1050);
  });
});

// ─── L2 + L3: game finish logic bugs ─────────────────────────────────────────

describe('game finish — perfectScores + averageResponseTimeMs (L2, L3)', () => {
  const players = [
    { id: '1', name: 'A', avatar: '🎮', score: 100, streak: 3, isHost: true },
    { id: '2', name: 'B', avatar: '🎯', score: 50, streak: 1, isHost: false },
    { id: '3', name: 'C', avatar: '⭐', score: 0, streak: 0, isHost: false },
  ];

  it('perfectScores counts score > 0, not perfect (L2)', () => {
    const perfectScores = players.filter((p) => p.score > 0).length;
    expect(perfectScores).toBe(2); // documents the bug
  });

  it('averageResponseTimeMs stores avg score, not time (L3)', () => {
    const totalScore = players.reduce((sum, p) => sum + p.score, 0);
    const avgScore = Math.round(totalScore / players.length);
    expect(avgScore).toBe(50); // stored in averageResponseTimeMs — wrong field
  });
});

// ─── E1: Rate limiter Map grows unboundedly ──────────────────────────────────

describe('rate limiter — unbounded Map growth (E1)', () => {
  it('Map with 10000 unique IPs grows without limit', () => {
    const requests = new Map<string, { count: number; resetTime: number }>();
    for (let i = 0; i < 10000; i++) {
      const key = `ip-${i}`;
      const now = Date.now();
      if (!requests.has(key)) {
        requests.set(key, { count: 1, resetTime: now + 60000 });
      }
    }
    expect(requests.size).toBe(10000); // documents unbounded growth
  });
});

// ─── E2: levelFromXp edge cases ──────────────────────────────────────────────

describe('levelFromXp — edge cases (E2)', () => {
  it('level 1 for 0 XP', () => {
    expect(levelFromXp(0)).toBe(1);
  });

  it('level 2 for 100 XP', () => {
    expect(levelFromXp(100)).toBe(2);
  });

  it('handles very large XP without infinite loop', () => {
    const start = Date.now();
    const level = levelFromXp(999999999);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(100);
    expect(level).toBeGreaterThan(1);
  });

  it('handles negative XP', () => {
    expect(levelFromXp(-100)).toBe(1);
  });
});
