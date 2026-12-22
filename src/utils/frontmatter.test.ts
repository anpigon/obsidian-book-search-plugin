import { applyInsertions, createCursorInsertion, createMetadataInsertions, stripFrontmatter } from './frontmatter';

const rendered = '---\ntitle: Cosmos\nauthor: Carl Sagan\ntags:\n  - book\n  - science\n---\n# Cosmos';
const merge = (note: string, contents = rendered) => applyInsertions(note, createMetadataInsertions(note, contents));

describe('createMetadataInsertions', () => {
  it('inserts the rendered contents at the top of a note without frontmatter', () => {
    expect(merge('My notes\n')).toBe(`${rendered}\nMy notes\n`);
  });

  it('does not add a trailing newline for an empty note', () => {
    expect(merge('')).toBe(rendered);
  });

  it('adds properties inside the existing frontmatter instead of creating a second one', () => {
    const result = merge('---\nstatus: reading\n---\nMy notes\n');
    expect(result).toBe(
      '---\nstatus: reading\ntitle: Cosmos\nauthor: Carl Sagan\ntags:\n  - book\n  - science\n---\n# Cosmos\nMy notes\n',
    );
    expect(result.match(/^---$/gm)).toHaveLength(2);
  });

  it('keeps properties the note already has', () => {
    const result = merge('---\ntitle: My own title\ntags:\n  - mine\n---\nBody\n');
    expect(result).toBe('---\ntitle: My own title\ntags:\n  - mine\nauthor: Carl Sagan\n---\n# Cosmos\nBody\n');
  });

  it('handles an empty frontmatter block', () => {
    const result = merge('---\n---\nBody');
    expect(
      result.startsWith('---\ntitle: Cosmos\nauthor: Carl Sagan\ntags:\n  - book\n  - science\n---\n# Cosmos\n'),
    ).toBe(true);
    expect(result.endsWith('Body')).toBe(true);
  });

  it('only inserts the body when the rendered contents have no frontmatter', () => {
    expect(merge('---\nstatus: reading\n---\nBody', '# Cosmos')).toBe('---\nstatus: reading\n---\n# Cosmos\nBody');
  });

  it('only changes the frontmatter when the rendered contents have no body', () => {
    expect(merge('---\nstatus: reading\n---\nBody', '---\ntitle: Cosmos\n---')).toBe(
      '---\nstatus: reading\ntitle: Cosmos\n---\nBody',
    );
  });

  it('does not treat a horizontal rule that is not on the first line as frontmatter', () => {
    const note = 'Intro\n---\nstatus: x\n---\n';
    expect(merge(note)).toBe(`${rendered}\n${note}`);
  });
});

describe('createCursorInsertion (#67)', () => {
  const note = '# List\n\nold text\n';
  const at = note.indexOf('old');
  const insert = (noteText: string, rendered: string, from: number, to = from) => {
    const insertion = createCursorInsertion(noteText, rendered, from, to);
    return insertion && noteText.slice(0, insertion.from) + insertion.text + noteText.slice(insertion.to);
  };

  it('inserts a template without frontmatter at the cursor', () => {
    expect(insert(note, '- Cosmos\n', at)).toBe('# List\n\n- Cosmos\nold text\n');
  });

  it('leaves out the frontmatter and the blank lines around it', () => {
    expect(stripFrontmatter('\n---\ntitle: Cosmos\n---\n\n## Cosmos\n')).toBe('## Cosmos\n');
    expect(stripFrontmatter('## Cosmos\n---\n')).toBe('## Cosmos\n---\n');
  });

  it('returns null when there is nothing to insert', () => {
    expect(createCursorInsertion(note, stripFrontmatter('---\ntitle: Cosmos\n---\n'), at, at)).toBeNull();
    expect(createCursorInsertion(note, '', at, at)).toBeNull();
  });

  it('replaces the selection', () => {
    expect(createCursorInsertion(note, 'Cosmos', at, at + 3)).toEqual({ from: at, to: at + 3, text: 'Cosmos' });
  });

  it('moves a cursor inside the note frontmatter below it', () => {
    expect(insert('---\ntags: a\n---\nbody\n', 'Cosmos\n', 6)).toBe('---\ntags: a\n---\nCosmos\nbody\n');
  });

  it('keeps the frontmatter part of a selection that starts inside it', () => {
    const text = '---\ntags: a\n---\nbody\n';
    expect(insert(text, 'Cosmos ', 0, text.indexOf('body') + 4)).toBe('---\ntags: a\n---\nCosmos \n');
  });

  it('adds a line break when the note ends at the closing fence', () => {
    expect(insert('---\ntags: a\n---', 'Cosmos', 0)).toBe('---\ntags: a\n---\nCosmos');
  });
});
