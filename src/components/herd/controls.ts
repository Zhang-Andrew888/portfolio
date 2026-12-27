import { COATS, type CoatId } from '../mochi/coats';
import type { MochiFeatures } from '../mochi/features';

interface ControlActions {
  feed(): void;
  toggleSound(): boolean;
  setCoat(index: 0 | 1, coat: CoatId): void;
}

/** Adds the buttons and coat menus the enabled features need under the Cage Floor. */
export function mountControls(
  host: HTMLElement,
  features: Readonly<MochiFeatures>,
  coats: readonly [CoatId, CoatId],
  actions: ControlActions,
): () => void {
  if (!features.feed && !features.sound && !features.coatPicker) return () => {};
  // Outside the Cage Floor, which is hidden from assistive tech.
  const bar = document.createElement('div');
  bar.className = 'mochi-controls';

  const button = (label: string, onClick: (self: HTMLButtonElement) => void) => {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', () => onClick(element));
    bar.append(element);
    return element;
  };

  if (features.feed) button('Feed a carrot', () => actions.feed());
  if (features.sound) {
    button('Sound', (self) => self.setAttribute('aria-pressed', String(actions.toggleSound())))
      .setAttribute('aria-pressed', 'false');
  }
  if (features.coatPicker) {
    (['Left', 'Right'] as const).forEach((side, index) => {
      const label = document.createElement('label');
      const menu = document.createElement('select');
      for (const coat of COATS) menu.add(new Option(coat.name, coat.id));
      menu.value = coats[index];
      menu.addEventListener('change', () => actions.setCoat(index as 0 | 1, menu.value as CoatId));
      label.append(`${side} coat`, menu);
      bar.append(label);
    });
  }

  host.after(bar);
  return () => bar.remove();
}
