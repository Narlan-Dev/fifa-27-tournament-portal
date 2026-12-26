import { useIntl } from 'react-intl';
import { toast } from 'sonner';

import useConfirm from 'components/modal/useConfirm';
import { DEFAULT_PLAYER_NAMES, GROUP_LETTERS, MAX_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS } from 'constants/tournament';
import { drawGroups } from 'domain/draw';
import { formatPatch } from 'domain/format-change';
import { hasAnyScore, isNameTaken, nextPlayerName } from 'domain/tournament';
import useTournament from './useTournament';

import { TournamentConfig, TournamentPatch } from 'types/tournament';

const newDraw = (playerNames: string[], groupCount: number): TournamentPatch => ({
  playerNames,
  groups: drawGroups(playerNames, groupCount),
  groupScores: null,
  knockoutScores: null
});

/** Organizer intentions, with the confirmation and feedback each one needs. */
export default function useTournamentActions() {
  const { formatMessage } = useIntl();
  const confirm = useConfirm();
  const { tournament, commit } = useTournament();

  const message = (id: string, values?: Record<string, string | number>) => formatMessage({ id }, values);
  const confirmation = (key: 'draw' | 'reset' | 'clear' | 'format') => ({
    title: message(`confirm.${key}.title`),
    message: message(`confirm.${key}.message`),
    confirmText: message(`confirm.${key}.action`)
  });

  const addPlayer = () => {
    if (tournament.playerNames.length >= MAX_PLAYERS) return void toast.error(message('roster.maximum', { count: MAX_PLAYERS }));
    void commit(({ playerNames }) => ({ playerNames: [...playerNames, nextPlayerName(playerNames, message('roster.newPlayer'))] }));
  };

  /** Returns false when the name is rejected. Renaming keeps the player's group and scores. */
  const renamePlayer = (index: number, value: string) => {
    const name = value.trim().slice(0, MAX_NAME_LENGTH);
    const previous = tournament.playerNames[index];
    if (!name || name === previous) return false;
    if (isNameTaken(tournament.playerNames, name, index)) {
      toast.error(message('roster.duplicate', { name }));
      return false;
    }
    void commit(({ playerNames, groups }) => {
      const patch: TournamentPatch = { playerNames: playerNames.map((other, i) => (i === index ? name : other)) };
      GROUP_LETTERS.forEach((letter) => {
        const position = groups[letter].indexOf(previous);
        if (position >= 0) patch[`groups/${letter}/${position}`] = name;
      });
      return patch;
    });
    return true;
  };

  const removePlayer = (index: number) => {
    if (tournament.playerNames.length <= MIN_PLAYERS) return void toast.error(message('roster.minimum', { count: MIN_PLAYERS }));
    const name = tournament.playerNames[index];
    void commit(({ playerNames }) => ({ playerNames: playerNames.filter((_, i) => i !== index) }));
    toast(message('roster.removed', { name }), {
      action: {
        label: message('action.undo'),
        onClick: () =>
          void commit(({ playerNames }) => (isNameTaken(playerNames, name) ? null : { playerNames: playerNames.toSpliced(index, 0, name) }))
      }
    });
  };

  const draw = async () => {
    if (hasAnyScore(tournament) && !(await confirm(confirmation('draw')))) return;
    await commit(({ playerNames, config }) => newDraw(playerNames, config.groupCount), { discardEdits: true });
  };

  const resetNames = async () => {
    if (!(await confirm(confirmation('reset')))) return;
    await commit(({ config }) => newDraw([...DEFAULT_PLAYER_NAMES], config.groupCount), { discardEdits: true });
  };

  /** Returns true when the new format is stored. */
  const saveFormat = async (config: TournamentConfig) => {
    const erases = 'knockoutScores' in formatPatch(tournament, config) && hasAnyScore(tournament);
    if (erases && !(await confirm(confirmation('format')))) return false;
    const saved = await commit((current) => formatPatch(current, config), { discardEdits: true });
    if (saved) toast(message('format.saved'));
    return saved;
  };

  const clearScores = async () => {
    if (!(await confirm(confirmation('clear')))) return;
    const saved = await commit(() => ({ groupScores: null, knockoutScores: null }), { discardEdits: true });
    if (saved) toast(message('scores.cleared'));
  };

  return { addPlayer, renamePlayer, removePlayer, draw, resetNames, clearScores, saveFormat };
}
