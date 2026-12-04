import { OrderFulfillmentStage } from '../types/shop';

export type EditableOrderStage =
  | 'paid'
  | 'packing'
  | 'shipping'
  | 'delivered'
  | 'cancelled';

export interface AdminOrderStageOptions {
  refundToStoreCredit?: boolean;
  cancelReason?: string;
  isAdminActor?: boolean;
}

const FORWARD_STAGE_RANK: Record<
  'paid' | 'packing' | 'shipping' | 'delivered',
  number
> = {
  paid: 1,
  packing: 2,
  shipping: 3,
  delivered: 4,
};

export function normalizeEditableStage(
  stage: OrderFulfillmentStage
): EditableOrderStage {
  return stage === 'pending_payment' ? 'paid' : stage;
}

/**
 * Enforces strict forward-only order stage progression:
 * - Normal flow (Admin & Shop Owner): paid -> packing -> shipping -> delivered (NEVER backward)
 * - Retroactive cancellation (to 'cancelled'): ADMIN ONLY (Shop Owner CANNOT cancel retroactively)
 * - Restore from 'cancelled' back to 'delivered': ADMIN ONLY (triggers Store Credit clawback if refunded)
 */
export function isOrderStageOptionSelectable(
  currentStage: EditableOrderStage,
  candidateStage: EditableOrderStage,
  isShopOwnerView: boolean
): boolean {
  if (candidateStage === currentStage) return true;

  // Switching to 'cancelled' is strictly an Admin-only privilege
  if (candidateStage === 'cancelled') {
    return !isShopOwnerView;
  }

  // Switching OUT of 'cancelled': ONLY Admin can switch back to 'delivered'
  if (currentStage === 'cancelled') {
    return !isShopOwnerView && candidateStage === 'delivered';
  }

  // Normal forward-only progression (paid -> packing -> shipping -> delivered)
  const currentRank = FORWARD_STAGE_RANK[currentStage];
  const nextRank = FORWARD_STAGE_RANK[candidateStage];
  return nextRank > currentRank;
}

export function isOrderStageTransitionValid(
  currentStage: EditableOrderStage,
  targetStage: EditableOrderStage,
  isShopOwnerView: boolean
): boolean {
  if (targetStage === currentStage) return false;
  return isOrderStageOptionSelectable(currentStage, targetStage, isShopOwnerView);
}
