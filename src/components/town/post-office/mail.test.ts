import { describe, expect, it } from 'vitest';
import { contactSchema } from '../../../content/schemas';
import contactData from '../../../data/contact.json';
import { COUNTER, sort } from './mail';

const { links } = contactSchema.parse(contactData);
const named = (id: string) => ({ id, label: id, accessibleName: `Andrew on ${id}`, href: `https://example.com/${id}` });

describe('sort', () => {
  it('gives every link exactly one item with a spot of its own', () => {
    const mail = sort(links);
    expect(mail.map(({ link }) => link.id).sort()).toEqual(links.map(({ id }) => id).sort());
    expect(new Set(mail.map(({ at }) => at[0])).size).toBe(links.length);
  });

  it('puts email in the middle, largest, with its address', () => {
    const [github, email, linkedin] = sort(links);
    expect([github, email, linkedin].map(({ link }) => link.id)).toEqual(['github', 'email', 'linkedin']);
    expect(email.at[0]).toBe(0);
    expect(email.scale).toBeGreaterThan(github.scale);
    expect(email.address).toBe('azhappy888@gmail.com');
    expect(email.action).toBe('Send a letter');
    expect(github.address).toBeUndefined();
  });

  it('still shows a link that has no model or action of its own', () => {
    const kites = sort([...links, named('kites')]).find(({ link }) => link.id === 'kites')!;
    expect(kites.action).toBe('Andrew on kites');
  });

  it('keeps items on the counter and apart, even when it is crowded', () => {
    const mail = sort([...links, ...Array.from({ length: 5 }, (_, i) => named(`extra-${i}`))]);
    expect(mail.find(({ address }) => address)!.at[0]).toBe(0);
    mail.forEach(({ at, scale }, i) => {
      expect(Math.abs(at[0])).toBeLessThan(COUNTER.width / 2);
      const next = mail[i + 1];
      // Each model is about 1.2 wide.
      if (next) expect(next.at[0] - at[0]).toBeGreaterThan(0.6 * (scale + next.scale));
    });
  });
});
