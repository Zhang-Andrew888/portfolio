/** What a Visitor can do with the Piggies. Everything is built; flip a switch to turn it on. */
export interface MochiFeatures {
  /** Click a Piggie: it hops and a heart appears. */
  pet: boolean;
  /** Click the Cage Floor: the nearest Piggie trots over to sniff, then walks back. */
  tapToWalk: boolean;
  /** A button that gives both Piggies a carrot. */
  feed: boolean;
  /** A chirp when a Piggie is petted or fed, silent until the Visitor turns it on. */
  sound: boolean;
  /** A menu that changes each Piggie's coat for this visit. */
  coatPicker: boolean;
}

export const MOCHI_FEATURES: Readonly<MochiFeatures> = {
  pet: false,
  tapToWalk: false,
  feed: false,
  sound: false,
  coatPicker: false,
};
