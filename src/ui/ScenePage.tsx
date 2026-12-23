import { useEffect } from 'react';
import { blip } from '../lib/audio.ts';
import { usePlayer } from '../lib/player.ts';
import { markDone } from '../lib/progress.ts';
import type { Scene, SceneStep } from '../lib/scene.ts';
import { Lab } from './Lab.tsx';
import { STAGES } from './stages.tsx';

const MOOD = { done: 'laugh', cmp: 'dumb', read: 'calm' } as const;

export default function ScenePage({ hall, scene, lessons }: { hall: string; scene: Scene; lessons: { id: string; name: string }[] }) {
  const player = usePlayer<SceneStep<unknown>>(scene.make);
  const Stage = STAGES[scene.stage];
  useEffect(() => {
    if (scene.pace && player.idx === 0) player.setSpeed(scene.pace);
    player.onStep = () => blip(player.idx / player.last);
    player.onFinish = () => markDone(`${hall}/${scene.id}`);
  }, [player, scene, hall]);
  return <Lab hall={hall} lesson={scene} lessons={lessons} player={player} mood={MOOD}
    stage={<div className="scene"><Stage v={player.step.view} /></div>}
    buttons={<button className="btn" onClick={() => { const t = scene.make(); player.load(t.steps, t.happy); }}>{scene.again}</button>} />;
}
