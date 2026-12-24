/** While `held()` says so the finger belongs to the node: the page under it neither scrolls nor turns to the next tab. */
export const grip = (held: () => boolean) => (node: HTMLElement) => {
  const mine = (e: TouchEvent) => { if (held()) { e.preventDefault(); e.stopPropagation(); } };
  node.addEventListener('touchmove', mine, { passive: false }); // a passive one cannot say no
  return () => node.removeEventListener('touchmove', mine);
};
