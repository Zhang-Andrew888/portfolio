import type { Role } from '../../../content/schemas';
import type { RoomGuide } from '../room/RoomOverlay';

export function stationGuide(roles: Role[]): RoomGuide {
  return {
    hint: 'Drag to look around. Click a role.',
    items: roles.map(({ id, role, organization }) => ({ id, name: `${role}, ${organization}`, label: role })),
    card(item) {
      const role = roles.find(({ id }) => id === item);
      if (!role) return null;
      return (
        <>
          <p className="room-kicker">{role.organization}</p>
          <h2>{role.role}</h2>
          <p>{role.period}</p>
          <p>{role.text}</p>
        </>
      );
    },
  };
}
