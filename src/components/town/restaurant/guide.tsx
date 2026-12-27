import { MISSING_PHOTO_TEXT } from '../../../data/site';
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
      const { course, photo, interest } = dish;
      const { excerpt } = interest;
      return (
        <>
          <p className="room-kicker">{course}</p>
          <h2>{interest.name}</h2>
          {excerpt.kind === 'text' ? (
            <p>{excerpt.text}</p>
          ) : photo ? (
            <figure className="room-photo">
              <img src={photo.src} width={photo.width} height={photo.height} alt="" />
              <figcaption>{excerpt.alt}</figcaption>
            </figure>
          ) : (
            <p>{MISSING_PHOTO_TEXT}</p>
          )}
        </>
      );
    },
  };
}
