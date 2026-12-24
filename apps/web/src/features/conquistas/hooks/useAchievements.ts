import { achievements, chooseSkin, playerProfile, type SkinId, SKINS } from "@icle/domain";
import { GAME_STAGES, gameStageStore, useGameStage } from "@global/game/battleScene";
import { MENU_THEMES, menuThemeStore, useMenuTheme } from "@global/game/menuTheme";
import { useStoreActions, useStudyData } from "@global/store/useStore";
import type { GameStageId, MenuThemeId } from "@icle/ui";
import { useMemo } from "react";

/** Mochila & Loja do aventureiro: temas do menu, fases/terrenos, skins, chapéus e conquistas. */
export function useAchievements() {
  const data = useStudyData();
  const { update } = useStoreActions();
  const stage = useGameStage();
  const theme = useMenuTheme();

  const view = useMemo(() => {
    const list = achievements(data);
    const player = playerProfile(data);
    return {
      unlocked: list.filter((a) => a.unlocked).length,
      total: list.length,
      achievements: list.map((a) => ({
        ...a,
        initial: a.title[0],
        progressText: a.unlocked ? "conquistada" : `${a.progress} de ${a.target}`,
      })),
      rank: player.rank,
      level: player.level,
      xp: player.xp,
      nextLevelAt: player.nextLevelAt,
      progress: player.progress,
      hat: player.hat,
      skin: player.skin,
      skins: SKINS.map((s) => ({
        id: s.id,
        name: s.name,
        from: s.from,
        unlocked: player.skins.includes(s.id),
      })),
      stage,
      stages: GAME_STAGES,
      theme,
      themes: MENU_THEMES,
    };
  }, [data, stage, theme]);

  return {
    view,
    choose: (skin: SkinId) => update((d) => chooseSkin(d, skin)),
    chooseStage: (next: GameStageId) => gameStageStore.set(next),
    chooseTheme: (next: MenuThemeId) => menuThemeStore.set(next),
  };
}

export type AchievementsScreen = ReturnType<typeof useAchievements>;
