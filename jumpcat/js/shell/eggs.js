// Date dependent surprises.
export const EGG_IDS = ['titel', 'bauch', 'heiligabend', 'nikolaus', 'silvester', 'neujahr', 'juli', 'herbst', 'nacht', 'tastatur', 'schlitten', 'maus'];

export function eggsFor(date) {
  const m = date.getMonth() + 1, d = date.getDate(), h = date.getHours();
  return {
    heiligabend: m === 12 && d === 24,
    nikolaus: m === 12 && d === 6,
    silvester: m === 12 && d === 31,
    neujahr: m === 1 && d === 1,
    nacht: h === 3,
    juli: m >= 6 && m <= 8,
    herbst: m === 9 || m === 10 || (m === 11 && d <= 15),
  };
}
