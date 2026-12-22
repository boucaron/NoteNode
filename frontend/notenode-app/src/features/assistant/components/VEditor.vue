<script lang="ts" setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import Vctor from 'vditor';
import { resolveVitorLang, VITOR_LOCALES } from '../i18n/vditor';
import { useAppLocale } from '../i18n/app';
import { editorTheme, isDark } from '../darkMode';

// Vditor's UI language: browser locale resolved through the app's supported
// subset (src/i18n/vditor.ts). BOTH `lang` and an inline `i18n` object make
// Vditor use our bundled translation instead of fetching
// `<cdn>/dist/js/i18n/<lang>.js` -- fully offline.

// Generic Vditor-backed text editor: the footer composer (user message input)
// and the message inline-edit box (edits a user/assistant turn).
//
// Test-contract (save-sends / new-confirms / modify-* / fork-* suites): the
// composer is found by `w.find('textarea[placeholder*="Message"]')` and driven
// via `.setValue()`; the inline-edit box by `w.find('textarea')` -- which must
// be the FIRST <textarea> in document order, the edit box before the composer.
// Real Vditor mounts a contenteditable <pre> (no <textarea>) and needs
// `options.cache.id` to construct, so `new Vctor(node)` throws under vitest
// (jsdom); the real Vditor therefore mounts only outside test mode --
// `import.meta.env.MODE === 'test'` renders a native <textarea> with the same
// placeholder. The edit box must NOT carry a "Message" placeholder: the
// composer selector must stay unique.
const props = defineProps<{
  value: string;
  busy: boolean;
  placeholder?: string;
  mountClass?: string;
  nativeClass?: string;
}>();

const emit = defineEmits<{
  (e: 'update:value', value: string): void;
}>();

const mountClass = props.mountClass ?? 'vditor-composer-vditor';
const nativeClass = props.nativeClass ?? 'vditor-composer-native';
// Vitest sets MODE='test'; the browser (vite dev/build) uses the real Vditor.
const isTest = import.meta.env.MODE === 'test';

const { locale, t } = useAppLocale();
// The composer hint is the i18n key 'composerPlaceholder' (src/i18n/app.ts),
// not a literal here. A computed, not a const: the locale watcher below
// destroy+remounts and mountVditor re-reads placeholder.value, so a
// mid-session language switch remounts in the NEW language. en_US keeps the
// word "Message" -- the suites find the composer by
// textarea[placeholder*="Message"] and always resolve to en_US. The
// Ctrl/Cmd+Enter the text promises lives in Composer.vue (footer keydown guard).
const placeholder = computed(() => props.placeholder ?? t('composerPlaceholder'));
let editor: InstanceType<typeof Vctor> | null = null;
// Mount options named from Vctor's own constructor (the shape
// `InstanceType<typeof Vctor>` above), not spelled `any` (2026-12-18 lint fix,
// the module's one `no-explicit-any` error): `IOptions` cannot be imported --
// `node_modules/vditor/dist/types/index.d.ts` carries 0 `export` lines.
type VctorOptions = NonNullable<ConstructorParameters<typeof Vctor>[1]>;
// Guards against the value-sync loop: user typing -> input -> parent updates
// value -> setValue re-renders and resets the caret. Set true while emitting a
// user keystroke, cleared after the next tick so only external changes re-run.
let fromUser = false;
const mountNode = ref<HTMLElement | null>(null);

function mountVditor() {
  if (isTest || editor || !mountNode.value) return;
  // `cache.id` silences the jsdom throw; `enable:false` avoids an autosave.
  // `toolbar: []` makes it minimalist (no top formatting bar).
  const vlang = resolveVitorLang(locale.value);
  editor = new Vctor(mountNode.value, {
    // Serve Vditor's runtime assets (lute, icons, hljs styles, emoji) from
    // public/vditor/dist (scripts/sync-vditor-assets.sh, git-ignored): the
    // default cdn (unpkg.com) would fetch ~3.7 MB from the network per mount.
    cdn: '/vditor',
    // Theme reads the FLAG, never the OS (NoteNode's shape, 2026-12-16: `theme:
    // editorTheme(isDark.value)` in its useMarkdownEditor). The OS is asked once, at
    // boot (main.ts seeds the flag); the toggle moves the flag and the watchers re-theme.
    // Re-asking the OS here was a fault caught at the screen: in day mode on a
    // dark-reporting OS, instances mounted AFTER the toggle got `.vditor--dark`
    // (#24292e) -- a dark box inside the white app.
    theme: editorTheme(isDark.value),
    // CODE-HIGHLIGHT PALETTE follows the FLAG (17 Dec 2026, the owner's "In the dark
    // mode the text above is black this is a problem"; measured: fence tokens rode
    // github-LIGHT on the night panel, #24292e text at 1.34:1). Vditor mounts
    // preview.hljs with style 'github' and its theme CSS is a per-DOCUMENT singleton
    // re-added on every highlightRender when the href differs -- so the destroy+remount
    // re-theme path below swaps it for every instance at once. 'github-dark' is in
    // Vditor's CODE_THEME list and the css is vendored under public/vditor (0
    // network); github family both sides.
    preview: {
      hljs: { style: isDark.value ? 'github-dark' : 'github' },
    },
    value: props.value,
    placeholder: placeholder.value,
    toolbar: [],
    lang: vlang,
    i18n: VITOR_LOCALES[vlang],
    cache: { id: 'scopechat-composer', enable: false },
    input: (md: string) => {
      fromUser = true;
      emit('update:value', md);
      nextTick(() => {
        fromUser = false;
      });
    },
  } as unknown as VctorOptions);
  // Mount-time busy state applied HERE, not via options: `disabled` is not a
  // Vditor 4.0.1 option (0 `options.disabled` hits in vditor/dist/index.js), and
  // the watch below never fires when busy never changes -- the read-only message
  // case, busy true from the start -- which left the surface contenteditable.
  // The fade disabled() triggers is cancelled by assistant.css's `.vditor-readonly`
  // rules, so the message renders full-opacity read-only text.
  if (props.busy) editor.disabled();
}

function onInput(e: Event) {
  emit('update:value', (e.target as HTMLTextAreaElement).value);
}

// Only external changes go back in: skipping the user's own typing avoids
// setValue re-rendering per keystroke and resetting the caret.
watch(
  () => props.value,
  (v) => {
    if (editor && !fromUser) editor.setValue(v);
  },
);
watch(
  () => props.busy,
  (b) => {
    if (!editor) return;
    if (b) editor.disabled();
    else editor.enable();
  },
);

// Live re-theme on a day/night flip, by forced REMOUNT (2026-12-16 owner ruling,
// one step beyond NoteNode): NoteNode's setTheme-only hook moves panels and later
// renders, but a painted mermaid SVG keeps its old face -- mermaidRender skips
// data-processed items and the rendered SVG replaces the source text, so an
// in-place re-render is impossible. Destroy + mountVditor (this file's idiom, the
// locale watcher below) re-reads props.value and repaints every diagram from
// markdown in the new theme. Cost: the composer/edit box loses caret position and
// undo history on a manual flip (deliberate; messages are read-only). In the
// test/native path there is no instance: no-op.
watch(isDark, () => {
  if (editor) {
    editor.destroy();
    editor = null;
    mountVditor();
  }
});

// Language switch on the fly: destroy + remount Vditor in the new language.
// Skipped until onMounted created the editor; no instance in the test/native path.
watch(locale, () => {
  if (editor) {
    editor.destroy();
    editor = null;
    mountVditor();
  }
});

onMounted(mountVditor);
onBeforeUnmount(() => {
  editor?.destroy();
  editor = null;
});
</script>

<template>
  <!-- Native fallback for the test/jsdom environment: mirrors the former native
       <textarea> -- same placeholder, same last-in-document-order position. The
       browser build renders the Vditor mount node. -->
  <textarea
    v-if="isTest"
    :class="nativeClass"
    :value="value"
    :disabled="busy"
    :placeholder="placeholder"
    @input="onInput"
  />
  <div v-else ref="mountNode" :class="mountClass" />
</template>

<style scoped>
/* Minimalist: drop Vditor's top toolbar. It renders an empty .vditor-toolbar
   with a bottom border even when `toolbar: []`, so hide it outright. */
:deep(.vditor-toolbar) {
  display: none !important;
}
</style>
