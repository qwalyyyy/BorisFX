import { useEffect, useState } from "react";

/**
 * Хук для управления командами в зависимости от режима игры
 * @param {Array} players - Список игроков
 * @param {"solo" | "duo" | "squad"} teamMode - Режим команд
 * @returns {[Array, Function]} Команды и функция для их обновления
 */
export default function useTeams(players, teamMode) {
  const [teams, setTeams] = useState([]);

  useEffect(() => {
    if (!players.length) {
      setTeams([]);
      return;
    }

    if (teamMode === "solo") {
      setTeams(
        players.map((p) => ({
          id: p.id,
          name: p.name || "Игрок",
          playerIds: [p.id],
          score: 0,
        }))
      );
      return;
    }

    const teamCount = teamMode === "duo" ? 2 : 3;
    const newTeams = Array.from({ length: teamCount }, (_, i) => ({
      id: `team-${i}`,
      name: `Команда ${i + 1}`,
      playerIds: [],
      score: 0,
    }));

    players.forEach((p, i) => {
      newTeams[i % teamCount].playerIds.push(p.id);
    });

    setTeams(newTeams);
  }, [players, teamMode]);

  return [teams, setTeams];
}
