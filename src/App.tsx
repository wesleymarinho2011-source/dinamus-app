import React, { useState, useEffect } from "react";
import { Proposal } from "./types";
import { loadProposals, createProposal, updateProposal, deleteProposal, duplicateProposal } from "./utils/storage";
import { generate25YearFlows } from "./utils/calculations";
import DinamusLogo from "./components/DinamusLogo";
import ProposalForm from "./components/ProposalForm";
import PdfDocument from "./components/PdfDocument";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { 
  Users, 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  Copy, 
  Eye, 
  FileText, 
  TrendingUp, 
  DollarSign, 
  Sun, 
  LogOut, 
  Mail, 
  PhoneCall, 
  Sliders, 
  Lock, 
  User, 
  Moon,
  CheckCircle,
  Share2,
  Download,
  Printer,
  ArrowLeft,
  Settings
} from "lucide-react";

// Cache for converted colors to keep getComputedStyle extremely fast during rendering
const colorCache = new Map<string, string>();

function convertModernColorToRgb(colorStr: string): string {
  if (!colorStr || typeof colorStr !== "string" || (!colorStr.includes("oklch") && !colorStr.includes("oklab"))) {
    return colorStr;
  }
  if (colorCache.has(colorStr)) {
    return colorCache.get(colorStr)!;
  }
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d");
    if (!ctx) return colorStr;
    ctx.fillStyle = colorStr;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const result = a === 255 
      ? `rgb(${r}, ${g}, ${b})` 
      : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
    colorCache.set(colorStr, result);
    return result;
  } catch (e) {
    return colorStr;
  }
}

export default function App() {
  // Theme state (Dark Theme is the luxurious system standard, but light is supported)
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Proposals and Search state
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  // Views / UI flow states
  const [currentView, setCurrentView] = useState<"dashboard" | "form" | "preview">("dashboard");
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  
  // PDF Compile tracking
  const [isCompilingPdf, setIsCompilingPdf] = useState(false);
  const [compileProgress, setCompileProgress] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [compiledPdfUrl, setCompiledPdfUrl] = useState<string | null>(null);
  const [compiledPdfFilename, setCompiledPdfFilename] = useState<string>("");

  // Clean stale compiled PDF blobs when selecting a different proposal or view
  useEffect(() => {
    if (compiledPdfUrl) {
      URL.revokeObjectURL(compiledPdfUrl);
      setCompiledPdfUrl(null);
      setCompiledPdfFilename("");
    }
  }, [selectedProposal, currentView]);

  // Load list of proposals from DB on startup + Handle Shared proposals via URL hash
  useEffect(() => {
    const list = loadProposals();
    setProposals(list);

    // Parse shared proposal hash
    const hash = window.location.hash;
    if (hash && hash.startsWith("#share=")) {
      try {
        const b64Data = hash.substring(7); // remove "#share="
        const decodedStr = decodeURIComponent(escape(window.atob(b64Data)));
        const sharedProposal = JSON.parse(decodedStr) as Proposal;
        
        if (sharedProposal && sharedProposal.id) {
          // Auto-login to make it ultra seamless
          setIsLoggedIn(true);
          
          // Check if this shared proposal is already in our list. If not, save it!
          const exists = list.some(p => p.id === sharedProposal.id);
          if (!exists) {
            // Save to storage
            const updatedList = [sharedProposal, ...list];
            localStorage.setItem("dinamus_proposals", JSON.stringify(updatedList));
            setProposals(updatedList);
          }
          
          setSelectedProposal(sharedProposal);
          setCurrentView("preview");
          
          // Clear hash to clean the address bar nicely
          window.history.replaceState(null, "", window.location.pathname);
        }
      } catch (err) {
        console.error("Erro ao importar proposta compartilhada:", err);
      }
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setIsLoggingIn(true);

    // Dynamic mock credentials for a professional solar sales team
    setTimeout(() => {
      const u = username.trim().toLowerCase();
      if (
        ((u === "admin@dinamus.com.br" || u === "admin") && password === "dinamus123") ||
        ((u === "wesley@dinamus.com.br" || u === "wesley") && password === "1234")
      ) {
        setIsLoggedIn(true);
        setLoginError("");
      } else {
        setLoginError("Credenciais inválidas. Use usuario: admin (dinamus123) ou wesley (1234)");
      }
      setIsLoggingIn(false);
    }, 900);
  };

  // Log out handler
  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername("");
    setPassword("");
    setCurrentView("dashboard");
    setSelectedProposal(null);
  };

  // Searching filter
  const filteredProposals = proposals.filter((p) => {
    const text = (p.cliente.nome + " " + p.cliente.cidade + " " + p.cliente.numeroProposta).toLowerCase();
    return text.includes(searchTerm.toLowerCase());
  });

  // Calculate executive KPIs
  const totalkWp = proposals.reduce((acc, p) => acc + p.sistema.potenciaSistema, 0);
  const totalActiveValue = proposals.reduce((acc, p) => acc + p.financeiro.valorSistema, 0);
  const avgPayback = proposals.length > 0 
    ? (proposals.reduce((acc, p) => acc + p.financeiro.payback, 0) / proposals.length).toFixed(1) 
    : "0.0";
  const cumulativeSavings25Y = proposals.reduce((acc, p) => acc + p.financeiro.economia25Anos, 0);

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL"
    }).format(val);
  };

  // CRUD events
  const handleCreateOrUpdate = (formData: Omit<Proposal, "id" | "createdAt">) => {
    if (selectedProposal && currentView === "form") {
      const updated = updateProposal(selectedProposal.id, formData);
      if (updated) {
        setProposals(loadProposals());
        setSelectedProposal(updated);
        setCurrentView("preview");
      }
    } else {
      const created = createProposal(formData);
      setProposals(loadProposals());
      setSelectedProposal(created);
      setCurrentView("preview");
    }
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Deseja realmente remover esta proposta? Esta ação é irreversível.")) {
      deleteProposal(id);
      setProposals(loadProposals());
    }
  };

  const handleDuplicate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const copy = duplicateProposal(id);
    if (copy) {
      setProposals(loadProposals());
      // Flash message alert
      alert("Proposta solar duplicada com sucesso!");
    }
  };

  // Real-time calculation of flow arrays for the charts
  const getSelectedFlows = () => {
    if (!selectedProposal) return [];
    const fin = selectedProposal.financeiro;
    const sis = selectedProposal.sistema;
    
    // Rerun generator logic to populate the full 25 years sequence
    const data = generate25YearFlows(
      fin.valorSistema,
      sis.consumoMensal,
      fin.custoAnoSem / 12,
      fin.valorMensalPos,
      sis.geracaoMensal,
      fin.reajusteAnual
    );
    return data.yearlyFlows;
  };

  // EXPORT TO PDF COMPILING ROUTINE
  const compileAndDownloadPdf = async () => {
    if (!selectedProposal) return;
    setIsCompilingPdf(true);
    setCompileProgress(10);
    setCompiledPdfUrl(null);
    setCompiledPdfFilename("");

    const originalGetComputedStyle = window.getComputedStyle;

    try {
      // Monkey-patch window.getComputedStyle to translate any oklch/oklab colors into standard rgb/rgba
      // so html2canvas does not throw "Attempting to parse an unsupported color function"
      window.getComputedStyle = function (elt, pseudoElt) {
        const style = originalGetComputedStyle(elt, pseudoElt);
        return new Proxy(style, {
          get(target, prop, receiver) {
            if (typeof prop === "symbol") {
              return Reflect.get(target, prop, receiver);
            }
            try {
              const originalValue = target[prop as any];
              if (typeof originalValue === "string" && (originalValue.includes("oklch") || originalValue.includes("oklab"))) {
                return convertModernColorToRgb(originalValue);
              }
              if (typeof originalValue === "function") {
                return function (...args: any[]) {
                  try {
                    const val = (originalValue as Function).apply(target, args);
                    if (typeof val === "string" && (val.includes("oklch") || val.includes("oklab"))) {
                      return convertModernColorToRgb(val);
                    }
                    return val;
                  } catch (e) {
                    // Fallback using target context if apply fails
                    return (originalValue as Function).apply(target, args);
                  }
                };
              }
              return originalValue;
            } catch (err) {
              // Gracefully fallback to Reflect if native getter throws
              try {
                return Reflect.get(target, prop, receiver);
              } catch (e) {
                return undefined;
              }
            }
          }
        });
      } as any;

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true
      });

      const pageIds = [
        "pdf-page-1",
        "pdf-page-2",
        "pdf-page-3",
        "pdf-page-4",
        "pdf-page-5",
        "pdf-page-6"
      ];

      for (let i = 0; i < pageIds.length; i++) {
        setCompileProgress(Math.round(20 + (i / pageIds.length) * 75));
        const pageElement = document.getElementById(pageIds[i]);
        if (!pageElement) continue;

        // Render page to high-quality canvas
        const canvas = await html2canvas(pageElement, {
          scale: 2.5, // 2.5x multiplier for ultra-sharp high-definition print resolution
          useCORS: true,
          logging: false,
          allowTaint: false, // DO NOT pull in tainted pixels to prevent canvas security block
          backgroundColor: i === 0 ? "#060f1b" : "#ffffff"
        });

        const imgData = canvas.toDataURL("image/png");
        
        if (i > 0) {
          doc.addPage();
        }
        
        // A4 physical dimensions: 210mm x 297mm
        doc.addImage(imgData, "PNG", 0, 0, 210, 297, undefined, "FAST");
      }

      setCompileProgress(100);
      const safeClientName = selectedProposal.cliente.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // remove accents and tildes
        .replace(/[^a-zA-Z0-9\s]/g, "")   // remove weird chars
        .trim()
        .replace(/\s+/g, "-")            // spaces to hyphens
        .toUpperCase();
      const filename = `PROPOSTA-DINAMUS-${safeClientName}.pdf`;

      // Generate a Blob URL for ultra-reliable manual download trigger
      const pdfBlob = doc.output("blob");
      const blobUrl = URL.createObjectURL(pdfBlob);
      setCompiledPdfUrl(blobUrl);
      setCompiledPdfFilename(filename);

      // Attempt automatic download (may be blocked by browser/iframe sandbox policies)
      try {
        doc.save(filename);
      } catch (saveErr) {
        console.warn("Direct download via jsPDF save was blocked, fallback is ready for click.", saveErr);
      }
    } catch (err) {
      console.error("Erro ao gerar PDF:", err);
      const errMsg = err instanceof Error ? err.message : String(err);
      alert(`Houve um contratempo interno ao exportar o PDF.\nDetalhes técnicos: ${errMsg}\n\nPor favor, tente novamente ou use a opção de "Imprimir/Salvar A4" para salvar via navegador.`);
    } finally {
      // Always restore getComputedStyle safely
      window.getComputedStyle = originalGetComputedStyle;
      setTimeout(() => {
        setIsCompilingPdf(false);
        setCompileProgress(0);
      }, 500);
    }
  };

  // Sharing integrations
  const getWhatsAppLink = () => {
    if (!selectedProposal) return "";
    const p = selectedProposal;
    const textMsg = `Olá, *${p.cliente.nome}*! ☀️\n\nIdentificamos as oportunidades ideais para seu consumo! Sua Proposta Fotovoltaica Personalizada da *DINAMUS ENERGIA SOLAR* está finalizada.\n\n📊 *Resumo Técnico & Financeiro*:\n- Nº da Proposta: *${p.cliente.numeroProposta}*\n- Potência: *${p.sistema.potenciaSistema} kWp*\n- Módulos: *${p.modulo.quantidade}x ${p.modulo.fabricante}*\n- Economia Estimada (Ano 1): *${formatBRL(p.financeiro.economiaAno1)}*\n- Payback Médio: *${p.financeiro.payback} anos*\n\nNossa tecnologia está em anexo. Para mais detalhes rápidos, entre em contato!\nAss: *Equipe Dinamus Energia Solar*`;
    const cleanPhone = p.cliente.telefone.replace(/\D/g, "");
    return `https://api.whatsapp.com/send?phone=55${cleanPhone}&text=${encodeURIComponent(textMsg)}`;
  };

  const getEmailLink = () => {
    if (!selectedProposal) return "";
    const p = selectedProposal;
    const subject = `Estudo Solar Dinamus - Proposta Comercial Nº ${p.cliente.numeroProposta}`;
    const mailBody = `Prezado(a) ${p.cliente.nome},\n\nÉ com enorme satisfação que disponibilizamos o estudo financeiro e técnico da sua usina de geração distribuída, elaborado pela Dinamus Energia Solar.\n\nTivemos excelentes resultados no dimensionamento do seu imóvel:\n\n- Potência Instalável: ${p.sistema.potenciaSistema} kWp\n- Economia Estimada Mensal: ${formatBRL(p.financeiro.economiaMensal)} /mês\n- Tempo estimado de retorno do capital (Payback): ${p.financeiro.payback} anos\n- Retorno Financeiro Acumulado em 25 anos: ${formatBRL(p.financeiro.economia25Anos)}\n\nEstamos à disposição para agendar a homologação e iniciar a instalação turnkey de alta performance.\n\nAtenciosamente,\n\nCentral de Vendas Dinamus Energia Solar\nTelefone: ${p.empresa.telefone}\nInstagram: ${p.empresa.instagram}`;
    return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailBody)}`;
  };

  const getShareableLink = () => {
    if (!selectedProposal) return "";
    try {
      const url = new URL(window.location.href);
      url.hash = `share=${window.btoa(unescape(encodeURIComponent(JSON.stringify(selectedProposal))))}`;
      return url.toString();
    } catch (e) {
      return `${window.location.origin}${window.location.pathname}#share=${window.btoa(unescape(encodeURIComponent(JSON.stringify(selectedProposal))))}`;
    }
  };

  // Toggle Dark Theme Class Hook
  const rootClass = isDarkMode ? "dark bg-[#0A0A0A] text-slate-200" : "bg-zinc-50 text-zinc-800";

  return (
    <div id="dinamus-app-container" className={`min-h-screen transition-colors duration-200 font-sans ${rootClass}`}>
      
      {/* 1. LOGIN SCREEN OVERLAY */}
      {!isLoggedIn ? (
        <div id="login-screen" className="flex items-center justify-center min-h-screen px-4 bg-[#0A0A0A]">
          {/* Animated golden particle blur */}
          <div className="absolute inset-0 opacity-10 pointer-events-none flex items-center justify-center">
            <svg className="w-full h-full max-w-lg text-[#177DA6] blur-3xl animate-pulse" viewBox="0 0 100 100" fill="currentColor">
              <ellipse cx="50" cy="50" rx="30" ry="30" />
            </svg>
          </div>

          <div className="z-10 w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl p-8 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] relative">
            <div className="flex flex-col items-center mb-6">
              <DinamusLogo size="lg" variant="color" bgContext="dark" />
              <p className="text-[#177DA6] font-display font-bold uppercase tracking-[0.08em] mt-4">
                Plataforma de Propostas Premium
              </p>
            </div>

            {loginError && (
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-xs text-rose-450 text-center mb-5">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase tracking-wider text-zinc-550 font-bold block mb-1.5">Usuário ou E-mail</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 w-4 font-normal text-zinc-500" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ex: admin@dinamus.com.br"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 pl-11 text-sm text-white focus:outline-none focus:border-[#177DA6] transition-colors placeholder-zinc-650"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-zinc-550 font-bold block mb-1.5">Senha de Acesso</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 w-4 font-normal text-zinc-500" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 pl-11 text-sm text-white focus:outline-none focus:border-[#177DA6] transition-colors placeholder-zinc-650"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-[#177DA6] hover:bg-[#F28F16] text-white font-display font-black text-xs uppercase tracking-wider py-3.5 rounded-lg shadow-xl shadow-[#177DA6]/10 hover:shadow-lg transition-all duration-150 transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2 mt-6 cursor-pointer"
              >
                {isLoggingIn ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Autenticando Proponente...</span>
                  </>
                ) : (
                  <>
                    <span>Entrar no Painel Administrativo</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-5 border-t border-zinc-900 text-center text-[10px] text-zinc-500">
              <p>Copyright © 2026 DINAMUS Solar S.A.</p>
              <p className="mt-1 text-zinc-600">usuario: <strong className="text-zinc-500">wesley</strong> (1234) ou <strong className="text-zinc-500">admin</strong> (dinamus123)</p>
            </div>
          </div>
        </div>
      ) : (
        /* 2. CORPORATE CORE WORKFLOW APP */
        <div id="corporate-core" className="flex flex-col min-h-screen bg-[#0A0A0A]">
          
          {/* Header Bar */}
          <header className="sticky top-0 z-40 bg-zinc-950 border-b border-zinc-850 px-6 py-4 flex items-center justify-between shadow-md">
            <div className="flex items-center gap-4 cursor-pointer" onClick={() => { setCurrentView("dashboard"); setSelectedProposal(null); }}>
              <div className="flex items-center gap-3">
                <DinamusLogo size="sm" variant="color" bgContext="dark" className="flex-row items-center gap-3.5 justify-start text-left text-zinc-100" />
              </div>
              <div className="h-6 w-px bg-zinc-800 hidden sm:block"></div>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-full">
                <div className="w-2 h-2 rounded-full animate-pulse bg-emerald-500"></div>
                <span className="text-xs font-medium text-zinc-400">Sistema Online</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Theme toggle */}
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                title="Alternar Cores"
                className="p-2 transition rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 border border-zinc-800 bg-zinc-950 cursor-pointer"
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* Log out button */}
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 border border-rose-500/10 hover:border-rose-500/40 bg-zinc-950 text-zinc-400 hover:text-rose-450 text-xs font-semibold px-3 py-2 rounded-lg transition overflow-hidden cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Desconectar</span>
              </button>
            </div>
          </header>

          {/* Sided Content Layout */}
          <div className="flex flex-1 overflow-hidden">
            
            {/* LEFT SIDEBAR PANEL (Immersive Navigation Indicator) */}
            <aside className="w-20 border-r border-zinc-850 hidden md:flex flex-col items-center py-8 gap-8 bg-zinc-950 shrink-0">
              <button 
                onClick={() => { setCurrentView("dashboard"); setSelectedProposal(null); }}
                className={`p-3 rounded-xl transition-all relative ${currentView === "dashboard" ? "text-[#177DA6] bg-[#177DA6]/10" : "text-zinc-500 hover:text-zinc-300"}`}
                title="Painel de Controle"
              >
                <Users className="w-6 h-6" />
                {currentView === "dashboard" && <div className="absolute right-0 top-1/4 w-1 h-1/2 bg-[#177DA6] rounded-l"></div>}
              </button>
              
              <button 
                onClick={() => { setSelectedProposal(null); setCurrentView("form"); }}
                className={`p-3 rounded-xl transition-all relative ${currentView === "form" && !selectedProposal ? "text-[#177DA6] bg-[#177DA6]/10" : "text-zinc-500 hover:text-zinc-300"}`}
                title="Nova Proposta"
              >
                <Plus className="w-6 h-6" />
                {currentView === "form" && !selectedProposal && <div className="absolute right-0 top-1/4 w-1 h-1/2 bg-[#177DA6] rounded-l"></div>}
              </button>

              <button 
                disabled={!selectedProposal}
                onClick={() => { if (selectedProposal) setCurrentView("preview"); }}
                className={`p-3 rounded-xl transition-all relative ${(currentView === "preview" || (currentView === "form" && selectedProposal)) ? "text-[#177DA6] bg-[#177DA6]/10" : "text-zinc-500 hover:text-zinc-300"} ${!selectedProposal ? "opacity-25 cursor-not-allowed" : "cursor-pointer"}`}
                title="Estudo Técnico Ativo"
              >
                <FileText className="w-6 h-6" />
                {(currentView === "preview" || (currentView === "form" && selectedProposal)) && <div className="absolute right-0 top-1/4 w-1 h-1/2 bg-[#177DA6] rounded-l"></div>}
              </button>

              <div className="mt-auto p-3 flex flex-col items-center gap-4">
                <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-500">
                  ADM
                </div>
              </div>
            </aside>

            {/* Scrollable Work Area */}
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
              
              {/* Core Content Container */}
              <main className="flex-grow p-4 sm:p-8 max-w-7xl mx-auto w-full">
                
                {/* VIEW A: EXECUTIVE DASHBOARD */}
                {currentView === "dashboard" && (
                  <div className="space-y-6 animate-fadeIn">
                    
                    {/* Executive KPIs Panel */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      {/* KPI 1 */}
                      <div className="bg-[#121212] border border-zinc-800 p-5 rounded-2xl flex items-center justify-between shadow-lg relative overflow-hidden">
                        <div className="absolute top-[-20%] right-[-10%] w-20 h-20 bg-yellow-500/5 rounded-full blur-2xl"></div>
                        <div>
                          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-zinc-500">Potência Consolidada</span>
                          <h3 className="text-2xl font-display font-extrabold text-white mt-1.5">{totalkWp.toFixed(1)} <span className="text-xs font-normal text-zinc-400">kWp</span></h3>
                          <p className="text-[9px] text-zinc-600 mt-1">Capacidade de geração real</p>
                        </div>
                        <div className="w-10 h-10 bg-yellow-500/10 text-yellow-550 rounded-lg flex items-center justify-center shrink-0 border border-yellow-500/20">
                          <Sun className="w-5 h-5 text-yellow-500" />
                        </div>
                      </div>

                      {/* KPI 2 */}
                      <div className="bg-[#121212] border border-zinc-800 p-5 rounded-2xl flex items-center justify-between shadow-lg relative overflow-hidden">
                        <div className="absolute top-[-20%] right-[-10%] w-20 h-20 bg-[#177DA6]/5 rounded-full blur-2xl"></div>
                        <div>
                          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-zinc-500">Volume Financeiro</span>
                          <h3 className="text-2xl font-display font-extrabold text-[#F2BB13] mt-1.5">{formatBRL(totalActiveValue)}</h3>
                          <p className="text-[9px] text-zinc-600 mt-1">Faturamento sob proposta</p>
                        </div>
                        <div className="w-10 h-10 bg-[#177DA6]/10 text-[#177DA6] rounded-lg flex items-center justify-center shrink-0 border border-[#177DA6]/20">
                          <DollarSign className="w-5 h-5 text-[#177DA6]" />
                        </div>
                      </div>

                      {/* KPI 3 */}
                      <div className="bg-[#121212] border border-zinc-800 p-5 rounded-2xl flex items-center justify-between shadow-lg relative overflow-hidden">
                        <div className="absolute top-[-20%] right-[-10%] w-20 h-20 bg-[#F2BB13]/5 rounded-full blur-2xl"></div>
                        <div>
                          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-zinc-500">Payback Acumulado</span>
                          <h3 className="text-2xl font-display font-extrabold text-white mt-1.5">{avgPayback} <span className="text-xs font-normal text-zinc-400">Anos</span></h3>
                          <p className="text-[9px] text-zinc-600 mt-1">Média de retorno estimada</p>
                        </div>
                        <div className="w-10 h-10 bg-[#F2BB13]/10 text-[#F2BB13] rounded-lg flex items-center justify-center shrink-0 border border-[#F2BB13]/20">
                          <TrendingUp className="w-5 h-5 text-[#F2BB13]" />
                        </div>
                      </div>

                      {/* KPI 4 */}
                      <div className="bg-[#121212] border border-zinc-800 p-5 rounded-2xl flex items-center justify-between shadow-lg relative overflow-hidden">
                        <div className="absolute top-[-20%] right-[-10%] w-20 h-20 bg-[#177DA6]/5 rounded-full blur-2xl"></div>
                        <div>
                          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-zinc-500">Economia Est. 25 Anos</span>
                          <h3 className="text-2xl font-display font-extrabold text-emerald-500 mt-1.5">{formatBRL(cumulativeSavings25Y)}</h3>
                          <p className="text-[9px] text-zinc-600 mt-1">Lucro acumulado do cliente</p>
                        </div>
                        <div className="w-10 h-10 bg-emerald-500/10 text-emerald-555 rounded-lg flex items-center justify-center shrink-0 border border-emerald-500/20">
                          <Sliders className="w-5 h-5 text-emerald-500" />
                        </div>
                      </div>
                    </div>

                    {/* Search Bar & Primary Actions Row */}
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-[#121212] border border-zinc-800 p-5 rounded-2xl shadow-md">
                      {/* Search box block */}
                      <div className="relative w-full sm:max-w-md">
                        <Search className="absolute left-3.5 top-3.5 w-4 text-zinc-500" />
                        <input
                          type="text"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder="Buscar por cliente, cidade ou número da proposta..."
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 pl-11 text-xs text-white focus:outline-none focus:border-[#177DA6] transition-colors placeholder-zinc-500"
                        />
                      </div>

                      <button
                        onClick={() => { setSelectedProposal(null); setCurrentView("form"); }}
                        className="w-full sm:w-auto bg-[#177DA6] hover:bg-[#F28F16] text-white font-display font-black text-xs uppercase tracking-wider px-6 py-3.5 rounded-lg shadow-lg shadow-[#177DA6]/15 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4 text-white stroke-[3]" />
                        <span>Criar Nova Proposta Comercial</span>
                      </button>
                    </div>

                    {/* Proposals Active Grid */}
                    <div>
                      <h3 className="font-display font-bold text-[10px] uppercase text-zinc-500 tracking-wider mb-3.5">Estudos e Propostas Cadastradas</h3>
                      
                      {filteredProposals.length === 0 ? (
                        <div className="bg-[#121212] border border-zinc-800 rounded-2xl p-16 text-center text-zinc-500">
                          <FileText className="w-12 h-12 mx-auto text-zinc-700 opacity-40 mb-3" />
                          <p className="text-sm font-semibold text-zinc-400">Nenhuma proposta comercial identificada.</p>
                          <p className="text-xs text-zinc-600 mt-1">Insira um novo registro ou refine os termos de busca no painel superior.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {filteredProposals.map((p) => (
                            <div
                              key={p.id}
                              className="bg-[#121212] hover:bg-zinc-950 border border-zinc-800 hover:border-yellow-500/30 rounded-2xl p-6 shadow-md transition-all duration-150 transform hover:-translate-y-0.5 flex flex-col justify-between"
                            >
                              <div>
                                {/* Card top bar */}
                                <div className="flex justify-between items-start">
                                  <span className="text-[9px] font-mono font-bold bg-zinc-950 text-zinc-400 px-2.5 py-1 rounded border border-zinc-850">
                                    {p.cliente.numeroProposta}
                                  </span>
                                  <span className="text-[10px] text-zinc-500 font-medium">
                                    {new Date(p.createdAt).toLocaleDateString("pt-BR")}
                                  </span>
                                </div>

                                {/* Client Name & Technical metadata */}
                                <h4 className="font-display font-bold text-base text-white tracking-tight mt-3 mb-1 line-clamp-1">
                                  {p.cliente.nome}
                                </h4>
                                <p className="text-xs text-zinc-450 font-medium">{p.cliente.cidade} - {p.cliente.estado}</p>

                                <div className="grid grid-cols-3 gap-2 bg-zinc-950 p-3.5 rounded-xl border border-zinc-850 my-4 text-center text-xs">
                                  <div>
                                    <span className="text-[8.5px] text-zinc-550 block uppercase font-display tracking-widest font-bold">Potência</span>
                                    <strong className="text-zinc-100 block mt-0.5 text-sm font-display font-bold">{p.sistema.potenciaSistema} kWp</strong>
                                  </div>
                                  <div>
                                    <span className="text-[8.5px] text-zinc-550 block uppercase font-display tracking-widest font-bold">Payback</span>
                                    <strong className="text-yellow-500 block mt-0.5 text-sm font-display font-bold">{p.financeiro.payback} Anos</strong>
                                  </div>
                                  <div>
                                    <span className="text-[8.5px] text-zinc-550 block uppercase font-display tracking-widest font-bold">Investimento</span>
                                    <strong className="text-zinc-100 block mt-0.5 text-sm font-display font-bold">{formatBRL(p.financeiro.valorSistema)}</strong>
                                  </div>
                                </div>
                              </div>

                              {/* Actions block footer */}
                              <div className="flex items-center justify-between pt-4 border-t border-zinc-800/80 mt-2 text-xs">
                                <button
                                  onClick={() => { setSelectedProposal(p); setCurrentView("preview"); }}
                                  className="text-yellow-500 hover:text-yellow-400 font-display font-bold transition inline-flex items-center gap-1.5 cursor-pointer bg-zinc-950 border border-zinc-800 px-3 py-2 rounded-lg"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Visualizar Proposta</span>
                                </button>

                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => { setSelectedProposal(p); setCurrentView("form"); }}
                                    title="Editar Dados"
                                    className="p-2 transition text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg bg-zinc-950 border border-zinc-800 cursor-pointer"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={(e) => handleDuplicate(p.id, e)}
                                    title="Duplicar"
                                    className="p-2 transition text-zinc-400 hover:text-yellow-500 hover:bg-zinc-900 rounded-lg bg-zinc-950 border border-zinc-800 cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDelete(p.id)}
                                    title="Excluir"
                                    className="p-2 transition text-rose-500 hover:text-rose-400 hover:bg-rose-550/10 rounded-lg bg-zinc-950 border border-zinc-800 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                )}

                {/* VIEW B: CREATION / EDITING FORM */}
                {currentView === "form" && (
                  <div className="max-w-3xl mx-auto">
                    <ProposalForm
                      initialProposal={selectedProposal || undefined}
                      onSave={handleCreateOrUpdate}
                      onCancel={() => { setCurrentView("dashboard"); setSelectedProposal(null); }}
                    />
                  </div>
                )}

                {/* VIEW C: WYSIWYG PROPOSAL PRESENTATION PREVIEW PANEL */}
                {currentView === "preview" && selectedProposal && (
                  <div className="space-y-6 animate-fadeIn">
                    
                    {/* Preview controllers bar */}
                    <div className="bg-[#121212] border border-zinc-800 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between no-print">
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <button
                          onClick={() => { setCurrentView("dashboard"); setSelectedProposal(null); }}
                          className="p-2.5 transition text-zinc-400 hover:text-white bg-zinc-950 border border-zinc-850 hover:border-zinc-700 rounded-xl inline-flex cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <div>
                          <h3 className="font-display font-bold text-white text-sm">Visualizador de Documentos</h3>
                          <p className="text-[10px] text-zinc-400 mt-0.5 font-medium">Estudo focado gerado para {selectedProposal.cliente.nome}</p>
                        </div>
                      </div>

                      {/* Actions row */}
                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                        {/* Share on WhatsApp */}
                        <a
                          href={getWhatsAppLink()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-[#25D366] hover:bg-[#20ba5a] text-black font-display font-black text-[10px] rounded-lg uppercase tracking-wider inline-flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/10 cursor-pointer"
                        >
                          <PhoneCall className="w-3.5 h-3.5 black font-bold" />
                          <span>WhatsApp</span>
                        </a>

                        {/* Share on Email */}
                        <a
                          href={getEmailLink()}
                          className="px-4 py-2 bg-zinc-900 hover:bg-zinc-850 text-white font-display font-bold text-[10px] rounded-lg uppercase tracking-wider inline-flex items-center gap-1.5 transition-all border border-zinc-800 cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5 text-zinc-400" />
                          <span>E-mail</span>
                        </a>

                        {/* Edit Proposal Parameters */}
                        <button
                          onClick={() => setCurrentView("form")}
                          className="px-4 py-2 bg-zinc-900 hover:bg-zinc-850 text-white font-display font-semibold text-[10px] border border-zinc-800 rounded-lg uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5 text-zinc-400" />
                          <span>Ajustar Dados</span>
                        </button>

                        {/* Direct A4 Printer (Reliable Alternative to Download) */}
                        <button
                          onClick={() => window.print()}
                          className="px-4 py-2 bg-[#2573D3] hover:bg-[#1e60b1] text-white font-display font-black text-[10px] rounded-lg uppercase tracking-wider inline-flex items-center gap-1.5 transition-all shadow-md shadow-blue-500/10 cursor-pointer"
                          title="Melhor opção: Imprima na impressora A4 ou Salve como PDF direto pelo navegador"
                        >
                          <Printer className="w-3.5 h-3.5 text-white stroke-[2.5]" />
                          <span>Imprimir / Salvar A4</span>
                        </button>

                        {/* Download PDF Compiled Trigger */}
                        <button
                          onClick={compileAndDownloadPdf}
                          disabled={isCompilingPdf}
                          className="px-5 py-2.5 bg-[#177DA6] hover:bg-[#F28F16] text-white font-display font-black text-[10px] rounded-lg uppercase tracking-wider inline-flex items-center gap-1.5 transition-all shadow-lg shadow-[#177DA6]/15 cursor-pointer disabled:opacity-50"
                        >
                          {isCompilingPdf ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                              <span>Compilando {compileProgress}%...</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5 text-white stroke-[3]" />
                              <span>Baixar PDF Comercial</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* PDF Live compilation feedback overlay panel */}
                    {isCompilingPdf && (
                      <div className="bg-[#177DA6] text-white p-4 rounded-xl flex items-center justify-between font-bold text-xs uppercase tracking-wider shadow-xl border border-[#177DA6]/30 animate-pulse no-print">
                        <div className="flex items-center gap-2">
                          <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                          <span>Renderizando páginas fotovoltaicas em alta resolução... Aguarde a finalização do download.</span>
                        </div>
                        <span>{compileProgress}%</span>
                      </div>
                    )}

                    {/* Highly-visible, ultra-reliable manual download trigger when compile finishes */}
                    {compiledPdfUrl && (
                      <div className="bg-emerald-500/10 border-2 border-emerald-500/30 rounded-2xl p-6 flex flex-col md:flex-row gap-4 items-center justify-between text-left shadow-lg shadow-emerald-500/5 animate-fadeIn no-print">
                        <div className="flex gap-4 items-center">
                          <div className="w-12 h-12 bg-emerald-500/15 text-emerald-400 flex items-center justify-center rounded-2xl font-display font-black text-2xl shrink-0 border border-emerald-500/20">
                            ✓
                          </div>
                          <div className="text-xs space-y-1 font-sans">
                            <h4 className="font-display font-black text-emerald-400 uppercase tracking-widest text-[11px]">
                              PDF COMERCIAL GERADO COM SUCESSO!
                            </h4>
                            <p className="text-zinc-300 leading-relaxed font-medium">
                              O estudo técnico e financeiro foi sintetizado em alta resolução. Caso o download automático tenha sido bloqueado pelo seu navegador, clique no botão ao lado.
                            </p>
                          </div>
                        </div>
                        <a
                          href={compiledPdfUrl}
                          download={compiledPdfFilename}
                          className="px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-black font-display font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/15 inline-flex items-center gap-2 cursor-pointer shrink-0 border border-emerald-400 active:scale-95"
                        >
                          <Download className="w-4 h-4 text-black stroke-[3]" />
                          <span>📥 SALVAR PDF NO COMPUTADOR</span>
                        </a>
                      </div>
                    )}

                    {/* PLATFORM IFRAME SANDBOX DOWNLOAD WARNING & HELP */}
                    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-2xl p-6 flex flex-col md:flex-row gap-5 items-start text-left no-print">
                      <div className="w-12 h-12 bg-yellow-500/15 text-yellow-400 flex items-center justify-center rounded-2xl font-display font-extrabold text-2xl shrink-0 border border-yellow-500/20">
                        ⚡
                      </div>
                      <div className="text-xs space-y-3 font-sans flex-1 w-full">
                        <h4 className="font-display font-black text-yellow-400 uppercase tracking-widest text-xs">
                          IMPORTANTE: Solucionar Bloqueio de Download e Impressão
                        </h4>
                        <p className="text-zinc-300 leading-relaxed">
                          Por diretrizes de segurança padrão do Google Chrome e outros navegadores modernos, downloads automáticos de arquivos (PDF) e caixas de impressão direta são <strong className="text-yellow-500">travados para aplicativos rodando dentro de um Iframe lateral de testes</strong>. 
                        </p>
                        <p className="text-zinc-300 leading-relaxed">
                          Para resolver isso de forma rápida e 100% definitiva, você só precisa acessar este simulador diretamente fora do frame. Use uma das opções abaixo:
                        </p>

                        <div className="space-y-4 pt-1">
                          {/* Option A: Click to Open */}
                          <div>
                            <span className="text-[10px] uppercase font-display font-semibold text-zinc-400 tracking-wider block mb-1.5">Opção 1: Clique para Abrir Direito</span>
                            <a
                              href={getShareableLink()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="bg-[#177DA6] hover:bg-[#F28F16] text-white font-display font-black text-[11px] uppercase tracking-wider px-5 py-3 rounded-xl transition-all shadow-md shadow-[#177DA6]/10 inline-flex items-center gap-1.5 cursor-pointer border border-[#177DA6]/20"
                            >
                              <span>🚀 Abrir em Nova Aba</span>
                              <span className="text-[13px]">↗</span>
                            </a>
                          </div>

                          {/* Option B: Copy/Paste Manually */}
                          <div className="w-full">
                            <span className="text-[10px] uppercase font-display font-semibold text-zinc-400 tracking-wider block mb-1.5">
                              Opção 2: Copiar e Colar o link manualmente (100% Garantido se bloqueador de popups estiver ativo)
                            </span>
                            <div className="flex gap-2 w-full max-w-xl">
                              <input
                                type="text"
                                readOnly
                                onClick={(e) => (e.target as HTMLInputElement).select()}
                                value={getShareableLink()}
                                className="bg-zinc-950 border border-zinc-850 px-3 py-2 text-[10px] rounded-lg text-zinc-300 font-mono flex-1 focus:outline-none focus:border-[#177DA6] select-all"
                              />
                              <button
                                onClick={() => {
                                  try {
                                    const link = getShareableLink();
                                    navigator.clipboard.writeText(link);
                                    setCopiedLink(true);
                                    setTimeout(() => setCopiedLink(false), 2000);
                                  } catch (err) {
                                    alert("Selecione o texto ao lado e copie normalmente usando Ctrl+C!");
                                  }
                                }}
                                className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-display font-bold uppercase text-[9px] tracking-wider transition-all border border-zinc-700 shrink-0 cursor-pointer"
                              >
                                {copiedLink ? "Copiado!" : "Copiar"}
                              </button>
                            </div>
                            <span className="text-[9px] text-zinc-500 block mt-1">
                              Cole o link acima diretamente no campo de endereço do seu navegador e pressione <kbd className="text-zinc-400">Enter</kbd> para abrir o app livre de travas.
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Print Layout Stage Viewer */}
                    <div id="print-stage-wrapper" className="bg-[#121212] border border-zinc-800 rounded-2xl p-6 overflow-x-auto">
                      <div className="text-center mb-5 text-[10px] text-zinc-500 font-bold uppercase tracking-widest no-print">
                        --- PRÉ-VISUALIZAÇÃO DE PÁGINAS A4 ---
                      </div>
                      <div className="scale-90 sm:scale-100 origin-top transform pb-12">
                        <PdfDocument proposal={selectedProposal} yearlyFlows={getSelectedFlows()} />
                      </div>
                    </div>

                  </div>
                )}

              </main>

              {/* Dynamic stats mini footer */}
              <footer className="h-12 bg-zinc-950 border-t border-zinc-850 flex items-center px-6 justify-between text-[9px] font-bold tracking-wider text-zinc-500 uppercase shrink-0">
                <div className="flex gap-6 overflow-hidden max-w-full">
                  <span className="hidden sm:flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full"></div> 
                    MÉDIA PAYBACK: <strong className="text-zinc-300">{avgPayback} ANOS</strong>
                  </span>
                  <span className="hidden sm:flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full"></div> 
                    RETORNO CAPACIDADE: <strong className="text-zinc-300">{totalkWp.toFixed(1)} kWp</strong>
                  </span>
                  <span className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-yellow-500 rounded-full"></div> 
                    ECONOMIA SÉRIE CO2: <strong className="text-emerald-500">{formatBRL(cumulativeSavings25Y)}</strong>
                  </span>
                </div>
                <div className="text-[8.5px] text-zinc-500 font-mono tracking-tight shrink-0">
                  DINAMUS Solar Pro v1.4.2 Professional
                </div>
              </footer>

            </div>
          </div>

        </div>
      )}

    </div>
  );
}
