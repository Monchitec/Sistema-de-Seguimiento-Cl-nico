import type { SVGProps } from "react";

export function SingleFootIcon({
  className,
  ...props
}: SVGProps<SVGSVGElement> & { strokeWidth?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Dedo gordo */}
      <ellipse cx="7.4" cy="4.2" rx="1.65" ry="2.2" />
      {/* Segundo dedo */}
      <ellipse cx="10.8" cy="3.6" rx="1.1" ry="1.65" />
      {/* Tercer dedo */}
      <ellipse cx="13.5" cy="4.3" rx="0.95" ry="1.45" />
      {/* Cuarto dedo */}
      <ellipse cx="15.8" cy="5.5" rx="0.85" ry="1.25" />
      {/* Quinto dedo */}
      <ellipse cx="17.7" cy="7.2" rx="0.75" ry="1.05" />
      {/* Planta y talón del pie */}
      <path d="M11.6 6.4c3.3 0 6.1 2.1 6.1 5 0 1.8-.9 3.3-2.1 4.4-.9.8-1.4 1.6-1.4 2.8 0 1.9-1.3 3.4-3.1 3.4s-3.1-1.4-3.1-3.3c0-1.3-.3-2.4-.9-3.6-.8-1.5-1.3-2.9-1.3-4.3 0-2.6 2.5-4.4 5.8-4.4Z" />
    </svg>
  );
}
