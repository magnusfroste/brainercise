/// <reference types="bun" />
import { describe, it, expect } from 'bun:test';
import { challenges, filterChallenges, isCorrect, rotateClockwise, stations, transformFigure } from './game-challenges';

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
      const rotated = transformFigure(c.figure ?? [], c.transformation);
      expect(c.figures?.filter(f => JSON.stringify(f) === JSON.stringify(rotated))).toHaveLength(1);
      expect(c.figures?.[c.correctIndex ?? -1]).toEqual(rotated);
      expect(isCorrect(c, String(c.correctIndex))).toBe(true);
      expect(isCorrect(c, String(((c.correctIndex ?? 0)+1)%4))).toBe(false);
    }
  });
  it('has 120 stable unique challenges, 30 in each area and all five levels', () => {
    expect(challenges).toHaveLength(120);
    expect(new Set(challenges.map(c=>c.id)).size).toBe(120);
    for (const station of stations) {
      expect(filterChallenges(station.ability)).toHaveLength(30);
      expect([...new Set(filterChallenges(station.ability).map(c=>c.level))].sort()).toEqual([1,2,3,4,5]);
    }
    expect(challenges.find(c=>c.id==='memory-1')?.items).toEqual(['🍎','🚲','🌻','🐕']);
  });
  it('validates every logical answer with unique options', () => {
    for(const c of filterChallenges('logical')) {
      expect(c.options).toHaveLength(4);
      expect(new Set(c.options).size).toBe(4);
      expect(c.options?.filter(o=>o===c.answer)).toHaveLength(1);
      expect(isCorrect(c,c.answer ?? '')).toBe(true);
      expect(isCorrect(c,'invalid')).toBe(false);
    }
  });
  it('filters by area, level and case-insensitive search', () => {
    const result=filterChallenges('spatial',5,'  SPEGEL  ');
    expect(result.length).toBeGreaterThan(0);
    expect(result.every(c=>c.ability==='spatial' && c.level===5 && c.title.includes('spegel'))).toBe(true);
    expect(filterChallenges('memory',0,'not-a-real-challenge')).toEqual([]);
  });
  it('transforms figures by half turns and both mirror axes', () => {
    const grid=[[1,0,0],[1,1,0],[0,0,0]];
    expect(transformFigure(grid,'mirrorH')).toEqual([[0,0,1],[0,1,1],[0,0,0]]);
    expect(transformFigure(grid,'mirrorV')).toEqual([[0,0,0],[1,1,0],[1,0,0]]);
    expect(transformFigure(grid,'rotate180')).toEqual([[0,0,0],[0,1,1],[0,0,1]]);
  });
});