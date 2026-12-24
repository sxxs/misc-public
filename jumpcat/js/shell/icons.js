// Small flat paper icons, drawn as inline SVG (no emoji).
const svg = (body) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">${body}</svg>`;
const STAR = 'M12 2l2.9 5.8 6.4.9-4.6 4.5 1.1 6.4L12 16.6l-5.8 3 1.1-6.4L2.7 8.7l6.4-.9z';

export const ICON = {
  // lives: a small ball of wool
  wool: svg('<circle cx="11" cy="11" r="8.5" fill="#9E2A2B"/><path fill="none" stroke="#F1E9DA" stroke-width="1.3" stroke-linecap="round" d="M4 8c5 0 11 3 13 9M7 4c5 2 9 6 11 11M3 13c3-1 8 1 10 5"/><path fill="none" stroke="#9E2A2B" stroke-width="2" stroke-linecap="round" d="M15 18c2 3 4 3 7 1"/>'),
  star: svg(`<path fill="#8A4B2A" stroke="#232B33" stroke-width="1" d="${STAR}"/><path fill="#FFF8EC" d="M12 6l1.5 3.6 3.8.4-2.9 1.9H9.6L6.7 10l3.8-.4z"/>`),
  sound: svg('<path fill="#232B33" d="M3 9h4l5-4.5v15L7 15H3z"/><path fill="none" stroke="#232B33" stroke-width="2" stroke-linecap="round" d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12"/>'),
  mute: svg('<path fill="#232B33" d="M3 9h4l5-4.5v15L7 15H3z"/><path stroke="#232B33" stroke-width="2.4" stroke-linecap="round" d="M15.5 9l6 6M21.5 9l-6 6"/>'),
  pause: svg('<rect x="6" y="5" width="4" height="14" rx="1" fill="#232B33"/><rect x="14" y="5" width="4" height="14" rx="1" fill="#232B33"/>'),
  check: svg('<path fill="none" stroke="#1F4A3D" stroke-width="3.5" stroke-linecap="round" d="M4 13l5 5L20 6"/>'),
  cross: svg('<path stroke="#B5332E" stroke-width="3.5" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/>'),
  bauble: svg('<rect x="10" y="3" width="4" height="4" fill="#232B33"/><circle cx="12" cy="14" r="8" fill="#B5332E"/><circle cx="9" cy="11" r="2.2" fill="#FFF8EC"/>'),
  mouse: svg('<ellipse cx="11" cy="15" rx="8" ry="5" fill="#8D877E"/><circle cx="17" cy="11" r="3" fill="#8D877E"/><circle cx="19" cy="15" r="1" fill="#232B33"/><path fill="none" stroke="#232B33" stroke-width="1.4" d="M3 15c-3 1-1 5 3 4"/>'),
  // goal icons
  bogen: null, punkt: null,
  schubsen: svg('<path fill="#B5332E" d="M5 8h11v8a4 4 0 01-4 4H9a4 4 0 01-4-4z"/><path fill="none" stroke="#B5332E" stroke-width="2" d="M16 10h2a2.5 2.5 0 010 5h-2"/>'),
  lawine: svg('<path fill="#8A4B2A" d="M3 12l9-7 9 7v8H3z"/><path fill="#fff" stroke="#232B33" stroke-width="1" d="M2 12l10-9 10 9-3 1-3-2-4 2-4-2-3 2z"/>'),
  vogel: svg('<ellipse cx="11" cy="13" rx="7" ry="6" fill="#B5332E"/><path fill="#F2B544" d="M17 11l5 2-5 2z"/><circle cx="14" cy="11" r="1.3" fill="#232B33"/><path fill="#232B33" d="M5 12l6 1-5 4z"/>'),
  markise: svg('<path fill="#B5332E" d="M3 6h18v7H3z"/><path fill="#FFF8EC" d="M6 6h3v7H6zm6 0h3v7h-3zm6 0h3v7h-3z"/><path fill="none" stroke="#232B33" stroke-width="2" d="M5 13v7M19 13v7"/>'),
  lichter: svg('<path fill="#232B33" d="M9 3h6v5H9z"/><ellipse cx="12" cy="15" rx="5" ry="7" fill="#F2B544" stroke="#232B33"/>'),
  karton: svg('<path fill="#C98B4E" stroke="#232B33" stroke-width="1" d="M4 9h16v11H4z"/><path fill="#8A4B2A" d="M4 9l3-4h10l3 4z"/>'),
  naschen: svg('<circle cx="12" cy="12" r="8" fill="#C98B4E" stroke="#232B33"/><circle cx="9" cy="10" r="1.5" fill="#232B33"/><circle cx="15" cy="11" r="1.5" fill="#232B33"/><circle cx="12" cy="15" r="1.5" fill="#232B33"/>'),
  gurke: svg('<rect x="3" y="9" width="18" height="7" rx="3.5" fill="#1F4A3D"/><circle cx="8" cy="12" r="1" fill="#F4EDE0"/><circle cx="12" cy="13" r="1" fill="#F4EDE0"/><circle cx="16" cy="12" r="1" fill="#F4EDE0"/>'),
  zapfen: svg('<path fill="#CFE3DF" stroke="#232B33" stroke-width="1" d="M5 4h14l-3 4-2 13-3-11-2 6z"/>'),
  schlitten: svg('<path fill="none" stroke="#8A4B2A" stroke-width="2.4" stroke-linecap="round" d="M3 18h14c3 0 4-2 4-4M5 10h12M7 10v8M15 10v8"/>'),
  stapel: svg('<path fill="#B5332E" d="M4 14h16v7H4z"/><path fill="#1F4A3D" d="M7 7h10v7H7z"/><path fill="#F2B544" d="M11 7h2v14h-2zM9 4h6v3H9z"/>'),
  kerzen: svg('<path fill="#B5332E" d="M9 10h6v11H9z"/><path fill="#F2B544" stroke="#232B33" stroke-width="0.8" d="M12 2c3 3 3 6 0 7-3-1-3-4 0-7z"/>'),
};
ICON.bogen = ICON.star;
ICON.punkt = ICON.star;

// The one-time explanations (T.first), by key.
const thread = '<path fill="none" stroke="#9E2A2B" stroke-width="2.4" stroke-linecap="round" d="M9 2c6 3-4 6 2 10s-3 6 1 10"/><circle cx="12" cy="3.5" r="2.5" fill="#F2B544"/>';
ICON.thread = svg(thread);
// a flame-like loose thread on the lives ball
ICON.flame = svg('<path fill="none" stroke="#E8791A" stroke-width="2.6" stroke-linecap="round" d="M9 21c-6-6 5-8 2-17 8 6 0 9 6 11 3 1 3-2 3-3 1 5-1 8-4 9"/>');
ICON.first = {
  hazard: svg('<path fill="#F1E9DA" stroke="#B5332E" stroke-width="2.6" stroke-linejoin="round" d="M12 3l10 18H2z"/><path stroke="#232B33" stroke-width="2.6" stroke-linecap="round" d="M12 10v4M12 18v.1"/>'),
  item: svg('<circle cx="12" cy="12" r="11" fill="#F2B544" opacity=".55"/><path fill="#8A4B2A" d="M12 4l2.3 4.8 5.2.6-3.8 3.6 1 5.2-4.700-2.600-4.7 2.6 1-5.2-3.8-3.600 5.200-.600z"/>'),
  tasse: ICON.schubsen, gurke: ICON.gurke, teig: ICON.naschen, vogel: ICON.vogel, cap: ICON.lawine, bounce: ICON.markise, drop: ICON.zapfen, faden: ICON.thread,
  haufen: svg('<path fill="#fff" stroke="#232B33" stroke-width="1.2" d="M2 19c2-6 5-7 7-5 1-7 8-7 9 0 3-1 4 2 4 5z"/>'),
  schirm: svg('<path fill="#B5332E" d="M2 12a10 9 0 0120 0z"/><path fill="none" stroke="#232B33" stroke-width="2" stroke-linecap="round" d="M12 12v7a2.500 2.500 0 01-5 0"/>'),
  ice: svg('<path stroke="#2F6E9E" stroke-width="2.2" stroke-linecap="round" d="M12 3v18M4 7.500l16 9M20 7.500l-16 9"/>'),
  puff: svg('<path fill="#8D877E" d="M5 18a4 4 0 010-8 5 5 0 019-3 4 4 0 016 6 3 3 0 01-1 5z"/>'),
  saugi: svg('<ellipse cx="12" cy="14" rx="10" ry="6" fill="#6E6A64" stroke="#232B33"/><circle cx="9" cy="13" r="1.700" fill="#7CF0C0"/><circle cx="15" cy="13" r="1.700" fill="#7CF0C0"/>'),
};
