import { achievements, chooseSkin, playerProfile, type SkinId, SKINS } from "@icle/domain";
import { BATTLE_SCENES, type BattleSceneId, battleSceneStore, useBattleScene } from "@global/game/battleScene";
import { useStoreActions, useStudyData } from "@global/store/useStore";
import { useMemo } from "react";

/** Mochila do aventureiro (skins, chapéus, cenários de batalha) e mural de conquistas. */
export function useAchievements() {
  const data = useStudyData();
  const { update } = useStoreActions();
  const scene = useBattleScene();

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
      scene,
      scenes: BATTLE_SCENES,
    };
  }, [data, scene]);

  return {
    view,
    choose: (skin: SkinId) => update((d) => chooseSkin(d, skin)),
    chooseScene: (next: BattleSceneId) => battleSceneStore.set(next),
  };
}

export type AchievementsScreen = ReturnType<typeof useAchievements>;
