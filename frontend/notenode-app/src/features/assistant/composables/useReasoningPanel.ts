import { ref, watch, type Ref } from 'vue';
import type { SessionItem } from '../types';

// SPLIT 2026-12-18 (review row 8, the 250-line aim): the reasoning-panel group moved here VERBATIM out
// of `../components/ChatList.vue` -- the per-item collapse state, its three helpers and the watch that
// auto-expands the latest reply. `items` arrives as a getter over ChatList's prop, and the call happens
// inside ChatList's own setup, so the deep watch still registers on that component instance and reads
// the same array it read before. 0 behavior change.

export interface UseReasoningPanelDeps {
  items(): SessionItem[];
}

export interface UseReasoningPanelReturn {
  expandedReasoning: Ref<Record<number, boolean>>;
  reasonExpanded(seq: number): boolean;
  toggleReasoning(seq: number): void;
  reasoningTokenCount(text?: string): number;
}

export function useReasoningPanel(deps: UseReasoningPanelDeps): UseReasoningPanelReturn {
  // Per-item collapse state for the streaming reasoning/thinking tokens. The
  // watch below auto-expands the latest reply once tokens arrive; the button
  // toggles it in/out either way.
  const expandedReasoning = ref<Record<number, boolean>>({});
  function reasonExpanded(seq: number): boolean {
    return !!expandedReasoning.value[seq];
  }
  function toggleReasoning(seq: number) {
    expandedReasoning.value = { ...expandedReasoning.value, [seq]: !expandedReasoning.value[seq] };
  }
  function reasoningTokenCount(text?: string): number {
    return text ? (text.match(/\S+/g) || []).length : 0;
  }

  // Auto-expand the latest assistant reply's reasoning panel as soon as thinking
  // tokens stream in, so the thinking is visible by default. Collapsible via the
  // toggle button; once expanded it never re-collapses on its own. The explicit
  // collapse stays in the user's hand.
  watch(
    () => deps.items(),
    (items) => {
      const withTokens = items.filter((i) => i.role === 'assistant' && reasoningTokenCount(i.reasoning) > 0);
      const latest = withTokens[withTokens.length - 1];
      if (latest && !expandedReasoning.value[latest.seq]) {
        expandedReasoning.value = { ...expandedReasoning.value, [latest.seq]: true };
      }
    },
    { deep: true },
  );

  return { expandedReasoning, reasonExpanded, toggleReasoning, reasoningTokenCount };
}
