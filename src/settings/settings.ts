import { DEFAULT_APPEND_TEMPLATE } from '@utils/append_note';
import { replaceDateInString } from '@utils/utils';
import {
  App,
  Notice,
  PluginSettingTab,
  requireApiVersion,
  Setting,
  SettingDefinitionGroup,
  SettingDefinitionRender,
  TextComponent,
} from 'obsidian';

import { GoogleBooksApi } from '@apis/google_books_api';
import { KakaoBooksApi } from '@apis/kakao_books_api';
import { ServiceProvider } from '@src/constants';
import languages from '@utils/languages';
import { providerUsesLocale } from '@utils/provider_settings';
import BookSearchPlugin from '../main';
import { FileNameFormatSuggest } from './suggesters/FileNameFormatSuggester';
import { FileSuggest } from './suggesters/FileSuggester';
import { FolderSuggest } from './suggesters/FolderSuggester';

const docUrl = 'https://github.com/anpigon/obsidian-book-search-plugin';

export enum DefaultFrontmatterKeyType {
  snakeCase = 'Snake Case',
  camelCase = 'Camel Case',
}

export interface BookSearchPluginSettings {
  folder: string; // new file location
  fileNameFormat: string; // new file name format
  frontmatter: string; // frontmatter that is inserted into the file
  content: string; // what is automatically written to the file.
  useDefaultFrontmatter: boolean;
  defaultFrontmatterKeyType: DefaultFrontmatterKeyType;
  templateFile: string;
  appendNotePath: string; // the note that "Append book to note" writes to
  appendTemplateFile: string; // template for the appended text, a list line when empty
  categoryList: string; // the user's own categories, one per line
  serviceProvider: ServiceProvider;
  kakaoApiKey: string; // Kakao REST API key
  localePreference: string;
  apiKey: string;
  openPageOnCompletion: boolean;
  useSelectionAsQuery: boolean; // prefill the search query with the selected text
  showCoverImageInSearch: boolean;
  enableCoverImageSave: boolean;
  enableCoverImageEdgeCurl: boolean;
  coverImagePath: string;
  askForLocale: boolean;
  naverShutdownMigrated: boolean; // legacy flag: set once a stored 'naver' provider (API ended) has been replaced
}

export const DEFAULT_SETTINGS: BookSearchPluginSettings = {
  folder: '',
  fileNameFormat: '',
  frontmatter: '',
  content: '',
  useDefaultFrontmatter: true,
  defaultFrontmatterKeyType: DefaultFrontmatterKeyType.camelCase,
  templateFile: '',
  appendNotePath: '',
  appendTemplateFile: '',
  categoryList: '',
  serviceProvider: ServiceProvider.openlibrary,
  kakaoApiKey: '',
  localePreference: 'default',
  apiKey: '',
  openPageOnCompletion: true,
  useSelectionAsQuery: true,
  showCoverImageInSearch: false,
  enableCoverImageSave: false,
  enableCoverImageEdgeCurl: true,
  coverImagePath: '',
  askForLocale: true,
  naverShutdownMigrated: false,
};

type SettingKey<T> = {
  [K in keyof BookSearchPluginSettings]: BookSearchPluginSettings[K] extends T ? K : never;
}[keyof BookSearchPluginSettings];

type SettingRow = SettingDefinitionRender & { visible?: () => boolean };
type SettingRows = SettingDefinitionGroup & { items: SettingRow[] };

export class BookSearchSettingTab extends PluginSettingTab {
  private legacyRows: { row: SettingRow; setting: Setting }[] = [];

  constructor(
    app: App,
    private plugin: BookSearchPlugin,
  ) {
    super(app, plugin);
    this.containerEl.addClass('book-search-plugin__settings');
  }

  // Obsidian 1.13 and later draws the tab from these rows and finds them in the settings search.
  getSettingDefinitions(): (SettingRow | SettingRows)[] {
    return [
      ...this.noteRows(),
      { type: 'group', heading: 'Append to note', items: this.appendRows() },
      { type: 'group', heading: 'Search', items: this.searchRows() },
      { type: 'group', heading: 'Cover images', items: this.coverRows() },
      { type: 'group', heading: 'Kakao API', items: this.kakaoRows() },
      { type: 'group', heading: 'Google API', items: this.googleRows() },
    ];
  }

  // Obsidian before 1.13 calls this instead, so it draws the same rows.
  display(): void {
    this.drawRows();
  }

  private drawRows(): void {
    const { containerEl } = this;
    containerEl.empty();
    this.legacyRows = [];

    const addRow = (row: SettingRow) => {
      const setting = new Setting(containerEl).setName(row.name).setDesc(row.desc ?? '');
      row.render(setting, undefined);
      this.legacyRows.push({ row, setting });
    };
    this.getSettingDefinitions().forEach(definition => {
      if (!('items' in definition)) return addRow(definition);
      new Setting(containerEl).setName(definition.heading).setHeading();
      definition.items.forEach(addRow);
    });
    this.refreshVisibility();
  }

  // Draws the tab again after a setting was changed outside of it.
  refresh(): void {
    if (requireApiVersion('1.13.0')) this.update();
    else this.drawRows();
  }

  private refreshVisibility(): void {
    if (requireApiVersion('1.13.0')) return this.refreshDomState();
    this.legacyRows.forEach(({ row, setting }) =>
      setting.settingEl.toggleClass('book-search-plugin__hide', row.visible?.() === false),
    );
  }

  private async save<K extends keyof BookSearchPluginSettings>(key: K, value: BookSearchPluginSettings[K]) {
    this.plugin.settings[key] = value;
    await this.plugin.saveSettings();
  }

  private toggleRow(key: SettingKey<boolean>, name: string, desc: string, visible?: () => boolean): SettingRow {
    return {
      name,
      desc,
      visible,
      render: setting => {
        setting.addToggle(toggle =>
          toggle.setValue(this.plugin.settings[key]).onChange(value => void this.save(key, value)),
        );
      },
    };
  }

  private pathRow(
    key: SettingKey<string>,
    name: string,
    desc: string | DocumentFragment,
    placeholder: string,
    Suggest: typeof FileSuggest | typeof FolderSuggest,
  ): SettingRow {
    return {
      name,
      desc,
      render: setting => {
        setting.addSearch(search => {
          new Suggest(this.app, search.inputEl);
          search
            .setPlaceholder(placeholder)
            .setValue(this.plugin.settings[key])
            .onChange(value => void this.save(key, value.trim()));
        });
      },
    };
  }

  private noteRows(): SettingRow[] {
    const templateFileDesc = createFragment(desc => {
      desc.createDiv({ text: 'Files will be available as templates.' });
      desc.createEl('a', { text: 'Example template', href: `${docUrl}#example-template` });
    });
    return [
      this.pathRow(
        'folder',
        'New file location',
        'New book notes will be placed here. Variables work, e.g. Books/{{author}}.',
        'Example: Books/{{author}}',
        FolderSuggest,
      ),
      {
        name: 'New file name',
        desc: 'Enter the file name format. Use / to create subfolders, e.g. {{author}}/{{title}}.',
        render: setting => this.renderFileName(setting),
      },
      this.pathRow('templateFile', 'Template file', templateFileDesc, 'Example: templates/template-file', FileSuggest),
      this.toggleRow(
        'openPageOnCompletion',
        'Open new book note',
        'Enable or disable the automatic opening of the note on creation.',
      ),
      {
        name: 'Your categories',
        desc: 'One category per line. When set, you choose one of them for each book, and it replaces the categories from the service. Leave empty to turn this off.',
        render: setting => {
          setting.addTextArea(textArea => {
            textArea.inputEl.rows = 6;
            textArea
              .setPlaceholder('Leadership\nStrategy')
              .setValue(this.plugin.settings.categoryList)
              .onChange(value => void this.save('categoryList', value));
          });
        },
      },
    ];
  }

  private renderFileName(setting: Setting): void {
    const preview = (format: string) => replaceDateInString(format) || '{{title}} - {{author}}';
    const hint = setting.descEl
      .createDiv({ cls: 'book-search-plugin__settings--new_file_name_hint' })
      .createEl('code', { text: preview(this.plugin.settings.fileNameFormat) });
    setting.addSearch(search => {
      new FileNameFormatSuggest(this.app, search.inputEl);
      search
        .setPlaceholder('Example: {{title}} - {{author}}')
        .setValue(this.plugin.settings.fileNameFormat)
        .onChange(value => {
          hint.setText(preview(value));
          void this.save('fileNameFormat', value.trim());
        });
    });
  }

  private appendRows(): SettingRow[] {
    return [
      this.pathRow(
        'appendNotePath',
        'Note to append to',
        'The "Append book to note" command adds each book to the end of this note, and creates it if needed. Variables work, e.g. Daily/{{DATE:YYYY-MM-DD}}.',
        'Example: Antilibrary',
        FileSuggest,
      ),
      this.pathRow(
        'appendTemplateFile',
        'Append template file',
        `Text added for each book. When empty: ${DEFAULT_APPEND_TEMPLATE}. {{noteName}} is the file name of the book note; a {{title}} link breaks when the file name format differs from the title.`,
        'Example: templates/append-template',
        FileSuggest,
      ),
    ];
  }

  private searchRows(): SettingRow[] {
    const usesLocale = () => providerUsesLocale(this.plugin.settings.serviceProvider);
    return [
      {
        name: 'Service provider',
        desc: 'Choose the service provider you want to use to search your books. Open Library works without an API key; Google Books requires one.',
        render: setting => {
          setting.setClass('book-search-plugin__settings--service_provider').addDropdown(dropdown =>
            dropdown
              .addOption(ServiceProvider.google, `${ServiceProvider.google} (Global)`)
              .addOption(ServiceProvider.kakao, `${ServiceProvider.kakao} (Korean)`)
              .addOption(ServiceProvider.openlibrary, `${ServiceProvider.openlibrary} (Global)`)
              .setValue(this.plugin.settings.serviceProvider ?? DEFAULT_SETTINGS.serviceProvider)
              .onChange(value => {
                void this.save('serviceProvider', value as ServiceProvider);
                this.refreshVisibility();
              }),
          );
        },
      },
      {
        name: 'Preferred locale',
        desc: 'Sets the preferred locale to use when searching for books.',
        visible: usesLocale,
        render: setting => this.renderLocale(setting),
      },
      // The per-search locale prompt only applies to providers that use a locale.
      this.toggleRow(
        'askForLocale',
        'Ask for locale',
        'Toggle to enable or disable asking for the locale every time a search is made.',
        usesLocale,
      ),
      this.toggleRow(
        'useSelectionAsQuery',
        'Use selected text as search query',
        'Fill the search box with the text selected in the editor.',
      ),
    ];
  }

  private renderLocale(setting: Setting): void {
    setting.addDropdown(dropdown => {
      const defaultLocale = window.moment.locale();
      dropdown.addOption(defaultLocale, `${languages[defaultLocale] || defaultLocale} (Default locale)`);
      window.moment.locales().forEach(locale => {
        const localeName = languages[locale];
        if (localeName && locale !== defaultLocale) dropdown.addOption(locale, localeName);
      });
      const localeValue = this.plugin.settings.localePreference;
      dropdown
        .setValue(localeValue === DEFAULT_SETTINGS.localePreference ? defaultLocale : localeValue)
        .onChange(value => void this.save('localePreference', value));
    });
  }

  private coverRows(): SettingRow[] {
    return [
      this.toggleRow(
        'showCoverImageInSearch',
        'Show cover images in search',
        'Toggle to show or hide cover images in the search results.',
      ),
      this.toggleRow(
        'enableCoverImageEdgeCurl',
        'Enable cover image edge curl effect',
        'Toggle to show or hide page curl effect in cover images.',
        () => this.plugin.settings.serviceProvider === ServiceProvider.google,
      ),
      this.toggleRow(
        'enableCoverImageSave',
        'Enable cover image save',
        'Toggle to enable or disable saving cover images in notes.',
      ),
      this.pathRow(
        'coverImagePath',
        'Cover image path',
        'Specify the path where cover images should be saved.',
        'Enter the path (e.g., Images/Covers)',
        FolderSuggest,
      ),
    ];
  }

  private kakaoRows(): SettingRow[] {
    const desc = createFragment(desc => {
      desc.createDiv({
        text: 'Needed for the "kakao" service provider. Create an app in Kakao Developers and copy its REST API key. Do not share your key with anyone.',
      });
      desc.createDiv({ text: 'For security reason, saved key is not shown in this field after saved.' });
    });
    return [
      {
        name: 'Kakao REST API key',
        desc,
        render: setting => this.renderKey(setting, 'kakaoApiKey', 'Kakao API key saved'),
      },
      {
        name: 'Kakao status check',
        desc: 'Sends a real request to Kakao to check whether your saved REST API key works.',
        render: setting =>
          this.renderCheck(setting, () => KakaoBooksApi.checkConnection(this.plugin.settings.kakaoApiKey)),
      },
    ];
  }

  private googleRows(): SettingRow[] {
    const desc = createFragment(desc => {
      desc.createDiv({ text: 'Set your Books API key. Google Books does not allow searches without one.' });
      desc.createDiv({ text: 'For security reason, saved API key is not shown in this textarea after saved.' });
    });
    return [
      {
        name: 'About the Google API key',
        desc: 'Make sure you understand Google Cloud API key security before you use this field.',
        render: () => {},
      },
      {
        name: 'Status check',
        desc: 'Sends a real request to Google Books to check whether your saved API key works.',
        render: setting => this.renderCheck(setting, () => GoogleBooksApi.checkConnection(this.plugin.settings.apiKey)),
      },
      { name: 'Set API key', desc, render: setting => this.renderKey(setting, 'apiKey', 'API key saved') },
    ];
  }

  private renderKey(setting: Setting, key: 'apiKey' | 'kakaoApiKey', savedMessage: string): void {
    let input: TextComponent;
    let newKey: string | undefined;
    setting
      .addText(text => {
        input = text;
        text.inputEl.type = 'password';
        text.onChange(value => (newKey = value.trim()));
      })
      .addButton(button =>
        button.setButtonText('Save key').onClick(async () => {
          // The field is cleared after saving, so an untouched field must not overwrite the saved key.
          if (newKey === undefined) {
            new Notice('Enter a key first');
            return;
          }
          const savedKey = newKey;
          await this.save(key, savedKey);
          // Keep what was typed while saving.
          if (newKey === savedKey) {
            input.setValue('');
            newKey = undefined;
          }
          new Notice(savedMessage);
        }),
      );
  }

  private renderCheck(setting: Setting, check: () => Promise<{ message: string }>): void {
    setting.addButton(button =>
      button.setButtonText('API check').onClick(async () => {
        button.setDisabled(true).setButtonText('Checking...');
        try {
          const { message } = await check();
          new Notice(message, 10000);
        } finally {
          button.setDisabled(false).setButtonText('API check');
        }
      }),
    );
  }
}
