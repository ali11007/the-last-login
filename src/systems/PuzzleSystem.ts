import type { EventBus } from '../core/EventBus';
import { getActivePuzzleId, type GameState } from '../core/GameState';
import { PUZZLE_HINTS } from '../data/terminalData';

export class PuzzleSystem {
  private bus: EventBus;

  constructor(bus: EventBus) {
    this.bus = bus;
  }

  requestHint(state: GameState, puzzleIdOverride?: string): { tier: number; maxTier: number; text: string } | null {
    const puzzleId = puzzleIdOverride ?? getActivePuzzleId(state);
    if (!puzzleId) return null;

    const entry = PUZZLE_HINTS[puzzleId];
    if (!entry) return null;

    const used = state.hintTierUsed[puzzleId] ?? 0;
    const nextTier = Math.min(3, used + 1);
    state.hintTierUsed[puzzleId] = nextTier;
    const text = entry.tiers[nextTier - 1];

    const payload = { puzzleId, tier: nextTier, maxTier: 3, text };
    this.bus.emit('hint:show', payload);
    return { tier: nextTier, maxTier: 3, text };
  }
}
