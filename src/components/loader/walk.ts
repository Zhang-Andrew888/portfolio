import { shouldRunMotion } from '../../scripts/motion';
import { nextLeg, type Milestone } from './progress';

/*
 * Building the town blocks the main thread, so everything here moves by transform animations,
 * which the browser keeps running on its own.
 */

/** Plays the loading screen until the town is drawn, then uncovers it. */
export function walk(loader: HTMLElement): void {
  const root = document.documentElement;
  const find = (name: string) => loader.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  const [runner, uneaten, veggies, count, hopper, card] = ['runner', 'uneaten', 'veggies', 'count', 'hopper', 'card'].map(find);
  const moving = shouldRunMotion();
  const covered = [...document.body.children].filter((element) => element !== loader && !element.hasAttribute('inert'));
  const started = performance.now();

  let running: Animation[] = [];
  let from = 0;
  let to = 0;
  let countFrom = 0;
  let seen: string | undefined;

  /** Moves everything on from where it is now. Resolves on arrival, and never if another leg takes over. */
  function advance(milestone: Exclude<Milestone, 'off'> | 'start'): Promise<unknown> {
    const done = running[0]?.effect?.getComputedTiming().progress ?? 0;
    const current = from + (to - from) * done;
    countFrom += Math.floor((to - countFrom) * done);
    const leg = nextLeg(milestone, current, performance.now() - started);
    from = current;
    to = leg.to;

    const options = { duration: leg.duration, easing: leg.easing, fill: 'forwards' } as const;
    const slide = (element: HTMLElement, sign: 1 | -1) =>
      element.animate([{ transform: `translateX(${sign * from}%)` }, { transform: `translateX(${sign * to}%)` }], options);
    const line = (percent: number) => `translateY(${(-percent / 101) * 100}%)`;
    const next = [
      count.animate([{ transform: line(countFrom), easing: `steps(${Math.max(1, to - countFrom)})` }, { transform: line(to) }], options),
      // The veggies stay put while the edge that hides them moves with the mouth.
      ...(moving ? [slide(runner, 1), slide(uneaten, 1), slide(veggies, -1)] : []),
    ];
    running.forEach((animation) => animation.cancel());
    running = next;
    loader.setAttribute('aria-valuenow', String(Math.round(from)));
    return next[0].finished;
  }

  function release() {
    covered.forEach((element) => element.removeAttribute('inert'));
    delete root.dataset.loading;
    loader.remove();
  }

  async function reveal() {
    loader.setAttribute('aria-valuenow', '100');
    const fade = { duration: 900, easing: 'ease-in-out', fill: 'forwards' } as const;
    if (moving) {
      loader.dataset.arrived = '';
      await hopper.animate(
        [
          { transform: 'none', easing: 'ease-out' },
          { transform: 'scale(1.06, 0.88)', offset: 0.18, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
          { transform: 'translateY(-34%) rotate(-7deg)', offset: 0.55, easing: 'cubic-bezier(0.6, 0, 0.8, 0.4)' },
          { transform: 'scale(1.05, 0.92)', offset: 0.88, easing: 'ease-out' },
          { transform: 'none' },
        ],
        { duration: 420 },
      ).finished;
      // The card melts away first, so its number never crosses the welcome. Then the light blue turns into the sky.
      card.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(0.92)', opacity: 0 }], { ...fade, duration: 400 });
    }
    await loader.animate([{ opacity: 1 }, { opacity: 0 }], { ...fade, delay: moving ? 300 : 0 }).finished;
    release();
  }

  function check() {
    const milestone = root.dataset.progress as Milestone | undefined;
    if (milestone === seen) return;
    seen = milestone;
    if (milestone === 'off') {
      observer.disconnect();
      running.forEach((animation) => animation.cancel());
      release();
    } else if (milestone) {
      const arrival = advance(milestone);
      // A later leg cancels this one, which rejects its promise.
      arrival.then(milestone === 'drawn' ? reveal : undefined).catch(() => {});
    }
  }

  // The town listens on the body, so keep it from hearing the pointer through the loading screen.
  for (const type of ['click', 'pointermove']) loader.addEventListener(type, (event) => event.stopPropagation());
  covered.forEach((element) => element.setAttribute('inert', ''));
  const observer = new MutationObserver(check);
  observer.observe(root, { attributeFilter: ['data-progress'] });
  advance('start').catch(() => {});
  check();
}
