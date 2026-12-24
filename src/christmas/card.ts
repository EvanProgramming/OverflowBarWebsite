export function prepareCard(card: HTMLDialogElement) {
  if (!card.showModal) return;
  const present = document.querySelector<HTMLButtonElement>('.christmas-present')!;
  present.hidden = false;
  present.addEventListener('click', () => card.showModal());
  card.addEventListener('click', event => {
    if (event.target === card) card.close();
  });
}
