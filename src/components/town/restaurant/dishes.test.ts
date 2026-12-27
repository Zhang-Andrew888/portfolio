import { describe, expect, it } from 'vitest';
import { interestSchema, type Interest } from '../../../content/schemas';
import interestData from '../../../data/interests.json';
import townInterestData from '../../../data/town-interests.json';
import { lay } from './dishes';

const interests = [...interestData, ...townInterestData].map((interest) => interestSchema.parse(interest));
const named = (id: string): Interest => ({ id, name: id, excerpt: { kind: 'text', text: id } });

describe('lay', () => {
  it('gives every interest exactly one dish with a spot of its own, except the ones that live in town', () => {
    const served = interests.filter(({ id }) => id !== 'cats' && id !== 'guinea-pigs');
    const dishes = lay(interests).flatMap((table) => table.dishes);
    expect(dishes.map(({ interest }) => interest.id).sort()).toEqual(served.map(({ id }) => id).sort());
    expect(new Set(dishes.map(({ gaze }) => gaze.join())).size).toBe(served.length);
  });

  it('starts with the kitchen, where cooking is', () => {
    const [kitchen] = lay(interests);
    expect(kitchen.label).toBe('From the Kitchen');
    expect(kitchen.dishes[0].interest.id).toBe('cooking');
  });

  it('still serves an interest that no course lists', () => {
    const more = lay([...interests, named('kites')]).at(-1)!;
    expect(more.label).toBe('Also Serving');
    expect(more.dishes.map(({ interest }) => interest.id)).toEqual(['kites']);
  });

  it('keeps dishes on their table, even when it is crowded', () => {
    const many = Array.from({ length: 7 }, (_, i) => named(`extra-${i}`));
    for (const { width, dishes } of lay([...interests, ...many])) {
      for (const { at } of dishes) expect(Math.abs(at[0])).toBeLessThan(width / 2);
    }
  });

  it('gives the photo to the interest it belongs to', () => {
    const { excerpt } = interests.find(({ id }) => id === 'photography')!;
    const photo = { src: '/photo.webp', width: 2, height: 3 };
    const dishes = lay(interests, { [excerpt.kind === 'photo' ? excerpt.src : '']: photo }).flatMap((table) => table.dishes);
    expect(dishes.filter((dish) => dish.photo).map(({ interest }) => interest.id)).toEqual(['photography']);
  });
});
