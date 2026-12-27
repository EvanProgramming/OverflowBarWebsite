import { hydrateRoot } from 'react-dom/client';
import { enhanceScreenshots } from './screenshots';
import { enhanceFilm } from './film';
import { prepareCard } from '../christmas/card';
import { island } from './islands';
import '../site.css';

enhanceScreenshots();
const player = document.querySelector<HTMLDialogElement>('.film-player');
if (player) enhanceFilm(player);
const card = document.querySelector<HTMLDialogElement>('.christmas-card');
if (card) prepareCard(card);

const language = document.documentElement.lang === 'zh-CN' ? 'zh-CN' : 'en';
function enhance(node: HTMLElement) {
  // Leave native controls alone if a visitor started using them before hydration.
  if (node.contains(document.activeElement) || node.querySelector('details[open]')) return;
  hydrateRoot(node, island(node.dataset.glass!, language, node.dataset.href), {
    identifierPrefix: node.dataset.glassId
  });
}

// The static pages already have working downloads, screenshots and disclosures.
// Avoid starting offscreen glass renderers while the first screen is loading.
const nearby = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    nearby.unobserve(target);
    enhance(target as HTMLElement);
  }
}, { rootMargin: '320px 0px' });
for (const node of document.querySelectorAll<HTMLElement>('[data-glass]')) {
  if (node.dataset.glass === 'copy') enhance(node);
  else nearby.observe(node);
}
