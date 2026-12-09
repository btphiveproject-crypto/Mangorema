/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RentalConditionInspection, RentalDepositStatus } from '../types';

export function buildRentalInspectionId(orderId: string, itemRefId: string): string {
  const cleanOrder = String(orderId || 'ord').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  const cleanItem = String(itemRefId || 'item').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return `${cleanOrder}_${cleanItem}`;
}

export function resolveRentalDepositSummary(params: {
  depositAmount: number;
  depositStatus: RentalDepositStatus;
  retainedAmount?: number;
}): { refundedAmount: number; retainedAmount: number } {
  const deposit = Math.max(0, Math.round(Number(params.depositAmount || 0)));
  if (params.depositStatus === 'RELEASED') {
    return { refundedAmount: deposit, retainedAmount: 0 };
  }
  if (params.depositStatus === 'PARTIAL_RETAINED') {
    const retained = Math.min(deposit, Math.max(0, Math.round(Number(params.retainedAmount || 0))));
    return { refundedAmount: deposit - retained, retainedAmount: retained };
  }
  return { refundedAmount: 0, retainedAmount: 0 };
}

export function mergeRentalInspections(
  renterList: RentalConditionInspection[],
  ownerList: RentalConditionInspection[]
): RentalConditionInspection[] {
  const map = new Map<string, RentalConditionInspection>();
  for (const item of [...renterList, ...ownerList]) {
    const prev = map.get(item.id);
    if (!prev || (item.updatedAtMs || 0) >= (prev.updatedAtMs || 0)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
}
