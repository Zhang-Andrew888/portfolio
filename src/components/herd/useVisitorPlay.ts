import { useEffect, useRef, useState, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { CoatId } from '../mochi/coats';
import type { MochiFeatures } from '../mochi/features';
import type { Mochi } from '../mochi/rig';
import type { CageFloorSize } from '../stage/contracts';
import type { PiggieBehavior } from './behavior';
import { createChirp } from './chirp';
import { mountControls } from './controls';
import { startErrand, stepErrand, type Errand, type ErrandPose } from './errand';

type Coats = readonly [CoatId, CoatId];

interface VisitorPlayOptions {
  features: Readonly<MochiFeatures>;
  host?: HTMLElement;
  wake?(): void;
  floor: CageFloorSize;
  motion: boolean;
  models: RefObject<[Mochi | null, Mochi | null]>;
  /** Where each Piggie is drawn now, updated in place. */
  spots: readonly [readonly [number, number, number], readonly [number, number, number]];
  scale(): number;
  coats: Coats;
}

/** Everything a Visitor can do with the Piggies; each part runs only when its feature is on. */
export function useVisitorPlay(options: VisitorPlayOptions) {
  const get = useThree((state) => state.get);
  const [coats, setCoats] = useState<Coats>(options.coats);
  const errands = useRef<[Errand | null, Errand | null]>([null, null]);
  const headings = useRef([0, 0]);
  const chirp = useRef<ReturnType<typeof createChirp> | null>(null);
  const latest = useRef(options);
  latest.current = options;
  const { features, host, floor, motion } = options;

  useEffect(() => {
    errands.current = [null, null];
  }, [floor.width, floor.depth, motion]);

  useEffect(() => {
    latest.current.wake?.();
  }, [coats]);

  useEffect(() => {
    if (!host || !Object.values(features).some(Boolean)) return;
    const sound = features.sound ? createChirp() : null;
    chirp.current = sound;
    const unmount = mountControls(host, features, coats, {
      feed() {
        for (const model of latest.current.models.current) model?.feed();
        sound?.play();
        latest.current.wake?.();
      },
      toggleSound: () => sound?.toggle() ?? false,
      setCoat(index, coat) {
        setCoats((current) => (index === 0 ? [coat, current[1]] : [current[0], coat]));
      },
    });

    const raycaster = new Raycaster();
    const ground = new Plane(new Vector3(0, 1, 0), 0);
    const onClick = (event: MouseEvent) => {
      const box = host.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) return;
      const { models, spots, motion, floor, wake } = latest.current;
      raycaster.setFromCamera(new Vector2(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      ), get().camera);
      const petted = features.pet && models.current.find((model) => model?.hit(raycaster.ray));
      if (petted) {
        petted.pet();
        sound?.play();
        wake?.();
        return;
      }
      const spot = features.tapToWalk && motion && raycaster.ray.intersectPlane(ground, new Vector3());
      if (!spot) return;
      // Each Piggie keeps to its own half, so the one on that side is the nearest that can go.
      const index = spot.x < 0 ? 0 : 1;
      const from = errands.current[index];
      errands.current[index] = startErrand(
        {
          position: from ? [from.x, 0, from.z] : spots[index],
          heading: from?.heading ?? headings.current[index],
        },
        spot,
        index === 0 ? -1 : 1,
        floor,
        latest.current.scale(),
      );
      wake?.();
    };
    const clickable = features.pet || features.tapToWalk;
    if (clickable) {
      host.addEventListener('click', onClick);
      host.style.cursor = 'pointer';
    }
    return () => {
      unmount();
      sound?.close();
      chirp.current = null;
      host.removeEventListener('click', onClick);
      if (clickable) host.style.removeProperty('cursor');
    };
    // The controls keep their own selection, so a coat change must not rebuild them.
  }, [features, host, get]);

  return {
    coats,
    /** The planned Piggies, with any errand walked in place of the plan. */
    overlay(
      piggies: readonly [PiggieBehavior, PiggieBehavior],
      scale: number,
      seconds: number,
    ): readonly [ErrandPose, ErrandPose] {
      const step = Math.min(Math.max(seconds, 0), 0.1);
      const walked = (index: 0 | 1): ErrandPose => {
        const errand = errands.current[index];
        const pose = errand && stepErrand(errand, piggies[index], scale, step);
        if (errand && !pose) errands.current[index] = null;
        headings.current[index] = (pose ?? piggies[index]).heading;
        return pose ?? piggies[index];
      };
      return [walked(0), walked(1)];
    },
    busy(): boolean {
      return errands.current.some(Boolean)
        || latest.current.models.current.some((model) => model?.busy());
    },
  };
}
