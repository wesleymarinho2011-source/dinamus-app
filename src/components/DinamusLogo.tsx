import React from "react";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "color" | "gold" | "white" | "dark";
  bgContext?: "light" | "dark";
}

export default function DinamusLogo({ className = "", size = "md", variant = "color", bgContext = "dark" }: LogoProps) {
  const sizeClasses = {
    sm: "h-8",
    md: "h-14",
    lg: "h-24",
    xl: "h-36"
  };

  // Corporate design parameters for the pixel-perfect emblem
  const cx = 104;
  const cy = 92;
  const r = 21;
  const R = 47;

  // Exact sector angles for the 6 radiating sunburst rays matching the official layout
  const raysData = [
    { a1: 180, a2: 158 },
    { a1: 154, a2: 132 },
    { a1: 128, a2: 106 },
    { a1: 102, a2: 81 },
    { a1: 77, a2: 56 },
    { a1: 52, a2: 30 }
  ];

  // Mathematical vector path generator for pristine radiating lines without typos
  const rayPaths = raysData.map(({ a1, a2 }) => {
    const r1 = (a1 * Math.PI) / 180;
    const r2 = (a2 * Math.PI) / 180;
    
    const ix1 = cx + r * Math.cos(r1);
    const iy1 = cy - r * Math.sin(r1);
    const ox1 = cx + R * Math.cos(r1);
    const oy1 = cy - R * Math.sin(r1);
    
    const ix2 = cx + r * Math.cos(r2);
    const iy2 = cy - r * Math.sin(r2);
    const ox2 = cx + R * Math.cos(r2);
    const oy2 = cy - R * Math.sin(r2);
    
    return `M ${ix1.toFixed(2)} ${iy1.toFixed(2)} L ${ox1.toFixed(2)} ${oy1.toFixed(2)} A ${R} ${R} 0 0 1 ${ox2.toFixed(2)} ${oy2.toFixed(2)} L ${ix2.toFixed(2)} ${iy2.toFixed(2)} A ${r} ${r} 0 0 0 ${ix1.toFixed(2)} ${iy1.toFixed(2)} Z`;
  });

  // Color Definitions matching the requested official corporate palette
  const getGradientsAndColors = () => {
    switch (variant) {
      case "gold":
        return {
          sunStart: "#F2BB13",
          sunEnd: "#F28F16",
          leafStart: "#F2BB13",
          leafEnd: "#F2A71B",
          curveStart: "#F2A71B",
          curveEnd: "#F28F16",
          textMain: "#F2BB13",
          textSub: "#F2A71B"
        };
      case "white":
        return {
          sunStart: "#FFFFFF",
          sunEnd: "#E5E7EB",
          leafStart: "#FFFFFF",
          leafEnd: "#D1D5DB",
          curveStart: "#FFFFFF",
          curveEnd: "#E5E7EB",
          textMain: "#FFFFFF",
          textSub: "#E5E7EB"
        };
      case "dark":
        return {
          sunStart: "#0D0D0D",
          sunEnd: "#1A1A1A",
          leafStart: "#0D0D0D",
          leafEnd: "#262626",
          curveStart: "#0D0D0D",
          curveEnd: "#1A1A1A",
          textMain: "#0D0D0D",
          textSub: "#1A1A1A"
        };
      case "color":
      default:
        return {
          sunStart: "#F2BB13",   // Amarelo principal (#F2BB13)
          sunEnd: "#F28F16",     // Laranja (#F28F16)
          leafStart: "#99C221",   // Fresh lime-green top (gradient start)
          leafEnd: "#1A853D",     // Forest green bottom (gradient end)
          curveStart: "#177DA6",  // Azul principal (#177DA6)
          curveEnd: "#0f5d7d",    // Elegant shade of blue for 3D vector depth
          textMain: "#177DA6",    // Azul principal (#177DA6)
          textSub: "rgba(23, 125, 166, 0.8)" // #177DA6 com 80% de opacidade
        };
    }
  };

  const scheme = getGradientsAndColors();
  
  // Create a stable deterministic ID based on props to prevent SVG defs collision
  // and resolve html2canvas cloning/rendering errors
  const uniqueId = `dinamus-logo-${variant}-${bgContext}`;

  const svgContent = `
<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 240 200"
  fill="none"
>
  <defs>
    <linearGradient id="sun-gradient-${uniqueId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${scheme.sunStart}" />
      <stop offset="100%" stop-color="${scheme.sunEnd}" />
    </linearGradient>

    <linearGradient id="leaf-gradient-${uniqueId}" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="${scheme.leafStart}" />
      <stop offset="100%" stop-color="${scheme.leafEnd}" />
    </linearGradient>

    <linearGradient id="blue-gradient-${uniqueId}" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${scheme.curveStart}" />
      <stop offset="100%" stop-color="${scheme.curveEnd}" />
    </linearGradient>

    <clipPath id="sunburst-left-clip-${uniqueId}">
      <rect x="64" y="10" width="150" height="150" />
    </clipPath>
    
    <filter id="logoSubtleShadow-${uniqueId}" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="1" dy="1.5" stdDeviation="2.5" flood-opacity="0.1" />
    </filter>
  </defs>

  <g filter="url(#logoSubtleShadow-${uniqueId})">
    <g clip-path="url(#sunburst-left-clip-${uniqueId})">
      ${rayPaths.map((pathStr) => `<path d="${pathStr}" fill="url(#sun-gradient-${uniqueId})" />`).join("")}
    </g>

    <circle
      cx="${cx}"
      cy="${cy}"
      r="17"
      fill="url(#sun-gradient-${uniqueId})"
    />

    <path
      d="M 64 142 C 64 168, 88 178, 120 178 C 155 178, 172 152, 172 118 C 172 88, 150 78, 140 78 C 122 78, 95 105, 64 142 Z M 86 142 C 106 118, 125 95, 137 92 C 145 105, 154 118, 154 128 C 154 142, 140 158, 120 158 C 100 158, 86 150, 86 142 Z"
      fill="url(#blue-gradient-${uniqueId})"
      fill-rule="evenodd"
    />

    <path
      d="M 64 142 C 75 142, 95 118, 120 98 C 135 82, 145 70, 152 66 C 165 42, 182 34, 182 34 C 182 34, 180 55, 168 72 C 158 80, 140 92, 130 100 C 105 125, 85 142, 64 142 Z"
      fill="url(#leaf-gradient-${uniqueId})"
    />

    <path
      d="M 182 34 C 176 44, 168 52, 156 58 C 165 53, 174 45, 182 34 Z"
      fill="#FFF59D"
      opacity="0.85"
    />

    <path
      d="M 148 70 C 156 64, 168 52, 182 34"
      stroke="#FFFFFF"
      stroke-width="1.2"
      stroke-linecap="round"
      opacity="0.5"
    />
  </g>
</svg>
  `.trim();

  // Safe and ultra-reliable runtime conversion from string to Base64 data URI
  const base64Svg = typeof btoa !== "undefined" ? btoa(unescape(encodeURIComponent(svgContent))) : "";
  const svgImgDataUrl = `data:image/svg+xml;base64,${base64Svg}`;

  return (
    <div id="dinamus-logo" className={`flex flex-col items-center justify-center text-center select-none logo ${className}`}>
      {/* Complete High-Fidelity Vector Representation of the DINAMUS EMBLEM rendered as a static img tag to avoid html2canvas cloning & gradient/filter issues */}
      <img
        src={svgImgDataUrl}
        className={`${sizeClasses[size]} w-auto dinamus-logo-emblem`}
        alt="DINAMUS Logo Emblem"
        style={{
          printColorAdjust: "exact",
          WebkitPrintColorAdjust: "exact"
        }}
      />

      {/* Typography matches exactly the font structure and colors with refined professional tracking */}
      <h1
        id="dinamus-text-brand"
        className={`mt-2 font-display font-black tracking-[0.05em] uppercase leading-none w-full ${
          variant === "white" ? "!text-white" : (variant === "gold" ? "!text-[#F2BB13]" : (bgContext === "light" ? "!text-[#177DA6]" : "!text-white"))
        }`}
        style={{
          fontSize: size === "sm" ? "1.02rem" : size === "md" ? "1.55rem" : size === "lg" ? "2.15rem" : "2.85rem",
          textShadow: "0 1px 3px rgba(0,0,0,0.15)"
        }}
      >
        DINAMUS
      </h1>
      <p
        id="dinamus-text-sub"
        className={`mt-1.5 font-sans font-extrabold tracking-[0.08em] uppercase leading-none ${
          variant === "white" ? "!text-white/75" : (variant === "gold" ? "!text-[#F2A71B]" : (bgContext === "light" ? "!text-[#177DA6]/80" : "!text-[#0B93C4]"))
        }`}
        style={{
          fontSize: size === "sm" ? "0.45rem" : size === "md" ? "0.65rem" : size === "lg" ? "0.78rem" : "0.98rem",
          textShadow: "0 1px 2px rgba(0,0,0,0.12)"
        }}
      >
        ENERGIA SOLAR
      </p>
    </div>
  );
}
