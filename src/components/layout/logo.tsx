import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  variant?: "default" | "light";
  reload?: boolean;
}

export function Logo({ className, iconOnly = false, variant = "default", reload = false }: LogoProps) {
  const handleClick = (e: React.MouseEvent) => {
    if (reload) {
      e.preventDefault();
      window.location.href = "/";
    }
  };

  return (
    <Link
      href="/"
      onClick={handleClick}
      className={cn("flex items-center gap-3", className)}
    >
      <Image
        src="/logo.webp"
        alt="Rhapsody Omega Force"
        width={36}
        height={36}
        className="h-9 w-auto shrink-0"
      />
      {!iconOnly && (
        <span
          className={cn(
            "whitespace-nowrap text-base font-medium tracking-[-0.01em]",
            variant === "light" ? "text-white" : "text-gray-950"
          )}
        >
          Rhapsody Omega Force
        </span>
      )}
    </Link>
  );
}
