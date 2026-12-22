const list = (value) => (Array.isArray(value) ? value.map((item) => String(item ?? '')) : []);

/** Converts the old data/db.json (Portuguese keys) to the current tournament shape. */
export function fromLegacyDatabase({ state }) {
  if (!state?.nomesJogadores?.length) throw new Error('arquivo sem a lista de jogadores');

  const byGroup = (source) =>
    Object.fromEntries(
      ['A', 'B', 'C', 'D'].map((letter) => [letter, list(source?.[letter])]).filter(([, items]) => items.length)
    );

  return {
    playerNames: list(state.nomesJogadores),
    groups: byGroup(state.gruposTimes),
    groupScores: byGroup(state.placaresGrupos),
    knockoutScores: Object.fromEntries(Object.entries(state.placaresMata ?? {}).filter(([, score]) => score))
  };
}
