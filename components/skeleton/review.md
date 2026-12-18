# Review: Skeleton, round 3

## P1

None.

## P2

None.

## P3

- **P3-1.** `docs/components/skeleton.md:121` Round 2's P3-1 still stands. CR-3 still says "no prop given to Skeleton can make it speak", then lets an attribute on the caller's own `render` element win, and `render` is itself a prop given to Skeleton. The code comment at `packages/perron/src/components/Skeleton/Skeleton.tsx:37` and the ARIA row at `docs/components/skeleton.md:95` repeat the absolute claim. Suggested wording: "no prop on Skeleton itself".
- **P3-2.** `docs/components/skeleton.md:67` Round 1's P3-1 still stands. On `color.surface.default` the light inset fill measures about 1.13:1, below Elevation's 1.15:1 floor, which covers inset on raised only. The Tokens row and DD-6 (`docs/components/skeleton.md:150`) still recommend that surface. Direction for the maintainer: narrow the claim and DD-6, or pick a stronger fill through `design-tokens`.
- **P3-3.** `packages/perron/src/components/Skeleton/Skeleton.tsx:12` Round 1's P3-3 still stands. `SkeletonProps` omits `children` (DD-8) but keeps `dangerouslySetInnerHTML`, so words can still be put inside a placeholder and the code compiles. This is a question for the maintainer, family-wide with Text.
- **P3-4.** `docs/components/skeleton.md:7` Round 1's P3-4 still stands. DataStatePanel's spec rules out skeletons for the brand, and this spec narrows that ruling to whole data views with no design or ROADMAP line behind it (design deferred). The maintainer should confirm Skeleton belongs on these terms.

<!-- Checked: scoped to git diff b64e10c9 over the branch's own files. Since then only Skeleton.stories.tsx changed (plus pipeline.yaml and review.md); the spec, Skeleton.tsx, Skeleton.css and Skeleton.test.tsx are unchanged. Round 2 P2-1 fixed: the function-render step now passes createRef and asserts functionRef.current is the swapped div, which goes red if the ref is dropped. It also asserts className 'pn-Skeleton' and that nothing is heard, so every line of the Default row's play cell is ticked. npm run check green (exit 0; test:stories 73 files / 377 tests). No regression: the component, CSS and owned strings are unchanged, so design-qa, accessibility-audit, api-consistency and content-audit find nothing new. Base UI use is unchanged: own props are merged last with mergeProps, render, ref and rest reach the root, and render is not redeclared. Contract-breach grep on the spec: no hit. git status --short unchanged. -->
