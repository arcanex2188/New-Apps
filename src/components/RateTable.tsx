import { ShippingRate, CommercialType, Zone } from '../types';
import { formatINR } from '../lib/utils';
import { Trash2, Edit2, Info } from 'lucide-react';

interface RateTableProps {
  rates: ShippingRate[];
  commercialType?: CommercialType;
  onEdit?: (rate: ShippingRate) => void;
  onDelete?: (id: string) => void;
  showActions?: boolean;
}

const ZONE_LABELS: Record<CommercialType, Partial<Record<Zone, string>>> = {
  Standard: { A: 'City', B: 'State', C: 'Metro', D: 'ROI', E: 'Special', F: 'Remote' },
  SDD_NDD: { A: 'Intra-city', B: 'Intra-state', C: 'Metro', D: 'ROI' },
  Reverse: { A: 'City', B: 'State', C: 'Metro', D: 'ROI', E: 'Special', F: 'Remote' }
};

export function RateTable({ rates, commercialType = 'Standard', onEdit, onDelete, showActions = false }: RateTableProps) {
  const zonesToShow: Zone[] = commercialType === 'SDD_NDD' ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D', 'E', 'F'];

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-50 text-zinc-600 uppercase text-[10px] font-bold tracking-wider">
          <tr>
            <th className="px-4 py-3 border-b border-zinc-200">Carrier / Mode</th>
            <th className="px-4 py-3 border-b border-zinc-200">Account / Panel</th>
            <th className="px-4 py-3 border-b border-zinc-200">Type</th>
            <th className="px-4 py-3 border-b border-zinc-200">Weight (kg)</th>
            {zonesToShow.map(zone => (
              <th key={zone} className="px-4 py-3 border-b border-zinc-200 text-center bg-zinc-100/50">
                <div className="text-[8px] opacity-50">Zone {zone}</div>
                <div>{ZONE_LABELS[commercialType][zone] || zone}</div>
              </th>
            ))}
            <th className="px-4 py-3 border-b border-zinc-200">COD (₹/%)</th>
            {showActions && <th className="px-4 py-3 border-b border-zinc-200 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {rates.length === 0 ? (
            <tr>
              <td colSpan={zonesToShow.length + (showActions ? 6 : 5)} className="px-4 py-12 text-center text-zinc-400 italic">
                No rates found. Add some to get started.
              </td>
            </tr>
          ) : (
            rates.map((rate) => (
              <tr key={rate.id} className="hover:bg-zinc-50 transition-colors">
                <td className="px-4 py-4">
                  <div className="font-bold text-zinc-900 leading-tight mb-1">{rate.carrierName}</div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] px-1.5 py-0.5 bg-zinc-900 text-white rounded font-bold uppercase tracking-tighter">{rate.mode}</span>
                    <span className="text-zinc-400 text-[10px] font-medium">{rate.parentCourier}</span>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <div className="space-y-1">
                    {rate.accountCode ? (
                      <div className="text-[10px] text-blue-600 font-bold uppercase">{rate.accountCode}</div>
                    ) : (
                      <div className="text-[10px] text-zinc-300 italic">No Account</div>
                    )}
                    {rate.panelName ? (
                      <div className="text-[10px] text-zinc-500 font-medium italic">{rate.panelName}</div>
                    ) : (
                      <div className="text-[10px] text-zinc-300 italic">No Panel</div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    rate.serviceType === 'FWD' ? 'bg-emerald-50 text-emerald-700' :
                    rate.serviceType === 'RTO' ? 'bg-orange-50 text-orange-700' :
                    'bg-blue-50 text-blue-700'
                  }`}>
                    {rate.serviceType}
                  </span>
                </td>
                <td className="px-4 py-4 text-zinc-600">
                  <div className="text-xs">Base: {rate.baseWeight}</div>
                  <div className="text-[10px] text-zinc-400">Add: {rate.additionalWeightIncrement}</div>
                </td>
                {zonesToShow.map(zone => (
                  <td key={zone} className="px-4 py-4 text-center font-mono text-zinc-600">
                    {zone === 'F' ? (rate.zones?.F ? formatINR(rate.zones.F) : '-') : formatINR(rate.zones[zone] || 0)}
                  </td>
                ))}
                <td className="px-4 py-4">
                  <div className="text-xs font-mono">₹{rate.codFixed}</div>
                  <div className="text-[10px] text-zinc-400">{rate.codPercent}%</div>
                </td>
                {showActions && (
                  <td className="px-4 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => onEdit?.(rate)}
                        className="p-1.5 text-zinc-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-all"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => onDelete?.(rate.id)}
                        className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
