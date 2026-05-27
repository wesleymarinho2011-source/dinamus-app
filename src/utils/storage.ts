import { Proposal } from "../types";

const DEFAULT_PROPOSALS: Proposal[] = [
  {
    id: "PROP-2026-001",
    createdAt: new Date("2026-05-10T14:30:00Z").toISOString(),
    cliente: {
      nome: "Condomínio Edifício Mirante do Mar",
      cpfCnpj: "12.345.678/0001-90",
      telefone: "(81) 98822-4455",
      endereco: "Av. Bernardo Vieira de Melo, 3500 - Piedade",
      cidade: "Jaboatão dos Guararapes",
      estado: "PE",
      dataProposta: "11/05/2026",
      numeroProposta: "DIN-2026-001"
    },
    sistema: {
      consumoMensal: 1450,
      consumoAnual: 17400,
      geracaoMensal: 1480,
      geracaoAnual: 17760,
      potenciaSistema: 13.31,
      areaMinima: 48,
      pesoDistribuido: 480,
      vidaUtil: 25
    },
    modulo: {
      fabricante: "Jinko Solar N-Type Mono-Crystalline",
      potencia: 605,
      garantiaDefeitos: 15,
      garantiaEficiencia: 25,
      quantidade: 22
    },
    inversor: {
      fabricante: "Deye Trifásico Smart Hybrid",
      potencia: 12,
      garantia: 10,
      monitoramento: true,
      quantidade: 1
    },
    financeiro: {
      valorMensalPos: 120.00,
      custoAnoSem: 19340.00,
      custoAnoCom: 1440.00,
      economiaMensal: 1491.60,
      economiaAno1: 17900.00,
      valorSistema: 39500.00,
      reajusteAnual: 8.5,
      payback: 2.2,
      roi: 1220.4,
      tir: 46.2,
      valorKwhFv: 0.11,
      economia25Anos: 485000.00
    },
    empresa: {
      nome: "DINAMUS ENERGIA SOLAR",
      cnpj: "45.123.456/0001-89",
      telefone: "(81) 3131-4040 / (81) 99876-5432",
      endereco: "Av. Conselheiro Aguiar, 1500 - Boa Viagem, Recife - PE",
      instagram: "@dinamusenergiasolar",
      facebook: "facebook.com/dinamusenergiasolar",
      assinatura: "Diretoria Técnica Dinamus"
    }
  },
  {
    id: "PROP-2026-002",
    createdAt: new Date("2026-05-18T09:12:00Z").toISOString(),
    cliente: {
      nome: "Mercado Pão de Ouro Ltda",
      cpfCnpj: "40.231.554/0002-31",
      telefone: "(81) 99122-3132",
      endereco: "Rua do Futuro, 105 - Jaqueira",
      cidade: "Recife",
      estado: "PE",
      dataProposta: "19/05/2026",
      numeroProposta: "DIN-2026-002"
    },
    sistema: {
      consumoMensal: 4200,
      consumoAnual: 50400,
      geracaoMensal: 4250,
      geracaoAnual: 51000,
      potenciaSistema: 37.51,
      areaMinima: 136,
      pesoDistribuido: 1364,
      vidaUtil: 25
    },
    modulo: {
      fabricante: "Canadian Solar Bifacial Dual-Glass",
      potencia: 605,
      garantiaDefeitos: 15,
      garantiaEficiencia: 25,
      quantidade: 62
    },
    inversor: {
      fabricante: "Solis Smart Grid Inverter",
      potencia: 30,
      garantia: 10,
      monitoramento: true,
      quantidade: 1
    },
    financeiro: {
      valorMensalPos: 250.00,
      custoAnoSem: 55440.00,
      custoAnoCom: 3000.00,
      economiaMensal: 4370.00,
      economiaAno1: 52440.00,
      valorSistema: 98000.00,
      reajusteAnual: 8.0,
      payback: 1.9,
      roi: 1345.5,
      tir: 53.4,
      valorKwhFv: 0.09,
      economia25Anos: 1312300.00
    },
    empresa: {
      nome: "DINAMUS ENERGIA SOLAR",
      cnpj: "45.123.456/0001-89",
      telefone: "(81) 3131-4040 / (81) 99876-5432",
      endereco: "Av. Conselheiro Aguiar, 1500 - Boa Viagem, Recife - PE",
      instagram: "@dinamusenergiasolar",
      facebook: "facebook.com/dinamusenergiasolar",
      assinatura: "Diretoria Técnica Dinamus"
    }
  }
];

const LOCAL_STORAGE_KEY = "dinamus_proposals_db";

export function loadProposals(): Proposal[] {
  try {
    const data = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!data) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_PROPOSALS));
      return DEFAULT_PROPOSALS;
    }
    return JSON.parse(data);
  } catch (err) {
    console.error("Erro ao carregar propostas do localStorage:", err);
    return DEFAULT_PROPOSALS;
  }
}

export function saveProposals(proposals: Proposal[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(proposals));
  } catch (err) {
    console.error("Erro ao salvar propostas no localStorage:", err);
  }
}

export function createProposal(proposal: Omit<Proposal, "id" | "createdAt">): Proposal {
  const proposals = loadProposals();
  const newProposal: Proposal = {
    ...proposal,
    id: `PROP-${Date.now()}`,
    createdAt: new Date().toISOString()
  };
  proposals.unshift(newProposal);
  saveProposals(proposals);
  return newProposal;
}

export function updateProposal(id: string, updated: Omit<Proposal, "id" | "createdAt" | "id">): Proposal | null {
  const proposals = loadProposals();
  const index = proposals.findIndex(p => p.id === id);
  if (index === -1) return null;

  const updatedProposal: Proposal = {
    ...proposals[index],
    ...updated
  };
  proposals[index] = updatedProposal;
  saveProposals(proposals);
  return updatedProposal;
}

export function deleteProposal(id: string): boolean {
  const proposals = loadProposals();
  const filtered = proposals.filter(p => p.id !== id);
  if (filtered.length === proposals.length) return false;
  saveProposals(filtered);
  return true;
}

export function duplicateProposal(id: string): Proposal | null {
  const proposals = loadProposals();
  const source = proposals.find(p => p.id === id);
  if (!source) return null;

  // Generate unique copy name & number
  const prefix = source.cliente.numeroProposta.split("-");
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  const newNumber = `${prefix[0] || "DIN"}-${prefix[1] || "2026"}-C${randomSuffix}`;

  const copy: Proposal = {
    ...JSON.parse(JSON.stringify(source)),
    id: `PROP-${Date.now()}`,
    createdAt: new Date().toISOString()
  };
  copy.cliente.nome = `${copy.cliente.nome} (Cópia)`;
  copy.cliente.numeroProposta = newNumber;

  proposals.unshift(copy);
  saveProposals(proposals);
  return copy;
}
