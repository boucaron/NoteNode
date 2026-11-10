/**
 *   5 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
 * owner's split posture -- his word, verbatim: "split question: we split when we can and when it makes sense," --
 * and his answer "A" to `docs/P8-PLAN.md` ASK 124, which named THIS seam: the keys are already namespaced, so the
 * file divides along namespaces instead of being cut at an invented line.
 *
 * EVERY ROW BELOW IS MOVED TEXT, BYTE FOR BYTE. Not re-worded, not re-indented, not re-ordered inside itself.
 * The words are the owner's to re-word and this file is not the place that decides them.
 *
 * `MessageRow` is the nine-field shape one row must carry. The `satisfies` at the foot of this file is the same
 * refusal the single table held before the split: a row that forgets a language does not compile, and `msg` can
 * therefore trust a row. `src/i18n/messages.ts` remains the ONLY entry point -- `msg`, `MessageKey` and
 * `MESSAGE_KEYS` keep their addresses, so no caller of this dictionary moved.
 */

import type { MessageRow } from './row';

export const dialogNode = {
  /* GROUP C OF `R8.3`'s STRING TRANCHES (2026-11-07, `docs/P8-PLAN.md` section 21's group list, run on the owner's
     word of this stop): THE EIGHT DIALOGS AND THE SENTENCES THEIR OPENERS SPEAK. 31 rows in five families -- the
     eight dialog HEADINGS, the three labels their inputs carry, the sentences a dialog shows before any button is
     pressed, the eight refusals its opener raises through `alert(...)`, and the unsaved-changes guard. TWO OF THIS
     ROW's OWN RULINGS LAND IN THIS COMMIT WITH THESE ROWS. `R2`: `.copy` becomes the third key suffix, because an
     alert, a refusal, a confirm question and a placeholder are neither a label nor a tooltip. `R3`: `Cancel` and
     `Confirm` stay THIS APP'S OWN WORDS rather than Quasar's live pack, which answers `cancel: 'Annuler'`,
     `close: 'Fermer'` and `ok: 'OK'` and has NO WORD FOR `Confirm` at all. A sentence several files speak is ONE
     row here, the way the census counts it: `alert.titleEmpty.copy` answers three owners, `common.button.cancel.label`
     answers nine call sites. What is NOT in this family is named rather than left to be found: `Close` belongs to the
     dialogs of groups A, B and E and is owed to the first of them that moves it; `HelpPage.vue` stays out by ruling;
     Vditor's own toolbar words are stage D, not a row. */

  // The eight dialog HEADINGS, and the labels their inputs carry. `common.title.label` is ONE row shared by the New
  // node input and the New note input -- and it is the same word the notes table column asks, which group B owns.
  'dialog.node.new.label': {
    en: 'New Node',
    fr: 'Nouveau nœud',
    de: 'Neuer Knoten',
    es: 'Nuevo nodo',
    pt: 'Novo nó',
    zh: '新建节点',
    ru: 'Новый узел',
    ja: '新しいノード',
    ko: '새 노드',
  },
  'dialog.node.rename.label': {
    en: 'Rename Node',
    fr: 'Renommer un nœud',
    de: 'Knoten umbenennen',
    es: 'Renombrar nodo',
    pt: 'Renomear nó',
    zh: '重命名节点',
    ru: 'Переименовать узел',
    ja: 'ノードの名前を変更',
    ko: '노드 이름 변경',
  },
  'dialog.node.delete.label': {
    en: 'Delete Node',
    fr: 'Supprimer un nœud',
    de: 'Knoten löschen',
    es: 'Eliminar nodo',
    pt: 'Excluir nó',
    zh: '删除节点',
    ru: 'Удалить узел',
    ja: 'ノードを削除',
    ko: '노드 삭제',
  },

  // What a dialog ASKS on the screen, before any button is pressed.
  'dialog.node.newParent.copy': {
    en: 'Pick the folder this new folder should live in - or none, which makes it a root.',
    fr: 'Choisissez le dossier où doit se trouver ce nouveau dossier - ou aucun, ce qui en fait une racine.',
    de: 'Wählen Sie den Ordner, in dem dieser neue Ordner liegen soll - oder keinen, was ihn zu einer Wurzel macht.',
    es: 'Elija la carpeta donde debe vivir esta carpeta nueva - o ninguna, lo que la convierte en raíz.',
    pt: 'Escolha a pasta onde esta nova pasta deve ficar - ou nenhuma, o que a torna uma raiz.',
    zh: '选择这个新文件夹所在的文件夹 - 或者不选，使它成为根节点。',
    ru: 'Выберите папку, в которой будет жить эта новая папка, - или ничего, тогда она станет корнем.',
    ja: 'この新しいフォルダをどこに置くかを選んでください - 選ばないなら最上位になります。',
    ko: '이 새 폴더가 위치할 폴더를 선택하세요 - 선택하지 않으면 최상위 폴더가 됩니다.',
  },
  'dialog.node.deleteAsk.copy': {
    en: 'Are you sure you want to delete this node?',
    fr: 'Voulez-vous vraiment supprimer ce nœud ?',
    de: 'Möchten Sie diesen Knoten wirklich löschen?',
    es: '¿Seguro que quiere eliminar este nodo?',
    pt: 'Tem certeza de que quer excluir este nó?',
    zh: '确定要删除此节点吗？',
    ru: 'Вы действительно хотите удалить этот узел?',
    ja: 'このノードを削除してもよろしいですか?',
    ko: '이 노드를 삭제하시겠습니까?',
  },
} satisfies Record<string, MessageRow>;
