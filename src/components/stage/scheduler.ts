export interface FrameActivity {
  /** Only transitions in on-screen views count. */
  popping: boolean;
  animatingOnScreen: boolean;
}

interface FrameInput extends FrameActivity {
  motion: boolean;
  dirty: boolean;
}

/** Layout changes always draw once; animation draws only when motion is allowed. */
export function needsFrame({ popping, animatingOnScreen, motion, dirty }: FrameInput): boolean {
  return dirty || (motion && (popping || animatingOnScreen));
}
