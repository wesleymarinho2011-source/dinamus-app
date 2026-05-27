/**
 * Recovers Net Present Value (NPV/VPL) for a given rate and cash flows
 */
function calculateNPV(rate: number, flows: number[]): number {
  return flows.reduce((acc, val, i) => acc + val / Math.pow(1 + rate, i), 0);
}

/**
 * Calculates the Internal Rate of Return (IRR/TIR) using Secant / Newton-Raphson method
 */
export function calculateTIR(flows: number[]): number {
  // Flows: index 0 is negative (investment), index 1..N are positive (savings)
  let lowRate = -0.99;
  let highRate = 2.0;
  let npvLow = calculateNPV(lowRate, flows);
  let npvHigh = calculateNPV(highRate, flows);

  // If there is no sign change, it might not have standard IRR
  if (npvLow * npvHigh > 0) {
    // Return a logical fallback or 0
    return 0;
  }

  for (let i = 0; i < 100; i++) {
    const midRate = (lowRate + highRate) / 2;
    const npvMid = calculateNPV(midRate, flows);

    if (Math.abs(npvMid) < 0.0001) {
      return midRate * 100; // Returns in %
    }

    if (npvMid * npvLow < 0) {
      highRate = midRate;
      npvHigh = npvMid;
    } else {
      lowRate = midRate;
      npvLow = npvMid;
    }
  }

  return ((lowRate + highRate) / 2) * 100;
}

export interface CashFlowYear {
  ano: number;
  economiaAnual: number;
  geracaoAnual: number;
  custoSemSistema: number;
  custoComSistema: number;
  economiaAcumulada: number;
  caixaLiquido: number; // Cumulative including the initial investment
}

export function generate25YearFlows(
  valorSistema: number,
  consumoMensal: number,
  valorContaMensal: number,
  valorMensalPos: number,
  geracaoMensal: number,
  reajusteAnualPct: number // e.g. 8 for 8%
): {
  yearlyFlows: CashFlowYear[];
  paybackAnos: number;
  tir: number;
  roi: number;
  economia25Anos: number;
  custoKwhFv: number;
} {
  const safeValorMensalPos = Math.max(30.00, valorMensalPos);
  const reajuste = reajusteAnualPct / 100;
  const degradacaoAnual = 0.005; // 0.5% per year
  const geracaoAnualInicial = geracaoMensal * 12;

  let economiaAcumulada = 0;
  const yearlyFlows: CashFlowYear[] = [];

  // Year 0 (Investment)
  // We construct standard cash flows starting from Year 1 to Year 25
  const flowsForTIR = [-valorSistema];

  let currentValorContaMensal = valorContaMensal;
  let currentValorMensalPos = safeValorMensalPos;
  let currentGeracaoAnual = geracaoAnualInicial;

  for (let ano = 1; ano <= 25; ano++) {
    // Energy price inflates by 'reajuste' every year
    if (ano > 1) {
      currentValorContaMensal *= (1 + reajuste);
      currentValorMensalPos *= (1 + reajuste);
      // Panel generation degrades by 0.5% each year after the 1st
      currentGeracaoAnual *= (1 - degradacaoAnual);
    }

    const custoSemSistema = currentValorContaMensal * 12;
    const custoComSistema = currentValorMensalPos * 12;
    
    // Effective savings are the difference, but bound by panel production efficiency ratio
    // If generation matches or exceeds consumption, savings = custoSemSistema - custoComSistema.
    // If generation is lower, we account for partial savings. Let's make the savings equal:
    // (custoSemSistema - custoComSistema)
    const economiaAnual = Math.max(0, custoSemSistema - custoComSistema);
    
    economiaAcumulada += economiaAnual;
    flowsForTIR.push(economiaAnual);

    yearlyFlows.push({
      ano,
      economiaAnual,
      geracaoAnual: currentGeracaoAnual,
      custoSemSistema,
      custoComSistema,
      economiaAcumulada,
      caixaLiquido: -valorSistema + economiaAcumulada
    });
  }

  // Calculate Payback (exact fractional year)
  let paybackAnos = 25;
  let accumulated = 0;
  for (let i = 0; i < 25; i++) {
    const eco = yearlyFlows[i].economiaAnual;
    if (accumulated + eco >= valorSistema) {
      const needed = valorSistema - accumulated;
      paybackAnos = i + (needed / eco);
      break;
    }
    accumulated += eco;
  }

  // Calculate TIR
  const tir = calculateTIR(flowsForTIR);

  // Calculate ROI: (Total Economics over 25 Years - Valor Sistema) / Valor Sistema * 100
  const economia25Anos = yearlyFlows[24].economiaAcumulada;
  const roi = ((economia25Anos - valorSistema) / valorSistema) * 100;

  // Let's compute average Cost per kWh of the solar system:
  // cost / total generation of 25 years
  const totalGerado25Anos = yearlyFlows.reduce((sum, item) => sum + item.geracaoAnual, 0);
  const custoKwhFv = totalGerado25Anos > 0 ? valorSistema / totalGerado25Anos : 0;

  return {
    yearlyFlows,
    paybackAnos: parseFloat(paybackAnos.toFixed(1)),
    tir: parseFloat(tir.toFixed(1)),
    roi: parseFloat(roi.toFixed(1)),
    economia25Anos: parseFloat(economia25Anos.toFixed(2)),
    custoKwhFv: parseFloat(custoKwhFv.toFixed(3))
  };
}

/**
 * Main autofill calculations when general sizing metrics are supplied
 */
export function calculateSizingAndFinance(
  consumoMensal: number,
  valorContaMensal: number,
  valorSistemaOverride?: number,
  reajusteAnualOverride?: number,
  valorMensalPosOverride?: number
) {
  // Premium sizing logic customized for Northeast Solar Irradiation (Nordeste do Brasil)
  // Average Peak Sun Hours (HSP) = 5.5 kWh/m²/dia
  // Performance Ratio (PR) = 0.80 (80% system performance)
  // Generation yield = 5.5 * 30 days * 0.80 = 132 kWh per month for each kWp installed.
  const potenciaSistemaEstimada = parseFloat((consumoMensal / 132).toFixed(2));
  
  // Modules: Premium Jinko Ultra-HD N-Type Bifacial module of 605 Wp
  const moduloPotencia = 605;
  const quantidadeModulos = Math.ceil((potenciaSistemaEstimada * 1000) / moduloPotencia);
  const potenciaSistema = parseFloat(((quantidadeModulos * moduloPotencia) / 1000).toFixed(2));
  const moduloFabricante = "Jinko Solar Ultra-HD";
  
  // Area = Quantity * 2.2 m² per module
  const areaMinima = parseFloat((quantidadeModulos * 2.18).toFixed(1));
  // Peso = Quantity * 22 kg
  const pesoDistribuido = quantidadeModulos * 22;

  // Inverter Power = matches system size or slightly lower
  const inversorPotencia = Math.ceil(potenciaSistema);
  const inversorFabricante = "Deye Smart WiFi";
  const inversorGarantia = 10; // 10 years

  // Standard investment price estimation: ~R$ 3.300 per kWp, with minimum of R$ 8.900
  const valorEstimado = Math.max(9500, parseFloat((potenciaSistema * 3400).toFixed(2)));
  const valorSistema = valorSistemaOverride || valorEstimado;

  // Post installation cost = taxa mínima de disponibilidade (say, R$ 75.00 for bifásico / trifásico average)
  const rawValorMensalPos = valorMensalPosOverride !== undefined ? valorMensalPosOverride : 85.00;
  const valorMensalPos = Math.max(30.00, rawValorMensalPos);

  const geracaoMensal = consumoMensal; // targets 100% replacement
  const reajusteAnualPct = reajusteAnualOverride !== undefined ? reajusteAnualOverride : 8.0;

  const finRes = generate25YearFlows(
    valorSistema,
    consumoMensal,
    valorContaMensal,
    valorMensalPos,
    geracaoMensal,
    reajusteAnualPct
  );

  return {
    sistema: {
      consumoMensal,
      consumoAnual: consumoMensal * 12,
      geracaoMensal,
      geracaoAnual: geracaoMensal * 12,
      potenciaSistema,
      areaMinima,
      pesoDistribuido,
      vidaUtil: 25,
    },
    modulo: {
      fabricante: moduloFabricante,
      potencia: moduloPotencia,
      garantiaDefeitos: 15,
      garantiaEficiencia: 25,
      quantidade: quantidadeModulos,
    },
    inversor: {
      fabricante: inversorFabricante,
      potencia: inversorPotencia,
      garantia: inversorGarantia,
      monitoramento: true,
      quantidade: 1,
    },
    financeiro: {
      valorMensalPos,
      custoAnoSem: valorContaMensal * 12,
      custoAnoCom: valorMensalPos * 12,
      economiaMensal: valorContaMensal - valorMensalPos,
      economiaAno1: (valorContaMensal - valorMensalPos) * 12,
      valorSistema,
      reajusteAnual: reajusteAnualPct,
      payback: finRes.paybackAnos,
      roi: finRes.roi,
      tir: finRes.tir,
      valorKwhFv: finRes.custoKwhFv,
      economia25Anos: finRes.economia25Anos,
    },
    yearlyFlows: finRes.yearlyFlows
  };
}
