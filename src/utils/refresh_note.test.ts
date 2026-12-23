import { KEEP_LINE, describeRefresh, hasKeepLine, refreshNote, selectTemplatePart } from './refresh_note';

const note = [
  '---',
  'status: read',
  'tags:',
  '  - mine',
  '---',
  '# Old title',
  KEEP_LINE,
  'My review.  ',
  '',
  '<% tp.date.now() %>',
].join('\n');

const rendered = [
  '---',
  'title: Dune',
  'status: unread',
  'tags:',
  '  - book',
  'authors:',
  '  - Frank Herbert',
  '  - Someone Else',
  'summary: |',
  '  first line',
  '  second line',
  '---',
  '# Dune',
  '',
].join('\n');

const added = 'title: Dune\nauthors:\n  - Frank Herbert\n  - Someone Else\nsummary: |\n  first line\n  second line';
const expected = `---\nstatus: read\ntags:\n  - mine\n${added}\n---\n# Dune\n${note.slice(note.indexOf(KEEP_LINE))}`;

describe('refreshNote', () => {
  it('adds missing properties, keeps existing values and replaces the text above the keep line', () => {
    expect(refreshNote(note, rendered)).toEqual({ text: expected, bodyUpdated: true, addedProperties: 3 });
  });

  it('keeps everything from the keep line on, character for character', () => {
    const tail = `  ${KEEP_LINE}  \r\nmine\n\n\ttabbed\r\n${KEEP_LINE}\nlast `;
    const { text } = refreshNote(`old\n${tail}`, 'new');
    // Mixed line endings stay mixed below the keep line.
    expect(text).toEqual(`new\r\n${tail}`);
  });

  it('uses the first of two keep lines', () => {
    const { text } = refreshNote(`old\n${KEEP_LINE}\nmine\n${KEEP_LINE}\nmore`, 'new');
    expect(text).toEqual(`new\n${KEEP_LINE}\nmine\n${KEEP_LINE}\nmore`);
  });

  it.each([
    ['there is no keep line', 'old text'],
    ['the keep line is part of other text', `Put ${KEEP_LINE} on a line.`],
    ['the keep line is a property value', `---\nmarker: |\n  ${KEEP_LINE}\n---\nold text`],
  ])('leaves the text alone when %s', (_, text) => {
    expect(hasKeepLine(text)).toBe(false);
    const result = refreshNote(text, 'new');
    expect(result).toEqual({ text, bodyUpdated: false, addedProperties: 0 });
  });

  it('does not repeat the keep line and what follows it in the template', () => {
    const template = `# new\n${KEEP_LINE}\ntemplate notes`;
    expect(refreshNote(`old\n${KEEP_LINE}\nmine`, template).text).toEqual(`# new\n${KEEP_LINE}\nmine`);
  });

  it('keeps the blank lines of the template around the text', () => {
    const template = `---\na: 1\n---\n\n# new\n\n${KEEP_LINE}`;
    const created = `---\na: 1\n---\n\n# new\n\n${KEEP_LINE}\nmine`;
    expect(refreshNote(created, template).text).toEqual(created);
  });

  it('puts the properties at the top of a note without front matter', () => {
    expect(refreshNote('old text', rendered).text).toMatch(/^---\ntitle: Dune\n[\s\S]*second line\n---\nold text$/);
    expect(refreshNote(`old\n${KEEP_LINE}\nmine`, '---\na: 1\n---\nnew').text).toEqual(
      `---\na: 1\n---\nnew\n${KEEP_LINE}\nmine`,
    );
  });

  it('adds front matter from a template that has nothing else', () => {
    expect(refreshNote('old', '---\na: 1\n---').text).toEqual('---\na: 1\n---\nold');
  });

  it('keeps a CRLF note all CRLF', () => {
    const { text } = refreshNote(note.replace(/\n/g, '\r\n'), rendered);
    expect(text).toEqual(expected.replace(/\n/g, '\r\n'));
  });

  it('writes LF from a CRLF template into an LF note', () => {
    expect(refreshNote(note, rendered.replace(/\n/g, '\r\n')).text).toEqual(expected);
  });

  it.each(['', '  \n\n', `\n${KEEP_LINE}\nbelow`, '---\na: 1\n---\n'])(
    'leaves the text above alone when the rendered body is blank (%p)',
    template => {
      const { text, bodyUpdated } = refreshNote(`old\n${KEEP_LINE}\nmine`, template);
      expect(text.endsWith(`old\n${KEEP_LINE}\nmine`)).toBe(true);
      expect(bodyUpdated).toBe(false);
    },
  );

  it.each([
    ['front matter and a keep line', note],
    ['no front matter and a keep line', `old\n${KEEP_LINE}\nmine`],
    ['no keep line', 'old'],
    ['CRLF', note.replace(/\n/g, '\r\n')],
    ['a byte order mark', `\uFEFF${note}`],
  ])('gives the same text when run twice on a note with %s', (_, text) => {
    const once = refreshNote(text, rendered);
    expect(refreshNote(once.text, rendered)).toEqual({ text: once.text, bodyUpdated: false, addedProperties: 0 });
  });

  it('finds the keep line below horizontal rules in the template body', () => {
    const template = `---\na: 1\n---\n---\nx\n${KEEP_LINE}\n---\ny`;
    const once = refreshNote(`old\n${KEEP_LINE}\nmine`, template).text;
    expect(once).toEqual(`---\na: 1\n---\n---\nx\n${KEEP_LINE}\nmine`);
    expect(refreshNote(once, template).text).toEqual(once);
    expect(selectTemplatePart(template, true)).toEqual('---\na: 1\n---\n---\nx\n');
  });

  it('keeps blank lines inside a new value, and drops those after it', () => {
    const template = '---\nsummary: |\n  first\n\n  second\n\nlast: 1\n\n---\n';
    expect(refreshNote('---\na: 1\n---\n', template)).toEqual({
      text: '---\na: 1\nsummary: |\n  first\n\n  second\nlast: 1\n---\n',
      bodyUpdated: false,
      addedProperties: 2,
    });
  });

  it.each([
    ['"status": read', 'status: unread'],
    ["'status': read", 'status: unread'],
    ['status: read', '"status": unread'],
    ['status: read', "'status': unread"],
    ['"a: b": 1', "'a: b': 2"],
  ])('treats %s and %s as the same property', (existing, rendered) => {
    const text = `---\n${existing}\n---\n`;
    expect(refreshNote(text, `---\n${rendered}\n---`)).toEqual({ text, bodyUpdated: false, addedProperties: 0 });
  });

  it('adds a quoted property with a colon as it is written', () => {
    expect(refreshNote('---\n"x": 1\n---\n', '---\n"a: b": 2\n---')).toEqual({
      text: '---\n"x": 1\n"a: b": 2\n---\n',
      bodyUpdated: false,
      addedProperties: 1,
    });
  });

  it('finds the front matter behind a byte order mark', () => {
    expect(refreshNote(`\uFEFF${note}`, rendered).text).toEqual(`\uFEFF${expected}`);
  });
});

describe('selectTemplatePart', () => {
  const template = `---\na: <% 1 %>\n---\nbody <% 2 %>\n${KEEP_LINE}\n<% 3 %>`;

  it('stops at the keep line of the template', () => {
    expect(selectTemplatePart(template, true)).toEqual('---\na: <% 1 %>\n---\nbody <% 2 %>\n');
  });

  it('takes only the front matter for a note without a keep line', () => {
    expect(selectTemplatePart(template, false)).toEqual('---\na: <% 1 %>\n---\n');
  });

  it('takes the text above the keep line when a script hides the front matter', () => {
    const hidden = `<%* 0 %>\n---\na: 1\n---\nbody\n${KEEP_LINE}\n<% 3 %>`;
    expect(selectTemplatePart(hidden, false)).toEqual('<%* 0 %>\n---\na: 1\n---\nbody\n');
  });

  it('takes nothing from a template without front matter for a note without a keep line', () => {
    expect(selectTemplatePart('<% 1 %> body', false)).toEqual('');
  });
});

describe('describeRefresh', () => {
  it.each([
    [true, 2, true, 'Updated the text and added 2 properties.'],
    [true, 0, true, 'Updated the text.'],
    [false, 1, true, 'Added 1 property.'],
    [false, 0, true, 'Nothing new to add.'],
    [false, 1, false, `Added 1 property. The text was not changed: the note has no ${KEEP_LINE} line.`],
  ])('describes body %p, %p properties, keep line %p', (bodyUpdated, addedProperties, keepLine, message) => {
    expect(describeRefresh({ text: '', bodyUpdated, addedProperties }, keepLine)).toEqual(message);
  });
});
