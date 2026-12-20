import type { SectionId } from '../../data/sections';
import type { CagePropDefinition } from '../stage/contracts';
import home from './home';
import projects from './hay-loft';
import interests from './playpen';
import contact from './wheek';

export const CAGE_PROPS: Readonly<Record<SectionId, CagePropDefinition>> = {
  home,
  projects,
  interests,
  contact,
};
