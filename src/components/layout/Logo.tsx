import logoSrc from "@/assets/logo-ibvc.png";

export function Logo({ size = 44, showText = true }: { size?: number; showText?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src={logoSrc}
        alt="Família IBVC"
        width={size}
        height={size}
        className="object-contain transition-all duration-200 hover:scale-[1.04]"
        style={{
          height: size,
          width: size,
          filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.10))",
        }}
      />
      {showText && (
        <span className="font-bold text-lg text-primary leading-tight tracking-tight">
          Família <span className="text-secondary">IBVC</span>
        </span>
      )}
    </div>
  );
}
