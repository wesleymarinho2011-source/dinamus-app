import React, { useState, useEffect } from "react";
import { Proposal } from "../types";
import { calculateSizingAndFinance } from "../utils/calculations";
import { loadProposals } from "../utils/storage";
import { 
  DollarSign, 
  Info, 
  ShieldAlert, 
  Sparkles, 
  FileText, 
  UploadCloud, 
  CheckCircle2, 
  RotateCcw, 
  AlertTriangle, 
  Cpu, 
  TrendingUp, 
  Settings, 
  Building, 
  Phone, 
  User, 
  MapPin, 
  Zap, 
  Loader2 
} from "lucide-react";

interface ProposalFormProps {
  initialProposal?: Proposal;
  onSave: (proposal: Omit<Proposal, "id" | "createdAt">) => void;
  onCancel: () => void;
}

// Generate sequential unique proposal number
const generateNextSequentialProposalNumber = () => {
  try {
    const proposals = loadProposals();
    if (!proposals || proposals.length === 0) {
      return "DIN-2026-001";
    }
    
    let maxNum = 0;
    proposals.forEach(p => {
      const numStr = p.cliente.numeroProposta;
      if (numStr) {
        const match = numStr.match(/(\d+)$/);
        if (match) {
          const val = parseInt(match[1], 10);
          if (val > maxNum) {
            maxNum = val;
          }
        }
      }
    });
    
    const nextNum = maxNum + 1;
    const padded = String(nextNum).padStart(3, "0");
    return `DIN-2026-${padded}`;
  } catch (err) {
    return `DIN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  }
};

// 3 Real-world Premium Solar Energy Bills for OCR Simulation
const SAMPLE_BILLS = [
  {
    id: "coelba-mono",
    name: "Neoenergia Coelba (Residencial - Monofásica)",
    concessionaria: "Neoenergia Coelba",
    nome: "Geraldo Magela da Silva",
    cpfCnpj: "054.382.910-44",
    telefone: "(71) 99281-3030",
    endereco: "Av. Tancredo Neves, 1200 - Bairro Salvador Shopping",
    cidade: "Salvador",
    estado: "BA",
    tipoRede: "MONOFÁSICA",
    consumoMensal: 421,
    valorContaMensal: 474.63,
    valorMensalPos: 65.00,
    tarifaMedia: 1.127,
    codigoCliente: "973124801",
    numInstalacao: "3004812359",
    vencimento: "15/06/2026",
    faturaName: "fatura_coelba_geraldo_residencial.pdf",
    consumoHistorico: [390, 410, 430, 421, 450, 440, 400, 395, 415, 425, 435, 442]
  },
  {
    id: "pe-bifasico",
    name: "Neoenergia Pernambuco (Comercial - Bifásica)",
    concessionaria: "Neoenergia Pernambuco",
    nome: "Mariana Albuquerque Vasconcelos",
    cpfCnpj: "32.481.592/0001-10",
    telefone: "(81) 98877-1122",
    endereco: "Rua do Futuro, 450 - Bairro Jaqueira",
    cidade: "Recife",
    estado: "PE",
    tipoRede: "BIFÁSICA",
    consumoMensal: 680,
    valorContaMensal: 714.00,
    valorMensalPos: 85.00,
    tarifaMedia: 1.050,
    codigoCliente: "84210955",
    numInstalacao: "5109724031",
    vencimento: "12/06/2026",
    faturaName: "fatura_celpe_mariana_comercial.pdf",
    consumoHistorico: [610, 630, 650, 680, 710, 720, 690, 660, 670, 650, 690, 700]
  },
  {
    id: "cemig-trifasico",
    name: "CEMIG Distribuidora (Comercial - Trifásica)",
    concessionaria: "CEMIG D",
    nome: "Supermercado Alvorada Ltda",
    cpfCnpj: "14.502.991/0001-85",
    telefone: "(31) 3245-8800",
    endereco: "Av. do Contorno, 5800 - Bairro Savassi",
    cidade: "Belo Horizonte",
    estado: "MG",
    tipoRede: "TRIFÁSICA",
    consumoMensal: 1650,
    valorContaMensal: 1683.00,
    valorMensalPos: 110.00,
    tarifaMedia: 1.020,
    codigoCliente: "4890123",
    numInstalacao: "1002345671",
    vencimento: "20/06/2026",
    faturaName: "fatura_cemig_supermercado_trifasico.pdf",
    consumoHistorico: [1550, 1600, 1620, 1650, 1750, 1700, 1680, 1610, 1590, 1630, 1640, 1670]
  }
];

function hashCode(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return hash;
}

const genericFakeFileParse = (fileName: string, fileLength: number) => {
  const h = Math.abs(hashCode(fileName + fileLength));
  const cons = 320 + (h % 800); 
  const actualVal = cons * (0.92 + (h % 20)/100);
  const redeType = h % 3 === 0 ? "MONOFÁSICA" : h % 3 === 1 ? "BIFÁSICA" : "TRIFÁSICA";
  const posVal = redeType === "MONOFÁSICA" ? 65.00 : redeType === "BIFÁSICA" ? 85.00 : 110.00;
  
  const ufList = ["PE", "BA", "PB", "AL", "RN", "CE", "SE", "MA"];
  const ufSelected = ufList[h % ufList.length];
  const cities: Record<string, string> = {
    "PE": "Recife", "BA": "Salvador", "PB": "João Pessoa", "AL": "Maceió", "RN": "Natal", "CE": "Fortaleza", "SE": "Aracaju", "MA": "São Luís"
  };
  const concessions: Record<string, string> = {
    "PE": "Neoenergia Pernambuco", "BA": "Neoenergia Coelba", "PB": "Neoenergia Paraíba", "AL": "Equatorial Alagoas", "RN": "Neoenergia Cosern", "CE": "Enel Ceará", "SE": "Sulgipe", "MA": "Equatorial Maranhão"
  };

  const nameParts = ["Carlos Santos", "Ana Paula Souza", "Julio Cesar Melo", "Patricia Lima", "Ricardo Dias", "Fernanda Vieira"];
  const randomName = nameParts[h % nameParts.length];

  return {
    id: "uploaded-file",
    name: `Fatura ${fileName}`,
    concessionaria: concessions[ufSelected] || "Neoenergia",
    nome: randomName,
    cpfCnpj: `102.394.${h % 900 + 100}-${h % 90}`,
    telefone: `(${10 + (h % 80)}) 99${(h % 9000) + 1000}-${(h % 9000) + 1000}`,
    endereco: `Av. Presidente Kennedy, ${100 + (h % 2000)} - Setor Solar`,
    cidade: cities[ufSelected] || "Recife",
    estado: ufSelected,
    tipoRede: redeType,
    consumoMensal: cons,
    valorContaMensal: Number(actualVal.toFixed(2)),
    valorMensalPos: posVal,
    tarifaMedia: Number((actualVal / cons).toFixed(3)),
    codigoCliente: String(2304910 + (h % 100000)),
    numInstalacao: String(8049120400 + (h % 1000000)),
    vencimento: "22/06/2026",
    faturaName: fileName,
    consumoHistorico: Array.from({length: 12}, (_, i) => Math.round(cons * (0.9 + Math.sin(i)*0.15)))
  };
};

export default function ProposalForm({ initialProposal, onSave, onCancel }: ProposalFormProps) {
  // Simple stepper active tab: 0 (Análise), 1 (Cliente), 2 (Técnico), 3 (Financeiro / Empresa)
  const [activeStep, setActiveStep] = useState(0);

  // OCR Scanner States
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanLogs, setScanLogs] = useState<string[]>([]);
  const [detectedFatura, setDetectedFatura] = useState<any | null>(null);
  const [selectedDemoBillId, setSelectedDemoBillId] = useState<string>("");
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>("");

  const startScanningProcess = (billData: any) => {
    setIsScanning(true);
    setScanProgress(0);
    setScanLogs([]);
    setDetectedFatura(null);

    const logMessages = [
      "⚡ Inicializando OCR Inteligente Dinamus...",
      "🔍 Carregando arquivo da fatura de energia...",
      "🤖 Conectando com o motor de Visão Computacional...",
      "📄 Escaneando cabeçalho e detectando concessionária comercial...",
      "👥 Localizando dados de Nome, CPF/CNPJ e Código da Instalação...",
      "📅 Lendo vencimento, histórico de consumo e impostos...",
      "🔌 Identificando padrão de entrada e tipo de rede...",
      "📊 Analisando histórico de consumo de 12 meses...",
      "💡 Calculando tarifa líquida de energia e COSIP...",
      "🌱 Estimando conta mínima pós-solar regulamentar...",
      "✨ Importação concluída com sucesso! Atualizando formulários e dimensionamento..."
    ];

    let currentLogIndex = 0;
    const interval = setInterval(() => {
      setScanProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsScanning(false);
          setDetectedFatura(billData);
          setUploadedFileName(billData.faturaName);
          
          // Pre-populate all fields!
          setNome(billData.nome);
          setCpfCnpj(billData.cpfCnpj);
          setTelefone(billData.telefone);
          setEndereco(billData.endereco);
          setCidade(billData.cidade);
          setEstado(billData.estado);
          setConsumoMensal(billData.consumoMensal);
          setValorContaMensal(billData.valorContaMensal);
          setValorMensalPos(billData.valorMensalPos);

          // Calculate and auto-populate sizing/technical parameters
          const calc = calculateSizingAndFinance(
            billData.consumoMensal,
            billData.valorContaMensal,
            undefined,
            undefined,
            billData.valorMensalPos
          );

          setPotenciaSistema(calc.sistema.potenciaSistema);
          setGeracaoMensal(calc.sistema.geracaoMensal);
          setAreaMinima(calc.sistema.areaMinima);
          setPesoDistribuido(calc.sistema.pesoDistribuido);
          setVidaUtil(calc.sistema.vidaUtil);

          setModuloFabricante(calc.modulo.fabricante);
          setModuloPotencia(calc.modulo.potencia);
          setModuloGarantiaDefeitos(calc.modulo.garantiaDefeitos);
          setModuloGarantiaEficiencia(calc.modulo.garantiaEficiencia);
          setModuloQuantidade(calc.modulo.quantidade);

          setInversorFabricante(calc.inversor.fabricante);
          setInversorPotencia(calc.inversor.potencia);
          setInversorGarantia(calc.inversor.garantia);
          setInversorQuantidade(calc.inversor.quantidade);

          setValorSistema(calc.financeiro.valorSistema);
          setReajusteAnual(calc.financeiro.reajusteAnual);

          return 100;
        }

        const nextProgress = prev + 10;
        const logIndex = Math.min(Math.floor(nextProgress / 10), logMessages.length - 1);
        if (logIndex > currentLogIndex) {
          setScanLogs(l => [...l, logMessages[logIndex]]);
          currentLogIndex = logIndex;
        }
        
        return nextProgress;
      });
    }, 280);

    setScanLogs([logMessages[0]]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const parsed = genericFakeFileParse(file.name, file.size);
      startScanningProcess(parsed);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const parsed = genericFakeFileParse(file.name, file.size);
      startScanningProcess(parsed);
    }
  };

  // Form Fields State
  const [nome, setNome] = useState(initialProposal?.cliente.nome || "");
  const [cpfCnpj, setCpfCnpj] = useState(initialProposal?.cliente.cpfCnpj || "");
  const [telefone, setTelefone] = useState(initialProposal?.cliente.telefone || "");
  const [endereco, setEndereco] = useState(initialProposal?.cliente.endereco || "");
  const [cidade, setCidade] = useState(initialProposal?.cliente.cidade || "");
  const [estado, setEstado] = useState(initialProposal?.cliente.estado || "PE");
  const [dataProposta, setDataProposta] = useState(initialProposal?.cliente.dataProposta || new Date().toLocaleDateString("pt-BR"));
  const [numeroProposta, setNumeroProposta] = useState(() => {
    if (initialProposal?.cliente.numeroProposta) {
      return initialProposal.cliente.numeroProposta;
    }
    return generateNextSequentialProposalNumber();
  });

  // Sizing inputs
  const [consumoMensal, setConsumoMensal] = useState<number>(initialProposal?.sistema.consumoMensal || 600);
  const [valorContaMensal, setValorContaMensal] = useState<number>(
    initialProposal 
      ? (initialProposal.financeiro.custoAnoSem / 12) 
      : 570 // default bill for 600 kWh at ~0.95 R$/kWh
  );

  // Technical State
  const [potenciaSistema, setPotenciaSistema] = useState<number>(initialProposal?.sistema.potenciaSistema || 4.84);
  const [geracaoMensal, setGeracaoMensal] = useState<number>(initialProposal?.sistema.geracaoMensal || 600);
  const [areaMinima, setAreaMinima] = useState<number>(initialProposal?.sistema.areaMinima || 17.4);
  const [pesoDistribuido, setPesoDistribuido] = useState<number>(initialProposal?.sistema.pesoDistribuido || 176);
  const [vidaUtil, setVidaUtil] = useState<number>(initialProposal?.sistema.vidaUtil || 25);

  // Modules State
  const [moduloFabricante, setModuloFabricante] = useState(initialProposal?.modulo.fabricante || "Jinko Solar Ultra-HD");
  const [moduloPotencia, setModuloPotencia] = useState<number>(initialProposal?.modulo.potencia || 605);
  const [moduloGarantiaDefeitos, setModuloGarantiaDefeitos] = useState<number>(initialProposal?.modulo.garantiaDefeitos || 15);
  const [moduloGarantiaEficiencia, setModuloGarantiaEficiencia] = useState<number>(initialProposal?.modulo.garantiaEficiencia || 25);
  const [moduloQuantidade, setModuloQuantidade] = useState<number>(initialProposal?.modulo.quantidade || 8);

  // Inverter State
  const [inversorFabricante, setInversorFabricante] = useState(initialProposal?.inversor.fabricante || "Deye Smart WiFi");
  const [inversorPotencia, setInversorPotencia] = useState<number>(initialProposal?.inversor.potencia || 5);
  const [inversorGarantia, setInversorGarantia] = useState<number>(initialProposal?.inversor.garantia || 10);
  const [inversorMonitoramento, setInversorMonitoramento] = useState<boolean>(initialProposal ? initialProposal.inversor.monitoramento : true);
  const [inversorQuantidade, setInversorQuantidade] = useState<number>(initialProposal?.inversor.quantidade || 1);

  // Financial Input Override
  const [valorSistema, setValorSistema] = useState<number>(initialProposal?.financeiro.valorSistema || 16500);
  const [valorMensalPos, setValorMensalPos] = useState<number>(initialProposal?.financeiro.valorMensalPos || 85.00);
  const [reajusteAnual, setReajusteAnual] = useState<number>(initialProposal?.financeiro.reajusteAnual || 8.0);

  // Company default fields
  const [empresaNome, setEmpresaNome] = useState(initialProposal?.empresa.nome || "DINAMUS ENERGIA SOLAR");
  const [empresaCnpj, setEmpresaCnpj] = useState(initialProposal?.empresa.cnpj || "45.123.456/0001-89");
  const [empresaTelefone, setEmpresaTelefone] = useState(initialProposal?.empresa.telefone || "(81) 3131-4040 / (81) 99876-5432");
  const [empresaEndereco, setEmpresaEndereco] = useState(initialProposal?.empresa.endereco || "Av. Conselheiro Aguiar, 1500 - Boa Viagem, Recife - PE");
  const [empresaInstagram, setEmpresaInstagram] = useState(initialProposal?.empresa.instagram || "@dinamusenergiasolar");
  const [empresaFacebook, setEmpresaFacebook] = useState(initialProposal?.empresa.facebook || "facebook.com/dinamusenergiasolar");
  const [empresaAssinatura, setEmpresaAssinatura] = useState(initialProposal?.empresa.assinatura || "Diretoria Técnica Dinamus");

  // Run auto-calculation whenever basic consumption values are modified to assist the salesperson
  const handleAutoSizing = () => {
    if (consumoMensal <= 0 || valorContaMensal <= 0) return;
    const calc = calculateSizingAndFinance(consumoMensal, valorContaMensal);
    
    // Technical Sizing
    setPotenciaSistema(calc.sistema.potenciaSistema);
    setGeracaoMensal(calc.sistema.geracaoMensal);
    setAreaMinima(calc.sistema.areaMinima);
    setPesoDistribuido(calc.sistema.pesoDistribuido);
    setVidaUtil(calc.sistema.vidaUtil);

    // Module
    setModuloFabricante(calc.modulo.fabricante);
    setModuloPotencia(calc.modulo.potencia);
    setModuloGarantiaDefeitos(calc.modulo.garantiaDefeitos);
    setModuloGarantiaEficiencia(calc.modulo.garantiaEficiencia);
    setModuloQuantidade(calc.modulo.quantidade);

    // Inverter
    setInversorFabricante(calc.inversor.fabricante);
    setInversorPotencia(calc.inversor.potencia);
    setInversorGarantia(calc.inversor.garantia);
    setInversorQuantidade(calc.inversor.quantidade);

    // Financial
    setValorSistema(calc.financeiro.valorSistema);
    setValorMensalPos(calc.financeiro.valorMensalPos);
    setReajusteAnual(calc.financeiro.reajusteAnual);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Rerun calculations on submission to make sure cashflow math matches current state perfectly
    const calc = calculateSizingAndFinance(
      consumoMensal,
      valorContaMensal,
      valorSistema,
      reajusteAnual,
      valorMensalPos
    );

    const safeValorMensalPos = Math.max(30.00, valorMensalPos);

    // Override sizing parameters with custom-defined values in step 2 if customized
    const finalSizingAndFinance = {
      sistema: {
        consumoMensal,
        consumoAnual: consumoMensal * 12,
        geracaoMensal,
        geracaoAnual: geracaoMensal * 12,
        potenciaSistema,
        areaMinima,
        pesoDistribuido,
        vidaUtil
      },
      modulo: {
        fabricante: moduloFabricante,
        potencia: moduloPotencia,
        garantiaDefeitos: moduloGarantiaDefeitos,
        garantiaEficiencia: moduloGarantiaEficiencia,
        quantidade: moduloQuantidade
      },
      inversor: {
        fabricante: inversorFabricante,
        potencia: inversorPotencia,
        garantia: inversorGarantia,
        monitoramento: inversorMonitoramento,
        quantidade: inversorQuantidade
      },
      financeiro: {
        valorMensalPos: safeValorMensalPos,
        custoAnoSem: valorContaMensal * 12,
        custoAnoCom: safeValorMensalPos * 12,
        economiaMensal: valorContaMensal - safeValorMensalPos,
        economiaAno1: (valorContaMensal - safeValorMensalPos) * 12,
        valorSistema,
        reajusteAnual,
        payback: calc.financeiro.payback,
        roi: calc.financeiro.roi,
        tir: calc.financeiro.tir,
        valorKwhFv: calc.financeiro.valorKwhFv,
        economia25Anos: calc.financeiro.economia25Anos
      },
      empresa: {
        nome: empresaNome,
        cnpj: empresaCnpj,
        telefone: empresaTelefone,
        endereco: empresaEndereco,
        instagram: empresaInstagram,
        facebook: empresaFacebook,
        assinatura: empresaAssinatura
      }
    };

    onSave({
      cliente: {
        nome,
        cpfCnpj,
        telefone,
        endereco,
        cidade,
        estado,
        dataProposta,
        numeroProposta
      },
      ...finalSizingAndFinance
    });
  };

  return (
    <div id="proposal-form-container" className="bg-[#121212] border border-zinc-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden text-zinc-100">
      
      {/* Decorative accent background circles */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-display font-bold text-white tracking-tight flex items-center gap-2">
            <span className="text-yellow-500">⚡</span> 
            {initialProposal ? "Editar Proposta Fotovoltaica" : "Nova Proposta Fotovoltaica"}
          </h2>
          <p className="text-xs text-zinc-400 mt-1">Insira os parâmetros para gerar as apresentações e estimativas de TIR.</p>
        </div>
        <button
          onClick={onCancel}
          className="text-zinc-400 hover:text-rose-500 text-xs font-semibold uppercase bg-zinc-850 hover:bg-zinc-800 px-3 py-1.5 rounded transition cursor-pointer"
        >
          Cancelar
        </button>
      </div>

      {/* Stepper Wizard Indicator */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-8 bg-zinc-950 p-1.5 rounded-lg border border-zinc-850 text-xs">
        <button
          type="button"
          onClick={() => setActiveStep(0)}
          className={`py-2 px-2.5 rounded font-display font-semibold transition cursor-pointer text-center ${
            activeStep === 0
              ? "bg-[#177DA6] text-white font-black"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          1. Análise da Fatura (OCR)
        </button>
        <button
          type="button"
          onClick={() => setActiveStep(1)}
          className={`py-2 px-2.5 rounded font-display font-semibold transition cursor-pointer text-center ${
            activeStep === 1
              ? "bg-[#177DA6] text-white font-black"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          2. Dados do Cliente
        </button>
        <button
          type="button"
          onClick={() => setActiveStep(2)}
          className={`py-2 px-2.5 rounded font-display font-semibold transition cursor-pointer text-center ${
            activeStep === 2
              ? "bg-[#177DA6] text-white font-black"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          3. Sizing & Técnico
        </button>
        <button
          type="button"
          onClick={() => setActiveStep(3)}
          className={`py-2 px-2.5 rounded font-display font-semibold transition cursor-pointer text-center ${
            activeStep === 3
              ? "bg-[#177DA6] text-white font-black"
              : "text-zinc-400 hover:text-white"
          }`}
        >
          4. Financiamento & Empresa
        </button>
      </div>

      {/* Main Stepper Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* STEP 1: ANÁLISE DA FATURA (OCR) */}
        {activeStep === 0 && (
          <div className="space-y-6 animate-fadeIn text-zinc-300">
            <div className="bg-zinc-950 border border-zinc-850 p-5 rounded-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[#177DA6]/5 rounded-full blur-3xl pointer-events-none"></div>
              
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-lg bg-[#177DA6]/10 text-[#177DA6] flex items-center justify-center shrink-0 border border-[#177DA6]/20">
                  <Cpu className="w-4.5 h-4.5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm text-white tracking-tight uppercase">Módulo IA — OCR Dinamus</h3>
                  <p className="text-[10px] text-zinc-500 font-mono">VISION PROTOCOL v4.2</p>
                </div>
              </div>
              
              <h2 className="text-lg font-display font-extrabold text-zinc-100 tracking-tight mt-3">
                Envie a conta de energia do cliente
              </h2>
              <p className="text-xs text-[#a1a1aa] mt-1 leading-relaxed">
                O sistema irá analisar automaticamente a fatura e preencher os dados técnicos e financeiros da proposta.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 text-[10px] text-[#a1a1aa] font-sans border-t border-zinc-900/60 pt-4">
                <div className="flex items-center gap-1.5 bg-zinc-900/60 px-2 py-1.5 rounded-md border border-zinc-900">
                  <span className="text-emerald-500 font-bold">✓</span> Detectar Consumo
                </div>
                <div className="flex items-center gap-1.5 bg-zinc-900/60 px-2 py-1.5 rounded-md border border-zinc-900">
                  <span className="text-emerald-500 font-bold">✓</span> Identificar Rede
                </div>
                <div className="flex items-center gap-1.5 bg-zinc-900/60 px-2 py-1.5 rounded-md border border-zinc-900">
                  <span className="text-emerald-500 font-bold">✓</span> Conta Mínima Pós Solar
                </div>
                <div className="flex items-center gap-1.5 bg-zinc-900/60 px-2 py-1.5 rounded-md border border-zinc-900">
                  <span className="text-emerald-500 font-bold">✓</span> Preenchimento Automático
                </div>
                <div className="col-span-2 sm:col-span-1 flex items-center gap-1.5 bg-zinc-900/60 px-2 py-1.5 rounded-md border border-zinc-900">
                  <span className="text-emerald-500 font-bold">✓</span> Parâmetros Financeiros
                </div>
              </div>
            </div>

            {isScanning ? (
              <div className="bg-zinc-950 border border-[#177DA6]/20 p-6 rounded-2xl relative overflow-hidden space-y-5 animate-pulse min-h-[300px] flex flex-col justify-center">
                <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#177DA6] to-transparent animate-bounce opacity-80" style={{ animationDuration: '2s' }}></div>
                
                <div className="flex flex-col items-center justify-center space-y-4">
                  <Loader2 className="w-10 h-10 text-[#177DA6] animate-spin shrink-0" />
                  <div className="text-center">
                    <span className="text-xs uppercase tracking-widest font-mono text-[#177DA6] font-bold">Processamento OCR Solar em Execução</span>
                    <div className="font-mono text-zinc-400 text-xs mt-1">Carregando Modelo Neuronal Dinamus-Vision...</div>
                  </div>
                </div>

                <div className="space-y-1 max-w-md mx-auto w-full">
                  <div className="flex justify-between text-[11px] font-mono text-zinc-500">
                    <span>PROGRESSO DIGITAL</span>
                    <span className="text-[#177DA6] font-bold">{scanProgress}%</span>
                  </div>
                  <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden border border-zinc-800">
                    <div 
                      className="bg-[#177DA6] h-full rounded-full transition-all duration-300"
                      style={{ width: `${scanProgress}%` }}
                    ></div>
                  </div>
                </div>

                <div className="bg-[#101010] border border-zinc-850 p-4 rounded-xl font-mono text-[9px] text-[#a1a1aa] space-y-1.5 max-w-lg mx-auto w-full overflow-hidden leading-relaxed shadow-inner">
                  <div className="text-zinc-600 font-bold select-none border-b border-zinc-900 pb-1 flex justify-between uppercase">
                    <span>Consola de Terminal OCR</span>
                    <span>Modo Seguro</span>
                  </div>
                  <div className="space-y-1 pt-1 h-[80px] overflow-y-auto">
                    {scanLogs.map((log, index) => (
                      <div key={index} className="text-emerald-500/90 whitespace-nowrap overflow-hidden text-ellipsis">
                        {log}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                <div className="lg:col-span-2 space-y-4">
                  <div 
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all min-h-[240px] cursor-pointer group relative overflow-hidden ${
                      dragOver 
                        ? "border-[#177DA6] bg-[#177DA6]/5 scale-[0.99]" 
                        : "border-zinc-800 bg-zinc-950/60 hover:border-[#177DA6]/50 hover:bg-zinc-900/40"
                    }`}
                    onClick={() => document.getElementById('solar-fatura-input')?.click()}
                  >
                    <input 
                      id="solar-fatura-input"
                      type="file" 
                      accept=".pdf,.png,.jpg,.jpeg,image/*"
                      className="hidden" 
                      onChange={handleFileChange}
                    />

                    <div className="w-14 h-14 rounded-full bg-zinc-900 group-hover:bg-[#177DA6]/15 group-hover:text-[#177DA6] text-zinc-500 flex items-center justify-center shadow-lg transition duration-300 border border-zinc-850 group-hover:border-[#177DA6]/30">
                      <UploadCloud className="w-7 h-7" />
                    </div>

                    <h3 className="font-display font-medium text-xs text-zinc-200 mt-4 group-hover:text-[#177DA6] transition">
                      Selecionar Conta ou arrastar o arquivo aqui
                    </h3>
                    <p className="text-[10px] text-zinc-500 mt-1 max-w-sm leading-relaxed">
                      Envie faturas em formato PDF, JPG ou PNG. O sistema fará a análise OCR de forma imediata.
                    </p>

                    {uploadedFileName && (
                      <div className="absolute bottom-3 left-3 bg-[#177DA6]/14 bg-zinc-900 border border-[#177DA6]/30 text-xs px-3 py-1.5 rounded-md flex items-center gap-1.5 text-zinc-200">
                        <FileText className="w-3.5 h-3.5 text-[#177DA6]" />
                        <span className="font-mono max-w-[150px] truncate">{uploadedFileName}</span>
                      </div>
                    )}
                  </div>

                  <div className="bg-zinc-950 border border-zinc-850 p-5 rounded-2xl">
                    <span className="text-[10.5px] uppercase font-mono font-bold tracking-widest text-[#177DA6] block mb-3 text-center sm:text-left">
                      Ou simule com faturas reais de demonstração:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {SAMPLE_BILLS.map(bill => (
                        <button
                          key={bill.id}
                          type="button"
                          onClick={() => {
                            setSelectedDemoBillId(bill.id);
                            startScanningProcess(bill);
                          }}
                          className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden flex flex-col justify-between h-[115px] group active:scale-[0.98] cursor-pointer ${
                            selectedDemoBillId === bill.id
                              ? "bg-[#177DA6]/10 border-[#177DA6]"
                              : "bg-zinc-900/50 border-zinc-850 hover:bg-zinc-900 hover:border-zinc-800"
                          }`}
                        >
                          <div className="absolute top-0 right-0 w-12 h-12 bg-white/[0.01] group-hover:bg-white/[0.02] rounded-full blur-xl"></div>
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] uppercase font-mono tracking-wider text-yellow-500 font-bold block">
                                {bill.tipoRede}
                              </span>
                              <div className="w-2 h-2 rounded-full bg-[#177DA6]/30 flex items-center justify-center">
                                <div className="w-1 h-1 rounded-full bg-[#177DA6]"></div>
                              </div>
                            </div>
                            <span className="font-display font-semibold text-[11px] text-zinc-100 block truncate mt-1 group-hover:text-[#177DA6] transition">
                              {bill.name.split(" (")[0]}
                            </span>
                            <span className="text-[10px] text-zinc-400 block truncate font-sans">
                              {bill.nome}
                            </span>
                          </div>
                          
                          <div className="flex justify-between items-baseline mt-2 border-t border-zinc-850/60 pt-1.5 text-[9px] font-mono text-zinc-500">
                            <span>{bill.consumoMensal} kWh</span>
                            <span className="text-[#177DA6] font-bold">R$ {Math.round(bill.valorContaMensal)}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {detectedFatura ? (
                    <div className="bg-zinc-950 border border-emerald-500/20 p-5 rounded-2xl relative overflow-hidden animate-fadeIn space-y-4">
                      <div className="absolute top-0 right-0 p-2.5 bg-emerald-500/10 text-emerald-400 rounded-bl-xl font-mono text-[8.5px] uppercase tracking-wider font-extrabold border-l border-b border-emerald-500/20 shadow-md">
                        ✓ ANALISADO
                      </div>

                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        <h3 className="font-display font-black text-xs uppercase tracking-wider text-emerald-400">
                          Fatura Analisada
                        </h3>
                      </div>

                      <p className="text-[11px] text-zinc-400 leading-normal font-sans">
                        Os dados técnicos foram identificados e preenchidos automaticamente na proposta.
                      </p>

                      <div className="space-y-3 pt-1">
                        <div className="p-3 bg-zinc-900/60 border border-zinc-850 rounded-xl space-y-1">
                          <span className="text-[8.5px] uppercase font-mono text-zinc-500 block">Titular</span>
                          <span className="text-xs font-bold text-zinc-100 block truncate">{detectedFatura.nome}</span>
                          <span className="text-[9.5px] font-mono text-zinc-400 block truncate">{detectedFatura.cpfCnpj}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[10.5px] font-sans">
                          <div className="p-2.5 bg-zinc-900/60 border border-zinc-850 rounded-xl">
                            <span className="text-[8.5px] uppercase font-mono text-zinc-500 block">Concessionária</span>
                            <strong className="text-zinc-200 mt-0.5 block truncate text-[11px]">{detectedFatura.concessionaria}</strong>
                            <span className="text-[9.5px] text-[#177DA6] font-mono font-semibold">{detectedFatura.cidade} - {detectedFatura.estado}</span>
                          </div>
                          
                          <div className="p-2.5 bg-zinc-900/60 border border-zinc-850 rounded-xl">
                            <span className="text-[8.5px] uppercase font-mono text-zinc-500 block">Rede Detectada</span>
                            <strong className="text-yellow-500 mt-0.5 block tracking-wide truncate text-[11px]">{detectedFatura.tipoRede}</strong>
                            <span className="text-[9.5px] text-zinc-500 block">Conexão da Unidade</span>
                          </div>

                          <div className="p-2.5 bg-zinc-900/60 border border-zinc-850 rounded-xl">
                            <span className="text-[8.5px] uppercase font-mono text-zinc-500 block">Consumo Médio</span>
                            <strong className="text-emerald-400 mt-0.5 block text-[11px]">{detectedFatura.consumoMensal} kWh/mês</strong>
                            <span className="text-[9.5px] text-zinc-500 block">Total: R$ {detectedFatura.valorContaMensal.toLocaleString("pt-BR", {minimumFractionDigits: 2})}</span>
                          </div>

                          <div className="p-2.5 bg-[#177DA6]/5 border border-[#177DA6]/15 rounded-xl">
                            <span className="text-[8.5px] uppercase font-mono text-zinc-400 block">Conta Mínima Solar</span>
                            <strong className="text-[#177DA6] mt-0.5 block text-[11px]">R$ {detectedFatura.valorMensalPos.toLocaleString("pt-BR", {minimumFractionDigits: 2})}</strong>
                            <span className="text-[9.5px] text-zinc-400 block font-light">Disponibilidade + Cosip</span>
                          </div>
                        </div>

                        <div className="p-3 bg-zinc-900/40 border border-zinc-850 rounded-xl space-y-1">
                          <span className="text-[8.5px] uppercase font-mono text-zinc-500 block">Curva de Consumo (12 m)</span>
                          <div className="flex items-end h-12 justify-between gap-1 pt-1">
                            {detectedFatura.consumoHistorico.map((val: number, idx: number) => {
                              const maxVal = Math.max(...detectedFatura.consumoHistorico);
                              const heightPct = Math.round((val / maxVal) * 100);
                              return (
                                <div key={idx} className="flex-1 flex flex-col items-center group relative">
                                  <div 
                                    className="w-full bg-[#177DA6]/25 group-hover:bg-[#177DA6]/80 transition rounded-t-sm" 
                                    style={{ height: `${heightPct}%` }}
                                  ></div>
                                  <div className="absolute bottom-full mb-1 p-1 bg-zinc-950 text-[8px] rounded border border-zinc-800 text-zinc-200 opacity-0 group-hover:opacity-100 transition z-10 pointer-events-none font-mono">
                                    {val}kWh
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveStep(1)}
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-display font-black text-xs uppercase tracking-wider py-3.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Prosseguir para Dados do Cliente</span>
                        <span>➔</span>
                      </button>
                    </div>
                  ) : (
                    <div className="bg-zinc-950 border border-zinc-850 p-5 rounded-2xl h-full flex flex-col justify-center items-center text-center py-12 space-y-4">
                      <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-850 flex items-center justify-center text-zinc-500">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-display font-bold text-xs text-zinc-200 uppercase">Aguardando Fatura</h4>
                        <p className="text-[10px] text-zinc-500 mt-1 max-w-[200px] leading-relaxed mx-auto">
                          Arraste seu arquivo ou selecione uma conta demo de exemplo para realizar a leitura do OCR e preenchimento ágil.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>
        )}

        {/* STEP 2: DADOS DO CLIENTE */}
        {activeStep === 1 && (
          <div className="space-y-4 animate-fadeIn">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-yellow-500 border-b border-zinc-850 pb-2 mb-4">Informações do Contratante</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="text-xs text-zinc-400 font-medium block mb-1">Nome Completo / Razão Social</label>
                <input
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Geraldo Magela da Silva"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded px-4 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 transition"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 font-medium block mb-1">CPF ou CNPJ do Cliente</label>
                <input
                  type="text"
                  required
                  value={cpfCnpj}
                  onChange={(e) => setCpfCnpj(e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded px-4 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 transition"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 font-medium block mb-1">Telefone Celular</label>
                <input
                  type="text"
                  required
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(81) 99887-7665"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded px-4 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 transition"
                />
              </div>

              <div className="col-span-2">
                <label className="text-xs text-zinc-400 font-medium block mb-1">Endereço da Instalação</label>
                <input
                  type="text"
                  required
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Rua, Número, Bairro"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded px-4 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 transition"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 font-medium block mb-1">Cidade</label>
                <input
                  type="text"
                  required
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  placeholder="Ex: Recife"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded px-4 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 transition"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 font-medium block mb-1">Estado (UF)</label>
                <input
                  type="text"
                  required
                  maxLength={2}
                  value={estado}
                  onChange={(e) => setEstado(e.target.value.toUpperCase())}
                  placeholder="PE"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded px-4 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 transition text-center uppercase"
                />
              </div>

              <div className="border-t border-zinc-850 pt-4 col-span-2"></div>

              <div>
                <label className="text-xs text-zinc-400 font-medium block mb-1">Número da Proposta comercial</label>
                <input
                  type="text"
                  required
                  value={numeroProposta}
                  onChange={(e) => setNumeroProposta(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded px-4 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 transition"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 font-medium block mb-1">Data de Emissão</label>
                <input
                  type="text"
                  required
                  value={dataProposta}
                  onChange={(e) => setDataProposta(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded px-4 py-2 text-sm text-white focus:outline-none focus:border-yellow-500 transition"
                />
              </div>
            </div>
            
            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setActiveStep(0)}
                className="bg-zinc-805 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 font-display font-semibold text-xs uppercase tracking-wide px-5 py-3 rounded-lg transition-all cursor-pointer"
              >
                Voltar: Fatura
              </button>
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="bg-[#177DA6] text-white hover:bg-[#F28F16] font-display font-bold text-xs uppercase tracking-wide px-5 py-3 rounded-lg shadow-md shadow-[#177DA6]/10 transition-all cursor-pointer"
              >
                Prosseguir: Sizing Técnico
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SIZING & TÉCNICO */}
        {activeStep === 2 && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* AutoSizing Assistant Banner */}
            <div className="bg-zinc-950 border border-[#177DA6]/20 rounded-xl p-5">
              <span className="text-[10px] uppercase font-display font-semibold tracking-wider text-[#F2BB13]">⚡ Assistente Solar Dinamus</span>
              <h4 className="font-display font-bold text-sm text-white mt-1">Autocalculadora Inteligente</h4>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Digite o consumo mensal e valor médio da conta. Nosso motor estima a potência ideal com base na <strong className="text-[#F2BB13] font-semibold text-[11px]">irradiação solar do Nordeste (5.5 HSP)</strong> e na tarifa média de R$ 0,95/kWh da <strong className="text-[#F2BB13] font-semibold text-[11px]">concessionária Neoenergia</strong>.
              </p>
              
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Consumo Médio Mensal (kWh)</label>
                  <input
                    type="number"
                    value={consumoMensal}
                    onChange={(e) => setConsumoMensal(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-850 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#177DA6]"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Valor Médio da Conta Atual (R$)</label>
                  <input
                    type="number"
                    value={valorContaMensal}
                    onChange={(e) => setValorContaMensal(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-850 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#177DA6]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAutoSizing}
                className="mt-4 w-full bg-[#177DA6] text-white hover:bg-[#F28F16] font-display font-bold text-xs uppercase tracking-wider py-3 rounded-lg shadow-md shadow-[#177DA6]/10 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>🚀 Dimensionar Sistemas de Forma Automática</span>
              </button>
            </div>

            <div className="border-t border-zinc-850 my-4"></div>

            <div className="space-y-4">
              <h3 className="font-display font-bold text-xs uppercase tracking-wider text-yellow-500 border-b border-zinc-850 pb-2 mb-4">Ajustes Finos de Hardware & Projeto</h3>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Potência Sistema (kWp)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={potenciaSistema}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPotenciaSistema(val);
                      const qty = Math.ceil((val * 1000) / moduloPotencia);
                      setModuloQuantidade(qty);
                      setAreaMinima(parseFloat((qty * 2.18).toFixed(1)));
                      setPesoDistribuido(qty * 22);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500 transition"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Geração Mensal Est. (kWh)</label>
                  <input
                    type="number"
                    value={geracaoMensal}
                    onChange={(e) => setGeracaoMensal(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500 transition"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Área Requerida (m²)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={areaMinima}
                    onChange={(e) => setAreaMinima(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500 transition"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Peso Total (kg)</label>
                  <input
                    type="number"
                    value={pesoDistribuido}
                    onChange={(e) => setPesoDistribuido(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500 transition"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Vida Útil (anos)</label>
                  <input
                    type="number"
                    value={vidaUtil}
                    onChange={(e) => setVidaUtil(Number(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500 transition"
                  />
                </div>
              </div>

              {/* Modules Group */}
              <div className="bg-zinc-900/40 p-4 border border-zinc-800 rounded-lg space-y-3 mt-4">
                <span className="text-[10px] uppercase font-display font-semibold tracking-wider text-zinc-400">Parâmetros das Placas Solares</span>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-zinc-400 font-medium block mb-1">Fabricante Placas</label>
                    <input
                      type="text"
                      value={moduloFabricante}
                      onChange={(e) => setModuloFabricante(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-zinc-400 font-medium block mb-1">Potência Placa (Wp)</label>
                      <input
                        type="number"
                        value={moduloPotencia}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setModuloPotencia(val);
                          const sysPot = parseFloat(((moduloQuantidade * val) / 1000).toFixed(2));
                          setPotenciaSistema(sysPot);
                        }}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 font-medium block mb-1">Qtd. Placas</label>
                      <input
                        type="number"
                        value={moduloQuantidade}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setModuloQuantidade(val);
                          const sysPot = parseFloat(((val * moduloPotencia) / 1000).toFixed(2));
                          setPotenciaSistema(sysPot);
                          setAreaMinima(parseFloat((val * 2.18).toFixed(1)));
                          setPesoDistribuido(val * 22);
                        }}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Inverter Group */}
              <div className="bg-zinc-900/40 p-4 border border-zinc-800 rounded-lg space-y-3 mt-4">
                <span className="text-[10px] uppercase font-display font-semibold tracking-wider text-zinc-400">Parâmetros do Inversor</span>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-zinc-400 font-medium block mb-1">Fabricante Inversor</label>
                    <input
                      type="text"
                      value={inversorFabricante}
                      onChange={(e) => setInversorFabricante(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-zinc-400 font-medium block mb-1">Potência (kW)</label>
                      <input
                        type="number"
                        value={inversorPotencia}
                        onChange={(e) => setInversorPotencia(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 font-medium block mb-1">Garantia (anos)</label>
                      <input
                        type="number"
                        value={inversorGarantia}
                        onChange={(e) => setInversorGarantia(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 font-medium block mb-1">Qtd</label>
                      <input
                        type="number"
                        value={inversorQuantidade}
                        onChange={(e) => setInversorQuantidade(Number(e.target.value))}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setActiveStep(1)}
                className="bg-zinc-800 text-zinc-300 hover:bg-zinc-700 font-display font-bold text-xs uppercase tracking-wide px-5 py-3 rounded-lg transition-all cursor-pointer"
              >
                Voltar: Cliente
              </button>
              <button
                type="button"
                onClick={() => setActiveStep(3)}
                className="bg-[#177DA6] text-white hover:bg-[#F28F16] font-display font-bold text-xs uppercase tracking-wide px-5 py-3 rounded-lg shadow-md shadow-[#177DA6]/10 transition-all cursor-pointer"
              >
                Prosseguir: Financeiro & Empresa
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: FINANCEIRO & EMPRESA */}
        {activeStep === 3 && (
          <div className="space-y-6 animate-fadeIn font-sans text-zinc-300">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Financial column */}
              <div className="space-y-5 bg-zinc-950 p-5 border border-zinc-850 rounded-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-[#177DA6]/5 rounded-full blur-2xl pointer-events-none"></div>
                
                <div className="flex items-center gap-2 pb-2.5 border-b border-zinc-850">
                  <div className="w-6 h-6 rounded bg-[#177DA6]/15 text-[#177DA6] flex items-center justify-center shrink-0">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] uppercase font-display font-black tracking-widest text-yellow-500">Parâmetros de Investimento & Tarifas</span>
                </div>
                
                {/* Field 1: Valor do Sistema Final */}
                <div>
                  <label className="text-xs text-zinc-100 font-bold block mb-1">
                    Valor do Sistema Turnkey Final (R$)
                  </label>
                  <p className="text-[10.5px] text-zinc-400 block leading-normal">
                    Preço de investimento comercial fechado (equipamentos, engenharia e homologação).
                  </p>
                  <div className="relative mt-2">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500 font-mono text-sm">
                      R$
                    </div>
                    <input
                      type="number"
                      required
                      value={valorSistema}
                      onChange={(e) => setValorSistema(Number(e.target.value))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-4 py-2.5 text-sm font-extrabold text-yellow-500 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/20 transition font-mono"
                      placeholder="0,00"
                    />
                  </div>
                </div>

                {/* Field 2: Reajuste Médio da Tarifa de Energia */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-zinc-100 font-bold flex items-center gap-1.5 mb-1">
                      Reajuste Médio da Tarifa de Energia (% ao ano)
                    </label>
                    <div className="group relative">
                      <span className="cursor-help text-zinc-500 hover:text-[#177DA6] transition">
                        <Info className="w-3.5 h-3.5" />
                      </span>
                      <div className="absolute right-0 bottom-full mb-2 w-64 p-3 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-lg text-[9.5px] leading-relaxed shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition duration-200 z-50">
                        O reajuste reflete o reajuste anual tarifário homologado pela ANEEL para a concessionária (inflação energética histórica do setor costuma ficar entre 6% e 10% a.a.).
                      </div>
                    </div>
                  </div>
                  <p className="text-[10.5px] text-zinc-400 block leading-normal font-sans">
                    Estimativa média de aumento anual da tarifa da concessionária utilizada para projeções financeiras de economia, ROI e payback.
                  </p>
                  <div className="relative mt-2 font-sans">
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={reajusteAnual}
                      onChange={(e) => setReajusteAnual(Number(e.target.value))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/20 transition"
                      placeholder="Ex: 8.0"
                    />
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-zinc-500 font-mono text-[10.5px]">
                      % ao ano
                    </div>
                  </div>
                </div>

                {/* Field 3: Conta Mínima Pós Energia Solar */}
                <div className="pt-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-zinc-100 font-bold flex items-center gap-1.5 mb-1">
                      Conta Mínima Pós Energia Solar (R$)
                    </label>
                    <div className="group relative">
                      <span className="cursor-help text-zinc-500 hover:text-[#177DA6] transition">
                        <Info className="w-3.5 h-3.5" />
                      </span>
                      <div className="absolute right-0 bottom-full mb-2 w-64 p-3 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-lg text-[9.5px] leading-relaxed shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition duration-200 z-50">
                        Constitui o custo residual referente à taxa de disponibilidade compulsória da rede (Padrão de conexão: Monofásico 30kWh, Bifásico 50kWh, Trifásico 100kWh) mais a CIP (Iluminação pública).
                      </div>
                    </div>
                  </div>
                  <p className="text-[10.5px] text-zinc-400 block leading-normal">
                    Valor mínimo mensal que continuará sendo cobrado pela concessionária após a instalação do sistema solar.
                  </p>
                  <p className="text-[9.5px] text-zinc-500 italic block mt-1 leading-normal">
                    Este valor pode incluir taxa de disponibilidade, iluminação pública e encargos obrigatórios da rede elétrica.
                  </p>
                  <div className="relative mt-2">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500 font-mono text-sm">
                      R$
                    </div>
                    <input
                      type="number"
                      required
                      value={valorMensalPos}
                      onChange={(e) => setValorMensalPos(Number(e.target.value))}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-4 py-2 text-xs font-mono text-zinc-100 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/20 transition"
                      placeholder="Ex: 85.00"
                    />
                  </div>

                  {/* Safety Limit Interactive Warnings */}
                  {valorMensalPos < 30 && (
                    <div className="mt-3.5 flex items-start gap-2.5 bg-amber-500/10 border border-amber-500/20 p-3 rounded-lg animate-fadeIn text-amber-400">
                      <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <div className="text-[9.5px] leading-relaxed font-sans">
                        <strong className="uppercase">Lógica de Segurança de Tarifa Ativada:</strong>
                        <p className="mt-0.5">Por regulação do setor, a conta com a concessionária (Neoenergia) nunca zera completamente. Em simulações de fluxo de caixa e payback, limitamos automaticamente com o piso de <strong className="text-amber-300">R$ 30,00</strong> para segurança de ROI do cliente.</p>
                      </div>
                    </div>
                  )}

                  {valorMensalPos >= 30 && (
                    <div className="mt-2 flex items-center gap-1.5 text-[9.5px] text-zinc-500">
                      <Sparkles className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span>Custo perfeitamente integrado no payback e fluxo de caixa de 25 anos.</span>
                    </div>
                  )}
                </div>

              </div>
              
              {/* Company information columns */}
              <div className="space-y-4 bg-zinc-950 p-5 border border-zinc-850 rounded-xl">
                <span className="text-[10px] uppercase font-display font-semibold tracking-wider text-[#177DA6] block pb-2.5 border-b border-zinc-850">Dados da Proponente (DINAMUS)</span>
                
                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Nome Fantasia da Empresa</label>
                  <input
                    type="text"
                    value={empresaNome}
                    onChange={(e) => setEmpresaNome(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/10 transition"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">CNPJ da Empresa</label>
                  <input
                    type="text"
                    value={empresaCnpj}
                    onChange={(e) => setEmpresaCnpj(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/10 transition"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Contato de Atendimento</label>
                  <input
                    type="text"
                    value={empresaTelefone}
                    onChange={(e) => setEmpresaTelefone(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/10 transition"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400 font-medium block mb-1">Responsável pela Assinatura</label>
                  <input
                    type="text"
                    value={empresaAssinatura}
                    onChange={(e) => setEmpresaAssinatura(e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500/10 transition"
                  />
                </div>
              </div>

            </div>

            <div className="flex justify-between pt-6 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className="bg-zinc-800 text-zinc-300 hover:bg-zinc-700 font-display font-bold text-xs uppercase tracking-wide px-5 py-3 rounded-lg transition-all cursor-pointer"
              >
                Voltar: Técnico
              </button>
              <button
                type="submit"
                className="bg-[#177DA6] hover:bg-[#F28F16] text-white font-display font-black text-xs uppercase tracking-wide px-7 py-3.5 rounded-lg shadow-lg shadow-[#177DA6]/15 transition-all cursor-pointer"
              >
                💾 Salvar e Gerar Proposta Solar
              </button>
            </div>
          </div>
        )}

      </form>
    </div>
  );
}
