import { describe, it, expect } from 'vitest';
/* THE MSG-ACTIONS WRAP PIN (2026-12-19 GAP ACT, the owner's ordered Copy-to-Editor finish, gap 5): the appended
   `flex-wrap: wrap` rule the 19 Dec Copy-to-Editor act gave the message action row over the 412 px crowding had
   0 test pin. THE HOUSE SHAPE for pinning a CSS fact is `./composerScroller.test.ts`: a `?raw` read of
   `assistant.css` through the ONE scoped door `vitest.config.ts` opens for that sheet, 0 mount, 0 jsdom
   (`src/api/client.test.ts` names why). This file stands beside the sheet for the same reason that one does --
   the fact is a fact OF `assistant.css`, not a dictionary fact -- so it joins the styles folder, not the
   copyToEditor i18n pins. G50 re-taken at this stop: `flex-wrap: wrap;` answers 5 raw and 5 code-only -- every
   one a real declaration, 0 spelled inside a comment -- so each needle below sits INSIDE its own rule block. */
import assistantCssSource from '/src/features/assistant/styles/assistant.css?raw';

const count = (source: string, needle: string) => source.split(needle).length - 1;

/** THE APPENDED RULE ONLY. The sheet spells the selector `.assistant-chat .native-list .msg-actions {` TWICE: the
 *  19 Dec committed rule (it wears `display: flex` and a `min-height`, 0 wrap) and the appended wrap rule of the
 *  same act, the LAST one in the file. Slice from that last selector to its closing brace. */
const lastMsgActionsRule = (source: string) => {
  const at = source.lastIndexOf('.assistant-chat .native-list .msg-actions {');
  const end = source.indexOf('}', at);
  return source.slice(at, end + 1);
};

describe('the message action row wraps (2026-12-19, the row the Copy-to-Editor act grew from two buttons to three)', () => {
  it('assistant.css spells the msg-actions selector TWICE: the committed rule and the appended wrap rule (re-taken, not inherited)', () => {
    expect(
      count(assistantCssSource, '.assistant-chat .native-list .msg-actions {'),
      'committed rule + appended wrap rule',
    ).toBe(2);
  });

  it('the appended rule wraps -- flex-wrap: wrap; ONCE inside THAT rule and 0 other declaration joined it', () => {
    const rule = lastMsgActionsRule(assistantCssSource);
    expect(rule, 'the appended rule carries its wrap').toContain('flex-wrap: wrap;');
    expect(count(rule, 'flex-wrap: wrap;'), 'one declaration, asked inside the rule block itself').toBe(1);
    expect(count(rule, '{'), 'a one-declaration block: 0 nested brace').toBe(1);
  });

  it('the committed rule stands UNMOVED and 0 wrap of its own -- the wrap lives in the appended rule alone', () => {
    const at = assistantCssSource.indexOf('.assistant-chat .native-list .msg-actions {');
    const committedRule = assistantCssSource.slice(at, assistantCssSource.indexOf('}', at) + 1);
    expect(committedRule, 'the committed rule still carries its display: flex').toContain('display: flex;');
    expect(committedRule, 'the committed rule carries 0 flex-wrap, exactly as committed').not.toContain('flex-wrap');
  });
});
