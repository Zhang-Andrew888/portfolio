import type { Contact } from '../../../content/schemas';
import { CONTACT_ACTIONS } from '../../../data/contact-links';
import type { Vec3 } from '../models/kit';

type ContactLink = Contact['links'][number];

/** One link, as something on the counter. */
export interface Mail {
  link: ContactLink;
  /** What following the link does. */
  action: string;
  /** The address of an email link, without its `mailto:`. */
  address?: string;
  at: Vec3;
  scale: number;
}

export const COUNTER = { at: [0, 0, -1.55], width: 7.5, depth: 1.4, top: 1.05 } as const;

const MAILTO = 'mailto:';
const EMAIL_SCALE = 1.3;
/** Room for one item, at full size. */
const PITCH = 2.45;

/** Every link gets exactly one item. Email is always in the middle, and the others shrink when there are many. */
export function sort(links: readonly ContactLink[]): Mail[] {
  const isEmail = ({ href }: ContactLink) => href.startsWith(MAILTO);
  const main = links.find(isEmail) ?? links[0];
  const others = links.filter((link) => link !== main);
  const left = Math.floor(others.length / 2);
  const row = [...others.slice(0, left), main, ...others.slice(left)];
  const pitch = Math.min(PITCH, (COUNTER.width / 2 - 0.4) / Math.max(1, others.length - left));
  return row.map((link, i) => ({
    link,
    action: CONTACT_ACTIONS[link.id] ?? link.accessibleName,
    address: isEmail(link) ? link.href.slice(MAILTO.length).split('?')[0] : undefined,
    at: [(i - left) * pitch, COUNTER.top, COUNTER.at[2] + (link === main ? 0.26 : 0.05)] as const,
    scale: link === main ? EMAIL_SCALE * Math.min(1, pitch / 1.9) : Math.min(1.08, pitch / 1.6),
  }));
}
