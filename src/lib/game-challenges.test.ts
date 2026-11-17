/// <reference types="bun" />
import { describe, it, expect } from 'bun:test';
import { challenges, isCorrect, rotateClockwise } from './game-challenges';

describe('curated challenge answers', () => {
  it('rejects incorrect pattern answers', () => {
    expect(isCorrect(challenges[0], '⭐')).toBe(false);
    expect(isCorrect(challenges[0], '🌙')).toBe(true);
    expect(isCorrect(challenges[2], '48')).toBe(true);
    expect(isCorrect(challenges[2], '24')).toBe(false);
  });
  it('requires every memory symbol in the original order', () => {
    for (const c of challenges.filter(c => c.ability === 'memory')) {
      const items = c.items ?? [];
      expect(isCorrect(c, items)).toBe(true);
      expect(isCorrect(c, [...items].reverse())).toBe(false);
      expect(isCorrect(c, items.slice(1))).toBe(false);
    }
  });
  it('requires all targets and excludes distractors', () => {
    for (const c of challenges.filter(c => c.ability === 'focus')) {
      const targets = c.grid?.flatMap((row,y) => row.flatMap((cell,x) => cell === c.target ? [`${y}-${x}`] : [])) ?? [];
      const distractors = c.grid?.flatMap((row,y) => row.flatMap((cell,x) => cell !== c.target ? [`${y}-${x}`] : [])) ?? [];
      expect(isCorrect(c, targets)).toBe(true);
      expect(isCorrect(c, targets.slice(1))).toBe(false);
      expect(isCorrect(c, [...targets,distractors[0]])).toBe(false);
    }
  });
  it('rotates clockwise and offers exactly one correct figure', () => {
    expect(rotateClockwise([[1,0],[1,1]])).toEqual([[1,1],[1,0]]);
    for (const c of challenges.filter(c => c.ability === 'spatial')) {
      const rotated = rotateClockwise(c.figure ?? []);
      expect(c.figures?.filter(f => JSON.stringify(f) === JSON.stringify(rotated))).toHaveLength(1);
      expect(c.figures?.[c.correctIndex ?? -1]).toEqual(rotated);
      expect(isCorrect(c, '2')).toBe(true);
      expect(isCorrect(c, '0')).toBe(false);
    }
  });
});