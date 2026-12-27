export const TOTAL_ROUNDS = 8;
export const INITIAL_RESOURCES = Object.freeze({ people: 60, treasury: 60, army: 60, faith: 60 });

export const DECISIONS = Object.freeze([
  {
    id: 'harvest',
    title: 'Zbiory w dolinie',
    text: 'Chłopi proszą o pomoc przed nadchodzącą zimą.',
    options: {
      left: { label: 'Pomóc ludowi', effects: { people: 15, treasury: -10, faith: 5 } },
      right: { label: 'Zwiększyć podatek', effects: { people: -10, treasury: 15, army: 5 } },
    },
  },
  {
    id: 'border',
    title: 'Napięcie na granicy',
    text: 'Sąsiedzi żądają odpowiedzi na prowokacje.',
    options: {
      left: { label: 'Negocjować pokój', effects: { army: -10, faith: 10, people: 5 } },
      right: { label: 'Wzmocnić straż', effects: { army: 15, treasury: -10, people: -5 } },
    },
  },
  {
    id: 'plague',
    title: 'Zaraza w mieście',
    text: 'Lekarze potrzebują decyzji natychmiast.',
    options: {
      left: { label: 'Otworzyć szpitale', effects: { treasury: -15, people: 15, faith: 5 } },
      right: { label: 'Zamknąć miasto', effects: { people: -10, army: 5, treasury: 5 } },
    },
  },
  {
    id: 'temple',
    title: 'Nowa świątynia',
    text: 'Kapłani i nauczyciele czekają na Twoją decyzję.',
    options: {
      left: { label: 'Finansować świątynię', effects: { treasury: -15, faith: 15, people: -5 } },
      right: { label: 'Budować szkołę', effects: { treasury: -10, people: 10, faith: -5 } },
    },
  },
  {
    id: 'trade',
    title: 'Handlarze u bram',
    text: 'Obcy kupcy oferują bogactwo i nowe kontakty.',
    options: {
      left: { label: 'Otworzyć port', effects: { treasury: 15, people: 5, faith: -5 } },
      right: { label: 'Chronić rzemieślników', effects: { people: 10, treasury: -5, army: 5 } },
    },
  },
  {
    id: 'revolt',
    title: 'Bunt na placu',
    text: 'Tłum domaga się zmian, a straż czeka na rozkaz.',
    options: {
      left: { label: 'Ustąpić ludowi', effects: { people: 15, army: -10, treasury: -5 } },
      right: { label: 'Tłumić bunt', effects: { army: 10, people: -15, faith: -5 } },
    },
  },
  {
    id: 'envoy',
    title: 'Obcy posłaniec',
    text: 'Posłaniec przynosi propozycję sojuszu.',
    options: {
      left: { label: 'Przyjąć sojusz', effects: { army: 10, faith: -5, treasury: 5 } },
      right: { label: 'Odmówić', effects: { faith: 10, army: -5, people: 5 } },
    },
  },
  {
    id: 'festival',
    title: 'Ostatni festyn',
    text: 'Miasto prosi o świętowanie przed trudnymi czasami.',
    options: {
      left: { label: 'Wielki festyn', effects: { people: 10, faith: 10, treasury: -15 } },
      right: { label: 'Oszczędności dla skarbu', effects: { treasury: 15, people: -5, faith: -5 } },
    },
  },
]);

function clamp(value) {
  return Math.max(0, Math.min(100, value));
}

function isLost(resources) {
  return Object.values(resources).some((value) => value <= 0 || value >= 100);
}

function scoreFor(resources) {
  const values = Object.values(resources);
  const spread = Math.max(...values) - Math.min(...values);
  return 10 + Math.max(0, 10 - Math.floor(spread / 10));
}

export function createDynastyState(random = Math.random) {
  return {
    resources: { ...INITIAL_RESOURCES },
    round: 0,
    score: 0,
    status: 'playing',
    decision: DECISIONS[Math.floor(random() * DECISIONS.length)],
  };
}

export function chooseOption(state, side, random = Math.random) {
  if (state.status !== 'playing') return state;
  const option = state.decision.options[side];
  if (!option) throw new Error(`Nieznana opcja: ${side}`);

  const resources = Object.fromEntries(
    Object.entries(state.resources).map(([key, value]) => [key, clamp(value + (option.effects[key] || 0))]),
  );
  const round = state.round + 1;
  const status = isLost(resources) ? 'lost' : round >= TOTAL_ROUNDS ? 'won' : 'playing';
  const decision = status === 'playing' ? DECISIONS[Math.floor(random() * DECISIONS.length)] : state.decision;

  return {
    ...state,
    resources,
    round,
    score: state.score + scoreFor(resources),
    status,
    decision,
  };
}
