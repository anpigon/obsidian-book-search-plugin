import { ServiceProvider } from '@src/constants';
import { App } from 'obsidian';
import BookSearchPlugin from '../main';
import { BookSearchSettingTab, DEFAULT_SETTINGS } from './settings';

vi.mock('obsidian', () => ({
  Notice: class {},
  Plugin: class {},
  Modal: class {},
  SuggestModal: class {},
  PluginSettingTab: class {
    containerEl = { addClass: vi.fn() };
  },
  Scope: class {},
  requestUrl: vi.fn(),
}));

const PROVIDER_ROWS = ['Preferred locale', 'Ask for locale', 'Enable cover image edge curl effect'];

function setup(serviceProvider: ServiceProvider) {
  const plugin = { settings: { ...DEFAULT_SETTINGS, serviceProvider } } as BookSearchPlugin;
  const tab = new BookSearchSettingTab({} as App, plugin);
  const rows = tab
    .getSettingDefinitions()
    .flatMap(definition => ('items' in definition ? definition.items : [definition]));
  return { plugin, rows, shown: () => rows.filter(row => row.visible?.() !== false).map(row => row.name) };
}

beforeEach(() => vi.stubGlobal('createFragment', () => document.createDocumentFragment()));
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('setting definitions', () => {
  it('gives every row its own name, so the settings search can tell them apart', () => {
    const names = setup(ServiceProvider.google).rows.map(row => row.name);
    expect(names.every(Boolean)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });

  it.each([
    [ServiceProvider.google, PROVIDER_ROWS],
    [ServiceProvider.openlibrary, PROVIDER_ROWS.slice(0, 2)],
    [ServiceProvider.kakao, []],
  ])('shows only the rows that apply to %s', (provider, expected) => {
    const { shown } = setup(provider);
    expect(PROVIDER_ROWS.filter(name => shown().includes(name))).toEqual(expected);
  });

  it('follows a provider change without new definitions', () => {
    const { plugin, shown } = setup(ServiceProvider.google);
    plugin.settings.serviceProvider = ServiceProvider.kakao;
    expect(shown()).not.toContain('Preferred locale');
  });
});
