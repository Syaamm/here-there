/**
 * The red star after the name of every required field. It is a real element placed right after the label's words, so it sits
 * at the end of the text, also when the text wraps onto two lines (a CSS ::after could only sit at the far edge of a wrapped label).
 * It is added next to React's own nodes and never touches them, so React can keep updating the label.
 */
const SELECTOR = 'label:not(.check):not(.row)';

function mark(label: HTMLLabelElement) {
  const control = label.querySelector<HTMLElement>(':required');
  if (!control || label.querySelector(':scope > .req-star')) return;
  // the label's direct child that holds the control: the star goes just before it, so it follows the words
  let holder: Node = control;
  while (holder.parentNode && holder.parentNode !== label) holder = holder.parentNode;
  if (holder.parentNode !== label) return;
  // nothing before the control (a checkbox with its words after it): leave it alone
  const before = holder.previousSibling;
  if (!before || (before.nodeType === Node.TEXT_NODE && !before.textContent?.trim())) return;
  const star = document.createElement('span');
  star.className = 'req-star';
  star.setAttribute('aria-hidden', 'true');
  star.textContent = '*';
  label.insertBefore(star, holder);
}

function sweep(root: ParentNode) {
  root.querySelectorAll<HTMLLabelElement>(SELECTOR).forEach(mark);
}

export function installRequiredStars() {
  sweep(document);
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      sweep(document);
    });
  }).observe(document.body, { childList: true, subtree: true });
}
