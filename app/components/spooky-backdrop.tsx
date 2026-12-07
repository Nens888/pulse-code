import { GhostIcon, PumpkinIcon } from "./icons";

/**
 * Едва заметный фон для темы «Хэллоуин»: лунное свечение, парящие призраки и
 * пара тыкв. Слой декоративный — не перехватывает клики и скрыт от скринридеров,
 * а для классической темы полностью убирается через CSS.
 */
export function SpookyBackdrop() {
  return (
    <div aria-hidden="true" className="spooky-backdrop">
      <div className="spooky-moon" />

      <GhostIcon
        size={210}
        strokeWidth={0.45}
        className="spooky-ghost spooky-ghost-a"
      />
      <GhostIcon
        size={148}
        strokeWidth={0.55}
        className="spooky-ghost spooky-ghost-b"
      />
      <GhostIcon
        size={96}
        strokeWidth={0.7}
        className="spooky-ghost spooky-ghost-c"
      />

      <PumpkinIcon
        size={76}
        strokeWidth={0.7}
        className="spooky-pumpkin spooky-pumpkin-a"
      />
      <PumpkinIcon
        size={54}
        strokeWidth={0.85}
        className="spooky-pumpkin spooky-pumpkin-b"
      />
    </div>
  );
}
