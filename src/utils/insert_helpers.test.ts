import { takeCursorMarker } from './insert_helpers';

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
