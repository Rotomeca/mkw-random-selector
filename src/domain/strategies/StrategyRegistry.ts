import type { DrawMode } from '../DrawSettings';
import type { DrawStrategy } from './DrawStrategy';
import { LeastDrawnStrategy } from './LeastDrawnStrategy';
import { PureStrategy } from './PureStrategy';
import { UniqueStrategy } from './UniqueStrategy';

export class StrategyRegistry {
  private readonly byMode: Readonly<Record<DrawMode, DrawStrategy>>;

  constructor(strategies: readonly [PureStrategy, UniqueStrategy, LeastDrawnStrategy]) {
    const [pure, unique, least] = strategies;
    this.byMode = { pure, unique, least };
  }

  static createDefault(): StrategyRegistry {
    return new StrategyRegistry([new PureStrategy(), new UniqueStrategy(), new LeastDrawnStrategy()]);
  }

  get(mode: DrawMode): DrawStrategy {
    return this.byMode[mode];
  }
}
