import { useCallback } from "react";

/**
 * Хук для управления командами и очками
 */
export function useGameTeams(players, teamMode) {
  const buildTeams = useCallback(
    (playersList, mode) => {
      if (!playersList || !playersList.length) return [];

      if (mode === "solo") {
        return playersList.map((p) => ({
          id: p.id,
          name: p.name || "Игрок",
          playerIds: [p.id],
          score: 0,
        }));
      }

      const teamCount = mode === "duo" ? 2 : 3;
      const baseNames =
        mode === "duo" ? ["Команда A", "Команда B"] : ["Команда 1", "Команда 2", "Команда 3"];

      const result = Array.from({ length: teamCount }, (_, i) => ({
        id: `team-${i}`,
        name: baseNames[i],
        playerIds: [],
        score: 0,
      }));

      playersList.forEach((p, idx) => {
        const teamIdx = idx % teamCount;
        result[teamIdx].playerIds.push(p.id);
      });

      return result;
    },
    []
  );

  return { buildTeams };
}

/**
 * Хук для обработки результатов вопроса
 */
export function useQuestionResult(game, teams, currentTeamIndex, gameMode, unlockedCategories) {
  const handleQuestionResult = useCallback(
    (correct, meta) => {
      if (!game || !meta) return;

      const { catIndex, qIndex } = meta;

      if (correct && teams.length) {
        const q = game.categories?.[catIndex]?.questions?.[qIndex] || {};
        const price = Number(q.price) || 100;

        teams.forEach((t, idx) => {
          if (idx === currentTeamIndex) {
            t.score += price;
          }
        });
      }

      if (correct && gameMode === "training") {
        const nextIndex = catIndex + 1;
        if (
          game.categories &&
          game.categories[nextIndex] &&
          !unlockedCategories.includes(nextIndex)
        ) {
          unlockedCategories.push(nextIndex);
        }
      }
    },
    [game, teams, currentTeamIndex, gameMode, unlockedCategories]
  );

  return handleQuestionResult;
}
