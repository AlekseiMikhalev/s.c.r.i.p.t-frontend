import { useNavigate } from 'react-router';
import { useOpenBillingPortal, useStartCheckout } from '../api/queries';
import type { PortalFlow } from '../api/schemas';

/**
 * Checkout and portal actions. Leaving for Stripe is done by the mutations; an in-app answer
 * (no payment needed, or the mock backend) is followed with client-side navigation.
 */
export function useBillingActions() {
  const navigate = useNavigate();
  const checkout = useStartCheckout();
  const portal = useOpenBillingPortal();
  const follow = (path: string | null) => {
    if (path) void navigate(path);
  };

  return {
    pending: checkout.isPending || portal.isPending,
    failed: checkout.isError || portal.isError,
    choosePlan: (planId: string) => {
      checkout.mutate({ planId }, { onSuccess: follow });
    },
    openPortal: (flow: PortalFlow) => {
      portal.mutate({ flow }, { onSuccess: follow });
    },
  };
}
