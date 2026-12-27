import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { detectWebGL } from '../stage/webgl';
import LibraryOverlay from './library/LibraryOverlay';
import { shelve, type Course, type Education } from './library/shelves';
import { useVisit } from './library/useVisit';
import './library/library.css';
import type { Item } from './library/shelves';

// three and the scene load only when this renders.
const TownScene = lazy(() => import('./TownScene'));
const LibraryRoom = lazy(() => import('./library/LibraryRoom'));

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

/** Mounts the 3D town when WebGL works. Without it the page stays plain readable HTML. */
export default function TownStage({ education, courses }: { education: Education; courses: Course[] }) {
  const [on, setOn] = useState(false);
  const { requested, inside, away, door, veil, enter, leave } = useVisit();
  const shelves = useMemo(() => shelve(courses), [courses]);
  // What the pointer or keyboard is on, and what is open: a book's id or the diploma.
  const [focus, setFocus] = useState<Item | null>(null);
  const [open, setOpen] = useState<Item | null>(null);

  useEffect(() => {
    if (inside) return;
    setFocus(null);
    setOpen(null);
  }, [inside]);

  useEffect(() => {
    setOn(detectWebGL(() => document.createElement('canvas')));
    return () => {
      delete document.documentElement.dataset.town;
      delete document.documentElement.dataset.stage;
      delete document.documentElement.dataset.room;
    };
  }, []);

  if (!on) return null;

  const off = () => {
    delete document.documentElement.dataset.town;
    delete document.documentElement.dataset.stage;
    delete document.documentElement.dataset.room;
    setOn(false);
  };

  return (
    <SceneBoundary onError={off}>
      <Suspense fallback={null}>
        <TownScene onLost={off} paused={inside} door={door} onEnter={enter} />
      </Suspense>
      {inside && (
        <Suspense fallback={null}>
          <LibraryRoom school={education.school} shelves={shelves} focus={focus} open={open} onFocus={setFocus} onOpen={setOpen} onLost={off} />
        </Suspense>
      )}
      <LibraryOverlay
        education={education}
        shelves={shelves}
        inside={inside}
        requested={requested}
        away={away}
        focus={focus}
        open={open}
        onEnter={enter}
        onLeave={leave}
        onFocus={setFocus}
        onOpen={setOpen}
      />
      <div ref={veil} className="town-veil" aria-hidden="true" />
    </SceneBoundary>
  );
}
