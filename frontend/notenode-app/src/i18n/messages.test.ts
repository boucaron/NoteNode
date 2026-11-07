import { describe, it, expect } from 'vitest';

import { MESSAGE_KEYS, msg } from './messages';
import { initAppLocale, setAppLocale } from './locale';

import messagesFileSource from './messages?raw';
import menuGroupsFileSource from '../features/ui/menuGroups?raw';
import screenAndSessionFileSource from '../features/ui/menuGroupsScreenAndSession?raw';

/**
 * P8 ROW `R8.3` STAGE B (2026-11-07, `docs/P8-PLAN.md` section 20, the owner's word "Implement the messages and add
 * a language menu entry in the frontend so I can change it easily"): THE DICTIONARY, pinned as data.
 *
 * WHAT THIS FILE IS FOR. One ruling made this file necessary: the owner's answer to section 20's first question is
 * "(b) -- key by identifier", and the reason given was that 111 of this app's 276 user-visible strings are quoted
 * VERBATIM inside test files. So the pins here are of three kinds. THE TABLE: every key answers both languages,
 * the count of keys is a number and not a feeling, and the French side is real text with its accents, allowed since
 * section 19. THE KEYS: they are identifiers of a fixed shape, because a key that is a sentence is ruling (a) wearing
 * a hat. THE MOVE ITSELF: the two menu files no longer hold a `label:` or a `tooltip:` literal -- counted, not
 * asserted from the diff -- which is the claim a reader otherwise has to take on trust.
 *
 * WHAT THIS FILE DOES NOT PIN: any wording a user has not been shown yet. The tranches still outside the dictionary
 * are named in `./messages.ts`'s own header (the confirm and refusal sentences, the attachments / tree wiring /
 * Vditor toolbar / search bar, `About` and `Home`, and `HelpPage.vue` ruled documentation). Nothing here fetches,
 * navigates, signs in, runs SQL or touches a browser: the harness has no `localStorage` to give this file either, so
 * the storage the setter writes goes to a fake handle, exactly as `./locale.test.ts` does it.
 */

const fakeStorage = (initial: string | null = null) => {
  const writes: string[] = [];
  return { writes, read: () => initial, write: (value: string) => writes.push(value) };
};

/** Ask a question of the dictionary in one language, and leave the application where it found it. Every row of this
 *  file that moves the locale puts it back, so no row depends on the order its file happens to run in. */
const inLocale = (locale: 'en' | 'fr', ask: () => string): string => {
  const storage = fakeStorage();
  setAppLocale(locale, storage);
  try {
    return ask();
  } finally {
    setAppLocale('en', storage);
  }
};

describe('src/i18n/messages.ts (P8 row R8.3 stage B, dictionary keyed by identifier per ruling "(b)")', () => {
  const count = (source: string, needle: string) => source.split(needle).length - 1;
  const lines = (source: string) => source.replace(/\n$/, '').split('\n').length;

  it('the dictionary holds 66 keys (MEASURED 2026-11-07), and every one of them answers BOTH languages', () => {
    expect(MESSAGE_KEYS.length).toBe(66);
    const bothSides = MESSAGE_KEYS.map((key) => ({
      key,
      en: inLocale('en', () => msg(key)),
      fr: inLocale('fr', () => msg(key)),
    }));
    for (const row of bothSides) {
      expect(row.en.length, row.key).toBeGreaterThan(0);
      expect(row.fr.length, row.key).toBeGreaterThan(0);
    }
    // Three keys are the SAME word in both languages, and they are named rather than let pass silently: a French
    // reader writes "Note", "Session" and "Documentation" exactly as this application writes them.
    const shared = bothSides.filter((row) => row.en === row.fr).map((row) => row.key);
    expect(shared).toEqual(['menu.group.note.label', 'menu.group.session.label', 'menu.help.documentation.label']);
  });

  it('a key is an IDENTIFIER of a fixed shape, not the sentence it answers -- the ruling "(b)", pinned by shape', () => {
    // `menu.<area>.<item>.label` / `.tip`, camelCase allowed inside a segment, no spaces, no leading or trailing dot.
    const keyShape = /^[a-z]+(\.[a-zA-Z0-9]+){2,3}$/;
    for (const key of MESSAGE_KEYS) {
      expect(keyShape.test(key), key).toBe(true);
      expect(key.endsWith('.label') || key.endsWith('.tip'), key).toBe(true);
    }
    // And a reword cannot rename one silently: the key of the day/night pair says Day / Night while the text says
    // what the owner chose for French, which is exactly the property ruling "(b)" was asked for.
    expect(msg('menu.view.dayMode.label')).toBe('Day Mode');
    expect(inLocale('fr', () => msg('menu.view.dayMode.label'))).toBe('Mode jour');
  });

  it('the English side still says what the menu said before this file existed, quoted string by string', () => {
    const en = (key: Parameters<typeof msg>[0]) => inLocale('en', () => msg(key));
    expect(en('menu.group.node.label')).toBe('Node');
    expect(en('menu.group.edit.label')).toBe('Edit');
    expect(en('menu.group.view.label')).toBe('View');
    expect(en('menu.node.refresh.tip')).toBe('Refresh the Tree Node');
    expect(en('menu.node.exportFolder.tip')).toBe('Save this folder and everything under it as one ZIP file');
    expect(en('menu.note.rename.tip')).toBe('Rename a note (Alt+R/Cmd+R, F2)');
    expect(en('menu.edit.pasteNote.tip')).toBe('Paste a note (Alt+V) - not implemented yet');
    expect(en('menu.view.fontIncrease.label')).toBe('Font Increase');
    expect(en('menu.help.about.tip')).toBe('About the application');
    expect(en('menu.session.logout.tip')).toBe('Sign out of this session');
  });

  it('the French side is French, accents included, and the count of accented rows is pinned (section 19: UTF-8)', () => {
    const accented = MESSAGE_KEYS.filter((key) => {
      const fr = inLocale('fr', () => msg(key));
      return /[^\x00-\x7F]/.test(fr);
    });
    expect(accented.length).toBe(27);
    // A sample of what those rows actually say, taken from the table rather than from this file's own words.
    expect(inLocale('fr', () => msg('menu.note.delete.label'))).toBe('Supprimer');
    expect(inLocale('fr', () => msg('menu.note.delete.tip'))).toBe('Supprimer une note (Alt+D/Cmd+D)');
    expect(inLocale('fr', () => msg('menu.node.move.tip'))).toBe('Déplacer un dossier dans un autre dossier');
    expect(inLocale('fr', () => msg('menu.help.about.label'))).toBe('À propos');
    // The switch's own words: the label names the language you are IN, the tooltip names the one a press takes you to.
    expect(inLocale('en', () => msg('menu.view.language.label'))).toBe('Language: English');
    expect(inLocale('en', () => msg('menu.view.language.tip'))).toBe('Switch the interface to French');
    expect(inLocale('fr', () => msg('menu.view.language.label'))).toBe('Langue : français');
    expect(inLocale('fr', () => msg('menu.view.language.tip'))).toBe("Basculer l'interface en anglais");
  });

  it('msg reads the locale at CALL time, so the same call answers a different language after a press', () => {
    initAppLocale({ env: {}, storage: fakeStorage() });
    expect(msg('menu.group.help.label')).toBe('Help');
    const storage = fakeStorage();
    setAppLocale('fr', storage);
    expect(msg('menu.group.help.label')).toBe('Aide');
    expect(storage.writes).toEqual(['fr']);
    setAppLocale('en', storage);
    expect(msg('menu.group.help.label')).toBe('Help');
    expect(storage.writes).toEqual(['fr', 'en']);
  });

  it('the two menu files hold NO `label:` or `tooltip:` literal left, and every one of them asks the dictionary', () => {
    // The claim is a COUNT over the source text, the way this tree checks an ownership claim anywhere else.
    expect(count(menuGroupsFileSource, "label: '")).toBe(0);
    expect(count(menuGroupsFileSource, "tooltip: '")).toBe(0);
    expect(count(screenAndSessionFileSource, "label: '")).toBe(0);
    expect(count(screenAndSessionFileSource, "tooltip: '")).toBe(0);
    // MEASURED as written, not derived from a plan: 20 labels (18 entry labels in the `Node` and `Note` groups plus
    // their 2 group labels) and 18 tooltips in the first file; 15 labels (11 entry labels in `Edit` / `View` / `Help`
    // / `Session` plus their 4 group labels) and 11 tooltips in the second. Stage C adds this row's own entry
    // afterwards; its two strings are already in the dictionary, pinned in the row above.
    // RE-POINTED 2026-11-07 (`R8.3` STAGE C, the entry that comment named): it landed, and both counts of the SECOND
    // file moved by one -- 15 labels became 16 and 11 tooltips became 12, because the switch carries a label AND a
    // tooltip (`menu.view.language.label` / `.tip`, the two keys the row above pins in both languages). The FIRST
    // file's 20 / 18 are UNCHANGED: no entry joined it, and `menuGroups.ts` holds neither the keys nor the command --
    // counted there in `useMenu.test.ts`. Re-taken from the file as written, not derived from the plan: `grep -c`
    // answers 16 and 12 for the two patterns below.
    expect(count(menuGroupsFileSource, "label: msg('menu.")).toBe(20);
    expect(count(menuGroupsFileSource, "tooltip: msg('menu.")).toBe(18);
    expect(count(screenAndSessionFileSource, "label: msg('menu.")).toBe(16);
    expect(count(screenAndSessionFileSource, "tooltip: msg('menu.")).toBe(12);
  });

  it('the dictionary stays a small file, pinned as data (D20 aim: 250 lines) (MEASURED 2026-11-07 as written)', () => {
    expect(lines(messagesFileSource)).toBeLessThan(250);
    expect(lines(messagesFileSource)).toBeGreaterThan(150);
  });
});
