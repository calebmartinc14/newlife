# Accessibility review — updated 2026-12-01

## Scope and results

Local review on Windows using **Playwright 1.65.2** and **axe-core 4.11.0**, with the installed Chromium, Firefox, and WebKit engines. Remote font requests were blocked to exercise system-font fallbacks. This is an automated and source/visual review, not a WCAG conformance certification or a completed screen-reader audit.

| Check | Result |
| --- | --- |
| WCAG-tagged axe rules (2 A/AA, 2.1 A/AA, 2.2 AA) | No violations reported in the tested states in all three engines |
| Page, active 3D viewer, mobile menu, mobile comparison, mobile first slide and 3D slide | Checked in all three engines |
| All nine desktop slides and presentation overview | Checked in all three engines |
| Keyboard navigation | Mobile-menu destination receives focus; table scrolls with arrow keys; overview Tab navigation remains inside the dialog; closing restores launcher focus |
| Reflow | 320 CSS-pixel viewport without page-wide horizontal overflow; the comparison has its own keyboard-scrollable region |
| Text enlargement | 200% root text size at 320 CSS pixels: page headings, paragraphs, and hero actions remain inside the viewport; all nine slides avoid horizontal overflow; the expanded menu remains inside the viewport |
| Chromium interaction suite | Passed: no/failed JavaScript, six page and slide sizes, image proportions, overview, keyboard, fullscreen, focus, and swipes; also exercises model controls and image fallback |

The 320 CSS-pixel check models the layout width of a 1280-pixel viewport at 400% zoom. It is not an actual browser-chrome zoom test. Enlarging the root font is a separate text-size stress test.

## Issues corrected in the initial review

1. **Section-number contrast:** `.statement .number` was approximately **2.32:1** against its background. It now uses `#4f9aa9`, giving **5.33:1**.
2. **Footer link distinction:** the inline “Fuentes” link relied on color alone. It now has a persistent underline.
3. **Enlarged-text overflow:** grid minimum widths, unbroken headings, and the hero's no-wrap presentation button could exceed a narrow viewport. Grid children now shrink, text can wrap, and the hero button wraps.
4. **Enlarged navigation:** the menu's available height and anchor offsets assumed a fixed-height header. They now track the actual header height, including when text enlargement wraps its controls.
5. **Mobile focus continuity:** selecting a section now transfers focus to the destination before its navigation link is hidden.
6. **Future-card contrast:** manual gradient review found that the original muted text could reach **4.23:1** at the brightest background stop. The text is now lighter, giving **5.60:1** at that stop.

## axe manual-review findings

The checker deliberately keeps axe `incomplete` results visible rather than treating them as passes or suppressing their rules.

- **`aria-valid-attr-value`:** the three presentation launchers reference `aria-controls="presentation"`, whose dialog is initially hidden. The referenced ID exists exactly once; the static checker validates the reference, and browser checks open the dialog from the launchers. No missing target was found. Actual assistive-technology announcements still need testing.
- **`color-contrast`:** axe cannot reliably resolve the page's gradients/pseudo-elements or determine whether isolated decorative arrow/checkmark glyphs are text. The corresponding palette pairs were reviewed numerically, and screenshots were inspected. Decorative glyphs already have `aria-hidden="true"`.

### Measured palette contrast

Ratios use the WCAG sRGB relative-luminance formula. For gradients, the brighter background stop is used as a conservative text-background case. The slide-stage reference uses the rounded composite of its translucent bright stop over `#081a29`.

| Text/context | Foreground | Background | Ratio |
| --- | --- | --- | ---: |
| Section number | `#4f9aa9` | `#0a1d2c` | 5.33:1 |
| Future-card body | `#b5cbd6` | `#194b63` | 5.60:1 |
| Page photo caption | `#d7f3f8` | `#06121e` | 16.23:1 |
| Process step number | `#4f9aa9` | `#102b3b` | 4.56:1 |
| Process body | `#9ab1c1` | `#102b3b` | 6.59:1 |
| Market body | `#9ab1c1` | `#10334a` | 5.92:1 |
| Conclusion body | `#bdd7df` | `#125163` | 5.85:1 |
| Slide note/caption | `#9ab1c1` | `#0f2f42` | 6.27:1 |
| Slide-block body | `#afc7d5` | `#102b3b` | 8.35:1 |
| Research link on future card | `#53e5ec` | `#194b63` | 6.19:1 |

These sampled/palette checks address the identified gradient cases; they are not an exhaustive pixel-level audit of every state, operating-system theme, or externally loaded font.

## Reproduce

See `CONTRIBUTING.md` for Playwright and axe-core installation. With those installed:

```sh
python scripts/check_site.py
python scripts/check_browser.py
python scripts/check_accessibility.py --axe /path/to/axe-core/axe.min.js --browsers chromium firefox webkit
```

The optional `--screenshots EXISTING_DIRECTORY` flag saves comparison and enlarged-text captures. GitHub Actions is configured to run the accessibility checker in Chromium.

## Remaining manual verification

- Use NVDA with Firefox/Chromium and VoiceOver with Safari to verify landmarks, slide announcements, reading order, overview cards, 3D viewer controls, table row/column headers, and focus restoration.
- Test actual Safari on macOS and iOS, including touch scrolling, orientation changes, and fullscreen behavior. Playwright WebKit on Windows is not equivalent to Safari/device testing.
- Exercise native browser zoom at 200% and 400%, operating-system text scaling, and enlarged menu navigation in real browser windows.
- Review forced-colors/high-contrast mode, focus-indicator visibility, and touch-target usability on physical devices.
- Check the intended Google Fonts rendering in the final presentation environment; automated checks used fallback fonts.
