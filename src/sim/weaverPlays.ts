/** Barrel: the Weaver sim lives in `./weaver/` (rules, helpers, mixes, features, kit, evaluate).
 *
 * The Weaver Calling (`docs/design/Weaver_Draft.md`, stages 1 and 2), as plays in the shared engine. A Weaver is Elementium's chassis (the damage model
 * of `elementium.ts` with the Weaver tree path) plus four modes per Action (element A, element B, A>B, B>A), the mix cards (a free Bolt
 * effect and a +1 chi Twist for Bolt, Blast and Ward), two Deepening features (L7, a third at L14), a Binding (L10) and its Body line (L14) and Apex (L15).
 *
 * Every card is priced in damage-equivalent per round with a few shared primitives (what disadvantage on one enemy's attacks is worth, what an
 * ally's advantage is worth, one more Ward reduction...). `WEAVER` holds every contested number so a proposed change can be priced by
 * editing one place; `resetWeaver()` restores the draft. Not modelled: the Bend lines, the Utility Deepening features (skills and Bends),
 * ranges, the Elemental Body's own temporary hit points (the same in every build), and what a Twist does to a creature that makes no save.
 */
export * from './weaver/rules';
export * from './weaver/mixes';
export * from './weaver/features';
export * from './weaver/kit';
export * from './weaver/evaluate';
