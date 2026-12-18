import { hydrateRoot } from 'react-dom/client';
import { enhanceFilm } from './film';
import { island } from './islands';
import '../site.css';

const language = document.documentElement.lang === 'zh-CN' ? 'zh-CN' : 'en';
for (const node of document.querySelectorAll<HTMLElement>('[data-glass]')) {
  // A visitor may already be using the native disclosure while the bundle loads.
  if (node.dataset.glass === 'faq' && (node.contains(document.activeElement) || node.querySelector('details[open]'))) continue;
  hydrateRoot(node, island(node.dataset.glass!, language, node.dataset.href), {
    identifierPrefix: node.dataset.glassId
  });
}

const player = document.querySelector<HTMLDialogElement>('.film-player');
if (player) enhanceFilm(player);
