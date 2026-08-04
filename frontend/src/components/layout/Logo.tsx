// ============================================================================
// SENTIO TRADE — LOGO COMPONENT
// ============================================================================

"use client";

interface LogoProps {
  className?: string;
}

export function Logo({ className = "h-8 w-8" }: LogoProps) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Circle track - slightly open at top-right */}
      <path 
        d="M 76.5 32 C 84.5 45 83 62 72 73 C 58 87 35 87 21 73 C 7 59 7 36 21 22 C 32.5 10.5 50.5 9.5 63 18" 
        stroke="#2d4538" 
        strokeWidth="6" 
        strokeLinecap="round"
      />
      
      <path 
        d="M 17 52 L 28 47 L 41 68 L 68 28" 
        stroke="#f59e0b" 
        strokeWidth="7" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
      
      {/* Red glow path filter */}
      <defs>
        <radialGradient id="redGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
      </defs>
      
      {/* Glowing dot shadow */}
      <circle cx="68" cy="28" r="12" fill="url(#redGlow)" />
      {/* Red peak circle */}
      <circle cx="68" cy="28" r="4.5" fill="#ef4444" />
    </svg>
  );
}
