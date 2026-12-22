import { Book } from '@models/book.model';

export interface CategoryOption {
  label: string;
  category?: string;
}

export function parseCategoryList(text: string | undefined): string[] {
  if (!text) return [];
  const seen = new Set<string>();
  const categories: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const name = line.trim();
    if (name && !seen.has(name)) {
      seen.add(name);
      categories.push(name);
    }
  }
  return categories;
}

export function getCategoryOptions(list: string[], query: string, current?: string): CategoryOption[] {
  const searchQuery = query.trim().toLowerCase();
  const options: CategoryOption[] = list
    .filter(name => name.toLowerCase().includes(searchQuery))
    .map(name => ({ label: name, category: name }));
  options.push({ label: current ? `Keep "${current}"` : 'Leave the category empty' });
  return options;
}

export function applyCategory(book: Book, category: string | undefined): Book {
  if (category === undefined) return book;
  return { ...book, category, categories: [category] };
}

// Literal text such as "Categories/Reading" is not a category variable, so only {{ }} and <% %> references count.
export function usesCategory(...texts: (string | undefined)[]): boolean {
  const pattern =
    /\{\{(?:(?!\}\})[\s\S])*?categor(?:(?!\}\})[\s\S])*?\}\}|<%(?:(?!%>)[\s\S])*?categor(?:(?!%>)[\s\S])*?%>/i;
  return texts.some(text => pattern.test(text ?? ''));
}
