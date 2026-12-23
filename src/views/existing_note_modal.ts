import { App, SuggestModal } from 'obsidian';
import { KEEP_LINE } from '@utils/refresh_note';

export type ExistingNoteAction = 'open' | 'update';

interface ExistingNoteOption {
  action: ExistingNoteAction;
  label: string;
  description: string;
}

const OPTIONS: ExistingNoteOption[] = [
  { action: 'open', label: 'Open the existing note', description: 'Nothing in the note changes.' },
  {
    action: 'update',
    label: 'Update it, keep my text',
    description: `Adds new properties. Text is replaced only above the keep line ${KEEP_LINE}.`,
  },
];

export class ExistingNoteModal extends SuggestModal<ExistingNoteOption> {
  constructor(
    app: App,
    path: string,
    private readonly onChoose: (action: ExistingNoteAction) => void,
  ) {
    super(app);
    this.setPlaceholder(`${path} already exists`);
  }

  getSuggestions(query: string): ExistingNoteOption[] {
    return OPTIONS.filter(option => option.label.toLowerCase().includes(query.toLowerCase()));
  }

  renderSuggestion(option: ExistingNoteOption, el: HTMLElement) {
    el.createEl('div', { text: option.label });
    el.createEl('small', { text: option.description });
  }

  onChooseSuggestion(option: ExistingNoteOption) {
    this.onChoose(option.action);
  }
}
