import Link from "next/link";
import { Avatar } from "./avatar";
import { ChatIcon } from "./icons";
import { FollowButton } from "./follow-button";
import { VerifiedBadge } from "./verified-badge";

export type PersonRowData = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isAdmin?: boolean;
  bio?: string | null;
  followers?: number;
  isFollowing?: boolean;
};

export function PersonRow({
  person,
  viewerId,
  compact = false,
  showBio = true,
  showMessage = true,
}: {
  person: PersonRowData;
  viewerId: string | null;
  compact?: boolean;
  showBio?: boolean;
  showMessage?: boolean;
}) {
  const isSelf = viewerId === person.id;

  return (
    <div className="flex items-start gap-2.5">
      <Link href={`/u/${person.username}`} className="shrink-0 rounded-full">
        <Avatar
          src={person.avatarUrl}
          alt={person.displayName}
          name={person.displayName}
          size={compact ? 36 : 44}
        />
      </Link>

      <div className="min-w-0 flex-1">
        <Link href={`/u/${person.username}`} className="block">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[13.5px] font-semibold text-ink transition-colors hover:text-accent-soft">
              {person.displayName}
            </span>
            {person.isAdmin ? <VerifiedBadge size={13} /> : null}
          </span>
          <span className="block truncate text-[11.5px] text-muted">
            @{person.username}
            {typeof person.followers === "number" && person.followers > 0
              ? ` · ${person.followers} ${person.followers === 1 ? "подписчик" : "подписчиков"}`
              : ""}
          </span>
        </Link>

        {showBio && person.bio ? (
          <p className="mt-1 line-clamp-2 text-[11.5px] leading-4 text-[var(--color-muted)]">
            {person.bio}
          </p>
        ) : null}
      </div>

      {isSelf ? null : (
        <div className="flex shrink-0 items-center gap-1.5">
          {showMessage ? (
            <Link
              href={`/chats/${person.username}`}
              aria-label={`Написать ${person.displayName}`}
              title="Написать в чат"
              className="grid h-8 w-8 place-items-center rounded-full border border-line/70 text-[var(--color-muted)] transition-colors hover:border-violet/40 hover:text-violet"
            >
              <ChatIcon size={15} />
            </Link>
          ) : null}
          {viewerId ? (
            <FollowButton
              userId={person.id}
              initialFollowing={Boolean(person.isFollowing)}
              size="sm"
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
