import { applyInsertions, createMetadataInsertions } from './frontmatter';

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
