import type { RoomGuide } from '../room/RoomOverlay';
import type { AboutMe, Education, Shelf } from './shelves';

export function libraryGuide(about: AboutMe, education: Education, shelves: Shelf[]): RoomGuide {
  const books = shelves.flatMap((shelf) => shelf.books);
  return {
    hint: 'Drag to look around. Click my portrait, a book or the diploma.',
    items: [
      { id: 'about', name: 'About me', label: 'About me' },
      ...books.map(({ id, number, name }) => ({ id, name: `${number}: ${name}`, label: name })),
      { id: 'diploma', name: 'Diploma', label: 'Diploma' },
    ],
    card(item) {
      if (item === 'about') {
        return (
          <>
            <p className="room-kicker">{about.subtitle}</p>
            <h2>About me</h2>
            <p>{about.text}</p>
          </>
        );
      }
      const book = books.find(({ id }) => id === item);
      if (book) {
        return (
          <>
            <p className="room-kicker">{book.number}</p>
            <h2>{book.name}</h2>
          </>
        );
      }
      return (
        <>
          <p className="room-kicker">Expected {education.expectedGraduation}</p>
          <h2>{education.school}</h2>
          <p>
            {education.degree} in {education.major}
          </p>
          {education.minors.length > 0 && <p>Minors: {education.minors.join(', ')}</p>}
        </>
      );
    },
  };
}
