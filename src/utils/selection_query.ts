export const MAX_SELECTION_QUERY_LENGTH = 200;

// Turns the editor selection into a search query. Returns '' when there is nothing usable:
// an empty selection, or one too long to be a book title or ISBN.
export function selectionToQuery(selection = ''): string {
  const query = selection.replace(/\s+/g, ' ').trim();
  return query.length > MAX_SELECTION_QUERY_LENGTH ? '' : query;
}
