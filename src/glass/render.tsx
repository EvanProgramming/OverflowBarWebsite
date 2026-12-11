import { renderToString } from 'react-dom/server';
import { island } from './islands';
import type { Language } from './copy';

export function renderIsland(name: string, language: Language, identifierPrefix: string, href?: string) {
  return renderToString(island(name, language, href), { identifierPrefix });
}
