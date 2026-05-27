import React from "react";
import { Proposal } from "../types";
import DinamusLogo from "./DinamusLogo";

interface PdfDocumentProps {
  proposal: Proposal;
  yearlyFlows: Array<{
    ano: number;
    economiaAnual: number;
    geracaoAnual: number;
    custoSemSistema: number;
    custoComSistema: number;
    economiaAcumulada: number;
    caixaLiquido: number;
  }>;
}

// Format currency in Reais (R$)
const formatBRL = (val: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(val);
};

// Format large numbers with thousands separators
const formatNumber = (val: number) => {
  return new Intl.NumberFormat("pt-BR").format(val);
};

export default function PdfDocument({ proposal, yearlyFlows }: PdfDocumentProps) {
  const { cliente, sistema, modulo, inversor, financeiro, empresa } = proposal;

  // Monthly variations for the generation chart to look natural and realistic:
  // Dec, Jan, Feb are high summer generation in Brazil. Jun, Jul are winter (lower).
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const generationWeights = [1.12, 1.08, 0.98, 0.88, 0.80, 0.72, 0.75, 0.85, 0.95, 1.02, 1.08, 1.15];

  // Calculate monthly arrays to plot
  const monthlyData = months.map((month, idx) => {
    const consumo = sistema.consumoMensal;
    const geracao = Math.round(sistema.geracaoMensal * generationWeights[idx]);
    return { month, consumo, geracao };
  });

  // Flow data for 25 years chart coordinates scaling
  const maxSavings = yearlyFlows[24]?.economiaAcumulada || 100000;
  const initialCost = financeiro.valorSistema;
  
  // Plot coordinates for 25 years line chart
  const paddingX = 50;
  const paddingY = 30;
  const chartW = 580;
  const chartH = 150;

  const points = [{ ano: 0, valor: -initialCost }, ...yearlyFlows.map(f => ({ ano: f.ano, valor: f.caixaLiquido }))];
  
  const getX = (ano: number) => paddingX + (ano / 25) * chartW;
  const getY = (val: number) => {
    const totalRange = maxSavings - (-initialCost);
    const fraction = (val - (-initialCost)) / totalRange;
    return paddingY + chartH - (fraction * chartH);
  };

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${getX(p.ano)} ${getY(p.valor)}`).join(" ");
  const chartBottomY = getY(-initialCost);
  const areaPath = `${linePath} L ${getX(25)} ${chartBottomY} L ${getX(0)} ${chartBottomY} Z`;

  // Standard services list for Page 4
  const servicos = [
    { title: "Engenharia & Parecer de Acesso", desc: "Elaboração de projetos elétricos, diagramas e memorial descritivo assinado por Engenheiro Responsável (emissão da ART)." },
    { title: "Gestão Junto à Concessionária", desc: "Trâmite completo de solicitação, vistoria e homologação com a concessionária de energia (Neoenergia Pernambuco, Enel, CPFL, etc.)." },
    { title: "Estruturas de Alta Resistência", desc: "Instalação de trilhos e fixadores de alumínio reforçado com parafusos de inox, resistente aos ventos mais intensos." },
    { title: "Dispositivos de Segurança StringBox", desc: "Fornecimento de dps contra surto elétrico e chave seccionadora CC garantindo proteção extrema." },
    { title: "Monitoramento por Aplicativo", desc: "Ativação de módulo WiFi para acompanhamento gráfico da geração de energia em tempo real na tela do seu smartphone." }
  ];

  // mini-emblem logo for page footers
  const renderFooterEmblem = () => (
    <svg className="w-5 h-5 text-[#177DA6]/80 fill-none" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="10" fill="currentColor" />
      <path d="M 40 25 C 50 15, 60 15, 70 25" stroke="#F2BB13" strokeWidth="6" strokeLinecap="round" />
      <path d="M 30 75 C 50 85, 70 85, 80 75" stroke="#177DA6" strokeWidth="6" strokeLinecap="round" />
      <path d="M 15 50 C 15 35, 25 25, 40 25" stroke="#99C221" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );

  // Watermark
  const renderWatermark = () => {
    const cx = 104;
    const cy = 92;
    const r = 21;
    const R = 47;
    const raysData = [
      { a1: 180, a2: 158 },
      { a1: 154, a2: 132 },
      { a1: 128, a2: 106 },
      { a1: 102, a2: 81 },
      { a1: 77, a2: 56 },
      { a1: 52, a2: 30 }
    ];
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

    return (
      <div 
        className="absolute pointer-events-none select-none z-0 inset-0 flex items-center justify-center opacity-[0.035]"
        style={{ transform: "scale(1.95)" }}
      >
        <svg
          className="w-80 h-auto"
          viewBox="0 0 240 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="wm-sun-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F2BB13" />
              <stop offset="100%" stopColor="#F28F16" />
            </linearGradient>

            <linearGradient id="wm-leaf-gradient" x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#99C221" />
              <stop offset="100%" stopColor="#1A853D" />
            </linearGradient>

            <linearGradient id="wm-blue-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#177DA6" />
              <stop offset="100%" stopColor="#0b93c4" />
            </linearGradient>

            <clipPath id="wm-sunburst-left-clip">
              <rect x="64" y="10" width="150" height="150" />
            </clipPath>
          </defs>

          <g clipPath="url(#wm-sunburst-left-clip)">
            {rayPaths.map((pathStr, idx) => (
              <path key={idx} d={pathStr} fill="url(#wm-sun-gradient)" />
            ))}
          </g>

          <circle cx={cx} cy={cy} r={17} fill="url(#wm-sun-gradient)" />

          <path
            d="M 64 142 C 64 168, 88 178, 120 178 C 155 178, 172 152, 172 118 C 172 88, 150 78, 140 78 C 122 78, 95 105, 64 142 Z"
            fill="url(#wm-blue-gradient)"
            fillRule="evenodd"
          />
          <path
            d="M 86 142 C 106 118, 125 95, 137 92 C 145 105, 154 118, 154 128 C 154 142, 140 158, 120 158 C 100 158, 86 150, 86 142 Z"
            fill="#FFFFFF"
          />

          <path
            d="M 64 142 C 75 142, 95 118, 120 98 C 135 82, 145 70, 152 66 C 165 42, 182 34, 182 34 C 182 34, 180 55, 168 72 C 158 80, 140 92, 130 100 C 105 125, 85 142, 64 142 Z"
            fill="url(#wm-leaf-gradient)"
          />

          <path
            d="M 182 34 C 176 44, 168 52, 156 58 C 165 53, 174 45, 182 34 Z"
            fill="#FFF59D"
            opacity="0.85"
          />

          <path
            d="M 148 70 C 156 64, 168 52, 182 34"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
      </div>
    );
  };

  const renderMicroLogo = () => (
    <div className="flex items-center gap-2">
      <svg className="w-5 h-5" viewBox="0 0 240 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="104" cy="92" r="17" fill="#F2BB13" />
        <path d="M 64 142 C 64 168, 88 178, 120 178 C 155 178, 172 152, 172 118 C 172 88, 150 78, 140 78 C 122 78, 95 105, 64 142 Z M 86 142 C 106 118, 125 95, 137 92 C 145 105, 154 118, 154 128 C 154 142, 140 158, 120 158 C 100 158, 86 150, 86 142 Z" fill="#177DA6" fillRule="evenodd" />
        <path d="M 64 142 C 75 142, 95 118, 120 98 C 135 82, 145 70, 152 66 C 165 42, 182 34, 182 34 C 182 34, 180 55, 168 72 C 158 80, 140 92, 130 100 C 105 125, 85 142, 64 142 Z" fill="#99C221" />
      </svg>
      <div className="text-left font-sans flex flex-col justify-center leading-none">
        <span className="font-display font-black text-[10.5px] tracking-wide text-[#177DA6] uppercase block">DINAMUS</span>
        <span className="text-[6.5px] font-sans font-extrabold text-[#F2BB13] tracking-[0.05em] block mt-0.5 uppercase">ENERGIA SOLAR</span>
      </div>
    </div>
  );

  const renderSolarPanelImage = () => (
    <svg className="w-16 h-24 shrink-0 rounded border border-zinc-700 bg-zinc-950 shadow-md" viewBox="0 0 100 150" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="panelGloss" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" stopOpacity="0.8" />
          <stop offset="30%" stopColor="#0B132B" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#1C2541" stopOpacity="1" />
        </linearGradient>
        <linearGradient id="glassSheen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.15" />
          <stop offset="25%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="100" height="150" fill="url(#panelGloss)" rx="2" />
      <rect x="1" y="1" width="98" height="148" fill="none" stroke="#64748b" strokeWidth="1.5" rx="2" />
      <line x1="20" y1="2" x2="20" y2="148" stroke="#334155" strokeWidth="0.8" />
      <line x1="40" y1="2" x2="40" y2="148" stroke="#334155" strokeWidth="0.8" />
      <line x1="60" y1="2" x2="60" y2="148" stroke="#334155" strokeWidth="0.8" />
      <line x1="80" y1="2" x2="80" y2="148" stroke="#334155" strokeWidth="0.8" />
      
      <line x1="2" y1="25" x2="98" y2="25" stroke="#334155" strokeWidth="0.8" />
      <line x1="2" y1="50" x2="98" y2="50" stroke="#334155" strokeWidth="0.8" />
      <line x1="2" y1="75" x2="98" y2="75" stroke="#334155" strokeWidth="0.8" />
      <line x1="2" y1="100" x2="98" y2="100" stroke="#334155" strokeWidth="0.8" />
      <line x1="2" y1="125" x2="98" y2="125" stroke="#334155" strokeWidth="0.8" />
      
      <polygon points="2,2 50,2 2,90" fill="url(#glassSheen)" />
      <polygon points="50,148 98,148 98,80" fill="url(#glassSheen)" opacity="0.7" />
      <ellipse cx="50" cy="75" rx="6" ry="6" fill="#F2BB13" opacity="0.15" filter="blur(2px)" />
    </svg>
  );

  const renderInverterImage = () => (
    <svg className="w-16 h-24 shrink-0 rounded border border-zinc-250 bg-white shadow-md animate-pulse-slow" viewBox="0 0 100 150" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="screenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0B132B" />
          <stop offset="100%" stopColor="#1C2541" />
        </linearGradient>
      </defs>
      <rect width="100" height="150" fill="url(#bodyGrad)" rx="6" />
      <rect x="1" y="1" width="98" height="148" fill="none" stroke="#CBD5E1" strokeWidth="1" rx="6" />
      
      <rect x="4" y="20" width="3" height="100" fill="#94A3B8" rx="1.5" />
      <rect x="93" y="20" width="3" height="100" fill="#94A3B8" rx="1.5" />
      
      <rect x="20" y="25" width="60" height="40" fill="url(#screenGrad)" rx="4" />
      <rect x="20" y="25" width="60" height="40" fill="none" stroke="#475569" strokeWidth="1.2" rx="4" />
      <circle cx="50" cy="45" r="11" fill="none" stroke="#22C55E" strokeWidth="2.2" opacity="0.85" />
      <circle cx="50" cy="45" r="11" fill="none" stroke="#22C55E" strokeWidth="4" opacity="0.2" filter="blur(1px)" />
      <text x="50" y="47.5" fill="#22C55E" fontSize="5.5" fontWeight="bold" textAnchor="middle">ON</text>
      
      <rect x="25" y="75" width="50" height="2" fill="#94A3B8" rx="1" />
      <rect x="25" y="82" width="35" height="2" fill="#CBD5E1" rx="1" />
      <rect x="25" y="89" width="45" height="2" fill="#CBD5E1" rx="1" />
      
      <text x="50" y="112" fill="#177DA6" fontSize="8.5" fontWeight="black" textAnchor="middle" letterSpacing="1">DEYE</text>
      <text x="50" y="119" fill="#94A3B8" fontSize="5" fontWeight="bold" textAnchor="middle" letterSpacing="0.5">SMART INVERTER</text>
      
      <rect x="25" y="132" width="50" height="10" fill="#475569" rx="2" />
      <circle cx="35" cy="137" r="1.5" fill="#1E293B" />
      <circle cx="50" cy="137" r="1.5" fill="#1E293B" />
      <circle cx="65" cy="137" r="1.5" fill="#1E293B" />
    </svg>
  );

  const renderEditorialFooter = (pageNumber: number) => (
    <div className="flex flex-col mt-auto z-10 w-full pt-4">
      <div className="h-[1px] bg-gradient-to-r from-zinc-200/20 via-zinc-200 to-zinc-200/20 mb-3.5"></div>
      <div className="flex justify-between items-center text-[8.5px] text-zinc-400 font-sans tracking-wide">
        <div className="flex items-center gap-2">
          {renderFooterEmblem()}
          <span className="uppercase tracking-[0.03em] font-black text-[#177DA6]">
            DINAMUS ENERGIA SOLAR
          </span>
          <span className="text-zinc-300">•</span>
          <span className="font-bold text-zinc-500 uppercase tracking-wider text-[7.5px]">DOC: {proposal.cliente.numeroProposta || "DIN-PRO"}</span>
          <span className="text-zinc-300">•</span>
          <span className="font-semibold text-zinc-400">Estudo de Viabilidade Corporativo</span>
        </div>
        <div className="uppercase tracking-[0.1em] font-black text-[#177DA6] bg-[#177DA6]/5 px-2.5 py-0.5 rounded-md">
          PÁGINA {pageNumber} DE 6
        </div>
      </div>
    </div>
  );

  return (
    <div id="pdf-container" className="flex flex-col gap-8 items-center bg-[#1E1E1E] p-4 rounded-xl">
      
      {/* ==================== PAGE 1: CAPA (Corporate Executive Prestige) ==================== */}
      <div 
        id="pdf-page-1" 
        className="pdf-page-container relative overflow-hidden flex flex-col justify-between text-white select-none shadow-2xl"
        style={{ backgroundColor: "#040810", color: "#ffffff", padding: "18mm 20mm" }}
      >
        {/* Soft Ambient Vector Glowing Radiance and Tech Solar Panel Background */}
        <div className="absolute inset-0 opacity-50 pointer-events-none z-0">
          {/* Glowing colorful orbs representing solar power & prestige */}
          <div className="absolute top-[8%] left-[25%] w-[420px] h-[420px] rounded-full bg-[#177DA6]/25 blur-[130px]"></div>
          <div className="absolute bottom-[20%] right-[5%] w-[380px] h-[380px] rounded-full bg-[#F2BB13]/15 blur-[120px]"></div>
          <div className="absolute top-[40%] right-[20%] w-[250px] h-[250px] rounded-full bg-[#F28F16]/10 blur-[100px]"></div>
          
          {/* Central solar core light bloom */}
          <div className="absolute top-[35%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-gradient-to-tr from-[#177DA6]/20 to-[#F2BB13]/10 blur-[60px]"></div>
          
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
            <defs>
              <pattern id="solarGridCapaPremium" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(15)">
                <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(23, 125, 166, 0.18)" strokeWidth="0.8" />
                <circle cx="0" cy="0" r="1.5" fill="rgba(242,187,19,0.3)" />
              </pattern>
              
              <radialGradient id="sunGlowTop" cx="50%" cy="0%" r="65%">
                <stop offset="0%" stopColor="#F2BB13" stopOpacity="0.25" />
                <stop offset="50%" stopColor="#177DA6" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#040810" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#sunGlowTop)" />
            <rect width="100%" height="100%" fill="url(#solarGridCapaPremium)" />

            {/* Glowing endless perspective solar path array lines */}
            <g stroke="rgba(23, 125, 166, 0.15)" strokeWidth="0.8">
              {/* Horizon benchmark */}
              <line x1="-150" y1="450" x2="1050" y2="450" strokeWidth="0.5" />
              <line x1="-150" y1="490" x2="1050" y2="490" strokeWidth="0.6" strokeDasharray="5,2" />
              <line x1="-150" y1="540" x2="1050" y2="540" strokeWidth="0.7" />
              <line x1="-150" y1="600" x2="1050" y2="600" strokeWidth="0.9" />
              <line x1="-150" y1="680" x2="1050" y2="680" strokeWidth="1.2" />
              <line x1="-150" y1="780" x2="1050" y2="780" strokeWidth="1.6" />
              <line x1="-150" y1="910" x2="1050" y2="910" strokeWidth="2.2" />
              
              {/* Converging strings to horizon vanishing point at (400, 420) */}
              <line x1="400" y1="420" x2="-450" y2="1200" />
              <line x1="400" y1="420" x2="-200" y2="1200" strokeWidth="1" />
              <line x1="400" y1="420" x2="50" y2="1200" strokeWidth="1.2" />
              <line x1="400" y1="420" x2="300" y2="1200" stroke="rgba(242, 187, 19, 0.18)" />
              <line x1="400" y1="420" x2="500" y2="1200" stroke="rgba(242, 187, 19, 0.18)" />
              <line x1="400" y1="420" x2="750" y2="1200" strokeWidth="1.2" />
              <line x1="400" y1="420" x2="1000" y2="1200" strokeWidth="1" />
              <line x1="400" y1="420" x2="1250" y2="1200" />
            </g>
            
            {/* Solar bus ties nodes */}
            <circle cx="210" cy="680" r="2.5" fill="#F2BB13" opacity="0.65" />
            <circle cx="590" cy="680" r="2.5" fill="#177DA6" opacity="0.65" />
            <circle cx="120" cy="780" r="3.5" fill="#F2A71B" opacity="0.55" />
            <circle cx="680" cy="780" r="3.5" fill="#177DA6" opacity="0.55" />
          </svg>
        </div>

        {/* Decorative Brand Gradient Header Bar */}
        <div className="w-full h-2.5 bg-gradient-to-r from-[#177DA6] via-[#F2BB13] to-[#F28F16] z-10" style={{ margin: "-18mm auto 10px auto", width: "calc(100% + 40mm)", transform: "translateX(-20mm)" }}></div>

        {/* Logo and Branding Header with no white card container, sitting directly on dark background */}
        <div className="z-10 flex flex-col items-center mt-6 w-full">
          <DinamusLogo size="xl" variant="color" bgContext="dark" className="transform scale-110" />
          <div className="h-0.5 w-32 bg-gradient-to-r from-[#177DA6] via-[#F2BB13] to-[#F28F16] my-5 rounded-full opacity-75 shadow-[0_0_10px_rgba(23,125,166,0.51)]"></div>
          <span className="font-display font-black tracking-[0.06em] text-[#F2BB13] text-[9.5px] uppercase leading-none">
            SOLUÇÃO DE ENERGIA INTELIGENTE
          </span>
        </div>

        {/* Central Display Title */}
        <div className="z-10 text-center my-auto flex flex-col items-center px-4">
          <span className="text-[#F2BB13] font-display font-extrabold tracking-[0.08em] text-xs uppercase mb-1">
            PROPOSTA
          </span>
          <h2 className="font-display font-extrabold text-white text-[38px] tracking-tight leading-none uppercase">
            COMERCIAL PREMIUM
          </h2>
          <div className="h-[2px] w-16 bg-gradient-to-r from-[#177DA6] via-[#F2BB13] to-[#F28F16] my-4 rounded-full opacity-60"></div>
          <p className="text-zinc-300 max-w-lg text-[10.5px] leading-relaxed tracking-normal font-sans font-medium text-center">
            Estudo analítico de engenharia e viabilidade técnica-financeira estruturado para auto-geração limpa e anulação tarifária inteligente de alta rentabilidade.
          </p>
        </div>

        {/* Footer info grid matching Page 1 layout */}
        <div className="z-10 w-full grid grid-cols-3 gap-6 pt-6 border-t border-white/10 mb-4 font-sans text-left items-start">
          {/* Cliente */}
          <div className="flex items-start gap-2.5">
            <svg className="w-4.5 h-4.5 text-[#F2BB13] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
            </svg>
            <div className="flex flex-col">
              <p className="text-[#F2BB13] font-display font-black uppercase tracking-wider text-[8px] leading-none mb-1">CLIENTE PROPONENTE</p>
              <p className="text-white font-black text-[12px] leading-tight select-all">{cliente.nome}</p>
              <p className="text-zinc-400 text-[10px] font-semibold mt-0.5 leading-none">{cliente.cidade} - {cliente.estado}</p>
            </div>
          </div>
          
          {/* Código */}
          <div className="flex items-start gap-2.5 border-l border-white/10 pl-5">
            <svg className="w-4.5 h-4.5 text-[#F2BB13] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            <div className="flex flex-col">
              <p className="text-[#F2BB13] font-display font-black uppercase tracking-wider text-[8px] leading-none mb-1">CÓDIGO DA PROPOSTA</p>
              <p className="text-white font-black text-[12px] leading-tight select-all">{cliente.numeroProposta}</p>
            </div>
          </div>

          {/* Emissão */}
          <div className="flex items-start gap-2.5 border-l border-white/10 pl-5">
            <svg className="w-4.5 h-4.5 text-[#F2BB13] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
            </svg>
            <div className="flex flex-col">
              <p className="text-[#F2BB13] font-display font-black uppercase tracking-wider text-[8px] leading-none mb-1">EMISSÃO</p>
              <p className="text-white font-black text-[12px] leading-tight select-all">{cliente.dataProposta}</p>
            </div>
          </div>
        </div>

        {/* Soft Footer Branding */}
        <div className="z-10 flex justify-between items-center text-[9px] border-t border-white/10 pt-3.5 mb-1 font-sans">
          <div className="flex items-center gap-2">
            <svg className="w-4.5 h-4.5 text-[#F2BB13]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
            <span className="uppercase tracking-[0.08em] font-black text-white">DINAMUS ENERGIA SOLAR LTDA</span>
          </div>
          <div className="flex items-center gap-2">
            <svg className="w-4.5 h-4.5 text-[#F2BB13]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path>
            </svg>
            <span className="uppercase tracking-[0.08em] font-black text-[#F2BB13]">ALTO RENDIMENTO SOLAR</span>
          </div>
        </div>
      </div>


      {/* ==================== PAGE 2: DIMENSIONAMENTO & GRÁFICO 1 (Balanço Mensal) ==================== */}
      <div id="pdf-page-2" className="pdf-page-container relative overflow-hidden flex flex-col justify-between text-zinc-800 bg-white shadow-2xl">
        {/* Dynamic Watermark background */}
        {renderWatermark()}

        {/* Header Block */}
        <div className="z-10">
          <div className="flex justify-between items-center border-b border-zinc-200/80 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-[#177DA6] flex items-center justify-center rounded-lg font-black font-display text-white text-sm shadow-md shadow-[#177DA6]/15">01</div>
              <div>
                <h3 className="font-display font-black text-[14.5px] text-zinc-900 tracking-tight leading-none uppercase">PROJETO DE GERAÇÃO</h3>
                <p className="text-[9.5px] text-[#177DA6] uppercase tracking-[0.04em] font-extrabold mt-0.5">Estudo Fotovoltaico Dinamus Sizing</p>
              </div>
            </div>
            
            {/* Header Micro Logo */}
            {renderMicroLogo()}
          </div>

          <div className="mt-4 text-xs leading-relaxed text-zinc-650">
            Com base na incidência média de irradiação solar de sua região geográfica e no seu histórico de consumo de <strong className="text-zinc-950 font-bold">{sistema.consumoMensal} kWh/mês</strong>, dimensionamos com precisão a estrutura técnica abaixo para anular até 95% do seu custo tarifário com a concessionária local.
          </div>

          {/* Sizing Specifications Cards Group (Premium Minimal Board Style) */}
          <div className="grid grid-cols-3 gap-3.5 mt-5">
            {/* Card 1: Potência Indicada */}
            <div className="bg-gradient-to-br from-zinc-50 to-zinc-100/40 border border-zinc-200/50 p-4 rounded-xl flex flex-col justify-between shadow-[0_4px_12px_rgba(0,0,0,0.015)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-[#177DA6]"></div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[9px] font-display font-black uppercase text-[#177DA6] tracking-wider">Potência Indicada</span>
                <div className="w-7 h-7 bg-[#177DA6]/10 text-[#177DA6] rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7s"></path>
                  </svg>
                </div>
              </div>
              <span className="text-2xl font-display font-black text-zinc-900 select-all">{sistema.potenciaSistema} <span className="text-xs font-bold text-zinc-500">kWp</span></span>
              <span className="text-[9px] text-zinc-450 mt-2 block leading-normal">Capacidade total de pico do gerador fotovoltaico.</span>
            </div>

            {/* Card 2: Área do Telhado */}
            <div className="bg-gradient-to-br from-zinc-50 to-zinc-100/40 border border-zinc-200/50 p-4 rounded-xl flex flex-col justify-between shadow-[0_4px_12px_rgba(0,0,0,0.015)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-amber-500"></div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[9px] font-display font-black uppercase text-amber-500 tracking-wider">Área de Telhado</span>
                <div className="w-7 h-7 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                  </svg>
                </div>
              </div>
              <span className="text-2xl font-display font-black text-zinc-900 select-all">{sistema.areaMinima} <span className="text-xs font-bold text-zinc-500">m²</span></span>
              <span className="text-[9px] text-zinc-450 mt-2 block leading-normal">Área horizontal livre mínima de telhado necessária.</span>
            </div>

            {/* Card 3: Geração Anual */}
            <div className="bg-gradient-to-br from-zinc-50 to-[#F2BB13]/5 border border-zinc-200/50 p-4 rounded-xl flex flex-col justify-between shadow-[0_4px_12px_rgba(0,0,0,0.015)] relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#177DA6] to-[#F2BB13]"></div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[9px] font-display font-black uppercase text-amber-600 tracking-wider">Geração Est. Anual</span>
                <div className="w-7 h-7 bg-[#F2BB13]/10 text-amber-600 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-11.314l.707.707m11.314 11.314l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"></path>
                  </svg>
                </div>
              </div>
              <span className="text-2xl font-display font-black text-zinc-900 select-all">{formatNumber(sistema.geracaoAnual)} <span className="text-xs font-bold text-zinc-500">kWh</span></span>
              <span className="text-[9px] text-zinc-450 mt-2 block leading-normal">Entrega bruta projetada para os primeiros 12 meses.</span>
            </div>
          </div>

          {/* Sizing detailed specifications table panel (2-column, 3-row layout with left clean colored icons) */}
          <div className="mt-5 bg-white border border-zinc-200/65 rounded-xl p-4.5 shadow-[0_6px_18px_rgba(0,0,0,0.01)]">
            <div className="grid grid-cols-2 gap-x-8 gap-y-3.5 text-xs text-zinc-700 font-sans">
              
              {/* Consumo Médio */}
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-5.5 h-5.5 rounded bg-zinc-100 text-zinc-500 flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
                    </svg>
                  </div>
                  <span className="text-zinc-500 font-sans font-medium">Consumo Médio Mensal:</span>
                </div>
                <span className="font-extrabold text-zinc-950 font-mono">{formatNumber(sistema.consumoMensal)} kWh</span>
              </div>

              {/* Geração Média */}
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-5.5 h-5.5 rounded bg-[#177DA6]/10 text-[#177DA6] flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                    </svg>
                  </div>
                  <span className="text-zinc-500 font-sans font-medium">Geração Média Mensal:</span>
                </div>
                <span className="font-extrabold text-[#177DA6] font-mono">{formatNumber(sistema.geracaoMensal)} kWh</span>
              </div>

              {/* Autonomia */}
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-5.5 h-5.5 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
                    </svg>
                  </div>
                  <span className="text-zinc-500 font-sans font-medium">Taxa de Autonomia:</span>
                </div>
                <span className="font-extrabold text-emerald-600 font-sans">~{Math.round((sistema.geracaoMensal / sistema.consumoMensal) * 100)}% de abatimento</span>
              </div>

              {/* Peso distribuído */}
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-5.5 h-5.5 rounded bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3"></path>
                    </svg>
                  </div>
                  <span className="text-zinc-500 font-sans font-medium">Peso Distribuído Telhado:</span>
                </div>
                <span className="font-extrabold text-zinc-950 font-sans">{sistema.pesoDistribuido} kg (peso estrutural)</span>
              </div>

              {/* Vida útil */}
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-5.5 h-5.5 rounded bg-zinc-100 text-zinc-650 flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                  </div>
                  <span className="text-zinc-500 font-sans font-medium">Vida Útil de Projeto:</span>
                </div>
                <span className="font-extrabold text-zinc-950 font-sans">{sistema.vidaUtil} Anos operacionais</span>
              </div>

              {/* Garantia Performance */}
              <div className="flex items-center justify-between pb-1 pl-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-5.5 h-5.5 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path>
                    </svg>
                  </div>
                  <span className="text-zinc-500 font-sans font-medium">Garantia Performance:</span>
                </div>
                <span className="font-extrabold text-zinc-950 font-sans">{modulo.garantiaEficiencia} Anos de eficiência</span>
              </div>

            </div>
          </div>

          {/* Gráfico 1: Consumo x Geração (Tesla-Style SaaS Dashboard Widget) */}
          <div className="mt-5 border border-zinc-200 rounded-xl p-4.5 bg-gradient-to-b from-white to-zinc-50/50 shadow-[0_5px_15px_-3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
            <div className="flex justify-between items-center mb-3">
              <span className="font-display font-extrabold text-[10px] text-zinc-900 tracking-tight uppercase">
                BALANÇO ENERGÉTICO ANUAL: CONSUMO VS GERAÇÃO ESTIMADA (KWH)
              </span>
              <div className="flex gap-4 text-[8.5px] font-sans font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-b from-[#4b5563] to-[#0f172a] inline-block border border-zinc-300"></span>Consumo Médio
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-b from-[#38bdf8] to-[#177DA6] inline-block"></span>Geração Estimada
                </span>
              </div>
            </div>

            {/* Custom SVG Bar Chart with no trendline overlay (crisp direct columns) */}
            <svg viewBox="0 0 600 170" className="w-full h-auto">
              <defs>
                <linearGradient id="barGeracaoGradNew" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#177DA6" />
                </linearGradient>
                <linearGradient id="barConsumoGradNew" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4b5563" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>
                <filter id="subtleBarShadowNew" x="-10%" y="-10%" width="120%" height="120%">
                  <feDropShadow dx="0" dy="1" stdDeviation="0.8" floodOpacity="0.05" />
                </filter>
              </defs>

              {/* Grid lines */}
              <line x1="45" y1="15" x2="575" y2="15" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="45" y1="50" x2="575" y2="50" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="45" y1="85" x2="575" y2="85" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="45" y1="120" x2="575" y2="120" stroke="#cbd5e1" strokeWidth="1" />

              {/* Y Axis labels running perfectly along left (Dynamic scaling) */}
              {(() => {
                const maxVal = Math.max(...monthlyData.map(md => Math.max(md.consumo, md.geracao))) || 500;
                const roundedMaxVal = Math.round(maxVal);
                const step1 = Math.round(maxVal / 3);
                const step2 = Math.round((maxVal * 2) / 3);
                
                return (
                  <>
                    <text x="36" y="123" fontSize="7.5" className="font-mono font-bold" fill="#64748b" textAnchor="end">0</text>
                    <text x="36" y="88" fontSize="7.5" className="font-mono font-bold" fill="#64748b" textAnchor="end">{step1}</text>
                    <text x="36" y="53" fontSize="7.5" className="font-mono font-bold" fill="#64748b" textAnchor="end">{step2}</text>
                    <text x="36" y="18" fontSize="7.5" className="font-mono font-bold" fill="#64748b" textAnchor="end">{roundedMaxVal}</text>
                  </>
                );
              })()}

              {/* Render Bars cleanly side-by-side without any dotted overlay */}
              {(() => {
                const maxVal = Math.max(...monthlyData.map(md => Math.max(md.consumo, md.geracao)));

                return (
                  <>
                    {monthlyData.map((d, index) => {
                      const stepX = 45 + index * 44;
                      const consumoH = maxVal > 0 ? (d.consumo / maxVal) * 105 : 0;
                      const geracaoH = maxVal > 0 ? (d.geracao / maxVal) * 105 : 0;

                      return (
                        <g key={d.month} id={`chart-bars-group-new-${index}`}>
                          {/* Consumo Bar (Charcoal Dark Navy) */}
                          <rect
                            x={stepX + 10}
                            y={120 - consumoH}
                            width="11"
                            height={consumoH}
                            fill="url(#barConsumoGradNew)"
                            rx="1.5"
                            filter="url(#subtleBarShadowNew)"
                          />
                          {/* Geração Bar (Elegant Silver Gray) */}
                          <rect
                            x={stepX + 22}
                            y={120 - geracaoH}
                            width="11"
                            height={geracaoH}
                            fill="url(#barGeracaoGradNew)"
                            rx="1.5"
                            filter="url(#subtleBarShadowNew)"
                          />
                          {/* Month Label */}
                          <text x={stepX + 21} y="134" fontSize="8" fontWeight="extrabold" fill="#475569" textAnchor="middle">
                            {d.month}
                          </text>
                          {/* Value above generation */}
                          <text x={stepX + 27.5} y={114 - geracaoH} fontSize="6.5" fontWeight="bold" fill="#64748b" textAnchor="middle">
                            {formatNumber(d.geracao)}
                          </text>
                        </g>
                      );
                    })}
                  </>
                );
              })()}
            </svg>
          </div>
        </div>

        {/* Footer Page numbers */}
        {renderEditorialFooter(2)}
      </div>

      {/* ==================== PAGE 3: EQUIPAMENTOS ==================== */}
      <div id="pdf-page-3" className="pdf-page-container relative overflow-hidden flex flex-col justify-between text-zinc-800 bg-white shadow-2xl">
        {/* Dynamic Watermark background */}
        {renderWatermark()}

        <div className="z-10">
          <div className="flex justify-between items-center border-b border-zinc-200/80 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-[#177DA6] flex items-center justify-center rounded-lg font-black font-display text-white text-sm shadow-md shadow-[#177DA6]/15">02</div>
              <div>
                <h3 className="font-display font-black text-[14.5px] text-zinc-900 tracking-tight leading-none uppercase">TECNOLOGIA HOMOLOGADA</h3>
                <p className="text-[9.5px] text-[#177DA6] uppercase tracking-[0.04em] font-extrabold mt-0.5">Componentes de Alta Performance Tier-1</p>
              </div>
            </div>
            
            {/* Header Micro Logo */}
            {renderMicroLogo()}
          </div>

          <div className="mt-4 text-xs text-zinc-650 leading-relaxed font-sans">
            A Dinamus trabalha exclusivamente com faturamentos diretos dos maiores distribuidores e componentes globais homologados na lista <strong className="text-zinc-950 font-bold">Bloomberg Tier Standard 1</strong>. Isto garante a robustez do investimento, eficiência regulamentar e suporte de garantia local imediato.
          </div>

          {/* Side-by-Side Equipment Columns (Panel + Inverter) */}
          <div className="grid grid-cols-2 gap-4 mt-4">
            
            {/* Card 1: Módulos Monocristalinos Jinko */}
            <div className="bg-gradient-to-br from-[#0A101C] via-[#050912] to-[#0D0D0D] text-white rounded-xl p-4.5 border border-zinc-800 relative overflow-hidden shadow-[0_8px_24px_-4px_rgba(0,0,0,0.15)] flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-24 h-24 bg-[#177DA6]/8 rounded-full blur-2xl"></div>
              
              <div>
                <div className="flex justify-between items-start border-b border-zinc-800/85 pb-2.5">
                  <div>
                    <span className="text-[7.5px] font-display font-black uppercase text-[#F2BB13] tracking-widest block leading-none mb-1">
                      MÓDULOS MONOCRISTALINOS
                    </span>
                    <h4 className="font-display font-bold text-sm text-white tracking-tight">{modulo.fabricante}</h4>
                  </div>
                  <div className="text-[7.5px] bg-[#177DA6] text-white font-display font-black uppercase px-2 py-1 rounded inline-block tracking-wider">
                    {modulo.quantidade} UNIDADES
                  </div>
                </div>

                <div className="flex gap-3.5 mt-3 items-center">
                  {renderSolarPanelImage()}
                  
                  <div className="flex flex-col gap-2.5 text-[10px] font-sans text-zinc-300">
                    <div>
                      <p className="text-zinc-500 font-extrabold text-[8px] uppercase tracking-wide leading-none">Potência Unitária</p>
                      <p className="font-extrabold text-[12px] text-zinc-100 mt-0.5">{modulo.potencia} Wp</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 font-extrabold text-[8px] uppercase tracking-wide leading-none">Potência Total</p>
                      <span className="font-extrabold text-[12px] text-[#F2BB13] mt-0.5">
                        {((modulo.potencia * modulo.quantidade) / 1000).toFixed(2)} kWp
                      </span>
                    </div>
                    <div>
                      <p className="text-zinc-500 font-extrabold text-[8px] uppercase tracking-wide leading-none">Garantia Defeitos</p>
                      <p className="font-semibold mt-0.5">{modulo.garantiaDefeitos} Anos físicos</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 font-extrabold text-[8px] uppercase tracking-wide leading-none">Garantia Performance</p>
                      <p className="font-semibold text-emerald-400 mt-0.5">{modulo.garantiaEficiencia} Anos lineares</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Inversor Smart DEYE */}
            <div className="bg-gradient-to-br from-zinc-50 to-zinc-100/40 border border-zinc-200 rounded-xl p-4.5 shadow-[0_4px_12px_rgba(0,0,0,0.01)] relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-24 h-24 bg-[#177DA6]/5 rounded-full blur-2xl"></div>

              <div>
                <div className="flex justify-between items-start border-b border-zinc-200/80 pb-2.5">
                  <div>
                    <span className="text-[7.5px] font-display font-black uppercase text-zinc-500 tracking-widest block leading-none mb-1">
                      INVERSOR CENTRAL DE REDE
                    </span>
                    <h4 className="font-display font-bold text-sm text-zinc-900 tracking-tight">{inversor.fabricante}</h4>
                  </div>
                  <div className="text-[7.5px] bg-[#0D0D0D] text-[#F2BB13] font-display font-black px-2 py-1 rounded inline-block tracking-wider">
                    {inversor.quantidade} CENTRAL
                  </div>
                </div>

                <div className="flex gap-3.5 mt-3 items-center">
                  {renderInverterImage()}
                  
                  <div className="flex flex-col gap-2.5 text-[10px] font-sans text-zinc-700">
                    <div>
                      <p className="text-zinc-400 font-extrabold text-[8px] uppercase tracking-wide leading-none">Potência Nominal</p>
                      <p className="font-extrabold text-[12px] text-zinc-950 mt-0.5">{inversor.potencia} kW</p>
                    </div>
                    <div>
                      <p className="text-zinc-400 font-extrabold text-[8px] uppercase tracking-wide leading-none">Sincronização</p>
                      <p className="font-extrabold text-[12px] text-[#177DA6] mt-0.5">
                        {inversor.monitoramento ? "WiFi Smart App" : "Analógico"}
                      </p>
                    </div>
                    <div>
                      <p className="text-zinc-400 font-extrabold text-[8px] uppercase tracking-wide leading-none">Garantia Fábrica</p>
                      <p className="font-semibold text-zinc-950 mt-0.5">{inversor.garantia} Anos total</p>
                    </div>
                    <div>
                      <p className="text-zinc-400 font-extrabold text-[8px] uppercase tracking-wide leading-none">Eficiência Máxima</p>
                      <p className="font-semibold text-zinc-800 mt-0.5">98.6% (Standard)</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Infrastructure checklist - 4 high-fidelity columns instead of default bullets */}
          <div className="mt-5">
            <h5 className="font-display font-black text-[10px] text-zinc-900 uppercase tracking-widest border-b border-zinc-150 pb-2 mb-3.5">
              INFRAESTRUTURA DE FIXAÇÃO & PROTEÇÕES INTEGRADAS
            </h5>
            
            <div className="grid grid-cols-4 gap-3">
              {/* Box 1 */}
              <div className="bg-gradient-to-br from-zinc-50 to-zinc-100/50 border border-zinc-200 rounded-xl p-3 shadow-sm text-center flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-[#177DA6]/10 text-[#177DA6] flex items-center justify-center mb-2">
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                  </svg>
                </div>
                <h6 className="text-[10px] font-display font-black text-zinc-900 uppercase leading-none mb-1">PRO-ESTRUTURA</h6>
                <p className="text-[8.5px] text-zinc-500 font-medium leading-normal">Perfis de alumínio anodizado e parafusos de inox imunes à oxidação severa.</p>
              </div>

              {/* Box 2 */}
              <div className="bg-gradient-to-br from-zinc-50 to-zinc-100/50 border border-zinc-200 rounded-xl p-3 shadow-sm text-center flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mb-2">
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
                  </svg>
                </div>
                <h6 className="text-[10px] font-display font-black text-zinc-900 uppercase leading-none mb-1">STRING BOX</h6>
                <p className="text-[8.5px] text-zinc-500 font-medium leading-normal">Com DPS CC de alta sensibilidade e fusíveis de ação rápida específicos.</p>
              </div>

              {/* Box 3 */}
              <div className="bg-gradient-to-br from-zinc-50 to-zinc-100/50 border border-zinc-200 rounded-xl p-3 shadow-sm text-center flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-2">
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
                  </svg>
                </div>
                <h6 className="text-[10px] font-display font-black text-zinc-900 uppercase leading-none mb-1">PRO-CABEAMENTO</h6>
                <p className="text-[8.5px] text-zinc-500 font-medium leading-normal">Cabos solares estanhados flexíveis de 6mm² anti-chama especiais.</p>
              </div>

              {/* Box 4 */}
              <div className="bg-gradient-to-br from-zinc-50 to-zinc-100/50 border border-zinc-200 rounded-xl p-3 shadow-sm text-center flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mb-2">
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                  </svg>
                </div>
                <h6 className="text-[10px] font-display font-black text-zinc-900 uppercase leading-none mb-1">CONEXÕES MC4</h6>
                <p className="text-[8.5px] text-zinc-500 font-medium leading-normal">Conectores originais com travamento hermético IP68 à prova d'água.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Page numbers */}
        {renderEditorialFooter(3)}
      </div>


      {/* ==================== PAGE 4: SERVIÇOS & ANÁLISE FINANCEIRA 1 ==================== */}
      <div id="pdf-page-4" className="pdf-page-container relative overflow-hidden flex flex-col justify-between text-zinc-800 bg-white shadow-2xl">
        {/* Dynamic Watermark background */}
        {renderWatermark()}

        <div className="z-10">
          <div className="flex justify-between items-center border-b border-zinc-200/80 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-[#177DA6] flex items-center justify-center rounded-lg font-black font-display text-white text-sm shadow-md shadow-[#177DA6]/15">03</div>
              <div>
                <h3 className="font-display font-black text-[14.5px] text-zinc-900 tracking-tight leading-none uppercase">ESCOPO & FINANCEIRO</h3>
                <p className="text-[9.5px] text-[#177DA6] uppercase tracking-[0.04em] font-extrabold mt-0.5">Solução Integral Turnkey & Abatimento</p>
              </div>
            </div>
            
            {/* Header Micro Logo */}
            <div className="text-right flex items-center gap-2">
              <div className="text-right">
                <span className="font-display font-black text-xs text-[#177DA6] block leading-none">DINAMUS</span>
                <span className="text-[7.5px] font-sans font-bold text-[#F2BB13] tracking-[0.05em] block mt-0.5 uppercase">ENERGIA SOLAR</span>
              </div>
              <div className="w-1 h-7.5 bg-gradient-to-b from-[#177DA6] to-[#F2BB13] rounded-full"></div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 mt-6">
            {/* Left Column: Services included */}
            <div className="flex flex-col">
              <h4 className="font-display font-extrabold text-[10px] text-[#0D0D0D] tracking-wider uppercase border-b border-zinc-150 pb-2 mb-3.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#177DA6]"></span>
                ESCOPO TURNKEY: TUDO INCLUSO
              </h4>
              
              <div className="flex flex-col gap-4 font-sans text-xs">
                {servicos.map((s, idx) => (
                  <div key={idx} className="flex gap-2.5 bg-zinc-50/50 border border-zinc-200/50 rounded-2xl p-3 shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:bg-zinc-100/50 transition-all">
                    <span className="w-5 h-5 rounded-full bg-[#177DA6]/10 text-[#177DA6] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">✔</span>
                    <div>
                      <p className="font-display font-extrabold text-[11px] text-zinc-900 leading-tight">{s.title}</p>
                      <p className="text-[9.5px] text-zinc-550 mt-1 leading-normal">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Financial summary step 1 */}
            <div className="border-l border-zinc-200 pl-6 flex flex-col">
              <h4 className="font-display font-extrabold text-[10px] text-[#0D0D0D] tracking-wider uppercase border-b border-zinc-150 pb-2 mb-3.5 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F2BB13]"></span>
                ESTUDO FINANCEIRO - ANO 1
              </h4>

              <div className="bg-gradient-to-br from-white via-zinc-50/30 to-zinc-100/40 border border-zinc-200/85 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_8px_24px_-10px_rgba(0,0,0,0.04)] flex-1">
                <div className="flex justify-between items-center text-[10.5px] font-sans">
                  <span className="text-zinc-500 font-semibold">Tarifa Estimada de Concessionária</span>
                  <span className="font-extrabold text-zinc-900 font-mono">{formatBRL(financeiro.custoAnoSem / 12 / sistema.consumoMensal)} /kWh</span>
                </div>

                <div className="h-px bg-zinc-200/80"></div>

                <div className="flex flex-col gap-2.5 font-sans">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-500 font-medium">Anuidade SEM Tecnologia Solar:</span>
                    <span className="font-bold text-rose-600 font-mono text-sm">{formatBRL(financeiro.custoAnoSem)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-zinc-500 font-medium">Anuidade COM Tecnologia Solar:</span>
                    <span className="font-bold text-emerald-600 font-mono text-sm">{formatBRL(financeiro.custoAnoCom)}</span>
                  </div>

                  <div className="bg-[#177DA6]/5 border border-[#177DA6]/15 rounded-xl p-4 text-center my-2 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#177DA6] to-[#F2BB13]"></div>
                    <span className="text-[9px] uppercase font-display font-black tracking-wide text-[#177DA6] block">
                      Economia Estimada Líquida (Ano 1)
                    </span>
                    <span className="text-2xl font-display font-black text-[#177DA6] block mt-1 tracking-tight select-all font-mono">
                      {formatBRL(financeiro.economiaAno1)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 text-[10.5px] text-zinc-650 leading-normal mt-auto font-sans">
                  <div className="flex justify-between">
                    <span>Economia Média Mensal:</span>
                    <strong className="text-zinc-900 font-mono">{formatBRL(financeiro.economiaMensal)}</strong>
                  </div>
                  <div className="flex justify-between border-b border-zinc-150 pb-2">
                    <span>Custo Solar Amortizado:</span>
                    <strong className="text-zinc-900 font-mono">{formatBRL(financeiro.valorKwhFv)} /kWh</strong>
                  </div>
                  <div className="text-zinc-400 text-[8.5px] mt-2 italic text-center leading-relaxed">
                    * Simulação conservadora computando reajuste anual regulamentar médio de {financeiro.reajusteAnual}% inflacionário na tarifa de rede.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Page numbers */}
        {renderEditorialFooter(4)}
      </div>


      {/* ==================== PAGE 5: FLUXO DE CAIXA & RETORNO ==================== */}
      <div id="pdf-page-5" className="pdf-page-container relative overflow-hidden flex flex-col justify-between text-zinc-800 bg-white shadow-2xl">
        {/* Dynamic Watermark background */}
        {renderWatermark()}

        <div className="z-10">
          <div className="flex justify-between items-center border-b border-zinc-200/80 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-[#177DA6] flex items-center justify-center rounded-lg font-black font-display text-white text-sm shadow-md shadow-[#177DA6]/15">04</div>
              <div>
                <h3 className="font-display font-black text-[14.5px] text-zinc-900 tracking-tight leading-none uppercase">RENTABILIDADE COLETIVA</h3>
                <p className="text-[9.5px] text-[#177DA6] uppercase tracking-[0.04em] font-extrabold mt-0.5">Fluxo de Caixa Acumulado no Horizonte de 25 Anos</p>
              </div>
            </div>
            
            {/* Header Micro Logo */}
            <div className="text-right flex items-center gap-2">
              <div className="text-right">
                <span className="font-display font-black text-xs text-[#177DA6] block leading-none">DINAMUS</span>
                <span className="text-[7.5px] font-sans font-bold text-[#F2BB13] tracking-[0.05em] block mt-0.5 uppercase">ENERGIA SOLAR</span>
              </div>
              <div className="w-1 h-7.5 bg-gradient-to-b from-[#177DA6] to-[#F2BB13] rounded-full"></div>
            </div>
          </div>

          {/* Sizing indicators (Bloomberg dashboard Style) */}
          <div className="grid grid-cols-4 gap-3.5 mt-4.5 font-sans">
            <div className="bg-gradient-to-b from-zinc-900 via-zinc-950 to-slate-950 text-white p-3 rounded-2xl text-center shadow-[0_8px_20px_-6px_rgba(0,0,0,0.15)] relative overflow-hidden flex flex-col justify-center min-h-[70px] border border-zinc-800">
              <div className="absolute top-0 right-0 w-12 h-12 bg-amber-500/10 rounded-full blur-xl"></div>
              <span className="text-[8px] font-display font-bold uppercase text-[#F2BB13] block tracking-wider">Payback Líquido</span>
              <span className="text-[12px] font-display font-black text-white block mt-1 select-all">{financeiro.payback} <span className="text-[8.5px] font-normal text-zinc-400">Anos</span></span>
            </div>
            <div className="bg-gradient-to-br from-white to-zinc-50/50 border border-zinc-200/80 p-3 rounded-2xl text-center shadow-[0_4px_12px_rgba(0,0,0,0.02)] flex flex-col justify-center min-h-[70px]">
              <span className="text-[8px] font-display font-bold uppercase text-zinc-500 block tracking-wider">Aporte Turnkey</span>
              <span className="text-[12px] font-display font-black text-zinc-900 block mt-1 select-all truncate">{formatBRL(financeiro.valorSistema)}</span>
            </div>
            <div className="bg-gradient-to-br from-white to-emerald-50/10 border border-emerald-500/15 p-3 rounded-2xl text-center shadow-[0_4px_12px_rgba(0,0,0,0.02)] flex flex-col justify-center min-h-[70px]">
              <span className="text-[8px] font-display font-bold uppercase text-zinc-500 block tracking-wider">Taxa Interna (TIR)</span>
              <span className="text-[12px] font-display font-black text-[#10B981] block mt-1 select-all whitespace-nowrap">TIR {financeiro.tir}% <span className="text-[8.5px] font-normal text-emerald-600">a.a.</span></span>
            </div>
            <div className="bg-gradient-to-br from-[#177DA6]/5 to-[#177DA6]/15 border border-[#177DA6]/20 p-3 rounded-2xl text-center shadow-[0_4px_12px_rgba(23,125,166,0.04)] flex flex-col justify-center min-h-[70px]">
              <span className="text-[8px] font-display font-bold uppercase text-[#177DA6] block tracking-wider">Lucro em 25 anos</span>
              <span className="text-[12px] font-display font-black text-[#177DA6] block mt-1 select-all truncate">{formatBRL(financeiro.economia25Anos)}</span>
            </div>
          </div>

          {/* Chart 2 / 3: Fluxo de Caixa (Bloomberg-style Gradient Line Chart) */}
          <div className="mt-4 border border-zinc-200 rounded-xl p-4.5 bg-gradient-to-b from-white to-zinc-50/10 shadow-[0_4px_12px_rgba(0,0,0,0.02)] flex flex-col justify-between">
            <div className="flex justify-between items-center mb-2.5">
              <span className="font-display font-extrabold text-[10px] text-zinc-900 tracking-tight uppercase">
                CURVA DE RETORNO ACUMULADO COMERCIAL (TAXA DE LUCRO LÍQUIDO NO HORIZONTE DE OPERAÇÃO)
              </span>
              <span className="text-[8.5px] font-display font-black px-2.5 py-1 bg-[#177DA6]/10 text-[#177DA6] rounded-md tracking-wider">
                RENTABILIDADE EXTREMA
              </span>
            </div>

            {/* Inline SVG area chart with multi-stop dynamic color stroke */}
            <svg viewBox="0 0 680 190" className="w-full h-auto">
              <defs>
                <linearGradient id="areaGradPremiumNew" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#177DA6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#177DA6" stopOpacity="0.0" />
                </linearGradient>
                {/* Visual Metaphor: Stroke transitions from blue to glorious golden-orange as cash turns positive */}
                <linearGradient id="lineGradPremiumNew" x1="0" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#177DA6" />
                  <stop offset="25%" stopColor="#177DA6" />
                  <stop offset="50%" stopColor="#F2BB13" />
                  <stop offset="100%" stopColor="#F28F16" />
                </linearGradient>
              </defs>

              {/* Zero-baseline line in dotted red */}
              <line x1={paddingX} y1={getY(0)} x2={paddingX + chartW} y2={getY(0)} stroke="#ef4444" strokeWidth="1" strokeDasharray="3,3" opacity="0.6" />
              <text x={paddingX + chartW - 10} y={getY(0) - 4} fontSize="6.5" fontWeight="black" fill="#ef4444" textAnchor="end">CONFLUÊNCIA DO BALANÇO DE PAYBACK (PONTO DE EQUILÍBRIO)</text>

              {/* Grid Support lines */}
              <line x1={paddingX} y1={paddingY} x2={paddingX + chartW} y2={paddingY} stroke="#f1f5f9" strokeWidth="0.8" />
              <line x1={paddingX} y1={paddingY + chartH / 2} x2={paddingX + chartW} y2={paddingY + chartH / 2} stroke="#f1f5f9" strokeWidth="0.8" />
              
              {/* Plot area and line */}
              <path d={areaPath} fill="url(#areaGradPremiumNew)" />
              <path d={linePath} fill="none" stroke="url(#lineGradPremiumNew)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />

              {/* Draw Axis markers for milestone years */}
              {[0, 5, 10, 15, 20, 25].map(yr => {
                const markerX = getX(yr);
                const valAtYear = yr === 0 ? -initialCost : (yearlyFlows[yr - 1]?.caixaLiquido || 0);
                
                return (
                  <g key={yr} id={`marker-yr-point-new-${yr}`}>
                    <circle cx={markerX} cy={getY(valAtYear)} r="4.2" fill={yr >= 5 ? "#F2BB13" : "#177DA6"} stroke="white" strokeWidth="1.5" />
                    <line x1={markerX} y1={paddingY + chartH} x2={markerX} y2={getY(valAtYear)} stroke="#e2e8f0" strokeWidth="1" strokeDasharray="2,2" />
                    <text x={markerX} y={paddingY + chartH + 11} fontSize="7.5" fontWeight="extrabold" fill="#475569" textAnchor="middle">Ano {yr}</text>
                    <text x={markerX} y={getY(valAtYear) - 8} fontSize="7.5" fontWeight="black" fill="#0f172a" textAnchor="middle">
                      {yr === 0 ? "-" : "+"}{formatNumber(Math.round(Math.abs(valAtYear) / 1000))}k
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Cash Flow Table (SaaS Finance Standard) */}
          <div className="mt-4 border border-zinc-150 rounded-2xl overflow-hidden bg-white shadow-[0_6px_18px_rgba(0,0,0,0.03)]">
            <table className="w-full text-left border-collapse text-[10px]">
              <thead>
                <tr className="bg-[#0c1324] text-zinc-100 font-display uppercase tracking-wider text-[7.5px] border-b border-zinc-900/10">
                  <th className="py-3.5 px-5 font-black">Horizonte temporal</th>
                  <th className="py-3.5 px-5 font-black text-right">Geração Líquida (kWh)</th>
                  <th className="py-3.5 px-5 font-black text-right text-rose-350">Custo s/ Usina Solar (R$)</th>
                  <th className="py-3.5 px-5 font-black text-right text-zinc-400">Taxa de Rede c/ Solar (R$)</th>
                  <th className="py-3.5 px-5 font-black text-right text-yellow-400">Resultado Acumulado (R$)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-zinc-700 font-sans">
                {[1, 5, 10, 15, 20, 25].map((yr, sIdx) => {
                  const item = yearlyFlows[yr - 1];
                  if (!item) return null;
                  return (
                    <tr key={yr} className={sIdx % 2 === 1 ? "bg-zinc-50/50 hover:bg-zinc-100/40 transition-colors" : "hover:bg-zinc-100/40 transition-colors"}>
                      <td className="py-3.2 px-5 font-extrabold text-zinc-950 font-sans">Ano {yr}</td>
                      <td className="py-3.2 px-5 text-right font-mono text-zinc-800 font-semibold">{formatNumber(Math.round(item.geracaoAnual))} kWh</td>
                      <td className="py-3.2 px-5 text-right text-rose-605 font-mono font-bold text-rose-600">{formatBRL(item.custoSemSistema)}</td>
                      <td className="py-3.2 px-5 text-right text-zinc-500 font-mono font-medium">{formatBRL(item.custoComSistema)}</td>
                      <td className="py-3.2 px-5 text-right font-mono font-black text-emerald-700 bg-emerald-500/5">{formatBRL(item.economiaAcumulada)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Page numbers */}
        {renderEditorialFooter(5)}
      </div>


      {/* ==================== PAGE 6: ASSINATURAS ==================== */}
      <div id="pdf-page-6" className="pdf-page-container relative overflow-hidden flex flex-col justify-between text-zinc-800 bg-white shadow-2xl">
        {/* Dynamic Watermark background */}
        {renderWatermark()}

        <div className="z-10">
          <div className="flex justify-between items-center border-b border-zinc-200/80 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-[#177DA6] flex items-center justify-center rounded-lg font-black font-display text-white text-sm shadow-md shadow-[#177DA6]/15">05</div>
              <div>
                <h3 className="font-display font-black text-[14.5px] text-zinc-900 tracking-tight leading-none uppercase">TERMOS & ADESÃO</h3>
                <p className="text-[9.5px] text-[#177DA6] uppercase tracking-[0.04em] font-extrabold mt-0.5">Parâmetros Contratuais e Formalidades TurnKey</p>
              </div>
            </div>
            
            {/* Header Micro Logo */}
            <div className="text-right flex items-center gap-2">
              <div className="text-right">
                <span className="font-display font-black text-xs text-[#177DA6] block leading-none">DINAMUS</span>
                <span className="text-[7.5px] font-sans font-bold text-[#F2BB13] tracking-[0.05em] block mt-0.5 uppercase">ENERGIA SOLAR</span>
              </div>
              <div className="w-1 h-7.5 bg-gradient-to-b from-[#177DA6] to-[#F2BB13] rounded-full"></div>
            </div>
          </div>

          {/* Guidelines notes - Editorial Legal styling */}
          <div className="mt-4.5 text-zinc-700 text-xs font-sans leading-relaxed">
            <h4 className="font-display font-extrabold text-[10.5px] text-zinc-950 uppercase tracking-widest border-b border-zinc-150 pb-2 mb-3.5">
              CONDIÇÕES GERAIS E DECLARAÇÃO DE REQUISITOS TÉCNICOS
            </h4>
            
            <ul className="list-disc list-inside flex flex-col gap-3.5 pr-2 pl-1 leading-normal text-zinc-650">
              <li>
                <strong className="text-zinc-950 font-bold">Vigência Comercial:</strong> Esta proposta comercial possui validade assegurada por <strong className="text-zinc-950 font-bold">15 dias corridos</strong> a partir de {cliente.dataProposta}, estando condicionada à estabilidade macroeconômica cambial de hardware junto ao fornecedor principal.
              </li>
              <li>
                <strong className="text-zinc-950 font-bold">Integridade Estrutural:</strong> A contratada assume a viabilidade de pesos declarados. Eventuais laudos civis, reforços de alicerce ou substituição substancial de madeiramento correm sob encargo civil do contratante.
              </li>
              <li>
                <strong className="text-zinc-950 font-bold">Homologação da Concessionária:</strong> Toda intermediação cartorial, preenchimento de solicitação e agendamentos de auditorias técnicas são de responsabilidade operacional plena do corpo técnico da Dinamus Energia Solar.
              </li>
              <li>
                <strong className="text-zinc-950 font-bold">Encargos Tributários:</strong> A formatação financeira Turnkey explicitada no presente instrumento compreende a totalidade de obrigações tributárias e fiscais incidentes em território nacional (composição de ICMS, PIS, COFINS e IPI).
              </li>
            </ul>
          </div>

          {/* Brand/Company details block (Branding Slate Box) */}
          <div className="mt-7 bg-gradient-to-br from-zinc-50 to-zinc-100/40 border border-zinc-200 rounded-xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.01)]">
            <div className="grid grid-cols-2 gap-4 text-xs text-zinc-650 font-sans leading-relaxed">
              <div>
                <p className="font-display font-black text-[9.5px] text-zinc-950 uppercase tracking-wider block mb-1">
                  PRESTADORA DE SERVIÇOS RESPONSÁVEL
                </p>
                <p className="font-extrabold text-zinc-950 text-[13px] tracking-tight">{empresa.nome}</p>
                <p className="mt-1 font-medium">CNPJ: {empresa.cnpj}</p>
                <p className="mt-0.5 leading-tight text-zinc-500 font-medium">{empresa.endereco}</p>
              </div>
              <div className="border-l border-zinc-200 pl-5 flex flex-col justify-between">
                <div>
                  <p className="font-display font-black text-[9.5px] text-zinc-950 uppercase tracking-wider block mb-1.5">
                    CONTATOS DIRETOS & REDES
                  </p>
                  <p className="font-extrabold text-zinc-900 text-xs">Telefone: {empresa.telefone}</p>
                  <div className="grid grid-cols-2 gap-y-1 mt-1 font-medium text-zinc-500 text-[11px]">
                    <p>IG: {empresa.instagram}</p>
                    <p>FB: {empresa.facebook}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Signature Grid with Compliance Seal */}
          <div className="grid grid-cols-2 gap-10 mt-10 text-center text-xs">
            {/* Signature 1: Company representative */}
            <div className="flex flex-col items-center justify-end">
              <div className="font-sans italic text-zinc-400 mb-2.5 relative flex flex-col items-center justify-center">
                {/* Embedded Digital Seal of compliance */}
                <svg className="w-16 h-16 text-[#177DA6]/10 absolute top-[-5px] pointer-events-none" viewBox="0 0 100 100" fill="currentColor">
                  <circle cx="50" cy="50" r="41" stroke="currentColor" strokeWidth="1.5" fill="none" />
                  <circle cx="50" cy="50" r="37" stroke="currentColor" strokeWidth="1" strokeDasharray="2,2" fill="none" />
                  <path d="M50,15 L59,37 L82,37 L64,51 L72,73 L50,59 L28,73 L36,51 L18,37 L41,37 Z" fill="currentColor" />
                </svg>
                
                <span className="text-[9px] font-sans font-black text-[#177DA6] uppercase tracking-wide">DINAMUS ENERGIA</span>
                <span className="text-[#F2BB13] font-black text-[8px] uppercase tracking-wider block my-0.5">AUTENTICAS DO SISTEMA</span>
                <span className="text-[7.5px] font-mono text-zinc-400">ID SEAL: #0D5675-PE-2026</span>
              </div>
              <div className="w-11/12 h-px bg-zinc-300"></div>
              <p className="font-extrabold text-zinc-900 mt-2">{empresa.assinatura}</p>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Engenharia Dinamus Energia Solar</p>
            </div>

            {/* Signature 2: Client accord */}
            <div className="flex flex-col items-center justify-end">
              <div className="h-10"></div> {/* Blank space for actual physical or digital client sign off */}
              <div className="w-11/12 h-px bg-zinc-300"></div>
              <p className="font-extrabold text-zinc-900 mt-2">{cliente.nome}</p>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Acordo de Aceite & Configuração</p>
              <p className="text-[9px] text-[#177DA6] mt-1 font-bold">Data de Homologação: ____/____/2026</p>
            </div>
          </div>
        </div>

        {/* Footer Page numbers */}
        {renderEditorialFooter(6)}
      </div>

    </div>
  );
}
