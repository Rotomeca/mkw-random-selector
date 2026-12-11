import type { CourseScene } from '../domain/Course';

const SUN_POSITION = { left: '22%', right: '78%' } as const;

/** Fond CSS du visuel de repli : soleil, ciel, sol. La route est un calque séparé. */
export function sceneBackground(scene: CourseScene): string {
  return [
    `radial-gradient(circle at ${SUN_POSITION[scene.sunSide]} 24%, ${scene.sun} 0 7%, transparent 7.5%)`,
    `linear-gradient(180deg, ${scene.sky1} 0%, ${scene.sky2} 58%, transparent 58%)`,
    `linear-gradient(180deg, ${scene.ground} 0%, color-mix(in srgb, ${scene.ground} 70%, #000) 100%)`,
  ].join(', ');
}

const SKY_SHARE = '58%';
const GROUND_SHARE = '42%';
const SEPARATOR_WIDTH = 0.67;
const SEPARATOR_COLOR = 'rgba(255, 255, 255, 0.55)';

/**
 * Fond CSS du bandeau d'un rallye : les scènes de ses circuits côte à côte, ciel sur les 58 % du haut,
 * sol sur les 42 % du bas, séparés par de fins filets clairs.
 */
export function stripBackground(scenes: readonly CourseScene[]): string {
  const count = scenes.length;
  if (count === 0) return 'none';
  const at = (index: number): string => `${((index * 100) / count).toFixed(3)}%`;
  const sky = scenes.flatMap((scene, index) => [`${scene.sky1} ${at(index)}`, `${scene.sky2} ${at(index + 1)}`]);
  const ground = scenes.flatMap((scene, index) => [`${scene.ground} ${at(index)}`, `${scene.ground} ${at(index + 1)}`]);

  const separators: string[] = [];
  let cursor = 0;
  for (let index = 0; index <= count; index++) {
    const centre = (index * 100) / count;
    const from = Math.max(0, centre - SEPARATOR_WIDTH / 2);
    const to = Math.min(100, centre + SEPARATOR_WIDTH / 2);
    separators.push(`transparent ${cursor.toFixed(3)}% ${from.toFixed(3)}%`, `${SEPARATOR_COLOR} ${from.toFixed(3)}% ${to.toFixed(3)}%`);
    cursor = to;
  }
  separators.push(`transparent ${cursor.toFixed(3)}%`);

  return [
    `linear-gradient(90deg, ${separators.join(', ')}) 0 0 / 100% 100% no-repeat`,
    `linear-gradient(90deg, ${sky.join(', ')}) 0 0 / 100% ${SKY_SHARE} no-repeat`,
    `linear-gradient(90deg, ${ground.join(', ')}) 0 100% / 100% ${GROUND_SHARE} no-repeat`,
  ].join(', ');
}
