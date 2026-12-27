/** Something in a room that can be opened. */
export type Item = number | string;

/** What the visitor points at and has open, shared by a room and its overlay. */
export interface Selection {
  focus: Item | null;
  open: Item | null;
  onFocus(item: Item | null): void;
  onOpen(item: Item | null): void;
}
