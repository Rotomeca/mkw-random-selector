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
