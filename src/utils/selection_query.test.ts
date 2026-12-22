import { MAX_SELECTION_QUERY_LENGTH, selectionToQuery } from './selection_query';

describe('selectionToQuery', () => {
  test('trims the selection', () => {
    expect(selectionToQuery('  Cosmos \t')).toBe('Cosmos');
  });

  test('collapses newlines to spaces', () => {
    expect(selectionToQuery('The Old Man\nand\r\n\r\n  the Sea\n')).toBe('The Old Man and the Sea');
  });

  test.each([undefined, '', '  \n\t '])('returns an empty query for %j', selection => {
    expect(selectionToQuery(selection)).toBe('');
  });

  test('ignores a selection that is too long', () => {
    const longest = 'a'.repeat(MAX_SELECTION_QUERY_LENGTH);
    expect(selectionToQuery(`  ${longest}  `)).toBe(longest);
    expect(selectionToQuery(`${longest}a`)).toBe('');
  });
});
