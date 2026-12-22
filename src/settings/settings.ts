import { DEFAULT_APPEND_TEMPLATE } from '@utils/append_note';
import { replaceDateInString } from '@utils/utils';
import { App, Notice, PluginSettingTab, Setting, TextComponent } from 'obsidian';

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

export class BookSearchSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private plugin: BookSearchPlugin,
  ) {
    super(app, plugin);
  }

  private createGeneralSettings(containerEl) {
    this.createHeader('General Settings', containerEl);
    this.createFileLocationSetting(containerEl);
    this.createFileNameFormatSetting(containerEl);
  }

  private createHeader(title, containerEl) {
    const header = document.createDocumentFragment();
    header.createEl('h2', { text: title });
    return new Setting(containerEl).setHeading().setName(header);
  }

  private createFileLocationSetting(containerEl) {
    new Setting(containerEl)
      .setName('New file location')
      .setDesc('New book notes will be placed here. Variables work, e.g. Books/{{author}}.')
      .addSearch(cb => {
        try {
          new FolderSuggest(this.app, cb.inputEl);
        } catch (e) {
          console.error(e); // Improved error handling
        }
        cb.setPlaceholder('Example: Books/{{author}}')
          .setValue(this.plugin.settings.folder)
          .onChange(new_folder => {
            this.plugin.settings.folder = new_folder;
            this.plugin.saveSettings();
          });
      });
  }

  private createFileNameFormatSetting(containerEl) {
    const newFileNameHint = document.createDocumentFragment().createEl('code', {
      text: replaceDateInString(this.plugin.settings.fileNameFormat) || '{{title}} - {{author}}',
    });
    new Setting(containerEl)
      .setClass('book-search-plugin__settings--new_file_name')
      .setName('New file name')
      .setDesc('Enter the file name format. Use / to create subfolders, e.g. {{author}}/{{title}}.')
      .addSearch(cb => {
        try {
          new FileNameFormatSuggest(this.app, cb.inputEl);
        } catch (e) {
          console.error(e); // Improved error handling
        }
        cb.setPlaceholder('Example: {{title}} - {{author}}')
          .setValue(this.plugin.settings.fileNameFormat)
          .onChange(newValue => {
            this.plugin.settings.fileNameFormat = newValue?.trim();
            this.plugin.saveSettings();

            newFileNameHint.innerHTML = replaceDateInString(newValue) || '{{title}} - {{author}}';
          });
      });
    containerEl
      .createEl('div', {
        cls: ['setting-item-description', 'book-search-plugin__settings--new_file_name_hint'],
      })
      .append(newFileNameHint);
  }

  private createTemplateFileSetting(containerEl: HTMLElement) {
    const templateFileDesc = document.createDocumentFragment();
    templateFileDesc.createDiv({ text: 'Files will be available as templates.' });
    templateFileDesc.createEl('a', {
      text: 'Example Template',
      href: `${docUrl}#example-template`,
    });
    new Setting(containerEl)
      .setName('Template file')
      .setDesc(templateFileDesc)
      .addSearch(cb => {
        try {
          new FileSuggest(this.app, cb.inputEl);
        } catch {
          // eslint-disable
        }
        cb.setPlaceholder('Example: templates/template-file')
          .setValue(this.plugin.settings.templateFile)
          .onChange(newTemplateFile => {
            this.plugin.settings.templateFile = newTemplateFile;
            this.plugin.saveSettings();
          });
      });
  }

  private createCategorySetting(containerEl: HTMLElement) {
    new Setting(containerEl)
      .setName('Your categories')
      .setDesc(
        'One category per line. When set, you choose one of them for each book, and it replaces the categories from the service. Leave empty to turn this off.',
      )
      .addTextArea(textArea => {
        textArea.inputEl.rows = 6;
        textArea
          .setPlaceholder('Leadership\nStrategy')
          .setValue(this.plugin.settings.categoryList)
          .onChange(value => {
            this.plugin.settings.categoryList = value;
            this.plugin.saveSettings();
          });
      });
  }

  private createAppendSettings(containerEl: HTMLElement) {
    this.createHeader('Append to Note Settings', containerEl);
    new Setting(containerEl)
      .setName('Note to append to')
      .setDesc(
        'The "Append book to note" command adds each book to the end of this note, and creates it if needed. Variables work, e.g. Daily/{{DATE:YYYY-MM-DD}}.',
      )
      .addSearch(cb => {
        try {
          new FileSuggest(this.app, cb.inputEl);
        } catch {
          // eslint-disable
        }
        cb.setPlaceholder('Example: Antilibrary')
          .setValue(this.plugin.settings.appendNotePath)
          .onChange(value => {
            this.plugin.settings.appendNotePath = value;
            this.plugin.saveSettings();
          });
      });
    new Setting(containerEl)
      .setName('Append template file')
      .setDesc(
        `Text added for each book. When empty: ${DEFAULT_APPEND_TEMPLATE}. {{noteName}} is the file name of the book note; a {{title}} link breaks when the file name format differs from the title.`,
      )
      .addSearch(cb => {
        try {
          new FileSuggest(this.app, cb.inputEl);
        } catch {
          // eslint-disable
        }
        cb.setPlaceholder('Example: templates/append-template')
          .setValue(this.plugin.settings.appendTemplateFile)
          .onChange(value => {
            this.plugin.settings.appendTemplateFile = value;
            this.plugin.saveSettings();
          });
      });
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.classList.add('book-search-plugin__settings');

    this.createGeneralSettings(containerEl);
    this.createTemplateFileSetting(containerEl);
    this.createCategorySetting(containerEl);
    this.createAppendSettings(containerEl);

    // Service Provider
    // eslint-disable-next-line prefer-const
    let preferredLocaleDropdownSetting: Setting;
    // eslint-disable-next-line prefer-const
    let coverImageEdgeCurlToggleSetting: Setting;
    // eslint-disable-next-line prefer-const
    let askForLocaleSetting: Setting;
    const hideServiceProviderExtraSettingDropdown = () => {
      if (preferredLocaleDropdownSetting !== undefined) {
        preferredLocaleDropdownSetting.settingEl.addClass('book-search-plugin__hide');
      }
    };
    const showServiceProviderExtraSettingDropdown = () => {
      if (preferredLocaleDropdownSetting !== undefined) {
        preferredLocaleDropdownSetting.settingEl.removeClass('book-search-plugin__hide');
      }
    };
    const hideCoverImageEdgeCurlToggle = () => {
      if (coverImageEdgeCurlToggleSetting !== undefined) {
        coverImageEdgeCurlToggleSetting.settingEl.addClass('book-search-plugin__hide');
      }
    };
    const showCoverImageEdgeCurlToggle = () => {
      if (coverImageEdgeCurlToggleSetting !== undefined) {
        coverImageEdgeCurlToggleSetting.settingEl.removeClass('book-search-plugin__hide');
      }
    };

    const toggleServiceProviderExtraSettings = (
      serviceProvider: ServiceProvider = this.plugin.settings?.serviceProvider,
    ) => {
      // The per-search locale prompt only applies to providers that use a locale.
      askForLocaleSetting?.settingEl.toggleClass('book-search-plugin__hide', !providerUsesLocale(serviceProvider));
      if (serviceProvider === ServiceProvider.kakao) {
        hideServiceProviderExtraSettingDropdown();
        hideCoverImageEdgeCurlToggle();
      } else if (serviceProvider === ServiceProvider.openlibrary) {
        showServiceProviderExtraSettingDropdown();
        hideCoverImageEdgeCurlToggle();
      } else {
        showServiceProviderExtraSettingDropdown();
        showCoverImageEdgeCurlToggle();
      }
    };
    new Setting(containerEl)
      .setName('Service Provider')
      .setDesc(
        'Choose the service provider you want to use to search your books. Open Library works without an API key; Google Books requires one.',
      )
      .setClass('book-search-plugin__settings--service_provider')
      .addDropdown(dropDown => {
        dropDown.addOption(ServiceProvider.google, `${ServiceProvider.google} (Global)`);
        dropDown.addOption(ServiceProvider.kakao, `${ServiceProvider.kakao} (Korean)`);
        dropDown.addOption(ServiceProvider.openlibrary, `${ServiceProvider.openlibrary} (Global)`);
        dropDown.setValue(this.plugin.settings?.serviceProvider ?? DEFAULT_SETTINGS.serviceProvider);
        dropDown.onChange(async value => {
          const newValue = value as ServiceProvider;
          toggleServiceProviderExtraSettings(newValue);
          this.plugin.settings['serviceProvider'] = newValue;
          await this.plugin.saveSettings();
        });
      });
    toggleServiceProviderExtraSettings();

    preferredLocaleDropdownSetting = new Setting(containerEl)
      .setName('Preferred locale')
      .setDesc('Sets the preferred locale to use when searching for books.')
      .addDropdown(dropDown => {
        const defaultLocale = window.moment.locale();
        dropDown.addOption(defaultLocale, `${languages[defaultLocale] || defaultLocale} (Default Locale)`);
        window.moment.locales().forEach(locale => {
          const localeName = languages[locale];
          if (localeName && locale !== defaultLocale) dropDown.addOption(locale, localeName);
        });
        const localeValue = this.plugin.settings.localePreference;
        dropDown
          .setValue(localeValue === DEFAULT_SETTINGS.localePreference ? defaultLocale : localeValue)
          .onChange(async value => {
            const newValue = value;
            this.plugin.settings.localePreference = newValue;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName('Open New Book Note')
      .setDesc('Enable or disable the automatic opening of the note on creation.')
      .addToggle(toggle =>
        toggle.setValue(this.plugin.settings.openPageOnCompletion).onChange(async value => {
          this.plugin.settings.openPageOnCompletion = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName('Use Selected Text as Search Query')
      .setDesc('Fill the search box with the text selected in the editor.')
      .addToggle(toggle =>
        toggle.setValue(this.plugin.settings.useSelectionAsQuery).onChange(async value => {
          this.plugin.settings.useSelectionAsQuery = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName('Show Cover Images in Search')
      .setDesc('Toggle to show or hide cover images in the search results.')
      .addToggle(toggle =>
        toggle.setValue(this.plugin.settings.showCoverImageInSearch).onChange(async value => {
          this.plugin.settings.showCoverImageInSearch = value;
          await this.plugin.saveSettings();
        }),
      );

    // A toggle whether or not to ask for the locale every time a search is made
    askForLocaleSetting = new Setting(containerEl)
      .setName('Ask for Locale')
      .setDesc('Toggle to enable or disable asking for the locale every time a search is made.')
      .addToggle(toggle =>
        toggle.setValue(this.plugin.settings.askForLocale).onChange(async value => {
          this.plugin.settings.askForLocale = value;
          await this.plugin.saveSettings();
        }),
      );

    coverImageEdgeCurlToggleSetting = new Setting(containerEl)
      .setName('Enable Cover Image Edge Curl Effect')
      .setDesc('Toggle to show or hide page curl effect in cover images.')
      .addToggle(toggle =>
        toggle.setValue(this.plugin.settings.enableCoverImageEdgeCurl).onChange(async value => {
          this.plugin.settings.enableCoverImageEdgeCurl = value;
          await this.plugin.saveSettings();
        }),
      );

    // Settings created after the provider dropdown must be shown/hidden for the current provider on first render too.
    toggleServiceProviderExtraSettings();

    new Setting(containerEl)
      .setName('Enable Cover Image Save')
      .setDesc('Toggle to enable or disable saving cover images in notes.')
      .addToggle(toggle =>
        toggle.setValue(this.plugin.settings.enableCoverImageSave).onChange(async value => {
          this.plugin.settings.enableCoverImageSave = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName('Cover Image Path')
      .setDesc('Specify the path where cover images should be saved.')
      .addSearch(cb => {
        try {
          new FolderSuggest(this.app, cb.inputEl);
        } catch {
          // eslint-disable
        }
        cb.setPlaceholder('Enter the path (e.g., Images/Covers)')
          .setValue(this.plugin.settings.coverImagePath)
          .onChange(async value => {
            this.plugin.settings.coverImagePath = value.trim();
            await this.plugin.saveSettings();
          });
      });

    // Kakao API Settings
    this.createHeader('Kakao API Settings', containerEl);
    const kakaoDesc = document.createDocumentFragment();
    kakaoDesc.createDiv({
      text: 'Needed for the "kakao" service provider. Create an app in Kakao Developers and copy its REST API key. Do not share your key with anyone.',
    });
    kakaoDesc.createDiv({ text: 'For security reason, saved key is not shown in this field after saved.' });
    let tempKakaoKey = '';
    let kakaoKeyEdited = false;
    let kakaoKeyInput: TextComponent | undefined;
    new Setting(containerEl)
      .setName('Kakao REST API Key')
      .setDesc(kakaoDesc)
      .addText(text => {
        kakaoKeyInput = text;
        text.inputEl.type = 'password';
        text.setValue('').onChange(value => {
          tempKakaoKey = value.trim();
          kakaoKeyEdited = true;
        });
      })
      .addButton(button => {
        button.setButtonText('Save Key').onClick(async () => {
          // The field is cleared after saving, so an untouched field must not overwrite the saved key.
          if (!kakaoKeyEdited) {
            new Notice('Enter a key first');
            return;
          }
          this.plugin.settings.kakaoApiKey = tempKakaoKey;
          await this.plugin.saveSettings();
          tempKakaoKey = '';
          kakaoKeyEdited = false;
          kakaoKeyInput?.setValue('');
          new Notice('Kakao API key Saved');
        });
      });
    new Setting(containerEl)
      .setName('Kakao Status Check')
      .setDesc('Sends a real request to Kakao to check whether your saved REST API key works.')
      .addButton(button => {
        button.setButtonText('API Check').onClick(async () => {
          button.setDisabled(true).setButtonText('Checking...');
          try {
            const { message } = await KakaoBooksApi.checkConnection(this.plugin.settings.kakaoApiKey);
            new Notice(message, 10000);
          } finally {
            button.setDisabled(false).setButtonText('API Check');
          }
        });
      });

    // Google API Settings
    this.createHeader('Google API Settings', containerEl);
    new Setting(containerEl)
      .setName('Description About Google API Settings')
      .setDesc(
        '**WARNING** please use this field after you must understand Google Cloud API, such as API key security.',
      );

    new Setting(containerEl)
      .setName('Status Check')
      .setDesc('Sends a real request to Google Books to check whether your saved API key works.')
      .addButton(button => {
        button.setButtonText('API Check').onClick(async () => {
          button.setDisabled(true).setButtonText('Checking...');
          try {
            const { message } = await GoogleBooksApi.checkConnection(this.plugin.settings.apiKey);
            new Notice(message, 10000);
          } finally {
            button.setDisabled(false).setButtonText('API Check');
          }
        });
      });

    const googleAPISetDesc = document.createDocumentFragment();
    googleAPISetDesc.createDiv({
      text: 'Set your Books API key. Google Books does not allow searches without one.',
    });
    googleAPISetDesc.createDiv({
      text: 'For security reason, saved API key is not shown in this textarea after saved.',
    });
    let tempKeyValue = '';
    let googleKeyEdited = false;
    let googleKeyInput: TextComponent | undefined;
    new Setting(containerEl)
      .setName('Set API Key')
      .setDesc(googleAPISetDesc)
      .addText(text => {
        googleKeyInput = text;
        text.inputEl.type = 'password';
        text.setValue('').onChange(async value => {
          tempKeyValue = value;
          googleKeyEdited = true;
        });
      })
      .addButton(button => {
        button.setButtonText('Save Key').onClick(async () => {
          // The field is cleared after saving, so an untouched field must not overwrite the saved key.
          if (!googleKeyEdited) {
            new Notice('Enter a key first');
            return;
          }
          this.plugin.settings.apiKey = tempKeyValue;
          await this.plugin.saveSettings();
          tempKeyValue = '';
          googleKeyEdited = false;
          googleKeyInput?.setValue('');
          new Notice('API key Saved');
        });
      });
  }
}
