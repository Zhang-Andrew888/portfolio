import { getSection } from './sections';

export const SITE_TITLE = 'Andrew Zhang - Software Engineer';
export const SITE_DESCRIPTION =
  'Portfolio of Andrew Zhang, a Computer Science student at Cornell University: projects, skills, and interests.';
export const SITE_OG_TYPE = 'website';
export const MOOD_STORAGE_KEY = 'habitat-mood';
export const MOOD_TOGGLE_LABEL = 'Night';
export const SKIP_LINK_LABEL = 'Skip to main content';
export const PROJECT_CONTRIBUTION_LABEL = 'What I built';
export const PROJECT_SOURCE_LABEL = 'Source';
export const PLAIN_STORAGE_KEY = 'habitat-plain';
export const PLAIN_TOGGLE_LABEL = 'Skip the hay';
export const NAV_LABEL = 'Sections';
export const NAV_MENU_LABEL = 'Menu';
/** Preserve Home subsection links and their order until S4 switches navigation to Sections. */
export const NAV_PLACES = [
  { id: 'about', plainLabel: 'About' },
  getSection('projects'),
  { id: 'education-skills', plainLabel: 'Education & Skills' },
  getSection('interests'),
  getSection('contact'),
] as const;
export const RESUME_HREF = '/resume.pdf';
export const RESUME_LABEL = 'Resume';

export const HERO = {
  name: 'Andrew Zhang',
  intro:
    'Computer Science at Cornell University, building systems, full-stack apps and machine learning models.',
  ctas: [
    { label: 'See my Projects', href: '#projects', kind: 'primary' },
    { label: 'Resume', href: '/resume.pdf', kind: 'secondary' },
  ],
} as const;
export const MISSING_PHOTO_TEXT = 'Placeholder: this photo is not available yet.';
