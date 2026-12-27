import type { ThreeEvent } from '@react-three/fiber';
import type { Item, Selection } from './items';

/** Pointer handlers for something that can be read. */
export function reading(item: Item, { open, onFocus, onOpen }: Pick<Selection, 'open' | 'onFocus' | 'onOpen'>) {
  return {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      document.body.style.cursor = 'pointer';
      onFocus(item);
    },
    onPointerOut: () => {
      document.body.style.cursor = '';
      onFocus(null);
    },
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      // A drag to look around is not a click.
      if (event.delta < 6) onOpen(open === item ? null : item);
    },
  };
}
