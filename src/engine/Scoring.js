// Plain data: point values per block type. Not a class — no behavior here,
// just documented constants (see plan.md "Scoring" section).
export const POINTS = {
  normal: 10,
  chain: 25, // rarer / more impactful than a normal block
  life: 15, // plus the +1 life granted separately by GameEngine
};
