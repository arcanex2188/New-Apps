import React, { useState, useRef, useMemo } from 'react';
import { ShippingRate, CommercialType } from '../types';
import { RateTable } from '../components/RateTable';
import { Plus, X, Save, Upload, FileSpreadsheet, Download, AlertCircle, Trash2, Truck, Zap, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';

interface BuyingRatesProps {
  rates: ShippingRate[];
  commercialType: CommercialType;
  onAddRate: (rate: ShippingRate) => void;
  onUpdateRate: (rate: ShippingRate) => void;
  onDeleteRate: (id: string) => void;
  onBulkAddRates: (rates: ShippingRate[]) => void;
  onClearAllRates: () => void;
}

export function BuyingRates({ 
  rates, 
  commercialType,
  onAddRate, 
  onUpdateRate, 
  onDeleteRate, 
  onBulkAddRates,
  onClearAllRates
}: BuyingRatesProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [editingRate, setEditingRate] = useState<ShippingRate | null>(null);

  const initialFormState = useMemo<Omit<ShippingRate, 'id'>>(() => ({
    carrierName: '',
    parentCourier: '',
    mode: commercialType === 'SDD_NDD' ? 'SDD' : 'Surface',
    commercialType: commercialType,
    baseWeight: 0.5,
    serviceType: 'FWD',
    additionalWeightIncrement: 0.5,
    panelName: '',
    zones: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 },
    codFixed: 0,
    codPercent: 0,
    accountCode: '',
    zonalMix: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 },
  }), [commercialType]);

  const [formData, setFormData] = useState<Omit<ShippingRate, 'id'>>(initialFormState);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRate) {
      onUpdateRate({ ...formData, id: editingRate.id });
      setEditingRate(null);
    } else {
      onAddRate({ ...formData, id: crypto.randomUUID() });
    }
    setFormData(initialFormState);
    setIsAdding(false);
  };

  const handleEdit = (rate: ShippingRate) => {
    setEditingRate(rate);
    setFormData({
      carrierName: rate.carrierName,
      parentCourier: rate.parentCourier,
      mode: rate.mode,
      commercialType: rate.commercialType,
      baseWeight: rate.baseWeight,
      serviceType: rate.serviceType,
      additionalWeightIncrement: rate.additionalWeightIncrement,
      panelName: rate.panelName,
      zones: { ...rate.zones },
      codFixed: rate.codFixed,
      codPercent: rate.codPercent,
      accountCode: rate.accountCode,
      zonalMix: rate.zonalMix ? { ...rate.zonalMix } : { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 },
    });
    setIsAdding(true);
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingRate(null);
    setFormData(initialFormState);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const newRates: ShippingRate[] = [];

        wb.SheetNames.forEach((sheetName) => {
          const ws = wb.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(ws) as any[];

          data.forEach((row) => {
            // Specific mapping for QuickShift CSV format with robust aliases
            newRates.push({
              id: crypto.randomUUID(),
              carrierName: row['Carrier name'] || row['Carrier Name'] || row.carrierName || sheetName || '',
              parentCourier: row['Parent Courier'] || row['Courier'] || row.parentCourier || '',
              mode: row['Mode'] || row.mode || (commercialType === 'SDD_NDD' ? 'SDD' : 'Surface'),
              commercialType: row['Commercial Type'] || row.commercialType || commercialType,
              baseWeight: parseFloat(row['Weight'] || row['Base Weight'] || row.baseWeight || 0),
              serviceType: row['Service type'] || row['Type'] || row.serviceType || 'FWD',
              additionalWeightIncrement: parseFloat(row['Add'] || row['Additional Weight'] || row.additionalWeightIncrement || 0),
              panelName: row['Panel name(Courier)'] || row['Panel Name'] || row.panelName || '',
              zones: {
                A: parseFloat(row['A'] || row['Zone A'] || row['zone a'] || 0),
                B: parseFloat(row['B'] || row['Zone B'] || row['zone b'] || 0),
                C: parseFloat(row['C'] || row['Zone C'] || row['zone c'] || 0),
                D: parseFloat(row['D'] || row['Zone D'] || row['zone d'] || 0),
                E: parseFloat(row['E'] || row['Zone E'] || row['zone e'] || 0),
                F: row['F'] || row['Zone F'] || row['zone f'] ? parseFloat(row['F'] || row['Zone F'] || row['zone f']) : undefined,
              },
              codFixed: parseFloat(row['COD'] || row['COD Fixed'] || 0),
              codPercent: parseFloat(String(row['COD%'] || row['COD Percent'] || '0').replace('%', '')) || 0,
              accountCode: row['Account code(Seller)'] || row['Account Code'] || row.accountCode || '',
              zonalMix: {
                A: parseFloat(row['Mix A'] || row['Mix A %'] || 0),
                B: parseFloat(row['Mix B'] || row['Mix B %'] || 0),
                C: parseFloat(row['Mix C'] || row['Mix C %'] || 0),
                D: parseFloat(row['Mix D'] || row['Mix D %'] || 0),
                E: parseFloat(row['Mix E'] || row['Mix E %'] || 0),
                F: parseFloat(row['Mix F'] || row['Mix F %'] || 0),
              },
            });
          });
        });

        if (newRates.length > 0) {
          onBulkAddRates(newRates);
          alert(`Successfully imported ${newRates.length} rates.`);
        }
      } catch (err) {
        console.error('Error parsing file:', err);
        alert('Failed to parse file. Please ensure it follows the QuickShift format.');
      }
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  const downloadTemplate = () => {
    const templateData = [
      {
        'Carrier name': 'Bluedart Air 0.5KG',
        'Parent Courier': 'Bluedart',
        'Mode': 'Air',
        'Commercial Type': commercialType,
        'Weight': 0.5,
        'Service type': 'FWD',
        'Add': 0.5,
        'Panel name(Courier)': 'Bluedart',
        'A': 37, 'B': 42, 'C': 53, 'D': 59, 'E': 66, 'F': 0,
        'COD': 27,
        'COD%': '1.50%',
        'Account code(Seller)': 'BLUEDART',
        'Mix A': 20, 'Mix B': 20, 'Mix C': 20, 'Mix D': 20, 'Mix E': 10, 'Mix F': 10
      }
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rates");
    XLSX.writeFile(wb, "QuickShift_Format_Template.xlsx");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {commercialType === 'Standard' && <Truck size={20} className="text-zinc-400" />}
            {commercialType === 'SDD_NDD' && <Zap size={20} className="text-amber-400" />}
            {commercialType === 'Reverse' && <RotateCcw size={20} className="text-blue-400" />}
            <h1 className="text-2xl font-bold text-zinc-900">
              {commercialType === 'SDD_NDD' ? 'SDD/NDD' : commercialType === 'Reverse' ? 'Reverse Pickup' : 'Standard'} Buying Rates
            </h1>
          </div>
          <p className="text-zinc-500 text-sm">Manage your {commercialType.toLowerCase()} courier partner rates and zone-based pricing.</p>
        </div>
        <div className="flex items-center gap-3">
          {rates.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to clear all rates? This action cannot be undone.')) {
                  onClearAllRates();
                }
              }}
              className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-xl transition-all font-semibold text-sm"
            >
              <Trash2 size={18} />
              Clear All
            </button>
          )}
          <button
            onClick={() => setIsUploading(!isUploading)}
            className="flex items-center gap-2 bg-white border border-zinc-200 text-zinc-700 px-4 py-2 rounded-lg hover:bg-zinc-50 transition-all shadow-sm font-semibold text-sm"
          >
            <Upload size={18} />
            Bulk Import
          </button>
          {!isAdding && (
            <button
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-2 bg-zinc-900 text-white px-6 py-2.5 rounded-xl hover:bg-zinc-800 transition-all shadow-lg font-bold text-sm"
            >
              <Plus size={18} />
              Add New Rate
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isUploading && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-blue-50 border border-blue-100 rounded-xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3 text-blue-800">
                <FileSpreadsheet size={24} />
                <h2 className="font-bold">QuickShift CSV Import</h2>
              </div>
              <button onClick={() => setIsUploading(false)} className="text-blue-400 hover:text-blue-600">
                <X size={20} />
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <p className="text-sm text-blue-700">
                  Upload your QuickShift format CSV/Excel file. The system will automatically map columns like Carrier name, Parent Courier, Zones (A-F), etc.
                </p>
                <div className="flex items-center gap-4">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".xlsx, .xls, .csv"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition-all shadow-md font-semibold"
                  >
                    <Upload size={18} />
                    Select File
                  </button>
                  <button
                    onClick={downloadTemplate}
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    <Download size={16} />
                    Download Template
                  </button>
                </div>
              </div>
              <div className="bg-white/50 rounded-lg p-4 border border-blue-100 space-y-2">
                <div className="flex items-center gap-2 text-blue-800 font-bold text-xs uppercase tracking-wider">
                  <AlertCircle size={14} />
                  Column Definitions
                </div>
                <ul className="text-[10px] text-blue-600 grid grid-cols-2 gap-x-4 gap-y-1 list-disc pl-4">
                  <li><strong>FWD:</strong> Forward Charges</li>
                  <li><strong>RTO:</strong> Return Charges</li>
                  <li><strong>ADD:</strong> Addl. Weight Charges</li>
                  <li><strong>Zones:</strong> A (Local) to F (Remote)</li>
                </ul>
              </div>
            </div>
          </motion.div>
        )}

        {isAdding && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-zinc-900">
                {editingRate ? 'Edit Rate' : 'Add New Rate'}
              </h2>
              <button onClick={handleCancel} className="text-zinc-400 hover:text-zinc-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Carrier Name</label>
                <input
                  required
                  type="text"
                  value={formData.carrierName}
                  onChange={(e) => setFormData({ ...formData, carrierName: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                  placeholder="Bluedart Air 0.5KG"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Parent Courier</label>
                <input
                  required
                  type="text"
                  value={formData.parentCourier}
                  onChange={(e) => setFormData({ ...formData, parentCourier: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                  placeholder="Bluedart"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Mode</label>
                <select
                  value={formData.mode}
                  onChange={(e) => setFormData({ ...formData, mode: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                >
                  <option value="Air">Air</option>
                  <option value="Surface">Surface</option>
                  <option value="SDD">SDD</option>
                  <option value="NDD">NDD</option>
                  <option value="NDD+1">NDD+1</option>
                  <option value="Hyperlocal">Hyperlocal</option>
                  <option value="Heavy">Heavy</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Service Type</label>
                <select
                  value={formData.serviceType}
                  onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                >
                  <option value="FWD">FWD (Forward)</option>
                  <option value="RTO">RTO (Return)</option>
                  <option value="ADD">ADD (Additional)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Weight (Min. Billable Slab)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={formData.baseWeight}
                  onChange={(e) => setFormData({ ...formData, baseWeight: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Add (Incremental Slab)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  value={formData.additionalWeightIncrement}
                  onChange={(e) => setFormData({ ...formData, additionalWeightIncrement: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                />
              </div>
              
              <div className="lg:col-span-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-zinc-100">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Zone A (City)</label>
                  <input type="number" step="0.01" value={formData.zones.A} onChange={(e) => setFormData({ ...formData, zones: { ...formData.zones, A: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Zone B (State)</label>
                  <input type="number" step="0.01" value={formData.zones.B} onChange={(e) => setFormData({ ...formData, zones: { ...formData.zones, B: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Zone C (Metro)</label>
                  <input type="number" step="0.01" value={formData.zones.C} onChange={(e) => setFormData({ ...formData, zones: { ...formData.zones, C: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Zone D (ROI)</label>
                  <input type="number" step="0.01" value={formData.zones.D} onChange={(e) => setFormData({ ...formData, zones: { ...formData.zones, D: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" />
                </div>
                {commercialType !== 'SDD_NDD' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Zone E (Special)</label>
                      <input type="number" step="0.01" value={formData.zones.E} onChange={(e) => setFormData({ ...formData, zones: { ...formData.zones, E: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Zone F (Remote)</label>
                      <input type="number" step="0.01" value={formData.zones.F || 0} onChange={(e) => setFormData({ ...formData, zones: { ...formData.zones, F: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" />
                    </div>
                  </>
                )}
              </div>

              {/* Zonal Mix Row */}
              <div className="lg:col-span-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-zinc-100 bg-zinc-50/50 p-3 rounded-lg">
                <div className="lg:col-span-6 mb-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Zonal Mix Percentage (%)</label>
                    <span className={`text-[10px] font-bold ${
                      Math.abs((formData.zonalMix?.A || 0) + (formData.zonalMix?.B || 0) + (formData.zonalMix?.C || 0) + (formData.zonalMix?.D || 0) + (commercialType !== 'SDD_NDD' ? (formData.zonalMix?.E || 0) + (formData.zonalMix?.F || 0) : 0) - 100) < 0.01
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}>
                      Total: {((formData.zonalMix?.A || 0) + (formData.zonalMix?.B || 0) + (formData.zonalMix?.C || 0) + (formData.zonalMix?.D || 0) + (commercialType !== 'SDD_NDD' ? (formData.zonalMix?.E || 0) + (formData.zonalMix?.F || 0) : 0)).toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div className="space-y-1">
                  <input type="number" step="0.1" value={formData.zonalMix?.A} onChange={(e) => setFormData({ ...formData, zonalMix: { ...formData.zonalMix!, A: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" placeholder="Mix A %" />
                </div>
                <div className="space-y-1">
                  <input type="number" step="0.1" value={formData.zonalMix?.B} onChange={(e) => setFormData({ ...formData, zonalMix: { ...formData.zonalMix!, B: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" placeholder="Mix B %" />
                </div>
                <div className="space-y-1">
                  <input type="number" step="0.1" value={formData.zonalMix?.C} onChange={(e) => setFormData({ ...formData, zonalMix: { ...formData.zonalMix!, C: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" placeholder="Mix C %" />
                </div>
                <div className="space-y-1">
                  <input type="number" step="0.1" value={formData.zonalMix?.D} onChange={(e) => setFormData({ ...formData, zonalMix: { ...formData.zonalMix!, D: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" placeholder="Mix D %" />
                </div>
                {commercialType !== 'SDD_NDD' && (
                  <>
                    <div className="space-y-1">
                      <input type="number" step="0.1" value={formData.zonalMix?.E} onChange={(e) => setFormData({ ...formData, zonalMix: { ...formData.zonalMix!, E: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" placeholder="Mix E %" />
                    </div>
                    <div className="space-y-1">
                      <input type="number" step="0.1" value={formData.zonalMix?.F} onChange={(e) => setFormData({ ...formData, zonalMix: { ...formData.zonalMix!, F: parseFloat(e.target.value) || 0 } })} className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm font-mono focus:ring-2 focus:ring-zinc-900 outline-none" placeholder="Mix F %" />
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">COD Fixed (₹)</label>
                <input
                  type="number"
                  value={formData.codFixed}
                  onChange={(e) => setFormData({ ...formData, codFixed: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">COD (%)</label>
                <input
                  type="number"
                  value={formData.codPercent}
                  onChange={(e) => setFormData({ ...formData, codPercent: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Account Code</label>
                <input
                  type="text"
                  value={formData.accountCode}
                  onChange={(e) => setFormData({ ...formData, accountCode: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-500 uppercase">Panel Name</label>
                <input
                  type="text"
                  value={formData.panelName}
                  onChange={(e) => setFormData({ ...formData, panelName: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none"
                />
              </div>

              <div className="lg:col-span-4 flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-2 border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-zinc-900 text-white px-6 py-2 rounded-lg hover:bg-zinc-800 transition-all shadow-sm"
                >
                  <Save size={18} />
                  {editingRate ? 'Update Rate' : 'Save Rate'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <RateTable rates={rates} commercialType={commercialType} onEdit={handleEdit} onDelete={onDeleteRate} showActions={true} />
    </div>
  );
}
