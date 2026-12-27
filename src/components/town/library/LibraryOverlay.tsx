import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Education, Item, Shelf } from './shelves';

interface Props {
  education: Education;
  shelves: Shelf[];
  inside: boolean;
  requested: boolean;
  away: boolean;
  focus: Item | null;
  open: Item | null;
  onEnter(): void;
  onLeave(): void;
  onFocus(item: Item | null): void;
  onOpen(item: Item | null): void;
}

/** The library's buttons and cards, as real HTML over the room. */
export default function LibraryOverlay({ education, shelves, inside, requested, away, focus, open, ...on }: Props) {
  const books = shelves.flatMap((shelf) => shelf.books);
  const card = typeof open === 'number' ? books.find((book) => book.id === open) : undefined;
  const hovered = typeof focus === 'number' ? books.find((book) => book.id === focus) : undefined;
  const label = focus === 'diploma' ? 'Diploma' : hovered?.number;
  const leaveButton = useRef<HTMLButtonElement>(null);
  const enterButton = useRef<HTMLButtonElement>(null);
  const visited = useRef(false);
  const { onLeave, onOpen } = on;

  // The keyboard follows the visitor in and back out.
  useEffect(() => {
    if (inside) {
      visited.current = true;
      leaveButton.current?.focus();
    } else if (visited.current && !away) {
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
    return (
      <button ref={enterButton} type="button" className="town-enter" onClick={on.onEnter}>
        Enter the library
      </button>
    );
  }

  const item = (id: Item, name: string) => (
    <li key={id}>
      <button
        type="button"
        aria-expanded={open === id}
        onFocus={() => on.onFocus(id)}
        onBlur={() => on.onFocus(null)}
        onClick={() => onOpen(open === id ? null : id)}
      >
        {name}
      </button>
    </li>
  );

  return (
    <section className="library" aria-label="Library">
      <button ref={leaveButton} type="button" className="library-leave" onClick={onLeave}>
        Leave
      </button>
      {/* Seen only by keyboards and screen readers; the room shows which one has focus. */}
      <ul className="library-index">
        {books.map((book) => item(book.id, `${book.number}: ${book.name}`))}
        {item('diploma', 'Diploma')}
      </ul>
      <div className="library-foot" aria-live="polite">
        {open === null ? (
          <p className="library-hint">{label ?? 'Drag to look around. Click a book or the diploma.'}</p>
        ) : (
          <article className="library-card">
            {card ? (
              <>
                <p className="library-number">{card.number}</p>
                <h2>{card.name}</h2>
              </>
            ) : (
              <>
                <p className="library-number">Expected {education.expectedGraduation}</p>
                <h2>{education.school}</h2>
                <p>
                  {education.degree} in {education.major}
                </p>
                {education.minors.length > 0 && <p>Minors: {education.minors.join(', ')}</p>}
              </>
            )}
            <button type="button" onClick={() => onOpen(null)}>
              Close
            </button>
          </article>
        )}
      </div>
    </section>
  );
}
