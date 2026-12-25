import { Editor, MarkdownFileInfo, MarkdownView, Notice, Plugin, TFile, normalizePath, requestUrl } from 'obsidian';

import { factoryServiceProvider } from '@apis/base_api';
import { GoogleKeyRequiredError } from '@apis/google_books_api';
import { ServiceProvider } from '@src/constants';
import { resolveServiceProvider } from '@utils/provider_settings';
import { escapeTemplateTags } from '@utils/escape_template_tags';
import { BookSearchModal } from '@views/book_search_modal';
import { BookSuggestModal } from '@views/book_suggest_modal';
import { CategorySuggestModal } from '@views/category_suggest_modal';
import { ExistingNoteAction, ExistingNoteModal } from '@views/existing_note_modal';
import { applyCategory, parseCategoryList, usesCategory } from '@utils/category_list';
import { CursorJumper } from '@utils/cursor_jumper';
import { Book } from '@models/book.model';
import { BookSearchSettingTab, BookSearchPluginSettings, DEFAULT_SETTINGS } from '@settings/settings';
import {
  getTemplateContents,
  applyTemplateTransformations,
  useTemplaterPluginInFile,
  executeInlineScriptsTemplates,
  parseWithTemplater,
} from '@utils/template';
import { ensureFolderExists } from '@utils/folder';
import { DEFAULT_APPEND_TEMPLATE, appendToNote, findNote, getOrCreateNote } from '@utils/append_note';
import {
  createCursorInsertion,
  createMetadataInsertions,
  splitFrontmatter,
  stripFrontmatter,
} from '@utils/frontmatter';
import { RefreshResult, describeRefresh, hasKeepLine, refreshNote, selectTemplatePart } from '@utils/refresh_note';
import { removeCursorMarkers, takeCursorMarker } from '@utils/insert_helpers';
import { NAVER_SHUTDOWN_MESSAGE, migrateAwayFromNaver } from '@utils/naver_shutdown';
import {
  replaceVariableSyntax,
  makeLinkedNoteName,
  makeAppendNotePath,
  makeCoverImageName,
  makeNotePath,
  makeNewNotePath,
  applyDefaultFrontMatter,
  toStringFrontMatter,
} from '@utils/utils';
import { joinVaultPath, saveBinaryToVault, upgradeToHttps } from '@utils/cover_image';
import { selectionToQuery } from '@utils/selection_query';

export default class BookSearchPlugin extends Plugin {
  private settingTab: BookSearchSettingTab;
  settings: BookSearchPluginSettings;

  async onload() {
    await this.loadSettings();

    // This creates an icon in the left ribbon.
    const ribbonIconEl = this.addRibbonIcon('book', 'Create new book note', () => this.createNewBookNote());
    // Perform additional things with the ribbon
    ribbonIconEl.addClass('obsidian-book-search-plugin-ribbon-class');

    // This adds a simple command that can be triggered anywhere
    this.addCommand({
      id: 'open-book-search-modal',
      name: 'Create new book note',
      callback: () => this.createNewBookNote(),
    });

    this.addCommand({
      id: 'open-book-search-modal-to-insert',
      name: 'Insert the metadata',
      checkCallback: checking => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!view || !view.file) return false;
        if (!checking) void this.insertMetadata();
        return true;
      },
    });

    this.addCommand({
      id: 'insert-book-at-cursor',
      name: 'Insert book at cursor',
      editorCallback: (editor, view) => this.insertBookAtCursor(editor, view),
    });

    this.addCommand({
      id: 'append-book-to-note',
      name: 'Append book to note',
      callback: () => this.appendBookToNote(),
    });

    // This adds a settings tab so the user can configure various aspects of the plugin
    this.settingTab = new BookSearchSettingTab(this.app, this);
    this.addSettingTab(this.settingTab);
  }

  showNotice(message: unknown) {
    try {
      if (message instanceof GoogleKeyRequiredError) return this.showGoogleKeyNotice(message);
      new Notice(message?.toString());
    } catch {
      // eslint-disable
    }
  }

  // Offers the way out that needs no setup. The provider only changes when the button is pressed.
  private showGoogleKeyNotice(error: GoogleKeyRequiredError) {
    const content = createFragment();
    content.createDiv({ text: error.message });
    content.createEl('button', { text: 'Switch to Open Library' }).addEventListener('click', () => {
      void this.switchToOpenLibrary();
    });
    new Notice(content, 30000);
  }

  private async switchToOpenLibrary() {
    const previous = this.settings.serviceProvider;
    this.settings.serviceProvider = ServiceProvider.openlibrary;
    try {
      await this.saveSettings();
      new Notice('Service provider switched to Open Library. Search again.');
    } catch (err) {
      console.warn(err);
      this.settings.serviceProvider = previous;
      new Notice('Could not save the setting. Choose Open Library in the plugin settings.');
    }
    // The notice stays up while settings are opened, so an open tab has to show the new provider.
    if (this.settingTab.containerEl.isShown()) this.settingTab.refresh();
  }

  // The text selected in the active editor, as a search query. Reading view is skipped, because the
  // hidden editor can still hold an older selection there.
  getSelectionQuery(): string {
    if (!this.settings.useSelectionAsQuery) return '';
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    return view?.getMode() === 'source' ? selectionToQuery(view.editor.getSelection()) : '';
  }

  // open modal for book search
  async searchBookMetadata(query?: string, asksCategory = true): Promise<Book> {
    const searchedBooks = await this.openBookSearchModal(this.getSelectionQuery() || query);
    const selectedBook = await this.openBookSuggestModal(searchedBooks);
    const serviceProvider = factoryServiceProvider(this.settings);
    const book = (await serviceProvider.getBookDetails?.(selectedBook)) ?? selectedBook;
    const categories = asksCategory ? parseCategoryList(this.settings.categoryList) : [];
    if (!categories.length) return book;
    return applyCategory(book, await this.openCategorySuggestModal(categories, book.category));
  }

  // The cover that would be saved for this book, and where.
  private planCoverImage(book: Book) {
    const { enableCoverImageSave, coverImagePath, folder, fileNameFormat } = this.settings;
    const url = book.coverLargeUrl || book.coverMediumUrl || book.coverSmallUrl || book.coverUrl;
    if (!enableCoverImageSave || !url) return;
    const name = makeCoverImageName(book, folder, fileNameFormat);
    return { url, name, path: joinVaultPath(coverImagePath, name) };
  }

  private async saveCoverImage(book: Book) {
    const cover = this.planCoverImage(book);
    if (!cover) return;
    book.localCoverImage = await this.downloadAndSaveImage(cover.name, this.settings.coverImagePath, cover.url);
  }

  // The path creating the note would use. A file name can contain the path of the cover.
  private findExistingNote(book: Book) {
    const cover = this.planCoverImage(book);
    const named = cover ? { ...book, localCoverImage: cover.path } : book;
    return findNote(this.app, normalizePath(makeNewNotePath(named, this.settings)));
  }

  // `source` is the book without escaped template tags, so that `{{noteName}}` matches the real file name.
  private renderVariables(book: Book, text: string, source: Book, forNote = true) {
    const named = { ...source, localCoverImage: book.localCoverImage };
    const noteName = makeLinkedNoteName(named, this.settings);
    return replaceVariableSyntax(book, text, { forNote, noteName });
  }

  private renderTemplate(book: Book, templateContents: string, source = book) {
    const replacedVariable = this.renderVariables(book, applyTemplateTransformations(templateContents), source);
    return executeInlineScriptsTemplates(book, replacedVariable);
  }

  // `source` is copied by default, because the front matter is merged into `book` below.
  async getRenderedContents(book: Book, source: Book = { ...book }) {
    const {
      templateFile,
      useDefaultFrontmatter,
      defaultFrontmatterKeyType,
      frontmatter, // @deprecated
      content, // @deprecated
    } = this.settings;

    let contentBody = '';

    await this.saveCoverImage(book);

    if (templateFile) {
      contentBody += this.renderTemplate(book, await getTemplateContents(this.app, templateFile), source);
    } else {
      let replacedVariableFrontmatter = this.renderVariables(book, frontmatter, source); // @deprecated
      if (useDefaultFrontmatter) {
        // Book data goes into the note without a template here, so merge an escaped copy. The user's own
        // front matter is left as written.
        const merged = applyDefaultFrontMatter(
          escapeTemplateTags(book),
          replacedVariableFrontmatter,
          defaultFrontmatterKeyType,
        );
        // Merge into the book too, without escaping: file names can use the merged values.
        applyDefaultFrontMatter(
          book,
          this.renderVariables(book, frontmatter, source, false),
          defaultFrontmatterKeyType,
        );
        replacedVariableFrontmatter = toStringFrontMatter(merged);
      }
      const replacedVariableContent = this.renderVariables(book, content, source);
      contentBody += replacedVariableFrontmatter
        ? `---\n${replacedVariableFrontmatter}\n---\n${replacedVariableContent}`
        : replacedVariableContent;
    }

    return contentBody;
  }

  async downloadAndSaveImage(imageName: string, directory: string, imageUrl: string): Promise<string> {
    const { enableCoverImageSave } = this.settings;
    if (!enableCoverImageSave) {
      console.warn('Cover image saving is not enabled.');
      return '';
    }

    try {
      // Use Obsidian's requestUrl method to fetch the image data:
      const response = await requestUrl({
        url: upgradeToHttps(imageUrl),
        method: 'GET',
        headers: {
          Accept: 'image/*',
        },
      });

      if (response.status !== 200) {
        throw new Error(`Failed to download image: ${response.status}`);
      }

      return await saveBinaryToVault(this.app, directory, imageName, response.arrayBuffer);
    } catch (error) {
      console.error('Error downloading or saving image:', error);
      this.showNotice(`Failed to save the cover image: ${error instanceof Error ? error.message : String(error)}`);
      return '';
    }
  }

  async insertMetadata(): Promise<void> {
    try {
      const markdownView = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (!markdownView) {
        console.warn('Can not find an active markdown view');
        return;
      }

      const book = await this.searchBookMetadata(markdownView.file.basename);

      if (!markdownView.editor) {
        console.warn('Can not find editor from the active markdown view');
        return;
      }

      const { templateFile } = this.settings;
      const renderedContents = await this.getRenderedContents(book);
      if (templateFile && !renderedContents.trim()) {
        this.showNotice(`Nothing was inserted: the template "${templateFile}" is missing or gave no text.`);
        return;
      }
      // Add the metadata to the existing frontmatter (if any) instead of creating a second frontmatter block.
      const { editor } = markdownView;
      const insertions = createMetadataInsertions(editor.getValue(), renderedContents);
      // Apply from the bottom up so earlier offsets stay valid.
      [...insertions]
        .sort((a, b) => b.offset - a.offset)
        .forEach(({ offset, text }) => editor.replaceRange(text, editor.offsetToPos(offset)));
    } catch (err) {
      console.warn(err);
      this.showNotice(err);
    }
  }

  // Runs the Templater commands of a template body that goes into an existing note.
  private async runTemplaterOnBody(templatePath: string, file: TFile, body: string, hadFrontmatter: boolean) {
    try {
      const parsed = await parseWithTemplater(this.app, templatePath, file, body);
      // A script above the frontmatter hides it until Templater has run.
      return hadFrontmatter ? parsed : stripFrontmatter(parsed);
    } catch (err) {
      console.warn(err);
      this.showNotice(`Templater could not process the template: ${err}`);
      return body;
    }
  }

  async insertBookAtCursor(editor: Editor, view: MarkdownView | MarkdownFileInfo): Promise<void> {
    try {
      const { file } = view;
      // Reading view keeps a hidden editor with an old cursor.
      if (!file || (view instanceof MarkdownView && view.getMode() !== 'source')) {
        this.showNotice('Switch to editing view to insert a book at the cursor.');
        return;
      }

      const found = await this.searchBookMetadata();
      const book = escapeTemplateTags(found);
      const { templateFile } = this.settings;
      const renderedContents = await this.getRenderedContents(book, found);
      // Only the body goes into the note, so Templater does not see the frontmatter either.
      let body = stripFrontmatter(renderedContents);
      const hadFrontmatter = body !== renderedContents;

      // Check before Templater runs: its `tp.file` commands change files, which undo does not revert.
      const noteChanged = () => view.file !== file;
      const noteChangedMessage = 'The note changed during the search, so nothing was inserted.';
      const noBodyMessage = 'Nothing to insert: the template has no text below the frontmatter.';
      if (noteChanged()) return this.showNotice(noteChangedMessage);
      if (!body.trim()) return this.showNotice(noBodyMessage);

      if (body.includes('<%')) {
        body = await this.runTemplaterOnBody(templateFile, file, body, hadFrontmatter);
        if (noteChanged()) return this.showNotice(noteChangedMessage);
      }

      // Read the selection only now, after everything that takes time.
      const insertion = createCursorInsertion(
        editor.getValue(),
        body,
        editor.posToOffset(editor.getCursor('from')),
        editor.posToOffset(editor.getCursor('to')),
      );
      if (!insertion) return this.showNotice(noBodyMessage);
      const { text, offset } = takeCursorMarker(insertion.text);
      // A body that was only a cursor marker must not delete the selection.
      if (!text.trim()) return this.showNotice(noBodyMessage);
      editor.setSelection(editor.offsetToPos(insertion.from), editor.offsetToPos(insertion.to));
      editor.replaceSelection(text);
      if (offset !== null) editor.setCursor(editor.offsetToPos(insertion.from + offset));
    } catch (err) {
      console.warn(err);
      this.showNotice(err);
    }
  }

  async appendBookToNote(): Promise<void> {
    try {
      const { appendNotePath, appendTemplateFile } = this.settings;
      const { fileNameFormat, frontmatter } = this.settings;
      if (!appendNotePath.trim()) {
        this.showNotice('Set the note to append to in the Book Search settings first.');
        return;
      }
      const template = appendTemplateFile
        ? await getTemplateContents(this.app, appendTemplateFile)
        : DEFAULT_APPEND_TEMPLATE;
      if (!template.trim()) {
        this.showNotice(`The append template "${appendTemplateFile}" is missing or empty.`);
        return;
      }

      // The default line does not show a category.
      const found = await this.searchBookMetadata(
        undefined,
        usesCategory(template, appendNotePath, fileNameFormat, frontmatter),
      );
      const book = escapeTemplateTags(found);
      // Only a template that shows the saved cover needs the download.
      if (/localCoverImage/i.test(template)) await this.saveCoverImage(book);
      // From the unescaped book, as for a new note, so that `<%` in a value does not change the path.
      const named = { ...found, localCoverImage: book.localCoverImage };
      const path = normalizePath(makeAppendNotePath(named, appendNotePath) || '/');
      if (path === '/') {
        this.showNotice('The note to append to has no name for this book. Check the setting.');
        return;
      }

      const rendered = this.renderTemplate(book, template, found);
      let body = stripFrontmatter(rendered);
      const emptyMessage = 'Nothing to append: the template has no text below the frontmatter.';
      // Templater can rename the note, so the text is added to the note it ran on.
      let templated: TFile | undefined;
      if (body.trim() && body.includes('<%')) {
        templated = await getOrCreateNote(this.app, path);
        body = await this.runTemplaterOnBody(appendTemplateFile, templated, body, body !== rendered);
      }
      // There is no cursor to move to.
      body = removeCursorMarkers(body);
      if (!body.trim()) return this.showNotice(emptyMessage);

      const file = await appendToNote(this.app, templated ?? path, body.replace(/(\r?\n)+$/, ''));
      this.showNotice(`Added to ${file.path}`);
    } catch (err) {
      console.warn(err);
      this.showNotice(err);
    }
  }

  async createNewBookNote(): Promise<void> {
    try {
      const book = await this.searchBookMetadata();
      // Looked up before rendering, which downloads the cover.
      const existing = this.findExistingNote(book);
      if (existing) return await this.handleExistingNote(book, existing);
      const { templateFile } = this.settings;
      const renderedContents = await this.getRenderedContents(book);

      // create new File
      const filePath = normalizePath(makeNotePath(book, this.settings.folder, this.settings.fileNameFormat));
      const separator = filePath.lastIndexOf('/');
      const directory = await ensureFolderExists(this.app, filePath.slice(0, Math.max(separator, 0)));
      // An author typed with other letter case reuses the existing folder, so build the path from the result.
      const fileName = filePath.slice(separator + 1);
      const targetPath = directory ? `${directory}/${fileName}` : fileName;
      const targetFile = await this.app.vault.create(targetPath, renderedContents);

      // if use Templater plugin
      await useTemplaterPluginInFile(this.app, targetFile);
      if (templateFile && !renderedContents.trim()) {
        this.showNotice(`The new note is empty: the template "${templateFile}" is missing or gave no text.`);
      }
      void this.openNewBookNote(targetFile);
    } catch (err) {
      console.warn(err);
      this.showNotice(err);
    }
  }

  private async handleExistingNote(found: Book, file: TFile) {
    const action = await this.openExistingNoteModal(file.path);
    if (action === 'update') {
      await this.updateBookNote(found, file);
      if (!this.settings.openPageOnCompletion) return;
    }
    // Without the rename state and cursor jump of a new note.
    await this.app.workspace.getLeaf()?.openFile(file);
  }

  async updateBookNote(found: Book, file: TFile): Promise<void> {
    const noteHadKeepLine = hasKeepLine(await this.app.vault.read(file));
    const { templateFile } = this.settings;
    const rendered = await this.getRenderedContents(escapeTemplateTags(found), found);
    if (templateFile && !rendered.trim()) {
      this.showNotice(`The template "${templateFile}" is missing or empty.`);
      return;
    }

    let part = selectTemplatePart(rendered, noteHadKeepLine);
    if (part.includes('<%')) {
      try {
        part = await parseWithTemplater(this.app, templateFile, file, part);
      } catch (err) {
        // Unlike an insert, do not fall back to the raw template: it would replace the user's text.
        console.warn(err);
        this.showNotice(`Templater could not process the template, so the text of the note was not changed: ${err}`);
        return;
      }
    }
    const used = removeCursorMarkers(noteHadKeepLine ? part : splitFrontmatter(part).block);

    let result: RefreshResult | undefined;
    let keepLine = false;
    // `process` reads and writes in one step, so a change made in the meantime is not lost.
    await this.app.vault.process(file, text => {
      keepLine = hasKeepLine(text);
      result = refreshNote(text, used);
      return result.text;
    });
    if (result) this.showNotice(describeRefresh(result, keepLine, keepLine && !noteHadKeepLine));
  }

  async openExistingNoteModal(path: string): Promise<ExistingNoteAction> {
    // As with the category modal, Esc leaves the promise unresolved. `onClose` runs before the choice.
    return new Promise(resolve => new ExistingNoteModal(this.app, path, resolve).open());
  }

  async openNewBookNote(targetFile: TFile) {
    if (!this.settings.openPageOnCompletion) return;

    // open file
    const activeLeaf = this.app.workspace.getLeaf();
    if (!activeLeaf) {
      console.warn('No active leaf');
      return;
    }

    await activeLeaf.openFile(targetFile, { state: { mode: 'source' } });
    activeLeaf.setEphemeralState({ rename: 'all' });
    // cursor focus
    await new CursorJumper(this.app).jumpToNextCursorLocation();
  }

  async openBookSearchModal(query = ''): Promise<Book[]> {
    return new Promise((resolve, reject) => {
      return new BookSearchModal(this, query, (error, results) => {
        return error ? reject(error) : resolve(results);
      }).open();
    });
  }

  async openBookSuggestModal(books: Book[]): Promise<Book> {
    return new Promise((resolve, reject) => {
      return new BookSuggestModal(this.app, this.settings.showCoverImageInSearch, books, (error, selectedBook) => {
        return error ? reject(error) : resolve(selectedBook);
      }).open();
    });
  }

  async openCategorySuggestModal(categories: string[], current?: string): Promise<string | undefined> {
    return new Promise(resolve => {
      return new CategorySuggestModal(this.app, categories, current, option => resolve(option.category)).open();
    });
  }

  async loadSettings() {
    const saved = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, saved);
    this.settings.serviceProvider = resolveServiceProvider(saved);
    // Naver support was removed (its API ended): map a stored 'naver' provider to Kakao (when a key is set) or Google.
    if (migrateAwayFromNaver(this.settings)) {
      await this.saveSettings();
      this.showNotice(
        `${NAVER_SHUTDOWN_MESSAGE}\n(Service provider was switched to ${this.settings.serviceProvider}.)`,
      );
    }
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}
