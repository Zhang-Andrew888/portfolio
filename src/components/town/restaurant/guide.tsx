import type { RoomGuide } from '../room/RoomOverlay';
import type { Table } from './dishes';

export function restaurantGuide(tables: Table[]): RoomGuide {
  const dishes = tables.flatMap((table) => table.dishes);
  return {
    hint: 'Drag to look around. Click a dish.',
    items: dishes.map(({ interest: { id, name } }) => ({ id, name, label: name })),
    card(item) {
      const dish = dishes.find(({ interest }) => interest.id === item);
      if (!dish) return null;
      const { name, text, link } = dish.interest;
      return (
        <>
          <p className="room-kicker">{dish.course}</p>
          <h2>{name}</h2>
          <p>{text}</p>
          {link && (
            <a className="room-link" href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.accessibleName}>
              {link.label}
            </a>
          )}
        </>
      );
    },
  };
}
