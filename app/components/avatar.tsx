import Image from "next/image";

type AvatarProps = {
  src?: string | null;
  alt: string;
  name?: string;
  size?: number;
  online?: boolean;
  className?: string;
  /** Responsive sizing; when provided, takes over from the fixed size. */
  sizeClassName?: string;
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function Avatar({
  src,
  alt,
  name,
  size = 52,
  online,
  className = "",
  sizeClassName,
}: AvatarProps) {
  return (
    <span
      className={`relative inline-flex shrink-0 ${sizeClassName ?? ""} ${className}`}
      style={sizeClassName ? undefined : { width: size, height: size }}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          width={size}
          height={size}
          unoptimized={src.startsWith("blob:")}
          className="h-full w-full rounded-full object-cover"
        />
      ) : (
        <span
          className={`grid h-full w-full place-items-center rounded-full bg-[var(--color-elevated)] font-semibold text-[var(--color-soft)] ${
            sizeClassName ? "text-[15px]" : ""
          }`}
          style={
            sizeClassName ? undefined : { fontSize: Math.round(size * 0.34) }
          }
          aria-label={alt}
          role="img"
        >
          {getInitials(name ?? alt)}
        </span>
      )}
      {online ? (
        <span
          className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-[2.5px] border-[var(--color-card)] bg-[#4ee08b]"
          aria-label="В сети"
        />
      ) : null}
    </span>
  );
}
