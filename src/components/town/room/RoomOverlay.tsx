import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { PLACES, type PlaceId } from '../buildings';
import type { Item, Selection } from './items';

/** The words of a room: what can be opened in it, and what each thing says. */
export interface RoomGuide {
  hint: string;
  /** `name` is read by screen readers, and `label` is shown while the item is pointed at. */
  items: readonly { id: Item; name: string; label: string }[];
  card(item: Item): ReactNode;
}

interface Props extends Selection {
  guides: Record<PlaceId, RoomGuide>;
  /** The building the visitor is standing at. */
  near: PlaceId | null;
  inside: PlaceId | null;
  requested: PlaceId | null;
  away: boolean;
  onEnter(place: PlaceId): void;
  onLeave(): void;
}

/** A building's buttons and cards, as real HTML over the scene. */
export default function RoomOverlay({ guides, near, inside, requested, away, focus, open, onEnter, onLeave, onFocus, onOpen }: Props) {
  const leaveButton = useRef<HTMLButtonElement>(null);
  const enterButton = useRef<HTMLButtonElement>(null);
  const visited = useRef(false);

  // The keyboard follows the visitor in and back out, as the buttons appear, so no key press is caught between.
  useLayoutEffect(() => {
    if (inside) {
      visited.current = true;
      leaveButton.current?.focus();
    } else if (visited.current && !away) {
      visited.current = false;
      enterButton.current?.focus({ preventScroll: true });
    }
  }, [inside, away]);

  // In step with the card on screen, so a quick second Escape is not lost.
  useLayoutEffect(() => {
    if (!requested) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (open === null) onLeave();
      else onOpen(null);
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [requested, open, onLeave, onOpen]);

  if (!inside) {
    return near ? (
      <button ref={enterButton} type="button" className="town-enter" onClick={() => onEnter(near)}>
        Enter the {PLACES[near].name}
      </button>
    ) : null;
  }

  const { hint, items, card } = guides[inside];

  return (
    <section className="room" aria-label={PLACES[inside].name}>
      <button ref={leaveButton} type="button" className="room-leave" onClick={onLeave}>
        Leave
      </button>
      {/* Seen only by keyboards and screen readers; the room shows which one has focus. */}
      <ul className="room-index">
        {items.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              aria-expanded={open === id}
              onFocus={() => onFocus(id)}
              onBlur={() => onFocus(null)}
              onClick={() => onOpen(open === id ? null : id)}
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
      <div className="room-foot" aria-live="polite">
        {open === null ? (
          <p className="room-hint">{items.find(({ id }) => id === focus)?.label ?? hint}</p>
        ) : (
          <article className="room-card">
            {card(open)}
            <button type="button" onClick={() => onOpen(null)}>
              Close
            </button>
          </article>
        )}
      </div>
    </section>
  );
}
