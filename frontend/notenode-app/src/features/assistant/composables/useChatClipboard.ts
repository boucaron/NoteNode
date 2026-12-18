import { ref, type Ref } from 'vue';
import type { SessionItem } from '../types';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the clipboard group moved here VERBATIM out of
// `../components/ChatList.vue` -- the two transient 'Copied' refs, `writeClipboard` and the two copy
// handlers. ChatList calls this inside its own setup and hands the two refs straight back to its
// template, so `copiedSeq === it.seq` and `copiedReasoningSeq === it.seq` read exactly as before.
// 0 behavior change.

export interface UseChatClipboardReturn {
  copiedSeq: Ref<number | null>;
  copiedReasoningSeq: Ref<number | null>;
  copyThinking(it: SessionItem): Promise<void>;
  copyContent(text: string, seq?: number): Promise<void>;
}

export function useChatClipboard(): UseChatClipboardReturn {
  // Copies a message's raw markdown to the clipboard. Uses the async Clipboard
  // API when available (localhost/HTTPS) and falls back to execCommand in a
  // non-secure context. A transient `Copied` label confirms the action for its
  // seq; jsdom has no clipboard and no test clicks the button, so this is inert
  // in the suite.
  const copiedSeq = ref<number | null>(null);
  // Same transient confirmation, tracked per reasoning panel ('Copy thinking').
  const copiedReasoningSeq = ref<number | null>(null);

  // Write text to the clipboard: async Clipboard API when available
  // (localhost/HTTPS), execCommand fallback in non-secure contexts.
  async function writeClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Non-secure context fallback.
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        /* clipboard unavailable */
      }
      document.body.removeChild(ta);
    }
  }

  // Copies the raw thinking/reasoning text of an assistant reply; the transient
  // 'Copied' label is tracked per reasoning panel (copiedReasoningSeq).
  async function copyThinking(it: SessionItem) {
    if (!it.reasoning) return;
    await writeClipboard(it.reasoning);
    copiedReasoningSeq.value = it.seq;
    window.setTimeout(() => {
      if (copiedReasoningSeq.value === it.seq) copiedReasoningSeq.value = null;
    }, 1500);
  }

  async function copyContent(text: string, seq?: number) {
    await writeClipboard(text);
    if (seq != null) {
      copiedSeq.value = seq;
      window.setTimeout(() => {
        if (copiedSeq.value === seq) copiedSeq.value = null;
      }, 1500);
    }
  }

  return { copiedSeq, copiedReasoningSeq, copyThinking, copyContent };
}
