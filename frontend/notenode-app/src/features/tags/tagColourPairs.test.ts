import { describe, it, expect } from 'vitest';

import { TAG_COLOUR_PAIRS, TAG_COLOUR_PAIR_COUNT, TAG_COLOUR_SPELLING } from './tagColourPairs';
import tagManageSource from '../../components/TagManageDialog.vue?raw';
import tagPickerSource from '../../components/TagPickerBar.vue?raw';
import notesPanelSource from '../../components/NotesPanel.vue?raw';

/*
 * P8 line 899 (2026-11-09, `P8` working session 35, the owner's word on this hand's proposal, verbatim "ok implement
 * it"): THE EIGHT DAY/NIGHT PAIRS, pinned by ARITHMETIC.
 *
 * WHY A TEST CAN SAY ANYTHING AT ALL ABOUT A COLOUR. This project mounts nothing (`vitest.config.ts` runs
 * `environment: 'node'`, no `@vue/test-utils`) and its backend half counts 0 visual tests in its own `TagService` header,
 * so no gate in this repository can answer whether `#5B2A86` reads on a light panel or whether `#B388FF` reads on the
 * night one. THAT IS THE OWNER'S EYE and it stays his, said in this file's first lines rather than left for a browser to
 * discover. What a test CAN answer is the arithmetic of the list, and the arithmetic is what the ruling depends on: eight
 * pairs and not seven or nine; sixteen legal spellings and not one half pair; each pair the SAME colour at two
 * brightnesses, because a day face and a night face that are different colours would be a tag changing identity when the
 * surface changed; and eight pairs that are eight and not six pairs drawn twice with a grey thrown in. A pair list can go
 * wrong in exactly those ways quietly, and these rows are the ones that notice.
 *
 * THE ARITHMETIC USED, written out because a threshold nobody can read is a second authority:
 *  - RGB read off the six hex digits.
 *  - Relative luminance, the WCAG sRGB formula (`0.2126 R + 0.7152 G + 0.0722 B` over linearised channels) - the reason a
 *    luminance and not a channel average decides "brighter": a saturated blue and a mid grey carry the same average and do
 *    not read the same.
 *  - Hue in degrees on the standard hex-to-HSL circle, compared CIRCULARLY (the distance between 350 and 10 is 20 and not
 *    340).
 *  - Saturation as `(max - min) / max` of the channels, which is what separates a colour from a grey without asking a
 *    human which words belong to which.
 *
 * WHAT THIS FILE DOES NOT PIN, and why: NO name for any pair. Section 40's ruling is "a swatch carries no word, so a
 * day/night pair costs 0 rows", and a test that asked for names would be the first place a name got invented. And NO
 * contrast ratio against a panel colour, because the panel colours this app paints are Quasar's and `#1d1f21`-ish and not
 * ruled in this repository - a contrast threshold would be this hand inventing a ruling and calling it a measurement.
 *
 * NO `node:fs` and NO read of `setup/sql` from here, which is the standing rule of every frontend test in this project
 * (`src/api/client.test.ts` and `src/components/BrowseChrome.test.ts` both name the reason: no `@types/node`, a DOM
 * tsconfig). The cross-check between the SPPELLING and the applied file's two `CHECK` constraints lives where it already
 * lives - `backend/.../model/TagAndNoteTagColumnsMatchTheSqlFileThatWasAppliedTest`, which reads the SQL text from the
 * Java side - and `TAG_COLOUR_SPELLING.source` below is this side of the same rule, pinned so a drift between the two
 * sides shows up as a changed number and not as a database refusal a user meets.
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
        // Uppercase, because `TagService#requireColourPair` stores `toUpperCase` and the chip hands the STORED spelling to
        // CSS: a list spelled another way would compare false against the row it is meant to mark.
        expect(face).toBe(face.toUpperCase());
      }
    }
  });

  it('the spelling itself is pinned as text, which is the half a drift between the two sides of this rule would move', () => {
    // `ck_tag_colour_day_spelling` / `ck_tag_colour_night_spelling` in `setup/sql/p8_30_tagsAndTheirLinks.SQL` and
    // `TagService.COLOUR_SPELLING` are the other two copies; this is the frontend's, and `TagAndNoteTagColumnsMatchTheSql
    // FileThatWasAppliedTest` is where the SQL side and the Java side are pinned against each other.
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
      // Both faces present in every entry: "no colour" is the ABSENCE of a pair, drawn by `TagManageDialog.vue` as its own
      // control, and it is not a list entry with one face left out.
      expect(pair.night.length).toBe(7);
    }
  });

  it('in every pair the NIGHT face is the brighter one, measured by relative luminance', () => {
    for (const pair of TAG_COLOUR_PAIRS) {
      expect(luminance(pair.night)).toBeGreaterThan(luminance(pair.day));
    }
  });

  it('in every pair the two faces are the SAME colour at two brightnesses: within 12 degrees of hue', () => {
    // The measured spread of this list is 0.2 to 10.3 degrees. The threshold is 12 so that a pair that drifts into another
    // family fails this row rather than passing it by a degree, and so that a later hand adding a pair knows the rule it
    // has to keep instead of copying eight rows it does not understand.
    for (const pair of TAG_COLOUR_PAIRS) {
      expect(hueDistance(pair.day, pair.night)).toBeLessThanOrEqual(12);
    }
  });

  it('SEVEN chromatic pairs and exactly ONE neutral pair, measured and not asserted from a name', () => {
    const chromatic = TAG_COLOUR_PAIRS.filter((pair) => saturation(pair.day) >= 0.5);
    const neutral = TAG_COLOUR_PAIRS.filter((pair) => saturation(pair.day) <= 0.25);

    expect(chromatic.length).toBe(7);
    expect(neutral.length).toBe(1);
    // The grey is drawn LAST of the eight, which is the order the swatches appear in the manager.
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
    // The measured minimum of this list is 16.2 degrees (orange to amber). The neutral pair is excluded here on purpose and
    // is pinned by its own saturation instead: its hue sits beside the blue pair's, which is exactly why a saturation rule
    // and not a hue rule is what keeps a grey from being read as "another blue".
  });

  it('ONE list under `src`, one consumer of it, and no second copy of the eight anywhere', () => {
    // The dialog imports it and draws it: the import and the `v-for`.
    expect(tagManageSource.split('TAG_COLOUR_PAIRS').length - 1).toBe(2);
    // The picker row names the FILE in its comment and never reaches the list; the chip half of the screen never sees the
    // list at all, because a chip paints the pair the row already stores and not a pair chosen here.
    expect(tagPickerSource.split('TAG_COLOUR_PAIRS').length - 1).toBe(0);
    expect(notesPanelSource.split('TAG_COLOUR_PAIRS').length - 1).toBe(0);
    expect(notesPanelSource.split('tagColourPairs').length - 1).toBe(0);
  });
});
