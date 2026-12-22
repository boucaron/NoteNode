// THE ONE KEY LIST of the assistant dictionary: `APP_KEYS`, and the two types the nine row tables are checked
// against (`AppKey`, `AppRows`). It lives in its own file because the rows moved out of `./app.ts` on
// 2026-12-21 (the 945-line crossing of the 250-line aim): nine locale tables now live one per file under
// `./rows/`, and every one of them needs this list without importing the facade that imports them.
//
// THE ALIGNMENT, in both directions: `AppKey` is exactly the names of this tuple, and `AppRows` is exactly one
// string per name. `./rows/<locale>.ts` closes with `} satisfies AppRows;`, so a locale that drops a row, adds
// a row the list does not name, or renames one is a build error in THAT file. `./appRows.test.ts` re-asks the
// same claim at run time, key by key and locale by locale, and `t(key)`'s en_US fallback can then never be the
// thing quietly covering a gap.

// Technical identifiers (endpoint and code-mode names, the brand) stay identical in every locale.
export const APP_KEYS = [
  'brand',
  'menuBar',
  'sessionGroup',
  'contextGroup',
  'viewGroup',
  'newSession',
  'clearSession',
  'forkSession',
  'forkSelection',
  'closeTab',
  'closeTabConfirm',
  'dropImageRejected',
  'removeFromContext',
  'restoreFromContext',
  'selectAll',
  'unselectAll',
  'exportAll',
  'importSession',
  'settings',
  'closeSettings',
  'endpoint',
  'apiKey',
  'clearApiKey',
  'model',
  'clearModel',
  'refreshModels',
  'loadingModels',
  'pickModel',
  'noModels',
  'modelListError',
  'openaiMode',
  'returnProgress',
  'ssePingInterval',
  'tools',
  'getDatetime',
  'getInfo',
  'resetSettings',
  'sessionTabs',
  'sessionTab',
  'renameTab',
  'scrollTabsLeft',
  'scrollTabsRight',
  'about',
  'aboutBody',
  'aboutVersion',
  'aboutLicense',
  'closeAbout',
  'roleAssistant',
  'roleUser',
  'stateSending',
  'stateReceiving',
  'stateError',
  'tipApiKey',
  'tipEndpoint',
  'tipModel',
  'tipOpenaiMode',
  'send',
  'composerPlaceholder',
  'thinking',
  'editPlaceholder',
  'copy',
  'copyThinking',
  'modify',
  'save',
  'cancel',
  'copied',
  'noMessagesYet',
  'showThinking',
  'hideThinking',
  'noThinking',
  'thinkingLevel',
  'thinkingOff',
  'thinkingLow',
  'thinkingMedium',
  'thinkingHigh',
  'language',
  // COPY TO EDITOR, four rows in nine locales, this module's OWN dictionary. 2026-12-19 SECOND HALF: the button
  // label, the toast prefix row the character count is APPENDED to (the `editor.transfer.sent.copy` idiom) and the
  // refusal a press answers when 0 editor is on the page. 2026-12-19 THIRD ACT (the REMAINS fix of the same
  // transfer): the queue row for an editor that IS published with its half hidden, same prefix idiom.
  'copyToEditor',
  'copyToEditorSent',
  'copyToEditorRefused',
  'copyToEditorQueued',
  // THE STOP ROWS (2026-12-20, the owner's ordered Stop act, the row 11 finding), three rows in nine locales: the
  // word the Send slot swaps to while a reply streams, the state word a user-halted reply wears (the `stateSending`
  // idiom), and the toast prefix the Stop press answers (`copyToEditorSent` idiom, count appended by `useSend.ts`).
  'stop',
  'stateStopped',
  'stopReplySent',
] as const;

export type AppKey = (typeof APP_KEYS)[number];

// The row shape of ONE locale: every key of `APP_KEYS`, one string each.
export type AppRows = Record<AppKey, string>;
