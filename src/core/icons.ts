/* アイコン（SVG）。<i data-ic="名前"></i> と書いておくと、paintIcons が SVG に置きかえる。 */
export const IC: Record<string, string> = {
  sprout:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5v-8.5"/><path d="M12 12.5C12 8.4 9 6.2 4.5 6.2c0 4.1 3 6.3 7.5 6.3z" fill="currentColor"/><path d="M12 10.5c0-3.7 2.6-5.8 7.5-5.8 0 4-2.9 5.8-7.5 5.8z" fill="currentColor"/></svg>',
  bars: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="13" width="4.2" height="7" rx="1.6"/><rect x="9.9" y="9" width="4.2" height="11" rx="1.6"/><rect x="15.8" y="4" width="4.2" height="16" rx="1.6"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>',
  flame:
    '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.3c.6 3.3 2.4 4.9 4.1 6.7 1.6 1.7 2.9 3.6 2.9 6.3a7 7 0 0 1-14 0c0-2.7 1.4-4.6 2.8-6 .2 1.7.9 2.9 2.2 3.6-.4-3.9.6-7.7 2-10.6z"/><path style="fill:var(--lv4)" d="M12 20.6a3 3 0 0 1-3-3c0-1.7 1.3-2.8 2.3-4.1.3 1.2 1 1.9 1.9 2.4.3-.8.3-1.6.2-2.4 1 1 1.6 2.3 1.6 4a3 3 0 0 1-3 3.1z"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 20l1.2-4.7L15.6 4.9a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.7 18.8z"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  backspace:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M8.5 5H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8.5L2.5 12z"/><path d="M11.5 9l5.5 6M17 9l-5.5 6"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.1v.1h5v-.1c0-.8.4-1.6 1.1-2.1A6 6 0 0 0 12 3z"/><path d="M12 0.8v0M3.5 4.5l1 1M20.5 4.5l-1 1"/></svg>',
  q: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.9-2.6 2.2-2.6 3.9" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/><circle cx="12" cy="17.3" r="1.25" fill="#fff"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
  /* ノートとえんぴつ（紙で解く） */
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11.5V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M8 7.5h6M8 11.5h3"/><path d="m13.5 20.5.6-3 5-5a1.6 1.6 0 0 1 2.3 2.3l-5 5z"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8V3h10v5"/><path d="M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M7 14h10v7H7z"/></svg>',
  first: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 6v12L3.5 12zM20.5 6v12l-8-6z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5.5v13L6.5 12z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l9.5-6.5z"/></svg>',
  again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.2 3.6v4.2h4.2"/></svg>',
  shuffle:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c1.7 0 2.8-1.2 3.7-2.7M13.3 9.7C14.2 8.2 15.3 7 17 7h3M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2"/><rect x="13.3" y="3.5" width="7.2" height="7.2" rx="2"/><rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2"/><rect x="13.3" y="13.3" width="7.2" height="7.2" rx="2"/></svg>',
  hand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11.5V5.2a1.7 1.7 0 0 1 3.4 0v5.3"/><path d="M12.4 10.3a1.6 1.6 0 0 1 3.2 0v1.1a1.6 1.6 0 0 1 3.1.4V16a5.6 5.6 0 0 1-5.6 5.6h-1.4a5.6 5.6 0 0 1-4.6-2.4L4.6 15a1.7 1.7 0 0 1 2.6-2.1L9 14.6"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.2C10 4.6 7.4 4 4 4v14c3.4 0 6 .6 8 2.2 2-1.6 4.6-2.2 8-2.2V4c-3.4 0-6 .6-8 2.2z"/><path d="M12 6.2v14"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.8" cy="10.8" r="6.6"/><path d="M15.8 15.8L20.5 20.5"/></svg>',
  cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/></svg>',
  share:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="12" r="2.6"/><circle cx="17.3" cy="5.8" r="2.6"/><circle cx="17.3" cy="18.2" r="2.6"/><path d="M8.8 10.7l6.2-3.6M8.8 13.3l6.2 3.6"/></svg>',
};

/** root の中の <i data-ic="…"> を SVG に置きかえる。アイコンは飾りなので、読み上げからは外す。 */
export function paintIcons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('i[data-ic]').forEach((i) => {
    const s = document.createElement('span');
    s.style.display = 'contents';
    s.innerHTML = IC[i.dataset.ic ?? ''] || '';
    const svg = s.firstElementChild;
    if (!svg) return;
    if (i.className) svg.setAttribute('class', i.className);
    svg.setAttribute('aria-hidden', 'true');
    i.replaceWith(svg);
  });
}
