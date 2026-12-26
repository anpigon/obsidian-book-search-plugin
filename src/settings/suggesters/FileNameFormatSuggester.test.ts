import { AUTHOR_SYNTAX, FileNameFormatSuggest, TITLE_SYNTAX } from './FileNameFormatSuggester';

// The constructor needs Obsidian's DOM helpers, which these methods do not use.
function suggestAt(value: string, cursor = value.length) {
  const inputEl = document.createElement('input');
  inputEl.value = value;
  inputEl.setSelectionRange(cursor, cursor);
  const suggest = Object.create(FileNameFormatSuggest.prototype) as FileNameFormatSuggest;
  return Object.assign(suggest, { inputEl, close: vi.fn() });
}

describe('FileNameFormatSuggest', () => {
  it.each([
    ['{{ti', 4, [TITLE_SYNTAX]],
    ['A long file name - {{au', 23, [AUTHOR_SYNTAX]],
    // Fewer than 15 characters before the cursor, with text after it.
    ['{{ti - {{author}}', 4, [TITLE_SYNTAX]],
    ['ab - {{author}}', 2, []],
  ])('reads the text before the cursor in %j at %i', (value, cursor, expected) => {
    expect(suggestAt(value, cursor).getSuggestions(value)).toEqual(expected);
  });

  it('replaces only the text that was typed', () => {
    const value = '{{ti - {{author}}';
    const suggest = suggestAt(value, 4);
    const trigger = vi.fn();
    Object.assign(suggest.inputEl, { trigger });
    suggest.getSuggestions(value);
    suggest.selectSuggestion(TITLE_SYNTAX);
    expect(suggest.inputEl.value).toBe('{{title}} - {{author}}');
    expect(suggest.inputEl.selectionStart).toBe(TITLE_SYNTAX.length);
    expect(trigger).toHaveBeenCalledWith('input');
  });
});
