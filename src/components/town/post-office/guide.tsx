import { useRef, useState } from 'react';
import type { RoomGuide } from '../room/RoomOverlay';
import type { Mail } from './mail';

/** An email address, with ways to write to it and to copy it. */
function Address({ address, href }: { address: string; href: string }) {
  const words = useRef<HTMLParagraphElement>(null);
  const [state, setState] = useState<'ready' | 'copied' | 'blocked'>('ready');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setState('copied');
    } catch {
      window.getSelection()?.selectAllChildren(words.current!);
      setState('blocked');
    }
  };

  return (
    <>
      <p ref={words} className="room-address">{address}</p>
      {state === 'blocked' && <p>Copying is blocked in this browser. The address is selected, so you can copy it yourself.</p>}
      <div className="room-actions">
        <a className="room-link" href={href}>Write an email</a>
        <button type="button" onClick={copy}>{state === 'copied' ? 'Copied' : 'Copy address'}</button>
      </div>
    </>
  );
}

export function postOfficeGuide(mail: Mail[]): RoomGuide {
  return {
    hint: 'Drag to look around. Click the letter, the parcel or the postcards.',
    items: mail.map(({ link: { id, label }, action }) => ({ id, name: `${label}: ${action}`, label: action })),
    card(item) {
      const piece = mail.find(({ link }) => link.id === item);
      if (!piece) return null;
      const { link, action, address } = piece;
      return (
        <>
          <p className="room-kicker">{action}</p>
          <h2>{link.label}</h2>
          {address ? (
            <Address address={address} href={link.href} />
          ) : (
            <a className="room-link" href={link.href} target="_blank" rel="noopener noreferrer">
              Open {link.label}
            </a>
          )}
        </>
      );
    },
  };
}
