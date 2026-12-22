import { Book } from '@models/book.model';
import { makeFileName, makeNotePath, replaceVariableSyntax } from '@utils/utils';

// utils.ts imports an enum from the settings tab, which needs the Obsidian runtime.
jest.mock('@settings/settings', () => jest.fn());

const book = (title: string, authors: string[], publishDate?: string): Book => ({
  title,
  author: authors.join(', '),
  authors,
  publishDate,
});

const key = (b: Book) => replaceVariableSyntax(b, '{{citekey}}');

describe('citekey', () => {
  it.each([
    ['English', book('Deep Learning', ['John Smith'], '2020-03-01'), 'smith2020deep'],
    ['article skipped', book('The Hobbit', ['J.R.R. Tolkien'], '1937'), 'tolkien1937hobbit'],
    ['family name first', book('Dune', ['Herbert, Frank'], 'August 1965'), 'herbert1965dune'],
    ['suffix', book("Ender's Game", ['John Doe Jr.'], '1985'), 'doe1985enders'],
    ['accents', book('Über Éclairs', ['Søren Kierkegård'], '1843'), 'kierkegard1843uber'],
    ['Korean', book('소년이 온다', ['한강'], '2014-05-19'), '한강2014소년이'],
    ['Korean spaced name', book('[세트] 사랑 이야기', ['홍 길동'], '2001'), '홍2001사랑'],
    ['missing author', book('Deep Learning', [], '2020'), '2020deep'],
    ['missing year', book('Deep Learning', ['John Smith']), 'smithdeep'],
    ['unsafe characters', book('A/B: <% x %>', ['../.. <%y'], '2000'), 'y2000b'],
  ])('%s', (_, input, expected) => {
    expect(key(input)).toEqual(expected);
  });

  it('works in file and folder names', () => {
    const b = book('Deep Learning', ['John Smith'], '2020');
    expect(makeFileName(b, '{{citekey}}')).toEqual('smith2020deep.md');
    expect(makeNotePath(b, 'Books/{{citekey}}', '{{citekey}}')).toEqual('Books/smith2020deep/smith2020deep.md');
  });

  it('falls back to the default file name when there is nothing to build from', () => {
    expect(key(book('', []))).toEqual('');
    expect(makeNotePath(book('!!!', []), '', '{{citekey}}')).toEqual('!!!.md');
  });
});
