/**
 *  17 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const dialogOther = {
  'dialog.folder.move.label': {
    en: 'Move Folder',
    fr: 'Déplacer un dossier',
    de: 'Ordner verschieben',
    es: 'Mover carpeta',
    pt: 'Mover pasta',
    zh: '移动文件夹',
    ru: 'Переместить папку',
    ja: 'フォルダを移動',
    ko: '폴더 이동',
  },
  'dialog.input.newName.label': {
    en: 'New Name',
    fr: 'Nouveau nom',
    de: 'Neuer Name',
    es: 'Nuevo nombre',
    pt: 'Novo nome',
    zh: '新名称',
    ru: 'Новое имя',
    ja: '新しい名前',
    ko: '새 이름',
  },
  'dialog.input.newTitle.label': {
    en: 'New Title',
    fr: 'Nouveau titre',
    de: 'Neuer Titel',
    es: 'Nuevo título',
    pt: 'Novo título',
    zh: '新标题',
    ru: 'Новый заголовок',
    ja: '新しいタイトル',
    ko: '새 제목',
  },
  'dialog.folder.moveTarget.copy': {
    en: 'Please select the folder to move this folder into.',
    fr: 'Veuillez choisir le dossier dans lequel déplacer ce dossier.',
    de: 'Bitte wählen Sie den Ordner, in den dieser Ordner verschoben werden soll.',
    es: 'Seleccione la carpeta a la que quiere mover esta carpeta.',
    pt: 'Selecione a pasta para onde mover esta pasta.',
    zh: '请选择要把这个文件夹移入的文件夹。',
    ru: 'Выберите папку, в которую нужно переместить эту папку.',
    ja: 'このフォルダを移動先のフォルダを選択してください。',
    ko: '이 폴더를 이동할 대상 폴더를 선택하세요.',
  },
  'dialog.delete.undoLater.copy': {
    en: 'You can undo this later.',
    fr: 'Vous pourrez annuler cela plus tard.',
    de: 'Sie können das später rückgängig machen.',
    es: 'Puede deshacer esto más tarde.',
    pt: 'Pode desfazer isto mais tarde.',
    zh: '你稍后可以撤销此操作。',
    ru: 'Это можно отменить позже.',
    ja: 'これは後で元に戻せます。',
    ko: '이 작업은 나중에 되돌릴 수 있습니다.',
  },

  // The unsaved-changes guard: one dialog, three strings, asked by every route that can throw away work in progress.
  'dialog.unsaved.title.label': {
    en: 'Unsaved Changes',
    fr: 'Modifications non enregistrées',
    de: 'Nicht gespeicherte Änderungen',
    es: 'Cambios sin guardar',
    pt: 'Alterações não salvas',
    zh: '未保存的更改',
    ru: 'Несохранённые изменения',
    ja: '保存していない変更',
    ko: '저장되지 않은 변경',
  },
  'dialog.unsaved.ask.copy': {
    en: 'You have unsaved changes. Do you want to discard them?',
    fr: 'Vous avez des modifications non enregistrées. Voulez-vous les abandonner ?',
    de: 'Sie haben nicht gespeicherte Änderungen. Möchten Sie sie verwerfen?',
    es: 'Tiene cambios sin guardar. ¿Quiere descartarlos?',
    pt: 'Você tem alterações não salvas. Quer descartá-las?',
    zh: '你有未保存的更改。要放弃它们吗？',
    ru: 'У вас есть несохранённые изменения. Отменить их?',
    ja: '保存していない変更があります。それらを破棄しますか?',
    ko: '저장되지 않은 변경이 있습니다. 변경을 폐기하시겠습니까?',
  },
  'dialog.unsaved.discard.label': {
    en: 'Discard',
    fr: 'Abandonner',
    de: 'Verwerfen',
    es: 'Descartar',
    pt: 'Descartar',
    zh: '放弃',
    ru: 'Отказаться',
    ja: '破棄',
    ko: '폐기',
  },

  // The permission refusal: a heading, the paragraph that explains the two ways out, and the two buttons.
  'dialog.permission.body.copy': {
    en: 'You are signed in, but this application turns away every address for a signed-in caller whose login does not carry the role it gates on. Nothing you asked for was done. The two buttons below are the ways out of this screen: end the session, or sign in again.',
    fr: 'Vous êtes connecté, mais cette application écarte chaque adresse pour un appelant connecté dont la connexion ne porte pas le rôle exigé. Rien de ce que vous avez demandé a été fait. Les deux boutons ci-dessous sont les deux sorties de cet écran : terminer la session, ou se connecter de nouveau.',
    de: 'Sie sind angemeldet, aber diese Anwendung weist jede Adresse eines angemeldeten Aufrufenden zurück, dessen Anmeldung die benötigte Rolle nicht trägt. Nichts von dem, was Sie verlangt haben, wurde getan. Die beiden Schaltflächen unten sind die beiden Ausgänge aus diesem Bildschirm: die Sitzung beenden, oder sich neu anmelden.',
    es: 'Ha iniciado sesión, pero esta aplicación rechaza todas las direcciones de un solicitante conectado cuyo inicio de sesión no lleva el rol que se comprueba. No se hizo nada de lo que pidió. Los dos botones de abajo son las salidas de esta pantalla: terminar la sesión, o volver a entrar.',
    pt: 'Você está com a sessão iniciada, mas esta aplicação recusa todo endereço para um chamador com sessão iniciada cujo acesso não traz o papel que esse acesso exige. Nada do que você pediu foi feito. Os dois botões abaixo são as saídas desta tela: terminar a sessão, ou iniciar a sessão outra vez.',
    zh: '你已登录，但本应用会拒绝已登录调用方的每一个地址 —— 其登录不携带该地址所要求的角色。你请求的事情没有任何一件被执行。下面的两个按钮是离开此屏幕的两条路：结束会话，或者重新登录。',
    ru: 'Вы вошли, но это приложение отворачивает каждый адрес для вошедшего вызывающего, чей вход не несёт роль, которую тот ограничивает. Ничего из запрошенного не выполнено. Две кнопки ниже - выходы из этого экрана: закончить сессию или войти заново.',
    ja: 'あなたはサインインしていますが、このアプリケーションは、自分のサインインが要求するロールを含まない署名済み呼び出しのすべてのアドレスを締め出します。あなたが頼んだものは何も行われませんでした。下の二つのボタンがこの画面を出る道です: セッションを終えるか、もう一度サインインするか。',
    ko: '로그인 상태이지만, 이 애플리케이션은 자신의 로그인이 그 주소가 요구하는 역할을 싣지 않은 로그인된 호출자의 모든 주소를 막습니다. 요청한 작업은 하나도 실행되지 않았습니다. 아래 두 버튼이 이 화면을 나가는 길입니다: 세션을 끝내거나 다시 로그인하기.',
  },
  'dialog.permission.loginAgain.label': {
    en: 'Log in again',
    fr: 'Se reconnecter',
    de: 'Erneut anmelden',
    es: 'Volver a entrar',
    pt: 'Iniciar sessão novamente',
    zh: '重新登录',
    ru: 'Войти заново',
    ja: 'もう一度サインイン',
    ko: '다시 로그인',
  },

  'dialog.restore.refusal.copy': {
    en: 'Restore refused',

    fr: 'Restauration refusée',

    de: 'Wiederherstellung abgelehnt',
    es: 'Restauración rechazada',
    pt: 'Restauro recusado',
    zh: '还原被拒绝',
    ru: 'Восстановление отклонено',
    ja: '復元は拒否されました',
    ko: '복원이 거부되었습니다',
  },

  // The attachments dialog: its heading, the two words its chip answers, and the button that changes WHAT is listed.
  'dialog.attachments.title.label': {
    en: 'Attachments and Uploads',
    fr: 'Pièces jointes et envois',
    de: 'Anhänge und Uploads',
    es: 'Adjuntos y envíos',
    pt: 'Anexos e envios',
    zh: '附件与上传',
    ru: 'Вложения и загрузки',
    ja: '添付とアップロード',
    ko: '첨부 및 업로드',
  },
  'dialog.attachments.scopeAll.label': {
    en: 'All attachments',
    fr: 'Toutes les pièces jointes',
    de: 'Alle Anhänge',
    es: 'Todos los adjuntos',
    pt: 'Todos os anexos',
    zh: '全部附件',
    ru: 'Все вложения',
    ja: 'すべての添付',
    ko: '모든 첨부',
  },
  'dialog.attachments.scopeNote.label': {
    en: 'This note',
    fr: 'Cette note',
    de: 'Diese Notiz',
    es: 'Esta nota',
    pt: 'Esta nota',
    zh: '此笔记',
    ru: 'Эта заметка',
    ja: 'このノート',
    ko: '이 노트',
  },

  // The diff pane inside the History dialog: its close button, and the fixed words around the two moments it names.
  'dialog.diff.close.label': {
    en: 'Close diff',
    fr: 'Fermer la comparaison',
    de: 'Vergleich schließen',
    es: 'Cerrar la comparación',
    pt: 'Fechar o diff',
    zh: '关闭差异',
    ru: 'Закрыть различие',
    ja: '差分を閉じる',
    ko: '차이 닫기',
  },
  'dialog.diff.header.copy': {
    en: 'History diff, older saved version first: saved',
    fr: "Comparaison des versions, la plus ancienne d'abord : enregistrée",
    de: 'Versionsvergleich, die ältere gespeicherte Version zuerst: gespeichert',
    es: 'Comparación de versiones, la versión guardada más antigua primero: guardada',
    pt: 'Diff do histórico, a versão guardada mais antiga primeiro: guardada',
    zh: '历史差异，较早的已保存版本在前：已保存',
    ru: 'Различия истории, сначала старая сохранённая версия: сохранено',
    ja: '履歴の差分、古い保存済みバージョンが先: 保存',
    ko: '기록 차이, 오래된 저장된 버전이 먼저: 저장',
  },
  'dialog.diff.savedWord.label': {
    en: 'saved',
    fr: 'enregistrée',
    de: 'gespeichert',
    es: 'guardada',
    pt: 'guardada',
    zh: '已保存',
    ru: 'сохранено',
    ja: '保存済み',
    ko: '저장됨',
  },
} satisfies Record<string, MessageRow>;
