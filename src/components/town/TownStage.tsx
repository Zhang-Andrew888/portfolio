import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { report } from '../loader/progress';
import { detectWebGL } from './webgl';
import type { Contact, Interest, Project, Role } from '../../content/schemas';
import { PLACE_IDS, type PlaceId } from './buildings';
import type { Stage } from './journey';
import { libraryGuide } from './library/guide';
import { shelve, type AboutMe, type Course, type Education } from './library/shelves';
import { postOfficeGuide } from './post-office/guide';
import { sort } from './post-office/mail';
import { lay } from './restaurant/dishes';
import { restaurantGuide } from './restaurant/guide';
import RoomOverlay from './room/RoomOverlay';
import type { Item } from './room/items';
import './room/room.css';
import { stationGuide } from './train-station/guide';
import { useVisit } from './useVisit';
import { arrange, hang, type Skill } from './workstation/benches';
import { workstationGuide } from './workstation/guide';

// three and the scene load only when this renders.
const TownScene = lazy(async () => {
  const scene = await import('./TownScene');
  report('code');
  return scene;
});
const LibraryRoom = lazy(() => import('./library/LibraryRoom'));
const StationRoom = lazy(() => import('./train-station/StationRoom'));
const WorkstationRoom = lazy(() => import('./workstation/WorkstationRoom'));
const RestaurantRoom = lazy(() => import('./restaurant/RestaurantRoom'));
const PostOfficeRoom = lazy(() => import('./post-office/PostOfficeRoom'));

interface Props {
  about: AboutMe;
  education: Education;
  courses: Course[];
  roles: Role[];
  projects: Project[];
  skills: Skill[];
  interests: Interest[];
  contact: Contact;
}

class SceneBoundary extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Takes the scene's marks off the page, so it reads as plain HTML again. */
function clearPage() {
  const { dataset } = document.documentElement;
  delete dataset.town;
  delete dataset.stage;
  delete dataset.room;
}

/** Mounts the 3D town when WebGL works. Without it the page stays plain readable HTML. */
export default function TownStage({ about, education, courses, roles, projects, skills, interests, contact }: Props) {
  const [on, setOn] = useState(false);
  const { requested, inside, away, door, veil, enter, leave } = useVisit();
  const shelves = useMemo(() => shelve(courses), [courses]);
  const stands = useMemo(() => arrange(projects), [projects]);
  const boards = useMemo(() => hang(skills), [skills]);
  const tables = useMemo(() => lay(interests), [interests]);
  const mail = useMemo(() => sort(contact.links), [contact]);
  const guides = useMemo(
    () => ({
      library: libraryGuide(about, education, shelves),
      'train-station': stationGuide(roles),
      workstation: workstationGuide(stands, boards),
      restaurant: restaurantGuide(tables),
      'post-office': postOfficeGuide(mail),
    }),
    [about, education, shelves, roles, stands, boards, tables, mail],
  );
  const [stage, setStage] = useState<Stage>('sky');
  // What the pointer or keyboard is on, and what is open.
  const [focus, setFocus] = useState<Item | null>(null);
  const [open, setOpen] = useState<Item | null>(null);

  useEffect(() => {
    if (inside) return;
    setFocus(null);
    setOpen(null);
  }, [inside]);

  useEffect(() => {
    const works = detectWebGL(() => document.createElement('canvas'));
    report(works ? 'page' : 'off');
    setOn(works);
    return clearPage;
  }, []);

  if (!on) return null;

  const off = () => {
    clearPage();
    report('off');
    setOn(false);
  };
  const selection = { focus, open, onFocus: setFocus, onOpen: setOpen };
  const rooms: Record<PlaceId, ReactNode> = {
    library: <LibraryRoom photo={about.photo} school={education.school} shelves={shelves} onLost={off} {...selection} />,
    'train-station': <StationRoom roles={roles} onLost={off} {...selection} />,
    workstation: <WorkstationRoom stands={stands} boards={boards} onLost={off} {...selection} />,
    restaurant: <RestaurantRoom tables={tables} onLost={off} {...selection} />,
    'post-office': <PostOfficeRoom line={contact.line} mail={mail} onLost={off} {...selection} />,
  };

  return (
    <SceneBoundary onError={off}>
      <Suspense fallback={null}>
        <TownScene onLost={off} paused={inside !== null} door={door} onEnter={enter} onStage={setStage} />
      </Suspense>
      {inside && <Suspense fallback={null}>{rooms[inside]}</Suspense>}
      <RoomOverlay
        guides={guides}
        near={PLACE_IDS.find((place) => place === stage) ?? null}
        inside={inside}
        requested={requested}
        away={away}
        onEnter={enter}
        onLeave={leave}
        {...selection}
      />
      <div ref={veil} className="town-veil" aria-hidden="true" />
    </SceneBoundary>
  );
}
