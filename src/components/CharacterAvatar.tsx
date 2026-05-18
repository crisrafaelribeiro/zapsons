import { characterColor, characterInitials } from "@/lib/format";

interface Props {
  name: string;
  imageUrl?: string | null;
  size?: number;
  className?: string;
}

export function CharacterAvatar({ name, imageUrl, size = 56, className = "" }: Props) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        className={`rounded-2xl object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  const bg = characterColor(name);
  return (
    <div
      className={`flex items-center justify-center rounded-2xl font-semibold text-white ${className}`}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${bg}, color-mix(in oklab, ${bg} 60%, black))`,
        fontSize: size * 0.36,
      }}
      aria-hidden
    >
      {characterInitials(name)}
    </div>
  );
}
