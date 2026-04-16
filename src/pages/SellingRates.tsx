import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ShippingRate, CalculationMode, Zone, CommercialType } from '../types';
import { formatINR, cn } from '../lib/utils';
import { 
  Calculator, 
  Percent, 
  TrendingUp, 
  ArrowRight, 
  Package, 
  MapPin, 
  Info, 
  Upload, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  BarChart3,
  MessageSquare,
  Truck,
  Zap,
  RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { GoogleGenAI } from "@google/genai";

interface SellingRatesProps {
  buyingRates: ShippingRate[];
  commercialType: CommercialType;
}

const ALL_ZONES: Zone[] = ['A', 'B', 'C', 'D', 'E', 'F'];

const ZONE_LABELS: Record<CommercialType, Partial<Record<Zone, string>>> = {
  Standard: { A: 'City', B: 'State', C: 'Metro', D: 'ROI', E: 'Special', F: 'Remote' },
  SDD_NDD: { A: 'Intra-city', B: 'Intra-state', C: 'Metro', D: 'ROI' },
  Reverse: { A: 'City', B: 'State', C: 'Metro', D: 'ROI', E: 'Special', F: 'Remote' }
};

const WEIGHT_SLABS = [
  { label: '<250 Gm', weight: 0.25, id: 'w250' },
  { label: '.25-.5 Kg', weight: 0.5, id: 'w500' },
  { label: '0.5-1 Kg', weight: 1.0, id: 'w1000' },
  { label: '1-2 Kg', weight: 2.0, id: 'w2000' },
  { label: '2-5 Kg', weight: 5.0, id: 'w5000' },
  { label: '5-10 Kg', weight: 10.0, id: 'w10000' },
  { label: '>10 Kg', weight: 12.0, id: 'wAbove10' },
];

export function SellingRates({ buyingRates, commercialType }: SellingRatesProps) {
  const ZONES = useMemo<Zone[]>(() => {
    if (commercialType === 'SDD_NDD') return ['A', 'B', 'C', 'D'];
    return ALL_ZONES;
  }, [commercialType]);
  const [shipmentWeight, setShipmentWeight] = useState<number>(0.5);
  const [invoiceValue, setInvoiceValue] = useState<number>(0);
  const [calculationMode, setCalculationMode] = useState<CalculationMode>('MARGIN_PERCENT');
  const [selectedParentCourier, setSelectedParentCourier] = useState<string>('All');
  const [selectedType, setSelectedType] = useState<string>('All');
  const [sellingRateInput, setSellingRateInput] = useState<number>(0);
  const [marginPercentInput, setMarginPercentInput] = useState<number>(0);
  const [codMix, setCodMix] = useState<number>(50); // 50% COD, 50% PPD by default
  const [rtoPercent, setRtoPercent] = useState<number>(10); // 10% RTO by default
  const [expectedCodAmount, setExpectedCodAmount] = useState<number | null>(null);
  const [expectedCodValuePercent, setExpectedCodValuePercent] = useState<number | null>(null);
  const [expectedBaseWeight, setExpectedBaseWeight] = useState<number>(0.5);
  const [expectedAddlWeight, setExpectedAddlWeight] = useState<number>(0.5);
  const [zonalMixInput, setZonalMixInput] = useState<Record<Zone, number>>({
    A: 10, B: 15, C: 25, D: 30, E: 15, F: 5
  });

  // Reset zonal mix when zones change
  useEffect(() => {
    if (commercialType === 'SDD_NDD') {
      setZonalMixInput({ A: 25, B: 25, C: 25, D: 25, E: 0, F: 0 });
      setExpectedRates({
        A: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        B: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        C: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        D: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        E: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        F: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null }
      });
    } else {
      setZonalMixInput({ A: 10, B: 15, C: 25, D: 30, E: 15, F: 5 });
      setExpectedRates({
        A: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        B: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        C: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        D: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        E: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
        F: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null }
      });
    }
  }, [commercialType]);
  const [weightMixInput, setWeightMixInput] = useState<Record<string, number>>({
    w250: 10, w500: 30, w1000: 30, w2000: 15, w5000: 10, w10000: 3, wAbove10: 2
  });
  
  // Expected Rates state
  const [expectedRates, setExpectedRates] = useState<Record<Zone, { 
    fwdBase: number | null, 
    fwdAddl: number | null, 
    rtoBase: number | null, 
    rtoAddl: number | null 
  }>>({
    A: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
    B: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
    C: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
    D: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
    E: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null },
    F: { fwdBase: null, fwdAddl: null, rtoBase: null, rtoAddl: null }
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI Text Box state
  const [aiInput, setAiInput] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Store custom selling rates per courier and zone
  const [customSellingRates, setCustomSellingRates] = useState<Record<string, Record<Zone, number>>>({});

  // Group rates by carrier name + account + panel to find FWD, ADD, and RTO triplets
  const carrierPairs = useMemo(() => {
    let filtered = buyingRates;
    if (selectedType !== 'All') {
      filtered = filtered.filter(r => r.mode === selectedType);
    }
    if (selectedParentCourier !== 'All') {
      filtered = filtered.filter(r => r.carrierName === selectedParentCourier);
    }
    const fwdRates = filtered.filter(r => r.serviceType === 'FWD');
    return fwdRates.map(fwd => {
      const add = filtered.find(r => 
        r.carrierName === fwd.carrierName && 
        r.accountCode === fwd.accountCode &&
        r.panelName === fwd.panelName &&
        r.mode === fwd.mode &&
        r.serviceType === 'ADD'
      );
      const rto = filtered.find(r => 
        r.carrierName === fwd.carrierName && 
        r.accountCode === fwd.accountCode &&
        r.panelName === fwd.panelName &&
        r.mode === fwd.mode &&
        r.serviceType === 'RTO'
      );
      return { fwd, add, rto };
    }).sort((a, b) => a.fwd.carrierName.localeCompare(b.fwd.carrierName));
  }, [buyingRates, selectedType, selectedParentCourier]);

  const uniqueTypes = useMemo(() => {
    const modes = new Set(buyingRates.map(r => r.mode));
    return ['All', ...Array.from(modes)].sort();
  }, [buyingRates]);

  const uniqueCarriers = useMemo(() => {
    const carriers = new Set(buyingRates.map(r => r.carrierName));
    return ['All', ...Array.from(carriers)].sort();
  }, [buyingRates]);

  const allCalculations = useMemo(() => {
    const mixValues = Object.values(zonalMixInput) as number[];
    const mixSum = mixValues.reduce((a, b) => a + b, 0);
    const weightMixValues = Object.values(weightMixInput) as number[];
    const weightMixSum = weightMixValues.reduce((a, b) => a + b, 0);

    return carrierPairs.map(({ fwd, add, rto }) => {
      const baseWeight = fwd.baseWeight;
      // COD charge is weighted by the COD mix percentage
      const rawCodCharge = Math.max(fwd.codFixed, (fwd.codPercent / 100) * invoiceValue);
      const weightedCodCharge = rawCodCharge * (codMix / 100);
      
      let totalWeightedBuying = 0;
      let totalWeightedSelling = 0;
      let totalWeightedBase = 0;
      let totalWeightedAddl = 0;
      let totalWeightedCod = 0;
      let totalWeightedRto = 0;
      let totalWeightedCpd = 0;
      let totalWeightedCps = 0;

      // Helper to calculate rates for a specific weight and zone
      const calculateForWeightAndZone = (w: number, z: Zone) => {
        const bRate = fwd.zones?.[z] || 0;
        let aCharges = 0;
        if (w > baseWeight && add) {
          const extraWeight = w - baseWeight;
          const increments = Math.ceil(extraWeight / add.additionalWeightIncrement);
          aCharges = increments * (add.zones?.[z] || 0);
        }
        const fwdFreight = bRate + aCharges;
        const tBuyingRate = fwdFreight + weightedCodCharge;

        let rRate = 0;
        if (rto) {
          const rBase = rto.zones?.[z] || 0;
          let rAddl = 0;
          if (w > rto.baseWeight) {
            const extraWeight = w - rto.baseWeight;
            const increments = Math.ceil(extraWeight / rto.additionalWeightIncrement);
            rAddl = increments * (rto.zones?.[z] || 0);
          }
          rRate = rBase + rAddl;
        } else {
          // Default RTO for SDD/NDD is usually 100% of forward
          rRate = commercialType === 'SDD_NDD' ? fwdFreight : fwdFreight * 0.5;
        }

        const r = rtoPercent / 100;
        const c = weightedCodCharge;
        const cps = fwdFreight + (1 - r) * c + r * rRate;
        const cpd = cps / (1 - r);

        let sRate = 0;
        const customRate = customSellingRates[fwd.id]?.[z];
        if (customRate !== undefined) {
          sRate = customRate;
        } else {
          if (calculationMode === 'MARGIN_PERCENT') {
            sRate = sellingRateInput;
          } else {
            const mPercent = marginPercentInput;
            const mAmount = (tBuyingRate * mPercent) / 100;
            sRate = tBuyingRate + mAmount;
          }
        }

        return { bRate, aCharges, tBuyingRate, rRate, cps, cpd, sRate };
      };

      // Calculate weighted averages across ALL weights and ALL zones
      WEIGHT_SLABS.forEach(slab => {
        const wMixValue = weightMixInput[slab.id] || 0;
        const wMixWeight = weightMixSum > 0 ? wMixValue / weightMixSum : 0;
        if (wMixWeight === 0) return;

        ZONES.forEach(zone => {
          const zMixValue = zonalMixInput[zone] || 0;
          const zMixWeight = mixSum > 0 ? zMixValue / mixSum : 0;
          if (zMixWeight === 0) return;

          const combinedWeight = wMixWeight * zMixWeight;
          const res = calculateForWeightAndZone(slab.weight, zone);

          totalWeightedBuying += res.tBuyingRate * combinedWeight;
          totalWeightedSelling += res.sRate * combinedWeight;
          totalWeightedBase += res.bRate * combinedWeight;
          totalWeightedAddl += res.aCharges * combinedWeight;
          totalWeightedCod += weightedCodCharge * combinedWeight;
          totalWeightedRto += res.rRate * combinedWeight;
          totalWeightedCpd += res.cpd * combinedWeight;
          totalWeightedCps += res.cps * combinedWeight;
        });
      });

      // Zone Data for the table (still reflects the selected shipmentWeight)
      const zoneData = ZONES.map(zone => {
        const res = calculateForWeightAndZone(shipmentWeight, zone);
        
        const marginAmount = res.sRate - res.tBuyingRate;
        const marginPercent = res.tBuyingRate > 0 ? (marginAmount / res.tBuyingRate) * 100 : 0;

        // Calculate expected total rate for this zone and weight
        let expectedRate = null;
        const exp = expectedRates[zone];
        if (exp.fwdBase !== null) {
          // Use expected slab weights for benchmark
          const bWeight = expectedBaseWeight;
          const aWeight = expectedAddlWeight;
          
          let expFwdFreight = exp.fwdBase;
          if (shipmentWeight > bWeight && exp.fwdAddl !== null) {
            const extraWeight = shipmentWeight - bWeight;
            const increments = Math.ceil(extraWeight / aWeight);
            expFwdFreight += increments * exp.fwdAddl;
          }

          let expRtoFreight = 0;
          if (exp.rtoBase !== null) {
            expRtoFreight = exp.rtoBase;
            if (shipmentWeight > bWeight && exp.rtoAddl !== null) {
              const extraWeight = shipmentWeight - bWeight;
              const increments = Math.ceil(extraWeight / aWeight);
              expRtoFreight += increments * exp.rtoAddl;
            }
          } else {
            expRtoFreight = expFwdFreight * (commercialType === 'SDD_NDD' ? 1 : 0.5);
          }
          
          // Expected COD
          const expCodCharge = Math.max(expectedCodAmount || 0, ((expectedCodValuePercent || 0) / 100) * invoiceValue);
          const weightedExpCodCharge = expCodCharge * (codMix / 100);
          
          // Expected CPS (Cost Per Shipment)
          const r = rtoPercent / 100;
          const expCps = expFwdFreight + (1 - r) * weightedExpCodCharge + r * expRtoFreight;
          const expCpd = expCps / (1 - r);
          
          // For simple comparison in the table, we use expectedRate as benchmark for tBuyingRate
          // But tBuyingRate is FWD + COD. So we should compare apples to apples.
          // However, the user wants "accurate benchmark for profitability".
          // Profitability is best measured by CPD.
          expectedRate = expCpd;
        }
        // Compare CPD vs Expected CPD for profitability
        const isProfitableAtExpected = expectedRate !== null ? expectedRate >= res.cpd : null;

        return {
          zone,
          baseRate: res.bRate,
          additionalCharges: res.aCharges,
          weightedCodCharge,
          totalBuyingRate: res.tBuyingRate,
          rtoRate: res.rRate,
          cps: res.cps,
          cpd: res.cpd,
          marginAmount,
          marginPercent,
          sellingRate: res.sRate,
          isProfitableAtExpected,
          expectedRate,
          expectedFwdBase: exp.fwdBase,
          expectedFwdAddl: exp.fwdAddl,
          expectedRtoBase: exp.rtoBase,
          expectedRtoAddl: exp.rtoAddl
        };
      });

      const blendedMarginAmount = totalWeightedSelling - totalWeightedBuying;
      const blendedMarginPercent = totalWeightedBuying > 0 ? (blendedMarginAmount / totalWeightedBuying) * 100 : 0;

      return {
        carrier: fwd,
        zoneData,
        blendedMarginAmount,
        blendedMarginPercent,
        totalWeightedBuying,
        totalWeightedSelling,
        totalWeightedBase,
        totalWeightedAddl,
        totalWeightedCod,
        totalWeightedRto,
        totalWeightedCpd,
        totalWeightedCps
      };
    });
  }, [carrierPairs, shipmentWeight, invoiceValue, calculationMode, sellingRateInput, marginPercentInput, customSellingRates, codMix, rtoPercent, zonalMixInput, weightMixInput, expectedRates]);

  const summary = useMemo(() => {
    if (allCalculations.length === 0) return null;
    
    const avgMargin = allCalculations.reduce((acc, curr) => acc + curr.blendedMarginPercent, 0) / allCalculations.length;
    const bestCarrier = [...allCalculations].sort((a, b) => b.blendedMarginPercent - a.blendedMarginPercent)[0];
    const avgCpd = allCalculations.reduce((acc, curr) => acc + curr.totalWeightedCpd, 0) / allCalculations.length;
    const avgCps = allCalculations.reduce((acc, curr) => acc + curr.totalWeightedCps, 0) / allCalculations.length;
    
    const totalZones = allCalculations.length * ZONES.length;
    const profitableZones = allCalculations.reduce((acc, curr) => {
      return acc + curr.zoneData.filter(z => z.isProfitableAtExpected === true).length;
    }, 0);
    const profitabilityScore = totalZones > 0 ? (profitableZones / totalZones) * 100 : 0;

    const mixValues = Object.values(zonalMixInput) as number[];
    const mixSum = mixValues.reduce((a, b) => a + b, 0);
    const weightMixValues = Object.values(weightMixInput) as number[];
    const weightMixSum = weightMixValues.reduce((a, b) => a + b, 0);
    const blendedExpected = ZONES.reduce((acc, zone) => {
      const zMixValue = zonalMixInput[zone] || 0;
      const zMixWeight = mixSum > 0 ? zMixValue / mixSum : 0;
      if (zMixWeight === 0) return acc;
      
      const exp = expectedRates[zone];
      if (exp.fwdBase === null) return acc;
      
      // Calculate weighted expected rate across weight mix
      let weightedExpForZone = 0;
      WEIGHT_SLABS.forEach(slab => {
        const wMixValue = weightMixInput[slab.id] || 0;
        const wMixWeight = weightMixSum > 0 ? wMixValue / weightMixSum : 0;
        if (wMixWeight === 0) return;

        let expFwdFreight = exp.fwdBase;
        if (slab.weight > expectedBaseWeight && exp.fwdAddl !== null) {
          const extraWeight = slab.weight - expectedBaseWeight;
          const increments = Math.ceil(extraWeight / expectedAddlWeight);
          expFwdFreight += increments * exp.fwdAddl;
        }

        let expRtoFreight = 0;
        if (exp.rtoBase !== null) {
          expRtoFreight = exp.rtoBase;
          if (slab.weight > expectedBaseWeight && exp.rtoAddl !== null) {
            const extraWeight = slab.weight - expectedBaseWeight;
            const increments = Math.ceil(extraWeight / expectedAddlWeight);
            expRtoFreight += increments * exp.rtoAddl;
          }
        } else {
          expRtoFreight = expFwdFreight * (commercialType === 'SDD_NDD' ? 1 : 0.5);
        }

        const expCodCharge = Math.max(expectedCodAmount || 0, ((expectedCodValuePercent || 0) / 100) * invoiceValue);
        const weightedExpCodCharge = expCodCharge * (codMix / 100);
        
        const r = rtoPercent / 100;
        const expCps = expFwdFreight + (1 - r) * weightedExpCodCharge + r * expRtoFreight;
        const expCpd = expCps / (1 - r);
        
        weightedExpForZone += expCpd * wMixWeight;
      });
      
      return acc + weightedExpForZone * zMixWeight;
    }, 0);

    const analysisText = `Based on the current ${codMix}% COD mix and ${rtoPercent}% RTO rate, the average blended margin across all carriers is ${avgMargin.toFixed(1)}%. ${bestCarrier.carrier.carrierName} is currently your most profitable partner with a ${bestCarrier.blendedMarginPercent.toFixed(1)}% blended margin. Average Cost Per Delivered (CPD) stands at ₹${avgCpd.toFixed(2)}.`;

    return { avgMargin, bestCarrier, profitabilityScore, analysisText, avgCpd, avgCps, blendedExpected };
  }, [allCalculations, codMix, rtoPercent, zonalMixInput, weightMixInput, expectedRates, invoiceValue, expectedCodAmount, expectedCodValuePercent, expectedBaseWeight, expectedAddlWeight, commercialType]);

  const downloadExpectedTemplate = () => {
    const templateData = ZONES.map(zone => ({
      'Zone': zone,
      'Label': ZONE_LABELS[commercialType][zone] || `Zone ${zone}`,
      'Expected Rate': 0
    }));
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Expected Rates");
    XLSX.writeFile(wb, `Expected_Rates_${commercialType}_Template.xlsx`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws) as any[];

      const newExpected: Record<Zone, number | null> = { A: null, B: null, C: null, D: null, E: null, F: null };
      data.forEach(row => {
        const zone = String(row['Zone'] || row['zone'] || '').toUpperCase() as Zone;
        const rate = parseFloat(row['Rate'] || row['rate'] || row['Expected Rate'] || 0);
        if (ZONES.includes(zone)) {
          newExpected[zone] = rate;
        }
      });
      setExpectedRates(newExpected);
    };
    reader.readAsBinaryString(file);
  };

  const handleAiAction = async () => {
    if (!aiInput.trim()) return;
    setIsAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `You are a logistics pricing analyst. Based on the current shipping data and the user's request, provide a concise analysis or suggestion.
        Commercial Type: ${commercialType}
        User Request: "${aiInput}"
        Current Summary: Average Margin ${summary?.avgMargin.toFixed(1)}%, Best Carrier ${summary?.bestCarrier.carrier.carrierName}.
        Expected Rates: ${JSON.stringify(expectedRates)}
        Shipment Weight: ${shipmentWeight}kg, Invoice Value: ₹${invoiceValue}.
        COD Mix: ${codMix}%.
        Analysis: ${summary?.analysisText}
        Calculation Mode: ${calculationMode}
        Selected Parent Courier: ${selectedParentCourier}
        Selected Type: ${selectedType}
        
        Provide actionable insights. If the user asks to "set margin to X%", just acknowledge it and I will handle the state change (simulated).`,
      });
      setAiResponse(response.text);
      
      // Simple pattern matching for state changes (simulated AI action)
      if (aiInput.toLowerCase().includes('set margin to') || aiInput.toLowerCase().includes('margin to')) {
        const match = aiInput.match(/(\d+)%/);
        if (match) {
          setCalculationMode('SELLING_RATE');
          setMarginPercentInput(parseInt(match[1]));
        }
      }
    } catch (error) {
      console.error(error);
      setAiResponse("Sorry, I couldn't process that request right now.");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSellingRateChange = (carrierId: string, zone: Zone, value: string) => {
    const numValue = parseFloat(value) || 0;
    setCustomSellingRates(prev => ({
      ...prev,
      [carrierId]: {
        ...(prev[carrierId] || {}),
        [zone]: numValue
      }
    }));
  };

  const resetOverrides = () => {
    if (window.confirm('Are you sure you want to reset all manual selling rate overrides?')) {
      setCustomSellingRates({});
    }
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Header & Mode Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {commercialType === 'Standard' && <Truck size={20} className="text-zinc-400" />}
            {commercialType === 'SDD_NDD' && <Zap size={20} className="text-amber-400" />}
            {commercialType === 'Reverse' && <RotateCcw size={20} className="text-blue-400" />}
            <h1 className="text-2xl font-bold text-zinc-900">
              {commercialType === 'SDD_NDD' ? 'SDD/NDD' : commercialType === 'Reverse' ? 'Reverse Pickup' : 'Standard'} Analysis
            </h1>
          </div>
          <p className="text-zinc-500 text-sm">Analyze margins and profitability for {commercialType.toLowerCase()} shipments.</p>
        </div>
        <div className="flex items-center gap-3">
          {Object.keys(customSellingRates).length > 0 && (
            <button
              onClick={resetOverrides}
              className="text-[10px] font-bold text-zinc-400 hover:text-zinc-900 uppercase tracking-widest transition-all"
            >
              Reset Overrides
            </button>
          )}
          <div className="flex bg-zinc-100 p-1 rounded-xl w-fit">
            <button
              onClick={() => setCalculationMode('MARGIN_PERCENT')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                calculationMode === 'MARGIN_PERCENT' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
              }`}
            >
              Input Selling Rate
            </button>
            <button
              onClick={() => setCalculationMode('SELLING_RATE')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                calculationMode === 'SELLING_RATE' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'
              }`}
            >
              Input Margin %
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 bg-white border border-zinc-200 p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3 pr-4 border-r border-zinc-100">
          <div className="p-2 bg-zinc-50 text-zinc-400 rounded-lg">
            <Package size={18} />
          </div>
          <div className="space-y-0.5">
            <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Parent Courier</div>
            <select
              value={selectedParentCourier}
              onChange={(e) => setSelectedParentCourier(e.target.value)}
              className="bg-transparent text-sm font-bold text-zinc-900 outline-none cursor-pointer"
            >
              {uniqueCarriers.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2 bg-zinc-50 text-zinc-400 rounded-lg">
            <Truck size={18} />
          </div>
          <div className="space-y-0.5">
            <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Type</div>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-transparent text-sm font-bold text-zinc-900 outline-none cursor-pointer"
            >
              {uniqueTypes.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <TrendingUp size={18} />
                </div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Avg. Margin</div>
              </div>
              <div className="text-2xl font-bold text-zinc-900">{summary.avgMargin.toFixed(1)}%</div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Package size={18} />
                </div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Best Carrier</div>
              </div>
              <div className="text-lg font-bold text-zinc-900 truncate">{summary.bestCarrier.carrier.carrierName}</div>
              <div className="text-[10px] text-zinc-400 font-medium">{summary.bestCarrier.blendedMarginPercent.toFixed(1)}% blended margin</div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <BarChart3 size={18} />
                </div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Profitability</div>
              </div>
              <div className="text-2xl font-bold text-zinc-900">{summary.profitabilityScore.toFixed(0)}%</div>
              <div className="text-[10px] text-zinc-400 font-medium">of all zone combinations</div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-zinc-50 text-zinc-600 rounded-lg">
                  <Calculator size={18} />
                </div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Avg. CPS / CPD</div>
              </div>
              <div className="flex items-baseline gap-2">
                <div className="text-xl font-bold text-zinc-900">₹{summary.avgCps.toFixed(2)}</div>
                <div className="text-[10px] text-zinc-400 font-medium">/</div>
                <div className="text-xl font-bold text-zinc-900">₹{summary.avgCpd.toFixed(2)}</div>
              </div>
              <div className="text-[10px] text-zinc-400 font-medium uppercase tracking-tighter">Blended across all mix</div>
            </div>
            <div className="bg-zinc-900 text-white rounded-2xl p-4 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start mb-2">
                <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Expected Rates</div>
                <button 
                  onClick={downloadExpectedTemplate}
                  className="text-[8px] text-zinc-400 hover:text-white underline uppercase tracking-widest"
                >
                  Template
                </button>
              </div>
              
              <div className="mb-3">
                <div className="text-xl font-bold text-white">₹{summary.blendedExpected.toFixed(2)}</div>
                <div className="text-[10px] text-zinc-500 font-medium uppercase tracking-tighter">Blended Expected Rate</div>
              </div>

              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 py-2 rounded-xl transition-colors text-xs font-bold"
              >
                <Upload size={14} />
                Upload Expected
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx,.xls,.csv" className="hidden" />
            </div>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 flex items-start gap-3"
          >
            <AlertCircle className="text-blue-500 shrink-0 mt-0.5" size={18} />
            <div className="space-y-1">
              <h4 className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Automated Analysis Summary</h4>
              <p className="text-xs text-blue-900 leading-relaxed font-medium">
                {summary.analysisText}
              </p>
            </div>
          </motion.div>
        </div>
      )}

      {/* Inputs Section */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-end">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Shipment Weight</label>
            <div className="relative">
              <input
                type="number"
                step="0.1"
                value={shipmentWeight}
                onChange={(e) => setShipmentWeight(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none font-bold"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 text-xs font-bold">KG</div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Invoice Value</label>
            <div className="relative">
              <input
                type="number"
                value={invoiceValue}
                onChange={(e) => setInvoiceValue(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none font-bold"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 text-xs font-bold">₹</div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">RTO Percentage</label>
            <div className="relative">
              <input
                type="number"
                value={rtoPercent}
                onChange={(e) => setRtoPercent(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none font-bold"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 text-xs font-bold">%</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">COD vs PPD Mix</label>
              <span className="text-[10px] font-bold text-zinc-900">{codMix}% COD</span>
            </div>
            <div className="px-2 py-4">
              <input
                type="range"
                min="0"
                max="100"
                value={codMix}
                onChange={(e) => setCodMix(parseInt(e.target.value))}
                className="w-full h-1.5 bg-zinc-100 rounded-lg appearance-none cursor-pointer accent-zinc-900"
              />
              <div className="flex justify-between mt-2 text-[8px] font-bold text-zinc-400 uppercase tracking-widest">
                <span>100% PPD</span>
                <span>100% COD</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
              {calculationMode === 'MARGIN_PERCENT' ? 'Set All Selling Rates to' : 'Set All Margins to'}
            </label>
            <div className="relative">
              <input
                type="number"
                value={calculationMode === 'MARGIN_PERCENT' ? sellingRateInput : marginPercentInput}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  if (calculationMode === 'MARGIN_PERCENT') setSellingRateInput(val);
                  else setMarginPercentInput(val);
                }}
                className="w-full px-4 py-3 bg-zinc-900 text-white border border-zinc-800 rounded-xl focus:ring-2 focus:ring-zinc-700 outline-none font-bold"
                placeholder="0.00"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 text-xs font-bold">
                {calculationMode === 'MARGIN_PERCENT' ? '₹' : '%'}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-100 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MapPin size={16} className="text-zinc-400" />
                <h3 className="text-[10px] font-bold text-zinc-900 uppercase tracking-widest">Shipment Mix at Zonal Level (%)</h3>
              </div>
              {(() => {
                const sum = ZONES.reduce((acc, zone) => acc + (zonalMixInput[zone] || 0), 0);
                return (
                  <div className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-widest",
                    sum > 100 ? "bg-rose-50 text-rose-600" : sum < 100 ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
                  )}>
                    Total: {sum}%
                  </div>
                );
              })()}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              {ZONES.map(zone => (
                <div key={zone} className="space-y-1.5">
                  <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-tighter">
                    {ZONE_LABELS[commercialType][zone] || `Zone ${zone}`}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={zonalMixInput[zone]}
                      onChange={(e) => setZonalMixInput(prev => ({ ...prev, [zone]: parseFloat(e.target.value) || 0 }))}
                      className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 outline-none text-xs font-bold"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-zinc-300 font-bold">%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TrendingUp size={16} className="text-zinc-400" />
                <h3 className="text-[10px] font-bold text-zinc-900 uppercase tracking-widest">Expected Rates Configuration</h3>
              </div>
            </div>
            
            <div className="space-y-8">
              {/* Global Expected Configuration */}
              <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-100 space-y-4">
                <div className="text-[10px] font-bold text-zinc-900 uppercase tracking-widest">Global Expected Configurations</div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Expected COD Amount (₹)</label>
                    <input
                      type="number"
                      value={expectedCodAmount ?? ''}
                      onChange={(e) => setExpectedCodAmount(e.target.value === '' ? null : parseFloat(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 outline-none text-xs font-bold"
                      placeholder="e.g. 50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Expected COD Value (%)</label>
                    <input
                      type="number"
                      value={expectedCodValuePercent ?? ''}
                      onChange={(e) => setExpectedCodValuePercent(e.target.value === '' ? null : parseFloat(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 outline-none text-xs font-bold"
                      placeholder="e.g. 2"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Exp. Base Weight (Kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={expectedBaseWeight}
                      onChange={(e) => setExpectedBaseWeight(parseFloat(e.target.value) || 0.5)}
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 outline-none text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Exp. Addl. Weight (Kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={expectedAddlWeight}
                      onChange={(e) => setExpectedAddlWeight(parseFloat(e.target.value) || 0.5)}
                      className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 outline-none text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Zonal Slab Configuration */}
              <div className="space-y-6">
                <div className="text-[10px] font-bold text-zinc-900 uppercase tracking-widest">Expected Zonal Slab Rates (₹)</div>
                
                {/* Forward Rates */}
                <div className="space-y-4">
                  <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest bg-zinc-100 px-2 py-1 rounded inline-block">Forward Rates</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    <div className="space-y-3">
                      <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">FWD First Slab</div>
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                        {ZONES.map(zone => (
                          <div key={zone} className="space-y-1">
                            <label className="text-[7px] font-bold text-zinc-400 text-center block">{zone}</label>
                            <input
                              type="number"
                              value={expectedRates[zone].fwdBase ?? ''}
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : parseFloat(e.target.value);
                                setExpectedRates(prev => ({ ...prev, [zone]: { ...prev[zone], fwdBase: val } }));
                              }}
                              className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded focus:ring-2 focus:ring-zinc-900 outline-none text-[10px] font-bold text-center"
                              placeholder="₹"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">FWD Addl. Slab</div>
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                        {ZONES.map(zone => (
                          <div key={zone} className="space-y-1">
                            <label className="text-[7px] font-bold text-zinc-400 text-center block">{zone}</label>
                            <input
                              type="number"
                              value={expectedRates[zone].fwdAddl ?? ''}
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : parseFloat(e.target.value);
                                setExpectedRates(prev => ({ ...prev, [zone]: { ...prev[zone], fwdAddl: val } }));
                              }}
                              className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded focus:ring-2 focus:ring-zinc-900 outline-none text-[10px] font-bold text-center"
                              placeholder="₹"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* RTO Rates */}
                <div className="space-y-4">
                  <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest bg-zinc-100 px-2 py-1 rounded inline-block">RTO Rates</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    <div className="space-y-3">
                      <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">RTO First Slab</div>
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                        {ZONES.map(zone => (
                          <div key={zone} className="space-y-1">
                            <label className="text-[7px] font-bold text-zinc-400 text-center block">{zone}</label>
                            <input
                              type="number"
                              value={expectedRates[zone].rtoBase ?? ''}
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : parseFloat(e.target.value);
                                setExpectedRates(prev => ({ ...prev, [zone]: { ...prev[zone], rtoBase: val } }));
                              }}
                              className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded focus:ring-2 focus:ring-zinc-900 outline-none text-[10px] font-bold text-center"
                              placeholder="₹"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">RTO Addl. Slab</div>
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                        {ZONES.map(zone => (
                          <div key={zone} className="space-y-1">
                            <label className="text-[7px] font-bold text-zinc-400 text-center block">{zone}</label>
                            <input
                              type="number"
                              value={expectedRates[zone].rtoAddl ?? ''}
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : parseFloat(e.target.value);
                                setExpectedRates(prev => ({ ...prev, [zone]: { ...prev[zone], rtoAddl: val } }));
                              }}
                              className="w-full px-2 py-1.5 bg-zinc-50 border border-zinc-200 rounded focus:ring-2 focus:ring-zinc-900 outline-none text-[10px] font-bold text-center"
                              placeholder="₹"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Package size={16} className="text-zinc-400" />
                <h3 className="text-[10px] font-bold text-zinc-900 uppercase tracking-widest">Shipment Mix at Weight Level (%)</h3>
              </div>
              {(() => {
                const values = Object.values(weightMixInput) as number[];
                const sum = values.reduce((a, b) => a + b, 0);
                return (
                  <div className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-widest",
                    sum > 100 ? "bg-rose-50 text-rose-600" : sum < 100 ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
                  )}>
                    Total: {sum}%
                  </div>
                );
              })()}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-7 gap-4">
              {WEIGHT_SLABS.map(slab => (
                <div key={slab.id} className="space-y-1.5">
                  <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-tighter">{slab.label}</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={weightMixInput[slab.id]}
                      onChange={(e) => setWeightMixInput(prev => ({ ...prev, [slab.id]: parseFloat(e.target.value) || 0 }))}
                      className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 outline-none text-xs font-bold"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-zinc-300 font-bold">%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-100">
                <th className="px-6 py-5 text-[10px] font-bold text-zinc-400 uppercase tracking-widest sticky left-0 bg-zinc-50 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">Courier Details</th>
                {ZONES.map(zone => {
                  const exp = expectedRates[zone];
                  let expFwd = null;
                  let expRto = null;
                  let expCpd = null;
                  
                  if (exp.fwdBase !== null) {
                    expFwd = exp.fwdBase;
                    if (shipmentWeight > expectedBaseWeight && exp.fwdAddl !== null) {
                      const increments = Math.ceil((shipmentWeight - expectedBaseWeight) / expectedAddlWeight);
                      expFwd += increments * exp.fwdAddl;
                    }
                    
                    if (exp.rtoBase !== null) {
                      expRto = exp.rtoBase;
                      if (shipmentWeight > expectedBaseWeight && exp.rtoAddl !== null) {
                        const increments = Math.ceil((shipmentWeight - expectedBaseWeight) / expectedAddlWeight);
                        expRto += increments * exp.rtoAddl;
                      }
                    } else {
                      expRto = expFwd * (commercialType === 'SDD_NDD' ? 1 : 0.5);
                    }

                    const expCodCharge = Math.max(expectedCodAmount || 0, ((expectedCodValuePercent || 0) / 100) * invoiceValue);
                    const weightedExpCodCharge = expCodCharge * (codMix / 100);
                    
                    const r = rtoPercent / 100;
                    const expCps = expFwd + (1 - r) * weightedExpCodCharge + r * expRto;
                    expCpd = expCps / (1 - r);
                  }

                  return (
                    <th key={zone} className="px-6 py-5 text-center border-l border-zinc-100">
                      <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-0.5">
                        {ZONE_LABELS[commercialType][zone] || `Zone ${zone}`}
                      </div>
                      <div className="text-[8px] text-zinc-400 font-bold uppercase tracking-tighter mb-1 opacity-50">Zone {zone}</div>
                      {expFwd !== null && (
                        <div className="space-y-0.5">
                          <div className="text-[8px] text-blue-500 font-bold uppercase tracking-tighter">Exp FWD: ₹{expFwd.toFixed(1)}</div>
                          <div className="text-[8px] text-amber-600 font-bold uppercase tracking-tighter">Exp RTO: ₹{expRto?.toFixed(1)}</div>
                          <div className="text-[8px] text-zinc-900 font-bold uppercase tracking-tighter border-t border-zinc-100 mt-0.5 pt-0.5">Exp CPD: ₹{expCpd?.toFixed(1)}</div>
                        </div>
                      )}
                    </th>
                  );
                })}
                <th className="px-6 py-5 text-center bg-zinc-900 text-white border-l border-zinc-800">
                  <div className="text-[10px] font-bold uppercase tracking-widest mb-1">Blended</div>
                  <div className="text-[9px] text-zinc-400 font-medium leading-tight">Margin %</div>
                </th>
                <th className="px-6 py-5 text-center bg-zinc-800 text-white">
                  <div className="text-[10px] font-bold uppercase tracking-widest mb-1">CPS</div>
                  <div className="text-[9px] text-zinc-400 font-medium leading-tight">Cost Per Shipment</div>
                </th>
                <th className="px-6 py-5 text-center bg-zinc-700 text-white">
                  <div className="text-[10px] font-bold uppercase tracking-widest mb-1">CPD</div>
                  <div className="text-[9px] text-zinc-400 font-medium leading-tight">Cost Per Delivered</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {allCalculations.length === 0 ? (
                <tr>
                  <td colSpan={ZONES.length + 4} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3 text-zinc-400">
                      <Package size={32} className="opacity-20" />
                      <p className="text-sm font-medium">No rates uploaded yet. Go to Buying Rates to add some.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                allCalculations.map(({ 
                  carrier, 
                  zoneData, 
                  blendedMarginPercent, 
                  totalWeightedBuying, 
                  totalWeightedSelling,
                  totalWeightedBase,
                  totalWeightedAddl,
                  totalWeightedCod,
                  totalWeightedRto,
                  totalWeightedCpd,
                  totalWeightedCps
                }) => (
                  <tr key={carrier.id} className="hover:bg-zinc-50/50 transition-colors group">
                    <td className="px-6 py-5 sticky left-0 bg-white group-hover:bg-zinc-50/50 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                      <div className="space-y-1">
                        <div className="font-bold text-zinc-900 text-sm leading-tight">{carrier.carrierName}</div>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-tighter">{carrier.mode}</span>
                          <span className="w-1 h-1 rounded-full bg-zinc-200" />
                          <span className="text-[9px] font-medium text-zinc-400 italic">{carrier.panelName}</span>
                        </div>
                        {carrier.accountCode && (
                          <div className="text-[8px] bg-blue-50 text-blue-500 px-1.5 py-0.5 rounded font-bold w-fit uppercase tracking-wider">
                            {carrier.accountCode}
                          </div>
                        )}
                      </div>
                    </td>
                    {zoneData.map(calc => (
                      <td key={calc.zone} className="px-4 py-5 text-center relative group/cell">
                        <div className="flex flex-col items-center gap-1">
                          <div className="relative">
                            <input
                              type="number"
                              step="0.01"
                              value={calc.sellingRate}
                              onChange={(e) => handleSellingRateChange(carrier.id, calc.zone, e.target.value)}
                              className={cn(
                                "w-20 text-center font-mono font-bold bg-transparent border-b border-dashed transition-all focus:border-solid focus:border-zinc-900 focus:bg-white focus:ring-2 focus:ring-zinc-100 outline-none rounded",
                                customSellingRates[carrier.id]?.[calc.zone] !== undefined 
                                  ? 'text-blue-600 border-blue-200' 
                                  : 'text-zinc-900 border-zinc-200',
                                calc.isProfitableAtExpected === false && 'text-rose-600 border-rose-200'
                              )}
                            />
                            {calc.isProfitableAtExpected !== null && (
                              <div className="absolute -right-4 top-1/2 -translate-y-1/2">
                                {calc.isProfitableAtExpected ? (
                                  <CheckCircle2 size={10} className="text-emerald-500" />
                                ) : (
                                  <XCircle size={10} className="text-rose-500" />
                                )}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={cn(
                              "text-[9px] font-bold",
                              calc.marginAmount >= 0 ? 'text-emerald-500' : 'text-rose-500'
                            )}>
                              {calc.marginPercent.toFixed(1)}%
                            </span>
                            <span className="text-[9px] text-zinc-300 font-medium">margin</span>
                          </div>
                        </div>

                        {/* Hover Breakup Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-zinc-900 text-white p-3 rounded-xl shadow-xl opacity-0 invisible group-hover/cell:opacity-100 group-hover/cell:visible transition-all z-50 pointer-events-none">
                          <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">Rate Breakup</div>
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-zinc-400">Base Fare</span>
                              <span className="font-mono">₹{calc.baseRate.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span className="text-zinc-400">Addl. Weight</span>
                              <span className="font-mono">₹{calc.additionalCharges.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span className="text-zinc-400">COD (Weighted)</span>
                              <span className="font-mono">₹{calc.weightedCodCharge.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span className="text-zinc-400">RTO Rate</span>
                              <span className="font-mono">₹{calc.rtoRate.toFixed(2)}</span>
                            </div>
                            <div className="pt-1.5 border-t border-zinc-800 flex justify-between text-[10px] font-bold">
                              <span>Total Buying</span>
                              <span className="text-emerald-400 font-mono">₹{calc.totalBuyingRate.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold">
                              <span>CPS</span>
                              <span className="text-zinc-400 font-mono">₹{calc.cps.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold">
                              <span>CPD</span>
                              <span className="text-amber-400 font-mono">₹{calc.cpd.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-[10px] font-bold">
                              <span>Selling Rate</span>
                              <span className="text-blue-400 font-mono">₹{calc.sellingRate.toFixed(2)}</span>
                            </div>
                          </div>
                          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-zinc-900" />
                        </div>
                      </td>
                    ))}
                    <td className="px-6 py-5 text-center bg-zinc-50/50 relative group/blended">
                      <div className="flex flex-col items-center">
                        <div className={cn(
                          "text-sm font-bold",
                          blendedMarginPercent >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        )}>
                          {blendedMarginPercent.toFixed(1)}%
                        </div>
                        <div className="text-[8px] text-zinc-400 font-bold uppercase tracking-tighter">Blended</div>
                      </div>

                      {/* Blended Hover Breakup */}
                      <div className="absolute bottom-full right-0 mb-2 w-56 bg-zinc-900 text-white p-3 rounded-xl shadow-xl opacity-0 invisible group-hover/blended:opacity-100 group-hover/blended:visible transition-all z-50 pointer-events-none text-left">
                        <div className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2 border-b border-zinc-800 pb-1">Weighted Average Components</div>
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-zinc-400">Avg. Base Fare</span>
                            <span className="font-mono">₹{totalWeightedBase.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-zinc-400">Avg. Addl. Weight</span>
                            <span className="font-mono">₹{totalWeightedAddl.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-zinc-400">Avg. COD (Weighted)</span>
                            <span className="font-mono">₹{totalWeightedCod.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-zinc-400">Avg. RTO Rate</span>
                            <span className="font-mono">₹{totalWeightedRto.toFixed(2)}</span>
                          </div>
                          <div className="pt-1.5 border-t border-zinc-800 flex justify-between text-[10px] font-bold">
                            <span>Total Avg. Buying</span>
                            <span className="text-emerald-400 font-mono">₹{totalWeightedBuying.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[10px] font-bold">
                            <span>Total Avg. CPS</span>
                            <span className="text-zinc-400 font-mono">₹{totalWeightedCps.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[10px] font-bold">
                            <span>Total Avg. CPD</span>
                            <span className="text-amber-400 font-mono">₹{totalWeightedCpd.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-[10px] font-bold">
                            <span>Total Avg. Selling</span>
                            <span className="text-blue-400 font-mono">₹{totalWeightedSelling.toFixed(2)}</span>
                          </div>
                          <div className="pt-1.5 border-t border-zinc-800 flex justify-between text-[10px] font-bold">
                            <span>Blended Margin</span>
                            <span className={cn("font-mono", blendedMarginPercent >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
                              ₹{(totalWeightedSelling - totalWeightedBuying).toFixed(2)}
                            </span>
                          </div>
                        </div>
                        <div className="absolute bottom-0 right-6 translate-y-1/2 rotate-45 w-2 h-2 bg-zinc-900" />
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center bg-zinc-800 text-white font-mono font-bold text-sm">
                      ₹{totalWeightedCps.toFixed(2)}
                    </td>
                    <td className="px-6 py-5 text-center bg-zinc-700 text-white font-mono font-bold text-sm">
                      ₹{totalWeightedCpd.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Assistant & Info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="text-amber-500" size={20} />
            <h3 className="text-sm font-bold text-zinc-900">AI Pricing Assistant</h3>
          </div>
          <div className="relative">
            <textarea
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="Ask AI to analyze rates or suggest changes (e.g., 'What's the best carrier for Zone D?' or 'Set margin to 15%')"
              className="w-full h-24 px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 outline-none text-sm resize-none"
            />
            <button
              onClick={handleAiAction}
              disabled={isAiLoading || !aiInput.trim()}
              className="absolute bottom-3 right-3 p-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-all shadow-lg"
            >
              {isAiLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <ArrowRight size={16} />
              )}
            </button>
          </div>
          <AnimatePresence>
            {aiResponse && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="p-4 bg-amber-50 border border-amber-100 rounded-xl text-xs text-amber-900 leading-relaxed flex gap-3"
              >
                <MessageSquare size={16} className="shrink-0 mt-0.5" />
                <p>{aiResponse}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="bg-zinc-50 rounded-2xl p-6 border border-zinc-100 space-y-4">
          <div className="flex items-center gap-2">
            <Info className="text-zinc-400" size={20} />
            <h3 className="text-sm font-bold text-zinc-900">Calculation Logic</h3>
          </div>
          <div className="space-y-3">
            <div className="flex gap-3">
              <div className="w-5 h-5 bg-zinc-200 rounded-full flex items-center justify-center text-zinc-500 text-[10px] font-bold shrink-0">1</div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                <strong>COD vs PPD:</strong> COD charges are now weighted by your mix. If you have 50% COD mix, only 50% of the COD charge is added to the buying rate.
              </p>
            </div>
            <div className="flex gap-3">
              <div className="w-5 h-5 bg-zinc-200 rounded-full flex items-center justify-center text-zinc-500 text-[10px] font-bold shrink-0">2</div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                <strong>Zone Mix:</strong> Blended margin uses a weighted average based on the Zonal Mix % defined in Buying Rates.
              </p>
            </div>
            <div className="flex gap-3">
              <div className="w-5 h-5 bg-zinc-200 rounded-full flex items-center justify-center text-zinc-500 text-[10px] font-bold shrink-0">3</div>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                <strong>Expected Rates:</strong> Upload a file with "Zone" and "Rate" columns to see if current buying rates allow for profitable matching.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
