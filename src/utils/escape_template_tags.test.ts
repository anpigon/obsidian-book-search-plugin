import { Book } from '@models/book.model';
import { escapeScriptValue, escapeTemplateTags } from './escape_template_tags';
import { replaceVariableSyntax } from './utils';
import { executeInlineScriptsTemplates } from './template';

jest.mock('@settings/settings', () => jest.fn());
jest.mock('obsidian', () => ({}), { virtual: true });

const book = (over: Partial<Book> = {}): Book => ({ title: 'T', author: 'A', authors: ['A'], ...over });
// Runs the body of a script block and returns what it assigns to `t`.
const evaluate = (code: string) => new Function(`${code}; return t;`)();
const TRICKY = 'a "b" \'c\' `d` ${e} \\f\ng\r\n%> <% h \u2028 😀 책';

describe('escapeTemplateTags', () => {
  it.each(['<% x %>', '<%* x %>', '<%= x %>', '<%_ x _%>'])('breaks up %s in strings and lists', tag => {
    const escaped = escapeTemplateTags(book({ title: tag, description: `d ${tag}`, authors: [tag], totalPage: 3 }));
    expect(JSON.stringify(escaped)).not.toContain('<%');
    expect(escaped.totalPage).toBe(3);
  });

  it('gives the same result when applied twice', () => {
    const once = escapeTemplateTags(book({ title: '<<%% x' }));
    expect(escapeTemplateTags(once)).toEqual(once);
  });
});

describe('replaceVariableSyntax with untrusted values', () => {
  it('leaves a normal template unchanged', () => {
    const data = book({ title: "O'Reilly: (A) $5 & up", coverUrl: 'https://x.test/a.jpg?b=1&c=2' });
    expect(replaceVariableSyntax(data, '# {{Title}} {{unknown}}by {{author}}')).toBe("# O'Reilly: (A) $5 & up by A");
  });

  it.each(['"', "'", '`'])('keeps the value of a %s string in a script block', quote => {
    const rendered = replaceVariableSyntax(book({ title: TRICKY }), `<%* const t = ${quote}{{title}}${quote} %>`);
    expect(evaluate(rendered.slice(3, -2))).toBe(TRICKY);
    expect(rendered.indexOf('%>')).toBe(rendered.length - 2);
  });

  it('does not treat a quote in a regex literal as the start of a string', () => {
    const data = book({ title: 'A & B' });
    expect(replaceVariableSyntax(data, '<%= /"/.test(book.title) %> "{{title}}"')).toBe(
      '<%= /"/.test(book.title) %> "A & B"',
    );
  });

  it('does not treat a division after `}` as a regex', () => {
    const data = book({ title: 'A & B' });
    expect(replaceVariableSyntax(data, '<%= {} / 2 %> / "{{title}}"')).toBe('<%= {} / 2 %> / "A & B"');
  });

  it.each(['<%* // a ` here %>', '<%* /* a ` here */ %>'])('ignores a backtick in the comment of %s', block => {
    const data = book({ title: 'A & B' });
    expect(replaceVariableSyntax(data, `${block} {{title}} \``)).toBe(`${block} A & B \``);
  });

  it('replaces custom keys and keeps other unknown text', () => {
    const data = { ...book(), 'my-key': 'v' } as Book;
    expect(replaceVariableSyntax(data, '{{my-key}} {{DATE:YYYY}} {{ author }}')).toBe('v {{DATE:YYYY}} {{ author }}');
  });

  it('keeps the README cover example working with an apostrophe in the values', () => {
    const data = book({ coverUrl: "https://x.test/it's.jpg?a=1&b=2" });
    const rendered = replaceVariableSyntax(data, '<%* if ("{{coverUrl}}" !== "") { tR += `![c]({{coverUrl}})` } %>');
    expect(new Function(`let tR = ''; ${rendered.slice(3, -2)}; return tR;`)()).toBe(`![c](${data.coverUrl})`);
  });

  it.each(['process.exit()', 'x = 1', 'new Foo', 'a`b`', 'delete\u3000x'])(
    'cannot run %j as code when it is not quoted',
    value => {
      const rendered = replaceVariableSyntax(book({ title: value }), '<% const t = {{title}} %>');
      expect(() => evaluate(rendered.slice(2, -2))).toThrow(SyntaxError);
    },
  );

  it('keeps unquoted numbers usable', () => {
    expect(replaceVariableSyntax(book({ totalPage: '320' }), '<% {{totalPage}} > 100 %>')).toBe('<% 320 > 100 %>');
    expect(escapeScriptValue('-4.5')).toBe('-4.5');
  });

  it('escapes in blocks that have %> inside a string, or are not closed', () => {
    const data = book({ title: '"' });
    expect(replaceVariableSyntax(data, '<% "%>" + "{{title}}" %>')).toContain('\\u0022');
    expect(replaceVariableSyntax(data, '<%* const t = "{{title}}"')).toContain('\\u0022');
    expect(replaceVariableSyntax(data, '<% 1 %> "{{title}}"')).toBe('<% 1 %> """');
  });

  it('does not expand a variable or a `$` pattern that is inside a value', () => {
    const data = book({ title: "{{author}} $& $' $`", author: '<%' });
    expect(replaceVariableSyntax(data, 'x {{title}} y')).toBe("x {{author}} $& $' $` y");
  });

  it.each([
    ['{{title}}{{author}}', 'a<', '%b'],
    ['<{{title}}', '%* x', ''],
    ['{{title}}%* x', '<', ''],
    ['{{title}}{{subtitle}}{{author}}', '<', '%'],
    ['<{{unknown}}%{{title}}', 'x', ''],
    ['{{title}}', '<{{unknown}}%* x', ''],
    ['<{{unknown}}%{{title}}', '* x %>', ''],
    ['<{{subtitle}}{{unknown}}{{subtitle}}%{{title}}', '* x %>', ''],
  ])('does not let %s form a tag from %j and %j', (template, title, author) => {
    expect(replaceVariableSyntax(book({ title, author }), template)).not.toContain('<%');
  });
});

describe('names', () => {
  it('are built from the values as they are', () => {
    expect(replaceVariableSyntax(book({ title: 'A<%B' }), '{{title}}', { forNote: false })).toBe('A<%B');
  });
});

describe('executeInlineScriptsTemplates with untrusted values', () => {
  it('gives scripts the original values', () => {
    const data = book({ title: '<%' });
    const rendered = replaceVariableSyntax(data, '<%=book.title.length%> <%="{{title}}".length%>');
    expect(executeInlineScriptsTemplates(data, rendered)).toBe('2 2');
  });

  it('does not let an empty output join a tag', () => {
    const data = book({ title: '* x %>', subtitle: '' });
    const rendered = replaceVariableSyntax(data, '<<%=book.subtitle%>%{{title}}');
    expect(executeInlineScriptsTemplates(data, rendered)).not.toContain('<%');
  });

  it('does not return a tag from the book data', () => {
    const data = book({ description: '<%* x %>', title: 'a<', subtitle: '%b' });
    const rendered = executeInlineScriptsTemplates(data, '<%=book.description%> <%=book.title%><%=book.subtitle%>');
    expect(rendered).not.toContain('<%');
  });

  it('passes a quoted value to the script unchanged', () => {
    const data = book({ title: TRICKY });
    const rendered = replaceVariableSyntax(data, '<%="{{title}}"%>');
    expect(executeInlineScriptsTemplates(data, rendered)).toBe(TRICKY.replace(/<%/g, '< %'));
  });
});
