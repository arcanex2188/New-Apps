import React, { useState } from 'react';
import { CourierAllocation, Zone, CourierMetadata, ServiceType, ModeOfTransport } from '../types';
import { formatINR, cn, calculateCourierCost } from '../lib/utils';
import { 
  Settings, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  BarChart3,
  Package,
  ShieldCheck,
  Activity,
  CreditCard,
  Layers,
  Map,
  Truck,
  Zap,
  RotateCcw,
  Search
} from 'lucide-react';

export function Configuration() {
  const [activeTab, setActiveTab] = useState<'allocations' | 'commercials'>('allocations');
  const [allocations, setAllocations] = useState<CourierAllocation[]>(() => {
    const saved = localStorage.getItem('quickshift_allocations');
    return saved ? JSON.parse(saved) : [
      {
        id: '1',
        courierName: 'Delhivery Surface',
        priority: 1,
        minWeightGrams: 500,
        maxWeightGrams: 10000,
        serviceableZones: ['A', 'B', 'C', 'D'],
        costPerKg: 45,
        performanceScore: 92,
        status: 'Active'
      },
      {
        id: '2',
        courierName: 'BlueDart Air',
        priority: 2,
        minWeightGrams: 0,
        maxWeightGrams: 5000,
        serviceableZones: ['A', 'B', 'C', 'D', 'E', 'F'],
        costPerKg: 85,
        performanceScore: 98,
        status: 'Active'
      }
    ];
  });

  const [commercials, setCommercials] = useState<CourierMetadata[]>(() => {
    const saved = localStorage.getItem('quickshift_commercials');
    return saved ? JSON.parse(saved) : [
      {
        courier_id: 'DELHIVERY_SURFACE_STD_01',
        child_courier_name: 'Delhivery Surface',
        parent_courier_name: 'Delhivery',
        service_type: ServiceType.Standard,
        mode_of_transport: ModeOfTransport.Surface,
        cod_allowed: true,
        max_cod_limit: 50000,
        ppd_allowed: true,
        max_ppd_limit: 100000,
        rvp_allowed: true,
        min_weight_kg: 0.5,
        max_weight_kg: 30,
        first_billing_slab_g: 500,
        inc_billing_slab_g: 500,
        cod_fixed_charge: 50,
        cod_percent_value: 1.5,
        fwd_base_rate_A: 45, fwd_inc_rate_A: 40, rto_base_rate_A: 45, rto_inc_rate_A: 40,
        fwd_base_rate_B: 55, fwd_inc_rate_B: 50, rto_base_rate_B: 55, rto_inc_rate_B: 50,
        fwd_base_rate_C: 65, fwd_inc_rate_C: 60, rto_base_rate_C: 65, rto_inc_rate_C: 60,
        fwd_base_rate_D: 75, fwd_inc_rate_D: 70, rto_base_rate_D: 75, rto_inc_rate_D: 70,
        fwd_base_rate_E: 95, fwd_inc_rate_E: 90, rto_base_rate_E: 95, rto_inc_rate_E: 90,
        fwd_base_rate_F: 125, fwd_inc_rate_F: 120, rto_base_rate_F: 125, rto_inc_rate_F: 120
      }
    ];
  });

  const [isAdding, setIsAdding] = useState(false);
  const [isAddingCommercial, setIsAddingCommercial] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [commercialFormData, setCommercialFormData] = useState<Partial<CourierMetadata>>({
    courier_id: '',
    child_courier_name: '',
    parent_courier_name: '',
    service_type: ServiceType.Standard,
    mode_of_transport: ModeOfTransport.Surface,
    cod_allowed: true,
    max_cod_limit: 50000,
    ppd_allowed: true,
    max_ppd_limit: 100000,
    rvp_allowed: true,
    min_weight_kg: 0.5,
    max_weight_kg: 30,
    first_billing_slab_g: 500,
    inc_billing_slab_g: 500,
    cod_fixed_charge: 50,
    cod_percent_value: 1.5,
    fwd_base_rate_A: 0, fwd_inc_rate_A: 0, rto_base_rate_A: 0, rto_inc_rate_A: 0,
    fwd_base_rate_B: 0, fwd_inc_rate_B: 0, rto_base_rate_B: 0, rto_inc_rate_B: 0,
    fwd_base_rate_C: 0, fwd_inc_rate_C: 0, rto_base_rate_C: 0, rto_inc_rate_C: 0,
    fwd_base_rate_D: 0, fwd_inc_rate_D: 0, rto_base_rate_D: 0, rto_inc_rate_D: 0,
    fwd_base_rate_E: 0, fwd_inc_rate_E: 0, rto_base_rate_E: 0, rto_inc_rate_E: 0,
    fwd_base_rate_F: 0, fwd_inc_rate_F: 0, rto_base_rate_F: 0, rto_inc_rate_F: 0
  });

  const [formData, setFormData] = useState<Partial<CourierAllocation>>({
    courierName: '',
    priority: 1,
    minWeightGrams: 0,
    maxWeightGrams: 1000,
    serviceableZones: ['A', 'B', 'C', 'D'],
    costPerKg: 0,
    performanceScore: 100,
    status: 'Active'
  });

  const saveAllocations = (newAllocations: CourierAllocation[]) => {
    setAllocations(newAllocations);
    localStorage.setItem('quickshift_allocations', JSON.stringify(newAllocations));
  };

  const saveCommercials = (newCommercials: CourierMetadata[]) => {
    setCommercials(newCommercials);
    // NOTE: 'quickshift_commercials' stores Courier Metadata (Service Scope & Constraints)
    // This is separate from 'quickshift_rates' which stores the Rate Master (Selling Rates)
    localStorage.setItem('quickshift_commercials', JSON.stringify(newCommercials));
  };

  const handleAdd = () => {
    const newAllocation: CourierAllocation = {
      ...formData as CourierAllocation,
      id: Math.random().toString(36).substr(2, 9)
    };
    saveAllocations([...allocations, newAllocation]);
    setIsAdding(false);
    setFormData({
      courierName: '',
      priority: 1,
      minWeightGrams: 0,
      maxWeightGrams: 1000,
      serviceableZones: ['A', 'B', 'C', 'D'],
      costPerKg: 0,
      performanceScore: 100,
      status: 'Active'
    });
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this allocation rule?')) {
      saveAllocations(allocations.filter(a => a.id !== id));
    }
  };

  const toggleStatus = (id: string) => {
    saveAllocations(allocations.map(a => 
      a.id === id ? { ...a, status: a.status === 'Active' ? 'Inactive' : 'Active' } : a
    ));
  };

  const handleDeleteCommercial = (id: string) => {
    if (window.confirm('Are you sure you want to delete this commercial metadata?')) {
      saveCommercials(commercials.filter(c => c.courier_id !== id));
    }
  };

  const handleSaveCommercial = () => {
    if (!commercialFormData.courier_id || !commercialFormData.child_courier_name) {
      alert('Please fill in Courier ID and Service Name');
      return;
    }
    
    if (commercials.some(c => c.courier_id === commercialFormData.courier_id)) {
      alert('Courier ID already exists');
      return;
    }

    saveCommercials([...commercials, commercialFormData as CourierMetadata]);
    setIsAddingCommercial(false);
    // Reset form
    setCommercialFormData({
      courier_id: '',
      child_courier_name: '',
      parent_courier_name: '',
      service_type: ServiceType.Standard,
      mode_of_transport: ModeOfTransport.Surface,
      cod_allowed: true,
      max_cod_limit: 50000,
      ppd_allowed: true,
      max_ppd_limit: 100000,
      rvp_allowed: true,
      min_weight_kg: 0.5,
      max_weight_kg: 30,
      first_billing_slab_g: 500,
      inc_billing_slab_g: 500,
      cod_fixed_charge: 50,
      cod_percent_value: 1.5,
      fwd_base_rate_A: 0, fwd_inc_rate_A: 0, rto_base_rate_A: 0, rto_inc_rate_A: 0,
      fwd_base_rate_B: 0, fwd_inc_rate_B: 0, rto_base_rate_B: 0, rto_inc_rate_B: 0,
      fwd_base_rate_C: 0, fwd_inc_rate_C: 0, rto_base_rate_C: 0, rto_inc_rate_C: 0,
      fwd_base_rate_D: 0, fwd_inc_rate_D: 0, rto_base_rate_D: 0, rto_inc_rate_D: 0,
      fwd_base_rate_E: 0, fwd_inc_rate_E: 0, rto_base_rate_E: 0, rto_inc_rate_E: 0,
      fwd_base_rate_F: 0, fwd_inc_rate_F: 0, rto_base_rate_F: 0, rto_inc_rate_F: 0
    });
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Settings size={20} className="text-zinc-400" />
            <h1 className="text-2xl font-bold text-zinc-900">Configuration</h1>
          </div>
          <p className="text-zinc-500 text-sm">Manage courier allocation rules and system metadata.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-zinc-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('allocations')}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                activeTab === 'allocations' ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500"
              )}
            >
              Allocation Rules
            </button>
            <button
              onClick={() => setActiveTab('commercials')}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                activeTab === 'commercials' ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500"
              )}
            >
              Courier Commercials
            </button>
          </div>
          <button
            onClick={() => activeTab === 'allocations' ? setIsAdding(true) : setIsAddingCommercial(true)}
            className="flex items-center gap-2 bg-zinc-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200"
          >
            <Plus size={18} />
            {activeTab === 'allocations' ? 'Add Rule' : 'Add Commercial'}
          </button>
        </div>
      </div>

      {activeTab === 'allocations' ? (
        <>
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <ShieldCheck size={18} />
                </div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Active Rules</div>
              </div>
              <div className="text-2xl font-bold text-zinc-900">
                {allocations.filter(a => a.status === 'Active').length}
              </div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Activity size={18} />
                </div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Avg Performance</div>
              </div>
              <div className="text-2xl font-bold text-zinc-900">
                {(allocations.reduce((acc, curr) => acc + curr.performanceScore, 0) / allocations.length || 0).toFixed(1)}%
              </div>
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-zinc-50 text-zinc-600 rounded-lg">
                  <Package size={18} />
                </div>
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Total Couriers</div>
              </div>
              <div className="text-2xl font-bold text-zinc-900">
                {new Set(allocations.map(a => a.courierName)).size}
              </div>
            </div>
          </div>

          {/* Allocation Table */}
          <div className="bg-white border border-zinc-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-widest">Courier Allocation Management</h2>
              <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                <AlertCircle size={14} />
                Priority based allocation
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50/50">
                    <th className="px-6 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100">Priority</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100">Courier Name</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100">Weight Range (Grams)</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100">Zones</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100">Cost/KG (INR)</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100">Performance</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100">Status</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-100 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {allocations.sort((a, b) => a.priority - b.priority).map((allocation) => (
                    <tr key={allocation.id} className="hover:bg-zinc-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <span className="w-6 h-6 bg-zinc-100 rounded-md flex items-center justify-center text-xs font-bold text-zinc-600">
                          {allocation.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-zinc-900">{allocation.courierName}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-medium text-zinc-600">
                          {allocation.minWeightGrams}g - {allocation.maxWeightGrams}g
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {allocation.serviceableZones.map(z => (
                            <span key={z} className="px-1.5 py-0.5 bg-zinc-100 text-zinc-500 rounded text-[9px] font-bold">{z}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-mono font-bold text-zinc-900">₹{allocation.costPerKg}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                            <div 
                              className={cn(
                                "h-full rounded-full",
                                allocation.performanceScore >= 95 ? "bg-emerald-500" : 
                                allocation.performanceScore >= 90 ? "bg-blue-500" : "bg-amber-500"
                              )}
                              style={{ width: `${allocation.performanceScore}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-bold text-zinc-600">{allocation.performanceScore}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <button 
                          onClick={() => toggleStatus(allocation.id)}
                          className={cn(
                            "px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
                            allocation.status === 'Active' 
                              ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" 
                              : "bg-zinc-100 text-zinc-400 hover:bg-zinc-200"
                          )}
                        >
                          {allocation.status}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => handleDelete(allocation.id)}
                          className="p-2 text-zinc-300 hover:text-rose-500 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Commercials Search & Stats */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input 
                type="text"
                placeholder="Search by Courier ID or Name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white border border-zinc-200 rounded-2xl text-sm focus:ring-2 focus:ring-zinc-900 outline-none shadow-sm"
              />
            </div>
            <div className="bg-white border border-zinc-200 rounded-2xl px-6 py-3 flex items-center gap-8 shadow-sm">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Total Services</span>
                <span className="text-lg font-bold text-zinc-900">{commercials.length}</span>
              </div>
              <div className="w-px h-8 bg-zinc-100" />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">COD Supported</span>
                <span className="text-lg font-bold text-zinc-900">{commercials.filter(c => c.cod_allowed).length}</span>
              </div>
            </div>
          </div>

          {/* Commercials Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {commercials
              .filter(c => 
                c.courier_id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                c.child_courier_name.toLowerCase().includes(searchTerm.toLowerCase())
              )
              .map((commercial) => (
              <div key={commercial.courier_id} className="bg-white border border-zinc-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all group">
                <div className="p-6 border-b border-zinc-100 bg-zinc-50/30">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 bg-zinc-900 text-white text-[9px] font-bold rounded uppercase tracking-tighter">
                          {commercial.courier_id}
                        </span>
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                          {commercial.parent_courier_name}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-zinc-900">{commercial.child_courier_name}</h3>
                    </div>
                    <button 
                      onClick={() => handleDeleteCommercial(commercial.courier_id)}
                      className="p-2 text-zinc-300 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-zinc-200 rounded-xl">
                      <Layers size={14} className="text-zinc-400" />
                      <span className="text-xs font-bold text-zinc-700">{commercial.service_type}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-zinc-200 rounded-xl">
                      <Truck size={14} className="text-zinc-400" />
                      <span className="text-xs font-bold text-zinc-700">{commercial.mode_of_transport}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-zinc-200 rounded-xl">
                      <CreditCard size={14} className="text-zinc-400" />
                      <span className="text-xs font-bold text-zinc-700">
                        {commercial.cod_allowed ? 'COD' : 'Prepaid Only'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-6 grid grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Billing Logic</h4>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-500">Base Slab</span>
                          <span className="font-bold text-zinc-900">{commercial.first_billing_slab_g}g</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-500">Incremental</span>
                          <span className="font-bold text-zinc-900">{commercial.inc_billing_slab_g}g</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-500">COD Fixed</span>
                          <span className="font-bold text-zinc-900">₹{commercial.cod_fixed_charge}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-500">COD Value</span>
                          <span className="font-bold text-zinc-900">{commercial.cod_percent_value}%</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Constraints</h4>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-500">Weight Range</span>
                          <span className="font-bold text-zinc-900">{commercial.min_weight_kg}-{commercial.max_weight_kg}kg</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-500">Max COD</span>
                          <span className="font-bold text-zinc-900">₹{commercial.max_cod_limit}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-2">Rate Matrix (Forward)</h4>
                    <div className="grid grid-cols-3 gap-2">
                      {['A', 'B', 'C', 'D', 'E', 'F'].map((zone) => (
                        <div key={zone} className="p-2 bg-zinc-50 rounded-xl border border-zinc-100">
                          <div className="text-[9px] font-bold text-zinc-400 uppercase mb-1">Zone {zone}</div>
                          <div className="text-[11px] font-bold text-zinc-900">₹{(commercial as any)[`fwd_base_rate_${zone}`]}</div>
                          <div className="text-[8px] text-zinc-500 font-medium">+₹{(commercial as any)[`fwd_inc_rate_${zone}`]}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add Allocation Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-zinc-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-zinc-900">Add Allocation Rule</h3>
              <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-zinc-100 rounded-xl transition-colors">
                <XCircle size={20} className="text-zinc-400" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Courier Name</label>
                  <input 
                    type="text" 
                    value={formData.courierName}
                    onChange={(e) => setFormData({ ...formData, courierName: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                    placeholder="e.g. Delhivery Surface"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Priority</label>
                  <input 
                    type="number" 
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 1 })}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Cost/KG (INR)</label>
                  <input 
                    type="number" 
                    value={formData.costPerKg}
                    onChange={(e) => setFormData({ ...formData, costPerKg: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Min Weight (Grams)</label>
                  <input 
                    type="number" 
                    value={formData.minWeightGrams}
                    onChange={(e) => setFormData({ ...formData, minWeightGrams: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Max Weight (Grams)</label>
                  <input 
                    type="number" 
                    value={formData.maxWeightGrams}
                    onChange={(e) => setFormData({ ...formData, maxWeightGrams: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Serviceable Zones</label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {['A', 'B', 'C', 'D', 'E', 'F'].map(z => (
                    <button
                      key={z}
                      onClick={() => {
                        const zones = formData.serviceableZones || [];
                        setFormData({
                          ...formData,
                          serviceableZones: zones.includes(z as Zone) 
                            ? zones.filter(v => v !== z) 
                            : [...zones, z as Zone]
                        });
                      }}
                      className={cn(
                        "w-8 h-8 rounded-lg text-[10px] font-bold transition-all border",
                        formData.serviceableZones?.includes(z as Zone)
                          ? "bg-zinc-900 border-zinc-900 text-white"
                          : "bg-white border-zinc-200 text-zinc-400 hover:border-zinc-900"
                      )}
                    >
                      {z}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-6 bg-zinc-50 flex gap-3">
              <button 
                onClick={() => setIsAdding(false)}
                className="flex-1 px-4 py-2 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-100 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleAdd}
                className="flex-1 px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200"
              >
                Save Rule
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Add Commercial Modal */}
      {isAddingCommercial && (
        <div className="fixed inset-0 bg-zinc-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl my-8">
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-zinc-900">Add Courier Commercial Metadata</h3>
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Configuration Metadata • Separate from Rate Master</p>
              </div>
              <button onClick={() => setIsAddingCommercial(false)} className="p-2 hover:bg-zinc-100 rounded-xl transition-colors">
                <XCircle size={20} className="text-zinc-400" />
              </button>
            </div>
            <div className="p-6 space-y-8">
              {/* Section 1: Identity */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-widest flex items-center gap-2">
                  <Package size={14} className="text-blue-500" />
                  Primary Identity
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Courier ID</label>
                    <input 
                      type="text" 
                      value={commercialFormData.courier_id}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, courier_id: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                      placeholder="e.g. DHL_AIR_01" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Parent Courier</label>
                    <input 
                      type="text" 
                      value={commercialFormData.parent_courier_name}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, parent_courier_name: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                      placeholder="e.g. DHL" 
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Service Name</label>
                    <input 
                      type="text" 
                      value={commercialFormData.child_courier_name}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, child_courier_name: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                      placeholder="e.g. DHL Express Air" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Service Type</label>
                    <select 
                      value={commercialFormData.service_type}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, service_type: e.target.value as ServiceType })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none"
                    >
                      {Object.values(ServiceType).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Mode</label>
                    <select 
                      value={commercialFormData.mode_of_transport}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, mode_of_transport: e.target.value as ModeOfTransport })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none"
                    >
                      {Object.values(ModeOfTransport).map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Constraints */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-widest flex items-center gap-2">
                  <ShieldCheck size={14} className="text-emerald-500" />
                  Allocation Constraints
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 border border-zinc-200 rounded-xl">
                    <input 
                      type="checkbox" 
                      checked={commercialFormData.cod_allowed}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, cod_allowed: e.target.checked })}
                      className="w-4 h-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900" 
                    />
                    <span className="text-xs font-bold text-zinc-700">COD Allowed</span>
                  </div>
                  <div className="flex items-center gap-3 p-3 border border-zinc-200 rounded-xl">
                    <input 
                      type="checkbox" 
                      checked={commercialFormData.rvp_allowed}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, rvp_allowed: e.target.checked })}
                      className="w-4 h-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900" 
                    />
                    <span className="text-xs font-bold text-zinc-700">RVP Allowed</span>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Max COD Limit (₹)</label>
                    <input 
                      type="number" 
                      value={commercialFormData.max_cod_limit}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, max_cod_limit: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Weight Range (Min-Max KG)</label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        step="0.1" 
                        value={commercialFormData.min_weight_kg}
                        onChange={(e) => setCommercialFormData({ ...commercialFormData, min_weight_kg: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                        placeholder="Min" 
                      />
                      <input 
                        type="number" 
                        step="0.1" 
                        value={commercialFormData.max_weight_kg}
                        onChange={(e) => setCommercialFormData({ ...commercialFormData, max_weight_kg: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                        placeholder="Max" 
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Billing */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-widest flex items-center gap-2">
                  <CreditCard size={14} className="text-amber-500" />
                  Billing & Slab Logic
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Base Slab (Grams)</label>
                    <input 
                      type="number" 
                      value={commercialFormData.first_billing_slab_g}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, first_billing_slab_g: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                      placeholder="500" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Incremental Slab (Grams)</label>
                    <input 
                      type="number" 
                      value={commercialFormData.inc_billing_slab_g}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, inc_billing_slab_g: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                      placeholder="500" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">COD Fixed Fee (₹)</label>
                    <input 
                      type="number" 
                      value={commercialFormData.cod_fixed_charge}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, cod_fixed_charge: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">COD Value Fee (%)</label>
                    <input 
                      type="number" 
                      step="0.1" 
                      value={commercialFormData.cod_percent_value}
                      onChange={(e) => setCommercialFormData({ ...commercialFormData, cod_percent_value: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:ring-2 focus:ring-zinc-900 outline-none" 
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Rates */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-widest flex items-center gap-2">
                  <Map size={14} className="text-rose-500" />
                  Zonal Rate Matrix (Forward & RTO)
                </h4>
                <div className="grid grid-cols-2 gap-6">
                  {['A', 'B', 'C', 'D', 'E', 'F'].map(z => (
                    <div key={z} className="p-4 bg-zinc-50 rounded-2xl border border-zinc-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="text-[10px] font-bold text-zinc-900 uppercase tracking-widest">Zone {z}</div>
                        <div className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest">Forward & RTO</div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[8px] font-bold text-zinc-400 uppercase">Fwd Base</label>
                          <input 
                            type="number" 
                            value={(commercialFormData as any)[`fwd_base_rate_${z}`]}
                            onChange={(e) => setCommercialFormData({ ...commercialFormData, [`fwd_base_rate_${z}`]: parseFloat(e.target.value) || 0 })}
                            className="w-full px-2 py-1 border border-zinc-200 rounded text-xs outline-none focus:ring-1 focus:ring-zinc-900" 
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] font-bold text-zinc-400 uppercase">Fwd Inc</label>
                          <input 
                            type="number" 
                            value={(commercialFormData as any)[`fwd_inc_rate_${z}`]}
                            onChange={(e) => setCommercialFormData({ ...commercialFormData, [`fwd_inc_rate_${z}`]: parseFloat(e.target.value) || 0 })}
                            className="w-full px-2 py-1 border border-zinc-200 rounded text-xs outline-none focus:ring-1 focus:ring-zinc-900" 
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] font-bold text-zinc-400 uppercase">RTO Base</label>
                          <input 
                            type="number" 
                            value={(commercialFormData as any)[`rto_base_rate_${z}`]}
                            onChange={(e) => setCommercialFormData({ ...commercialFormData, [`rto_base_rate_${z}`]: parseFloat(e.target.value) || 0 })}
                            className="w-full px-2 py-1 border border-zinc-200 rounded text-xs outline-none focus:ring-1 focus:ring-zinc-900" 
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] font-bold text-zinc-400 uppercase">RTO Inc</label>
                          <input 
                            type="number" 
                            value={(commercialFormData as any)[`rto_inc_rate_${z}`]}
                            onChange={(e) => setCommercialFormData({ ...commercialFormData, [`rto_inc_rate_${z}`]: parseFloat(e.target.value) || 0 })}
                            className="w-full px-2 py-1 border border-zinc-200 rounded text-xs outline-none focus:ring-1 focus:ring-zinc-900" 
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-6 bg-zinc-50 flex gap-3 sticky bottom-0 rounded-b-3xl">
              <button onClick={() => setIsAddingCommercial(false)} className="flex-1 px-4 py-2 border border-zinc-200 rounded-xl text-sm font-bold text-zinc-600 hover:bg-zinc-100 transition-all">Cancel</button>
              <button 
                onClick={handleSaveCommercial}
                className="flex-1 px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200"
              >
                Save Commercials
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
