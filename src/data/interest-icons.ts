/** Hand-made 24x24 line icons, one per Interest id. Drawn with currentColor so Day and Night both work. */
export const INTEREST_ICONS: Record<string, string> = {
  reading: '<path d="M2 5.5c2.5-1 6-1 10 1 4-2 7.5-2 10-1V19c-2.5-1-6-1-10 1-4-2-7.5-2-10-1z"/><path d="M12 6.5V20"/>',
  cooking:
    '<path d="M4 11h16v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path d="M2 11h2M20 11h2"/><path d="M9 4c-1 1 1 2 0 3M13 4c-1 1 1 2 0 3"/>',
  baking:
    '<path d="M6 12.5 7.5 20h9l1.5-7.5"/><path d="M5 12.5h14"/><path d="M6.5 12.5a5.5 5.5 0 0 1 11 0"/><circle cx="12" cy="4" r="1"/>',
  hiking: '<path d="m2 20 7-13 4 7 3-4 6 10z"/>',
  weightlifting: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  'classical-music':
    '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  'side-quests': '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  photography: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13.5" r="3.5"/>',
  cats: '<path d="M5 4l4 3h6l4-3v9a7 7 0 0 1-14 0z"/><path d="M9.5 12v.5M14.5 12v.5"/><path d="M11 15.5h2"/>',
  'guinea-pigs':
    '<path d="M3 14c0-4 4-7 9-7s9 3 9 7-3 5-9 5-9-1-9-5z"/><path d="M9 7.5c0-2 2-3 3.5-2"/><path d="M7 12v.5"/><path d="M3.5 13.5h1"/>',
};

/** Shown for an Interest id with no hand-made icon, so a card never loses its icon. */
export const FALLBACK_INTEREST_ICON = '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>';
