import { describe, it, expect } from 'vitest';

import { TAG_COLOUR_PAIRS, TAG_COLOUR_PAIR_COUNT, TAG_COLOUR_SPELLING } from './tagColourPairs';
import tagManageSource from '../../components/TagManageDialog.vue?raw';
import tagPickerSource from '../../components/TagPickerBar.vue?raw';
import notesPanelSource from '../../components/NotesPanel.vue?raw';

/*
 * THE EIGHT DAY/NIGHT PAIRS, pinned by ARITHMETIC (P8 line 899, 2026-11-09, docs/P8-PLAN.md section 57: the owner's
 * "ok implement it").
 *
 * WHY A TEST CAN SAY ANYTHING AT ALL ABOUT A COLOUR. Nothing mounts here (`vitest.config.ts` `environment: 'node'`, no
 * `@vue/test-utils`) and the backend's `TagService` header counts 0 visual tests: whether `#5B2A86` reads on a light
 * panel or `#B388FF` on the night one is the owner's eye. What a test CAN answer is the arithmetic of the list, and
 * that is where a pair list goes wrong quietly - the count, a half pair, a face shared between pairs, a list of six
 * pairs drawn twice with a grey thrown in, and a pair that is two colours instead of one colour at two brightnesses,
 * which is the one that matters: such a tag changes identity when the surface changes.
 *
 * THE ARITHMETIC USED, written out because a threshold nobody can read is a second authority:
 *  - RGB read off the six hex digits; luminance by the WCAG sRGB formula (`0.2126 R + 0.7152 G + 0.0722 B` over
 *    linearised channels) - a luminance and not a channel average decides "brighter": a saturated blue and a mid grey
 *    average the same and do not read the same.
 *  - Hue in degrees on the hex-to-HSL circle, compared CIRCULARLY (350 to 10 is 20, not 340).
 *  - Saturation as `(max - min) / max` of the channels: what separates a colour from a grey without asking a human
 *    which words belong to which.
 *
 * WHAT THIS FILE DOES NOT PIN, and why: NO name for any pair - docs/P8-PLAN.md section 40 rules "a swatch carries no
 * word, so a day/night pair costs 0 rows", and a test that asked for names would be where a name got invented. And NO
 * contrast ratio against a panel colour: this app's panels are Quasar's `#1d1f21`-ish, not ruled in this repository - a
 * contrast threshold here would be an invented ruling called a measurement.
 *
 * NO `node:fs` and NO read of `setup/sql` from here, the standing rule of every frontend test in this project (no
 * `@types/node`, a DOM tsconfig - named in `src/api/client.test.ts` and `src/components/BrowseChrome.test.ts`). The
 * cross-check of the SPPELLING against the applied file's two `CHECK` constraints lives in the Java side's
 * `TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest`; `TAG_COLOUR_SPELLING.source` below is this side, so a drift
 * shows as a changed number and not as a database refusal a user meets.
 */

const hexToRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const luminance = (hex: string): number => {
  const channel = (value: number): number => {
    const srgb = value / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };
  const [r, g, b] = hexToRgb(hex).map(channel) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const hue = (hex: string): number => {
  const [r, g, b] = hexToRgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  if (delta === 0) {
    return 0;
  }

  const segment = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return (segment * 60 + 360) % 360;
};

const saturation = (hex: string): number => {
  const [r, g, b] = hexToRgb(hex);
  const max = Math.max(r, g, b);
  return max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
};

/** Hue distance on the circle, which is the only distance that means anything for a colour pair. */
const hueDistance = (a: string, b: string): number => {
  const raw = Math.abs(hue(a) - hue(b));
  return raw > 180 ? 360 - raw : raw;
};

describe('src/features/tags/tagColourPairs.ts (P8 line 899, 2026-11-09, the eight pairs the owner ruled)', () => {
  it('EIGHT pairs, and the count this file exports is the list itself', () => {
    expect(TAG_COLOUR_PAIRS.length).toBe(8);
    expect(TAG_COLOUR_PAIR_COUNT).toBe(TAG_COLOUR_PAIRS.length);
  });

  it('every face of every pair is spelled the way the applied file and `TagService` spell it, and spelled UPPERCASE', () => {
    for (const pair of TAG_COLOUR_PAIRS) {
      for (const face of [pair.day, pair.night]) {
        expect(face).toMatch(TAG_COLOUR_SPELLING);
        expect(face.length).toBe(7);
        // Uppercase because `TagService#requireColourPair` stores `toUpperCase` and the chip hands the STORED spelling
        // to CSS: a list spelled another way would compare false against the row it is meant to mark.
        expect(face).toBe(face.toUpperCase());
      }
    }
  });

  it('the spelling itself is pinned as text, which is the half a drift between the two sides of this rule would move', () => {
    // Three copies of one rule: `ck_tag_colour_day_spelling` / `ck_tag_colour_night_spelling` in
    // `setup/sql/p8_30_tagsAndTheirLinks.SQL`, `TagService.COLOUR_SPELLING`, and this one. The SQL side and the Java
    // side are pinned against each other in `TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest`.
    expect(TAG_COLOUR_SPELLING.source).toBe('^#[0-9A-Fa-f]{6}$');
  });

  it('sixteen spellings and sixteen distinct ones - no pair drawn twice, and no face shared between pairs', () => {
    const faces = TAG_COLOUR_PAIRS.flatMap((pair) => [pair.day, pair.night]);

    expect(faces.length).toBe(16);
    expect(new Set(faces).size).toBe(16);
  });

  it('no pair is two identical faces, and a half pair is not a thing this list can hold', () => {
    for (const pair of TAG_COLOUR_PAIRS) {
      expect(pair.day).not.toBe(pair.night);
      // Both faces present in every entry: "no colour" is the ABSENCE of a pair, which `TagManageDialog.vue` draws as
      // its own control and not as a list entry with one face left out.
      expect(pair.night.length).toBe(7);
    }
  });

  it('in every pair the NIGHT face is the brighter one, measured by relative luminance', () => {
    for (const pair of TAG_COLOUR_PAIRS) {
      expect(luminance(pair.night)).toBeGreaterThan(luminance(pair.day));
    }
  });

  it('in every pair the two faces are the SAME colour at two brightnesses: within 12 degrees of hue', () => {
    // Measured spread: 0.2 to 10.3 degrees. 12 leaves a pair room to keep the rule while one drifting into another
    // colour family fails this row instead of passing it by a degree.
    for (const pair of TAG_COLOUR_PAIRS) {
      expect(hueDistance(pair.day, pair.night)).toBeLessThanOrEqual(12);
    }
  });

  it('SEVEN chromatic pairs and exactly ONE neutral pair, measured and not asserted from a name', () => {
    const chromatic = TAG_COLOUR_PAIRS.filter((pair) => saturation(pair.day) >= 0.5);
    const neutral = TAG_COLOUR_PAIRS.filter((pair) => saturation(pair.day) <= 0.25);

    expect(chromatic.length).toBe(7);
    expect(neutral.length).toBe(1);
    // The grey is drawn LAST of the eight, the order the swatches appear in the manager.
    expect(TAG_COLOUR_PAIRS[7]).toBe(neutral[0]);
  });

  it('the seven chromatic day faces are seven different colours: at least 15 degrees apart, pairwise, on the circle', () => {
    const chromaticDayFaces = TAG_COLOUR_PAIRS.filter((pair) => saturation(pair.day) >= 0.5).map((pair) => pair.day);

    expect(chromaticDayFaces.length).toBe(7);

    for (let i = 0; i < chromaticDayFaces.length; i += 1) {
      for (let j = i + 1; j < chromaticDayFaces.length; j += 1) {
        expect(
          hueDistance(chromaticDayFaces[i] as string, chromaticDayFaces[j] as string),
          `day faces ${chromaticDayFaces[i]} and ${chromaticDayFaces[j]}`,
        ).toBeGreaterThanOrEqual(15);
      }
    }
    // Measured minimum: 16.2 degrees (orange to amber). The neutral pair is excluded here on purpose and pinned by its
    // own saturation instead: its hue sits beside the blue pair's, which is why a saturation rule and not a hue rule is
    // what keeps a grey from being read as "another blue".
  });

  it('ONE list under `src`, one consumer of it, and no second copy of the eight anywhere', () => {
    // The dialog imports it and draws it: the import and the `v-for`.
    expect(tagManageSource.split('TAG_COLOUR_PAIRS').length - 1).toBe(2);
    // The picker row names the FILE in its comment and never reaches the list, and the chip half of the screen never
    // sees it: a chip paints the pair the row already stores, not a pair chosen here.
    expect(tagPickerSource.split('TAG_COLOUR_PAIRS').length - 1).toBe(0);
    expect(notesPanelSource.split('TAG_COLOUR_PAIRS').length - 1).toBe(0);
    expect(notesPanelSource.split('tagColourPairs').length - 1).toBe(0);
  });
});
