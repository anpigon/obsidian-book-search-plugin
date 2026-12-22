import { escapeTemplateTags, takeCursorMarker } from './insert_helpers';

describe('escapeTemplateTags', () => {
  it('breaks up Templater tags in strings and lists, and keeps other values', () => {
    const book = { title: '<%* evil() %>', author: 'A', authors: ['<% x %>'], totalPage: 3 };
    expect(escapeTemplateTags(book)).toEqual({
      title: '< %* evil() %>',
      author: 'A',
      authors: ['< % x %>'],
      totalPage: 3,
    });
  });
});

describe('takeCursorMarker', () => {
  it('returns the text as is without a marker', () => {
    expect(takeCursorMarker('a <% 1 %> b')).toEqual({ text: 'a <% 1 %> b', offset: null });
  });

  it('removes the first marker in cursor order and keeps the rest', () => {
    expect(takeCursorMarker('a <% tp.file.cursor(2) %>b <% tp.file.cursor(1) %>c')).toEqual({
      text: 'a <% tp.file.cursor(2) %>b c',
      offset: 'a <% tp.file.cursor(2) %>b '.length,
    });
  });
});
