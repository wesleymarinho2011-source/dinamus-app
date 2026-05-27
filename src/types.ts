export interface ClienteData {
  nome: string;
  cpfCnpj: string;
  telefone: string;
  endereco: string;
  cidade: string;
  estado: string;
  dataProposta: string;
  numeroProposta: string;
}

export interface SistemaData {
  consumoMensal: number; // kWh
  consumoAnual: number;  // kWh (auto)
  geracaoMensal: number; // kWh
  geracaoAnual: number;  // kWh (auto)
  potenciaSistema: number; // kWp
  areaMinima: number;     // m²
  pesoDistribuido: number; // kg
  vidaUtil: number;       // anos (default 25)
}

export interface ModuloData {
  fabricante: string;
  potencia: number; // Wp
  garantiaDefeitos: number; // anos
  garantiaEficiencia: number; // anos
  quantidade: number;
}

export interface InversorData {
  fabricante: string;
  potencia: number; // kW
  garantia: number; // anos
  monitoramento: boolean;
  quantidade: number;
}

export interface FinanceiroData {
  valorMensalPos: number; // R$
  custoAnoSem: number;    // R$
  custoAnoCom: number;    // R$
  economiaMensal: number;  // R$
  economiaAno1: number;   // R$
  valorSistema: number;   // R$
  reajusteAnual: number;  // % (p.ex. 8)
  payback: number;        // anos
  roi: number;            // %
  tir: number;            // %
  valorKwhFv: number;     // R$
  economia25Anos: number; // R$
}

export interface EmpresaData {
  nome: string;
  cnpj: string;
  telefone: string;
  endereco: string;
  instagram: string;
  facebook: string;
  assinatura: string;
}

export interface Proposal {
  id: string;
  createdAt: string;
  cliente: ClienteData;
  sistema: SistemaData;
  modulo: ModuloData;
  inversor: InversorData;
  financeiro: FinanceiroData;
  empresa: EmpresaData;
}
