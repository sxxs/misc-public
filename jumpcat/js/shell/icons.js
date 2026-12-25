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
  item: svg('<path stroke="#F2B544" stroke-width="2" stroke-linecap="round" d="M12 1v2.500M12 20.500V23M1 12h2.500M20.500 12H23M4.200 4.200l1.800 1.800M18 18l1.800 1.800M19.800 4.200L18 6M6 18l-1.800 1.800"/><path fill="#8A4B2A" d="M12 5.500l1.900 4 4.300.5-3.200 3 .9 4.300-3.900-2.100-3.900 2.100.9-4.300-3.200-3 4.300-.5z"/>'),
  tasse: ICON.schubsen, gurke: ICON.gurke, teig: ICON.naschen, vogel: ICON.vogel, cap: ICON.lawine, bounce: ICON.markise, drop: ICON.zapfen, faden: ICON.thread,
  haufen: svg('<path fill="#fff" stroke="#232B33" stroke-width="1.2" d="M2 19c2-6 5-7 7-5 1-7 8-7 9 0 3-1 4 2 4 5z"/>'),
  schirm: svg('<path fill="#B5332E" d="M2 12a10 9 0 0120 0z"/><path fill="none" stroke="#232B33" stroke-width="2" stroke-linecap="round" d="M12 12v7a2.500 2.500 0 01-5 0"/>'),
  ice: svg('<path stroke="#2F6E9E" stroke-width="2.2" stroke-linecap="round" d="M12 3v18M4 7.500l16 9M20 7.500l-16 9"/>'),
  puff: svg('<path fill="#8D877E" d="M5 18a4 4 0 010-8 5 5 0 019-3 4 4 0 016 6 3 3 0 01-1 5z"/>'),
  saugi: svg('<ellipse cx="12" cy="14" rx="10" ry="6" fill="#6E6A64" stroke="#232B33"/><circle cx="9" cy="13" r="1.700" fill="#7CF0C0"/><circle cx="15" cy="13" r="1.700" fill="#7CF0C0"/>'),
};

// A paw print: marks the chosen way to play and the street cat in the HUD.
ICON.paw = svg('<g fill="currentColor"><ellipse cx="12" cy="16.5" rx="6" ry="5"/><circle cx="4.5" cy="11" r="2.6"/><circle cx="9" cy="6" r="2.6"/><circle cx="15" cy="6" r="2.6"/><circle cx="19.5" cy="11" r="2.6"/></g>');
// something hanging low: stay down
ICON.first.haenger = svg('<path stroke="#232B33" stroke-width="2" d="M7 2v7"/><circle cx="7" cy="13" r="4.5" fill="#B5332E"/><path fill="none" stroke="#1F3A63" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="M17 7v12m-4-4l4 4 4-4"/>');
// a small hop only
ICON.first.haengerHoch = svg('<path stroke="#232B33" stroke-width="2" d="M12 1v4"/><circle cx="12" cy="8" r="3.5" fill="#B5332E"/><path fill="none" stroke="#1F3A63" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M3 21c3-9 15-9 18 0m0 0l-4.5-1.5M21 21l1-4.8"/>');

// The title's menu, the wardrobe fallback and the modifiers of the endless part.
const line = (d, extra = '') => `<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="${d}"${extra}/>`;
ICON.chapters = svg(line('M5 3h14v18H5zM5 12h14M12 3v18'));
ICON.wishes = svg(line('M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'));
ICON.jumper = svg('<path fill="currentColor" d="M8 3l4 2 4-2 6 5-3 4-2-1v10H7V11l-2 1-3-4z"/>');
ICON.today = svg(line('M4 6h16v15H4zM4 10h16M8 3v5M16 3v5') + '<circle cx="12" cy="15.5" r="2.5" fill="currentColor"/>');
ICON.mod = {
  glatt: svg(line('M3 18h18M6 14l5-8 3 5 2-3 3 6')),
  nebel: svg(line('M4 7h12M7 12h14M3 17h13')),
  eilig: svg('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/>' + line('M12 7v5H8')),
  kerzen: svg('<path fill="currentColor" d="M9 11h6v10H9zM12 2c3 3 3 6 0 7-3-1-3-4 0-7z"/>'),
  broesel: svg(line('M4 9h7l1 4-2 3M14 9h6M4 9v4h5M20 9v4h-5') + '<circle cx="11" cy="20" r="1.6" fill="currentColor"/><circle cx="16" cy="18" r="1.6" fill="currentColor"/>'),
  tief: svg(line('M12 2v9') + '<circle cx="12" cy="16" r="5" fill="currentColor"/>'),
  leicht: svg(line('M5 20c2-10 8-15 15-16-1 9-6 14-13 14M7 18l7-7')),
  magnet: svg(line('M6 4v8a6 6 0 0012 0V4M6 8h3M15 8h3M9 4v8a3 3 0 006 0V4')),
  sieben: svg(line('M7 3h10l-2 18H9zM8 10h8')),
  ruhe: svg(line('M5 6h6l-6 7h6M13 13h6l-6 7h6')),
};

ICON.gear = svg('<g fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100"/><circle cx="12" cy="12" r="6"/></g>');
ICON.close = svg('<path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/>');

ICON.finger = svg('<path fill="#F1E9DA" stroke="#232B33" stroke-width="1.6" stroke-linejoin="round" d="M9 12V4.500a2 2 0 014 0V11l5 1.200c1.300.4 2 1.400 1.800 2.800L19 20c-.3 1.400-1.300 2-2.600 2h-5c-1 0-1.700-.4-2.300-1.200L4.500 15c-1-1.600 1-3.300 2.600-2z"/>');
