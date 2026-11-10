/**
 *  12 Keys of the application's own dictionary, moved out of `src/i18n/messages.ts` on 2026-11-10 under the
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

export const dialogPropertiesAbout = {
  // The `Properties` dialog: its heading names the kind of row it was asked about, and its six lines are labelled.
  'dialog.properties.noteTitle.label': {
    en: 'Note properties',
    fr: 'Propriétés de la note',
    de: 'Eigenschaften der Notiz',
    es: 'Propiedades de la nota',
    pt: 'Propriedades da nota',
    zh: '笔记属性',
    ru: 'Свойства заметки',
    ja: 'ノートの情報',
    ko: '노트 속성',
  },
  'dialog.properties.folderTitle.label': {
    en: 'Folder properties',
    fr: 'Propriétés du dossier',
    de: 'Eigenschaften des Ordners',
    es: 'Propiedades de la carpeta',
    pt: 'Propriedades da pasta',
    zh: '文件夹属性',
    ru: 'Свойства папки',
    ja: 'フォルダの情報',
    ko: '폴더 속성',
  },
  'dialog.properties.identifier.label': {
    en: 'Identifier',
    fr: 'Identifiant',
    de: 'Kennung',
    es: 'Identificador',
    pt: 'Identificador',
    zh: '标识符',
    ru: 'Идентификатор',
    ja: '識別子',
    ko: '식별자',
  },
  'dialog.properties.state.label': {
    en: 'State',
    fr: 'État',
    de: 'Zustand',
    es: 'Estado',
    pt: 'Estado',
    zh: '状态',
    ru: 'Состояние',
    ja: '状態',
    ko: '상태',
  },
  'dialog.properties.created.label': {
    en: 'Created',
    fr: 'Créé',
    de: 'Erstellt',
    es: 'Creado',
    pt: 'Criado',
    zh: '创建于',
    ru: 'Создано',
    ja: '作成',
    ko: '생성',
  },
  'dialog.properties.revision.label': {
    en: 'Write counter',
    fr: "Compteur d'écriture",
    de: 'Schreibzähler',
    es: 'Contador de escrituras',
    pt: 'Contador de escritas',
    zh: '写入计数',
    ru: 'Счётчик записей',
    ja: '書き込み回数',
    ko: '쓰기 횟수',
  },
  'dialog.properties.lastChanged.label': {
    en: 'Last changed',
    fr: 'Dernière modification',
    de: 'Letzte Änderung',
    es: 'Última modificación',
    pt: 'Última alteração',
    zh: '最后更改',
    ru: 'Последнее изменение',
    ja: '最終変更',
    ko: '마지막 변경',
  },

  // The `About` dialog. Four of these are data the application states about itself, and they are rows too: a French
  // reader reads `Version :` and `Créée par :` as easily as an English one reads the other spelling.
  'dialog.about.title.label': {
    en: 'About NoteNode',
    fr: 'À propos de NoteNode',
    de: 'Über NoteNode',
    es: 'Acerca de NoteNode',
    pt: 'Sobre o NoteNode',
    zh: '关于 NoteNode',
    ru: 'О NoteNode',
    ja: 'NoteNode について',
    ko: 'NoteNode 개요',
  },
  'dialog.about.user.label': {
    en: 'User:',
    fr: 'Utilisateur :',
    de: 'Benutzer:',
    es: 'Usuario:',
    pt: 'Utilizador:',
    zh: '用户：',
    ru: 'Пользователь:',
    ja: 'ユーザー:',
    ko: '사용자:',
  },
  'dialog.about.body.copy': {
    en: 'NoteNode is an advanced note-taking application.',
    fr: 'NoteNode est une application avancée de prise de notes.',
    de: 'NoteNode ist eine erweiterte Anwendung für Notizen.',
    es: 'NoteNode es una aplicación avanzada de toma de notas.',
    pt: 'O NoteNode é uma aplicação avançada de notas.',
    zh: 'NoteNode 是一款高级笔记应用。',
    ru: 'NoteNode - это приложение для заметок с расширенными возможностями.',
    ja: 'NoteNode は多機能なノート取りアプリケーションです。',
    ko: 'NoteNode는 고급 노트 작성 애플리케이션입니다.',
  },
  'dialog.about.version.label': {
    en: 'Version: 0.0.0',
    fr: 'Version : 0.0.0',
    de: 'Version: 0.0.0',
    es: 'Versión: 0.0.0',
    pt: 'Versão: 0.0.0',
    zh: '版本：0.0.0',
    ru: 'Версия: 0.0.0',
    ja: 'バージョン: 0.0.0',
    ko: '버전: 0.0.0',
  },
  'dialog.about.author.label': {
    en: 'Created by: Julien BOUCARON',
    fr: 'Créée par : Julien BOUCARON',
    de: 'Erstellt von: Julien BOUCARON',
    es: 'Creada por: Julien BOUCARON',
    pt: 'Criado por: Julien BOUCARON',
    zh: '创建者：Julien BOUCARON',
    ru: 'Создан: Julien BOUCARON',
    ja: '作成者: Julien BOUCARON',
    ko: '만든 사람: Julien BOUCARON',
  },
} satisfies Record<string, MessageRow>;
