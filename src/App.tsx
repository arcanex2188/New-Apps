import { useState, useEffect } from 'react';
import { ShippingRate, CommercialType } from './types';
import { BuyingRates } from './pages/BuyingRates';
import { SellingRates } from './pages/SellingRates';
import { Configuration } from './pages/Configuration';
import { LayoutDashboard, Calculator, Package, Zap, Truck, RotateCcw, Settings } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'buying' | 'selling' | 'config'>('buying');
  const [commercialType, setCommercialType] = useState<CommercialType>('Standard');
  const [rates, setRates] = useState<ShippingRate[]>(() => {
    const saved = localStorage.getItem('quickshift_rates');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error('Failed to parse saved rates:', e);
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('quickshift_rates', JSON.stringify(rates));
  }, [rates]);

  const handleAddRate = (rate: ShippingRate) => {
    setRates([...rates, { ...rate, commercialType }]);
  };

  const handleUpdateRate = (updatedRate: ShippingRate) => {
    setRates(rates.map((r) => (r.id === updatedRate.id ? { ...updatedRate, commercialType } : r)));
  };

  const handleDeleteRate = (id: string) => {
    setRates(rates.filter((r) => r.id !== id));
  };

  const handleBulkAddRates = (newRates: ShippingRate[]) => {
    const ratesWithType = newRates.map(r => ({ ...r, commercialType }));
    setRates([...rates, ...ratesWithType]);
  };

  const filteredRates = rates.filter(r => r.commercialType === commercialType);

  const handleClearAllRates = () => {
    setRates([]);
  };

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900">
      {/* Sidebar / Navigation */}
      <div className="flex flex-col lg:flex-row min-h-screen">
        <aside className="w-full lg:w-64 bg-white border-r border-zinc-200 p-6 space-y-8">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center text-white shadow-lg">
              <Package size={24} />
            </div>
            <div>
              <div className="font-bold text-lg leading-tight">QuickShift</div>
              <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Commercials</div>
            </div>
          </div>

          <nav className="space-y-1">
            <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold px-4 mb-2">Navigation</div>
            <button
              onClick={() => setActiveTab('buying')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'buying'
                  ? 'bg-zinc-900 text-white shadow-md'
                  : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <LayoutDashboard size={20} />
              <span className="font-semibold text-sm">Buying Rates</span>
            </button>
            <button
              onClick={() => setActiveTab('selling')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'selling'
                  ? 'bg-zinc-900 text-white shadow-md'
                  : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <Calculator size={20} />
              <span className="font-semibold text-sm">Selling & Margin</span>
            </button>
            <button
              onClick={() => setActiveTab('config')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === 'config'
                  ? 'bg-zinc-900 text-white shadow-md'
                  : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <Settings size={20} />
              <span className="font-semibold text-sm">Configuration</span>
            </button>

            <div className="pt-6 mt-6 border-t border-zinc-100 space-y-1">
              <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold px-4 mb-2">Commercial Type</div>
              <button
                onClick={() => setCommercialType('Standard')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  commercialType === 'Standard'
                    ? 'bg-zinc-100 text-zinc-900 font-bold'
                    : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
                }`}
              >
                <Truck size={18} />
                <span className="text-sm">Standard</span>
              </button>
              <button
                onClick={() => setCommercialType('SDD_NDD')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  commercialType === 'SDD_NDD'
                    ? 'bg-zinc-100 text-zinc-900 font-bold'
                    : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
                }`}
              >
                <Zap size={18} />
                <span className="text-sm">SDD/NDD</span>
              </button>
              <button
                onClick={() => setCommercialType('Reverse')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  commercialType === 'Reverse'
                    ? 'bg-zinc-100 text-zinc-900 font-bold'
                    : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
                }`}
              >
                <RotateCcw size={18} />
                <span className="text-sm">Reverse Pickup</span>
              </button>
            </div>
          </nav>

          <div className="pt-8 border-t border-zinc-100">
            <div className="bg-zinc-50 rounded-xl p-4 space-y-2">
              <div className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Current Currency</div>
              <div className="flex items-center gap-2 font-bold text-zinc-900">
                <span className="w-6 h-6 bg-white border border-zinc-200 rounded flex items-center justify-center text-xs">₹</span>
                INR (Indian Rupee)
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-12 max-w-7xl mx-auto w-full">
          {activeTab === 'buying' && (
            <BuyingRates
              rates={filteredRates}
              commercialType={commercialType}
              onAddRate={handleAddRate}
              onUpdateRate={handleUpdateRate}
              onDeleteRate={handleDeleteRate}
              onBulkAddRates={handleBulkAddRates}
              onClearAllRates={handleClearAllRates}
            />
          )}
          {activeTab === 'selling' && (
            <SellingRates 
              buyingRates={filteredRates} 
              commercialType={commercialType}
            />
          )}
          {activeTab === 'config' && (
            <Configuration />
          )}
        </main>
      </div>
    </div>
  );
}
