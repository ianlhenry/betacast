type AppLogoVariant = "full" | "icon";

interface AppLogoProps {
  variant?: AppLogoVariant;
  className?: string;
}

export function AppLogo({ variant = "full", className }: AppLogoProps) {
  const src =
    variant === "icon" ? "/betacast-icon.png" : "/betacast-logo.png";

  const classes = ["app-logo", className ?? `app-logo--${variant}`]
    .filter(Boolean)
    .join(" ");

  return (
    <img
      src={src}
      alt="BetaCast"
      className={classes}
      decoding="async"
    />
  );
}
