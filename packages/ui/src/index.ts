export { Art, type ArtKey, artUrl } from "./art";
export { Badge } from "./components/Badge";
export { BlockCard, type BlockState, toRoman } from "./components/BlockCard";
export { BottomSheet } from "./components/BottomSheet";
export { Button, buttonClass } from "./components/Button";
export { CountUp } from "./components/CountUp";
export { useCountUp } from "./hooks/motion";
export { useRpgEntrance } from "./hooks/useRpgMotion";
export { CheckBox } from "./components/CheckBox";
export { Chip } from "./components/Chip";
export { ContractRow } from "./components/ContractRow";
export { Crest, subjectBackground, subjectFill, subjectInitials } from "./components/Crest";
export { Field } from "./components/Field";
export { Icon, type IconName } from "./components/Icon";
export { IconButton } from "./components/IconButton";
export { ListRow } from "./components/ListRow";
export {
  CodexCursor,
  type CodexTabColor,
  codexTabClass,
  NavItemContent,
  navItemClass,
  TabItemContent,
  tabItemClass,
} from "./components/NavItem";
export { Notice } from "./components/Notice";
export { Pennant } from "./components/Pennant";
export { type Hat, Mascot, type Pose, type Skin } from "./components/Mascot";
export { PixelHeroFace, PixelWorldCanvas, type PixelWorldProps } from "./components/PixelWorldCanvas";
export { Portrait } from "./components/Portrait";
export { DatePlate } from "./components/DatePlate";
export { Resource } from "./components/Resource";
export { Ribbon } from "./components/Ribbon";
export { CornerVines, FlourishHeading, QuestIcon, RoughFrame, RpgPointer, StageIcon } from "./components/RpgDecor";
export { SelectField } from "./components/SelectField";
export { Sheet } from "./components/Sheet";
export { SheetHead } from "./components/SheetHead";
export { Stamp } from "./components/Stamp";
export { Stars } from "./components/Stars";
export { SubjectAttribute } from "./components/SubjectAttribute";
export { Tag } from "./components/Tag";
export { TextAreaField } from "./components/TextAreaField";
export { XpBar } from "./components/XpBar";
export {
  getSceneContract,
  SCENE_REGISTRY,
  type SceneContract,
  type SceneIconKind,
  type SceneLayerSpec,
  type SceneRect,
} from "./scenes";
export {
  ART_CATALOG,
  CHARACTER_MODELS,
  type CharacterModelId,
  type CharacterModelSpec,
  getCharacterFaceUrl,
  getCharacterModel,
  getCharacterSpriteUrl,
  getHatSpriteUrl,
  HAT_CATALOG,
  type HatCatalogEntry,
  SKIN_CATALOG,
  type SkinCatalogEntry,
  SPRITE_SIZE,
  type SpriteAnimName,
  type SpriteAnimSpec,
} from "./sprites";
export {
  applyThemeToDocument,
  type CosmeticTier,
  GAME_STAGES,
  type GameStageId,
  type GameStageOption,
  getGameStage,
  getMenuTheme,
  isGameStageId,
  isMenuThemeId,
  MENU_THEMES,
  type MenuThemeId,
  type MenuThemeOption,
  type RGB,
} from "./themes";

/** Classe de link em texto, para usar com o `Link` do roteador. */
export const textLinkClass =
  "font-bold text-teal-strong underline decoration-2 underline-offset-2 hover:text-ink";
