/** Быстрый набор реакций, доступный в меню сообщения. */
export const CHAT_REACTION_EMOJI = ["❤️", "🔥", "😂", "👍", "😢", "🎉"] as const;

export type ChatReactionEmoji = (typeof CHAT_REACTION_EMOJI)[number];

export function isChatReactionEmoji(value: string): value is ChatReactionEmoji {
  return (CHAT_REACTION_EMOJI as readonly string[]).includes(value);
}
