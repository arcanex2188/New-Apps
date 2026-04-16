/**
 * QuickShift Commercial Calculator - Shipping Rate Definition
 * 
 * Column Definitions:
 * - Carrier name: Courier Name in QS.
 * - Parent Courier: Parent Courier Grouping (may contain multiple carrier names).
 * - Mode: Mode of Transport (Air, Surface, SDD, NDD, NDD+1, Hyperlocal, Heavy etc).
 * - Weight: Minimum Billable weight Slab (Base Weight).
 * - Service type: 
 *    - FWD: First Slab for Forward Shipment.
 *    - RTO: First Slab for RTO Shipment.
 *    - ADD: Incremental Weight slab for Forward shipment.
 * - Add: Incremental Weight Calculation logic beyond First Slab.
 * - Panel name(Courier): Courier Account Name in courier Panel.
 * - A, B, C, D, E, F: Zone-based pricing.
 *    - A: Pickup & Delivery in Same City.
 *    - B: Pickup & Delivery in the same state.
 *    - C: Movement between Metro cities (Delhi, Mumbai, Pune, Ahmedabad, Chennai, Bangalore, Kolkata & Hyderabad).
 *    - D: Everything excluding Zone A, B, C & E.
 *    - E: Special Zones (NE, J&K, HP, Kerala, etc.).
 *    - F: Remote/Extended areas.
 * - COD: Fixed Amount for COD Collection fee.
 * - COD%: Percentage of COD Collectable amount.
 * - Calculation Logic: COD Charge = Max(COD Fixed, COD% * Collectable Amount).
 * - Account code(Seller): The specific account ID/code assigned to the aggregator/seller.
 */

export type CommercialType = 'Standard' | 'SDD_NDD' | 'Reverse';

export interface ShippingRate {
  id: string;
  carrierName: string;
  parentCourier: string;
  mode: string; // Air, Surface, SDD, NDD, NDD+1, Hyperlocal, Heavy etc
  commercialType: CommercialType;
  baseWeight: number; // 'Weight' column
  serviceType: 'FWD' | 'RTO' | 'ADD' | string;
  additionalWeightIncrement: number; // 'Add' column
  panelName: string;
  zones: {
    A: number;
    B: number;
    C: number;
    D: number;
    E: number;
    F?: number;
  };
  codFixed: number;
  codPercent: number;
  accountCode: string;
  zonalMix?: {
    A: number;
    B: number;
    C: number;
    D: number;
    E: number;
    F: number;
  };
}

export type CalculationMode = 'MARGIN_PERCENT' | 'SELLING_RATE';
export type Zone = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface CourierAllocation {
  id: string;
  courierName: string;
  priority: number;
  minWeightGrams: number;
  maxWeightGrams: number;
  serviceableZones: Zone[];
  costPerKg: number;
  performanceScore: number; // 0-100
  status: 'Active' | 'Inactive';
}

export enum ServiceType {
  Standard = 'Standard',
  RVP = 'RVP',
  Heavy = 'Heavy',
  SDD = 'SDD',
  NDD = 'NDD',
  NDD_PLUS_1 = 'NDD+1',
  Hyperlocal = 'Hyperlocal'
}

export enum ModeOfTransport {
  Air = 'Air',
  Surface = 'Surface',
  Hyperlocal = 'Hyperlocal'
}

/**
 * Courier Metadata with Commercial Info
 * Implementation Note:
 * Chargeable Weight = Max(Physical Weight, Volumetric Weight).
 * Allocation Logic: 
 * 1. Filter by service_type and mode_of_transport.
 * 2. Validate against max_cod_limit or max_ppd_limit.
 * 3. Rank by lowest calculated cost (Forward + COD fee).
 */
export interface CourierMetadata {
  // 1. Primary Identity & Service Scope
  courier_id: string;
  child_courier_name: string;
  parent_courier_name: string;
  service_type: ServiceType;
  mode_of_transport: ModeOfTransport;

  // 2. Allocation Eligibility & Constraints
  cod_allowed: boolean;
  max_cod_limit: number;
  ppd_allowed: boolean;
  max_ppd_limit: number;
  rvp_allowed: boolean;
  min_weight_kg: number;
  max_weight_kg: number;

  // 3. Billing & Slab Logic
  first_billing_slab_g: number;
  inc_billing_slab_g: number;
  cod_fixed_charge: number;
  cod_percent_value: number;

  // 4. Zone-Based Rate Matrix (A through F)
  fwd_base_rate_A: number;
  fwd_inc_rate_A: number;
  rto_base_rate_A: number;
  rto_inc_rate_A: number;

  fwd_base_rate_B: number;
  fwd_inc_rate_B: number;
  rto_base_rate_B: number;
  rto_inc_rate_B: number;

  fwd_base_rate_C: number;
  fwd_inc_rate_C: number;
  rto_base_rate_C: number;
  rto_inc_rate_C: number;

  fwd_base_rate_D: number;
  fwd_inc_rate_D: number;
  rto_base_rate_D: number;
  rto_inc_rate_D: number;

  fwd_base_rate_E: number;
  fwd_inc_rate_E: number;
  rto_base_rate_E: number;
  rto_inc_rate_E: number;

  fwd_base_rate_F: number;
  fwd_inc_rate_F: number;
  rto_base_rate_F: number;
  rto_inc_rate_F: number;
}
