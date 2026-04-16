import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Calculate Chargeable Weight as the higher of Physical Weight or Volumetric Weight.
 * Volumetric Weight = (L * W * H) / Volumetric Factor
 */
export function calculateChargeableWeight(physicalWeightKg: number, lengthCm: number, widthCm: number, heightCm: number, volumetricFactor: number = 5000): number {
  const volumetricWeightKg = (lengthCm * widthCm * heightCm) / volumetricFactor;
  return Math.max(physicalWeightKg, volumetricWeightKg);
}

/**
 * Calculate the cost for a courier based on weight and zone.
 */
export function calculateCourierCost(
  weightKg: number,
  zone: 'A' | 'B' | 'C' | 'D' | 'E' | 'F',
  metadata: any, // CourierMetadata
  isRto: boolean = false
): number {
  const weightGrams = weightKg * 1000;
  const baseSlabG = metadata.first_billing_slab_g;
  const incSlabG = metadata.inc_billing_slab_g;

  const baseRate = isRto ? metadata[`rto_base_rate_${zone}`] : metadata[`fwd_base_rate_${zone}`];
  const incRate = isRto ? metadata[`rto_inc_rate_${zone}`] : metadata[`fwd_inc_rate_${zone}`];

  if (baseRate === undefined || baseRate === null) return Infinity;

  if (weightGrams <= baseSlabG) {
    return baseRate;
  }

  const extraWeightG = weightGrams - baseSlabG;
  const increments = Math.ceil(extraWeightG / incSlabG);
  return baseRate + (increments * (incRate || 0));
}
