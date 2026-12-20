import { Book } from '@models/book.model';
import { executeInlineScriptsTemplates } from './template';

jest.mock('obsidian', () => ({}), { virtual: true });

describe('executeInlineScriptsTemplates', () => {
  const book: Book = {
    title: 'Cosmos',
    author: 'Carl Sagan',
    authors: ['Carl Sagan'],
  };

  it('renders two different inline scripts on the same line', () => {
    expect(executeInlineScriptsTemplates(book, '<%=book.title%> by <%=book.author%>')).toBe('Cosmos by Carl Sagan');
  });

  it('renders the same inline script appearing twice', () => {
    expect(executeInlineScriptsTemplates(book, '<%=book.title%> / <%=book.title%>')).toBe('Cosmos / Cosmos');
  });

  it('inserts an output containing $& literally', () => {
    const dollarBook: Book = {
      ...book,
      title: 'Price $& Special',
    };
    expect(executeInlineScriptsTemplates(dollarBook, '<%=book.title%>')).toBe('Price $& Special');
  });
});
