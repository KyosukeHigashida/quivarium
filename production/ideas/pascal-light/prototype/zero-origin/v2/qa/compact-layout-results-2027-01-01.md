# Short viewport candidate — 2027-01-01 JST

Separate CSS-only candidate; unchanged v2 artwork, HTML, model, and application logic. Append `compact-layout.css` to the v2 stylesheet for an isolated candidate. Private owner-only test deployment, not production. The harness compares a v2 path and a v2-compact path; place both alongside qa-v2 when serving.

Independent browser test of candidate, simulated viewport, synthetic pointer and keyboard:

| width × height | switch JS ms | lens bottom | calculation bottom | comparison bottom | stable geometry max delta |
|---|---:|---:|---:|---:|---:|
| 320 × 568 | 1.2 | 443 | 493 | 539 | 0 |
| 375 × 812 | 1.8 | 694 | 745 | 796 | 0 |
| 390 × 844 | 1.7 | 702 | 752 | 804 | 0 |
| 430 × 932 | 1.4 | 722 | 773 | 824 | 0 |
| 812 × 375 | 1.6 | 266 | 314 | 360 | 0 |
| 1280 × 830 | 2.8 | 512 | 578 | 645 | 0 |

All six matched integer-to-residue position, row 128 and 129 origins, same-task fresh canvas marker and absent old marker, CSS selection suppression for canvases and text-selectable explanation, no horizontal overflow, and discrete keyboard action. Coordinate label width changed as expected; all measured structural rectangles unchanged. The former comparison bottom was y=699 at 320×568 and 428 at 812×375. The candidate fits both initial viewports numerically. Cloud requestAnimationFrame interval samples baseline 0,1016,1016 ms; during 17,83,17,17,17,1016 ms. This cannot establish real-device performance. Physical touch, long press, and compositor timing remain unverified. Visual assessment and acceptance separate; main v2 not replaced.

## Independent visual follow-up
320×568: residue view now exposes the complete lens, calculation and three comparison buttons; no overlap. Overview triangle is approximately 100px wide, insufficient for cell-level selection on its own; the strip and lens remain usable. 812×375: residue view's controls and comparison buttons visible, but the integer growth entry is not resolved: after seven rows, growth canvas spans y121–361, formula clips, and enter/regrow buttons span y409–453, below the viewport. Keep v2 unchanged and test landscape entrance independently. Do not mark the full gate ready.
