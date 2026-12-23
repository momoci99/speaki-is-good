import { useEffect, useRef } from 'react';
import type { BaseStep, Player } from '../lib/player.ts';

/** 재생기의 매 프레임마다 캔버스를 그린다. */
export function useStage<S extends BaseStep>(player: Player<S>, draw: (cv: HTMLCanvasElement) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    player.paint = () => { if (ref.current) draw(ref.current); };
    return () => { player.paint = null; };
  });
  return ref;
}
