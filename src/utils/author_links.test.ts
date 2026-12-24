import { Book } from '@models/book.model';
import { getAuthorNames } from '@utils/author_links';
import { createMetadataInsertions, applyInsertions } from '@utils/frontmatter';
import { refreshNote, KEEP_LINE } from '@utils/refresh_note';
import { executeInlineScriptsTemplates } from '@utils/template';
import { makeFileName, makeNotePath, replaceVariableSyntax } from '@utils/utils';

jest.mock('@settings/settings', () => ({ DefaultFrontmatterKeyType: { camelCase: 'Camel Case' } }));
jest.mock('obsidian', () => ({ Notice: class {} }));

const authorsOf = (count: number) => ['Ann', 'Bob', 'Cid', 'Dee', 'Eve'].slice(0, count);
const book = (authors?: string[]): Book => ({ title: 'T', author: (authors ?? []).join(','), authors });
const render = (template: string, authors = authorsOf(2)) => replaceVariableSyntax(book(authors), template);
// `front` is what goes between the `---` lines.
const front = (content: string, authors = authorsOf(2)) => render(`---\n${content}\n---`, authors).slice(4, -4);

const items = (indent: string, count: number) =>
  authorsOf(count)
    .map(name => `\n${indent}- "[[${name}]]"`)
    .join('');

describe('getAuthorNames', () => {
  it.each([
    ['no authors', undefined, []],
    ['an empty list', [], []],
    ['removed characters', ['a[b]c|d#e^f'], ['a b c d e f']],
    ['whitespace and newlines', ['  a \r\n\t b\u2028c  '], ['a b c']],
    ['names with nothing left', ['[]|#^', ' ', '', 'Ann'], ['Ann']],
    ['a single string', 'Ann, Bob', ['Ann, Bob']],
  ])('handles %s', (_, authors, expected) => {
    expect(getAuthorNames(authors)).toEqual(expected);
  });
});

describe('{{authorLinks}} as text', () => {
  it.each([0, 1, 2, 5])('links %i authors', count => {
    const expected = authorsOf(count)
      .map(name => `[[${name}]]`)
      .join(', ');
    expect(render('by {{authorLinks}}.', authorsOf(count))).toBe(`by ${expected}.`.trim());
  });

  it.each(['{{authorlinks}}', '{{AUTHORLINKS}}', '{{AuthorLinks}}'])('ignores the case of %s', variable => {
    expect(render(variable, ['Ann'])).toBe('[[Ann]]');
  });

  it.each([
    ['quotes', 'A "B" C', '[[A "B" C]]'],
    ['an apostrophe', "O'Neil", "[[O'Neil]]"],
    ['a backslash', 'A\\B', '[[A\\B]]'],
    ['a colon and a comma', 'A: B, Jr.', '[[A: B, Jr.]]'],
    ['Korean', '한강', '[[한강]]'],
    ['Japanese', '村上 春樹', '[[村上 春樹]]'],
    ['emoji', 'A 📚', '[[A 📚]]'],
    ['right-to-left text', 'نجيب محفوظ', '[[نجيب محفوظ]]'],
    ['replacement patterns', "$& $1 $'", "[[$& $1 $']]"],
    ['a variable', '{{title}}', '[[{{title}}]]'],
    ['a command', '<% x %>', '[[< % x %>]]'],
    ['a bracket inside a command', '<[% x', '[[< % x]]'],
    ['the end of a command', 'a %>', '[[a %>]]'],
    ['removed characters', 'a|b#c^d[e]', '[[a b c d e]]'],
    ['a very long name', 'n'.repeat(5000), `[[${'n'.repeat(5000)}]]`],
  ])('writes a name with %s', (_, name, expected) => {
    expect(render('{{authorLinks}}', [name])).toBe(expected);
  });

  it.each([
    ['<{{authorLinks}}% x', []],
    ['<{{authorLinks}}% x', ['[]']],
    ['---\na: <{{authorLinks}}% x\n---', []],
  ])('does not let `<%%` form around %s', (template, authors) => {
    expect(render(template, authors)).not.toContain('<%');
  });

  it('can be used several times', () => {
    expect(render('{{authorLinks}} / {{authorLinks}} ({{authors}}) {{author}}')).toBe(
      '[[Ann]], [[Bob]] / [[Ann]], [[Bob]] (Ann,Bob) Ann,Bob',
    );
  });

  it('is escaped in a script block, also one in the front matter', () => {
    const text = replaceVariableSyntax(book(['A"B']), '---\na: <%="{{authorLinks}}"%>\n---\n<%="{{authorLinks}}"%>');
    expect(text).not.toContain('A"B');
    expect(executeInlineScriptsTemplates(book(), text)).toBe('---\na: [[A"B]]\n---\n[[A"B]]');
  });

  it.each([
    ['a horizontal rule in the body', 'text\n\n---\na: {{authorLinks}}\n---'],
    ['markers after the front matter', '---\nt: 1\n---\n---\na: {{authorLinks}}\n---'],
    ['text before a marker', '<% x %> y\n---\na: {{authorLinks}}\n---'],
    ['a marker inside a script', '<% x\n---\n%>\na: {{authorLinks}}\n---'],
    ['no closing marker', '---\na: {{authorLinks}}'],
  ])('is not a list after %s', (_, template) => {
    expect(render(template)).toContain('a: [[Ann]], [[Bob]]');
  });
});

describe('{{authorLinks}} as a property value', () => {
  it.each(['{{authorLinks}}', '"{{authorLinks}}"', "'{{authorLinks}}'", '{{authorLinks}}   ', '"{{authorLinks}}" \t'])(
    'replaces %s with a list',
    value => {
      expect(front(`a: ${value}\nb: 1`)).toBe(`a:${items('  ', 2)}\nb: 1`);
      expect(front(`a: ${value}\nb: 1`, [])).toBe('a: []\nb: 1');
    },
  );

  it.each([1, 2, 5])('lists %i authors', count => {
    expect(front('a: {{authorLinks}}', authorsOf(count))).toBe(`a:${items('  ', count)}`);
  });

  it.each([
    ['a comment', 'a: {{authorLinks}} # who', `a: # who${items('  ', 2)}`, 'a: [] # who'],
    ['a quoted value and a comment', 'a: "{{authorLinks}}"  # who', `a:  # who${items('  ', 2)}`, 'a: []  # who'],
    ['a variable in the comment', 'a: {{authorLinks}} # {{title}}', `a: # T${items('  ', 2)}`, 'a: [] # T'],
    ['a colon in the key', 'Autor:in: {{authorLinks}}', `Autor:in:${items('  ', 2)}`, 'Autor:in: []'],
    ['a quoted key', '"a: b": {{authorLinks}}', `"a: b":${items('  ', 2)}`, '"a: b": []'],
    ['a single-quoted key', "'it''s': {{authorLinks}}", `'it''s':${items('  ', 2)}`, "'it''s': []"],
    ['a key with spaces', 'written by : {{authorLinks}}', `written by :${items('  ', 2)}`, 'written by : []'],
    ['a variable in the key', '{{title}} by: {{authorLinks}}', `T by:${items('  ', 2)}`, 'T by: []'],
    ['a nested key', 'x:\n  y: {{authorLinks}}', `x:\n  y:${items('    ', 2)}`, 'x:\n  y: []'],
    ['a key in a list item', 'x:\n- by: {{authorLinks}}', `x:\n- by:${items('    ', 2)}`, 'x:\n- by: []'],
    ['an indented list item', 'x:\n  - by: {{authorLinks}}', `x:\n  - by:${items('      ', 2)}`, 'x:\n  - by: []'],
  ])('handles %s', (_, content, expected, empty) => {
    expect(front(content)).toBe(expected);
    expect(front(content, [])).toBe(empty);
  });

  it.each([
    ['quotes', 'A"B', '"[[A\\"B]]"'],
    ['a backslash', 'A\\B', '"[[A\\\\B]]"'],
    ['an apostrophe', "O'Neil", `"[[O'Neil]]"`],
    ['a command', '<[% x %>', '"[[< % x %>]]"'],
    ['replacement patterns', '$& $1', '"[[$& $1]]"'],
    ['a variable', '{{title}}', '"[[{{title}}]]"'],
  ])('writes valid strings for %s', (_, name, expected) => {
    expect(front('a: {{authorLinks}}', [name])).toBe(`a:\n  - ${expected}`);
  });

  it.each([
    ['other text', 'a: by {{authorLinks}}', 'a: by [[Ann]], [[Bob]]'],
    ['mismatched quotes', `a: "{{authorLinks}}'`, `a: "[[Ann]], [[Bob]]'`],
    ['no space after the colon', 'a:{{authorLinks}}', 'a:[[Ann]], [[Bob]]'],
    ['a comment line', '# a: {{authorLinks}}', '# a: [[Ann]], [[Bob]]'],
    ['a comment after a value', 'a: 1 # {{authorLinks}}', 'a: 1 # [[Ann]], [[Bob]]'],
    ['a block text', 'a: |\n  {{authorLinks}}', 'a: |\n  [[Ann]], [[Bob]]'],
    ['a longer string in a list', 'a: ["by {{authorLinks}}"]', 'a: ["by [[Ann]], [[Bob]]"]'],
    ['a string with a comma', 'a: ["x, {{authorLinks}}"]', 'a: ["x, [[Ann]], [[Bob]]"]'],
    ['brackets in a string', 'a: "[x], {{authorLinks}}]"', 'a: "[x], [[Ann]], [[Bob]]]"'],
    ['a commented list', 'a: [x] # [{{authorLinks}}]', 'a: [x] # [[[Ann]], [[Bob]]]'],
  ])('keeps the text form with %s', (_, content, expected) => {
    expect(front(content)).toBe(expected);
  });

  it.each([
    ['CRLF', '---\r\na: {{authorLinks}}\r\n---\r\n', `---\r\na:\r\n  - "[[Ann]]"\r\n  - "[[Bob]]"\r\n---`],
    ['CRLF list item', '---\r\n- {{authorLinks}}\r\n---', `---\r\n- "[[Ann]]"\r\n- "[[Bob]]"\r\n---`],
    ['blank lines before it', '\n \n---\na: {{authorLinks}}\n---', `---\na:${items('  ', 2)}\n---`],
    [
      'scripts before it',
      '<%* x %>\n\n<% y %>\n---\na: {{authorLinks}}\n---',
      `<%* x %>\n\n<% y %>\n---\na:${items('  ', 2)}\n---`,
    ],
    [
      'a script with `%>` in a string',
      '<%* "%>" %>\n---\na: {{authorLinks}}\n---',
      `<%* "%>" %>\n---\na:${items('  ', 2)}\n---`,
    ],
    [
      'a marker in a script inside it',
      '---\nb: <%* `\n---\n` %>\na: {{authorLinks}}\n---',
      `---\nb: <%* \`\n---\n\` %>\na:${items('  ', 2)}\n---`,
    ],
  ])('works with %s', (_, template, expected) => {
    expect(render(template)).toBe(expected);
  });
});

describe('{{authorLinks}} as a list item', () => {
  it.each(['- {{authorLinks}}', '- "{{authorLinks}}"', "- '{{authorLinks}}'"])('expands %s', item => {
    expect(front(`a:\n  ${item}\nb: 1`)).toBe(`a:${items('  ', 2)}\nb: 1`);
    expect(front(`a:\n  ${item}\nb: 1`, [])).toBe('a:\nb: 1');
  });

  it.each([
    ['no indentation', 'a:\n- {{authorLinks}}', `a:${items('', 2)}`],
    ['other items', 'a:\n - x\n - {{authorLinks}}\n - y', `a:\n - x${items(' ', 2)}\n - y`],
    ['a nested dash', 'a:\n- - {{authorLinks}}', 'a:\n- - "[[Ann]]"\n  - "[[Bob]]"'],
    ['a comment', 'a:\n- {{authorLinks}} # who', 'a:\n- "[[Ann]]" # who\n- "[[Bob]]"'],
  ])('works with %s', (_, content, expected) => {
    expect(front(content)).toBe(expected);
  });

  it('removes the variables of a removed line with it', () => {
    expect(front('a:\n- {{authorLinks}} # {{title}} {{authorLinks}}\nb: 1', [])).toBe('a:\nb: 1');
  });
});

describe('{{authorLinks}} in a flow list', () => {
  const both = '"[[Ann]]", "[[Bob]]"';
  it.each([
    ['[{{authorLinks}}]', `[${both}]`, '[]'],
    ['["{{authorLinks}}"]', `[${both}]`, '[]'],
    ["['{{authorLinks}}']", `[${both}]`, '[]'],
    ['[ {{authorLinks}} ]', `[ ${both} ]`, '[  ]'],
    ['[Me, {{authorLinks}}]', `[Me, ${both}]`, '[Me]'],
    ['[{{authorLinks}}, Me]', `[${both}, Me]`, '[Me]'],
    ['[Me, "{{authorLinks}}", You]', `[Me, ${both}, You]`, '[Me, You]'],
    ["[O'Neil, {{authorLinks}}]", `[O'Neil, ${both}]`, "[O'Neil]"],
    ['["a]", {{authorLinks}}]', `["a]", ${both}]`, '["a]"]'],
    ['[{{title}}, {{authorLinks}}] # c', `[T, ${both}] # c`, '[T] # c'],
    ['[{{authorLinks}}, {{authorLinks}}]', `[${both}, ${both}]`, '[]'],
  ])('writes %s', (value, expected, empty) => {
    expect(front(`a: ${value}`)).toBe(`a: ${expected}`);
    expect(front(`a: ${value}`, [])).toBe(`a: ${empty}`);
  });

  it('works in a list item', () => {
    expect(front('- [{{authorLinks}}]')).toBe(`- [${both}]`);
  });
});

describe('{{authorLinks}} in every front matter form', () => {
  const many = authorsOf(5);
  const template = '---\r\na: {{authorLinks}}\r\nb:\r\n  - {{authorLinks}}\r\nc: [x, {{authorLinks}}]\r\n---';
  const forms = (names: string[]) => {
    const links = names.map(name => JSON.stringify(`[[${name}]]`));
    const list = links.map(link => `\r\n  - ${link}`).join('');
    return `---\r\na:${list || ' []'}\r\nb:${list}\r\nc: [${['x', ...links].join(', ')}]\r\n---`;
  };

  it.each([
    ['many authors', many, many],
    [
      'punctuation and scripts',
      ['A: B, Jr.', '한강', '村上', '📚', 'نجيب'],
      ['A: B, Jr.', '한강', '村上', '📚', 'نجيب'],
    ],
    ['the end of a command and a newline', ['a %>', 'b\r\nc'], ['a %>', 'b c']],
    ['a very long name', ['n'.repeat(5000)], ['n'.repeat(5000)]],
    ['names made of removed characters', ['[]', '|#^'], []],
  ])('handles %s', (_, authors, names) => {
    expect(render(template, authors)).toBe(forms(names));
  });
});

describe('{{authorLinks}} in file and folder names', () => {
  it('writes no list, also for text with front matter', () => {
    const template = '---\na: {{authorLinks}}\n---';
    expect(replaceVariableSyntax(book(['Ann']), template, { forNote: false })).toBe('---\na: \n---');
  });

  it.each([0, 1, 2, 5])('is empty with %i authors', count => {
    expect(makeFileName(book(authorsOf(count)), '{{title}}{{authorLinks}}')).toBe('T.md');
    expect(makeNotePath(book(authorsOf(count)), 'Books/{{authorLinks}}', '{{title}}')).toBe('Books/T.md');
  });
});

describe('{{authorLinks}} in an existing note', () => {
  const rendered = render('---\nauthors: {{authorLinks}}\n---\n# {{authorLinks}}\n');
  const added = 'authors:\n  - "[[Ann]]"\n  - "[[Bob]]"\n';

  it('adds the whole list to the front matter', () => {
    const note = '---\nstatus: read\n---\nmine';
    expect(applyInsertions(note, createMetadataInsertions(note, rendered))).toBe(
      `---\nstatus: read\n${added}---\n# [[Ann]], [[Bob]]\nmine`,
    );
  });

  it('adds the whole list on refresh, and keeps an existing property', () => {
    const note = `---\nstatus: read\n---\nold\n${KEEP_LINE}`;
    expect(refreshNote(note, rendered).text).toBe(`---\nstatus: read\n${added}---\n# [[Ann]], [[Bob]]\n${KEEP_LINE}`);
    const kept = '---\nauthors: me\n---\n';
    expect(refreshNote(kept, rendered).text).toBe(kept);
  });
});
