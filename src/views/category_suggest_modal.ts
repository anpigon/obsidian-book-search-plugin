import { App, SuggestModal } from 'obsidian';
import { CategoryOption, getCategoryOptions } from '@utils/category_list';

export class CategorySuggestModal extends SuggestModal<CategoryOption> {
  constructor(
    app: App,
    private readonly categories: string[],
    private readonly current: string | undefined,
    private readonly onChoose: (option: CategoryOption) => void,
  ) {
    super(app);
    this.setPlaceholder('Choose a category');
  }

  // Returns all available suggestions.
  getSuggestions(query: string): CategoryOption[] {
    return getCategoryOptions(this.categories, query, this.current);
  }

  // Renders each suggestion item.
  renderSuggestion(option: CategoryOption, el: HTMLElement) {
    if (option.category === undefined) {
      el.createEl('small', { text: option.label });
    } else {
      el.createEl('div', { text: option.label });
    }
  }

  // Perform action on the selected suggestion.
  onChooseSuggestion(option: CategoryOption) {
    this.onChoose(option);
  }
}
