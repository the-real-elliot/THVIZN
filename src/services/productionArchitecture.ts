/**
 * Production Payment (Razorpay) & Shipping (Shiprocket) Integration Blueprints.
 *
 * IMPORTANT SECURITY BOUNDARIES:
 * - Secret keys (RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, SHIPROCKET_PASSWORD/TOKEN)
 *   MUST ONLY reside in server-side environment variables and NEVER in Vite client code.
 * - Orders must NEVER be marked Paid solely from a frontend checkout callback.
 *   Server-side HMAC-SHA256 verification and idempotent webhook processing are mandatory.
 */

export interface RazorpayProductionFlowContract {
  step1_createOrder: 'POST /api/payments/razorpay/create-order (server computes INR paise total from DB)';
  step2_checkoutModal: 'Client opens Razorpay Checkout with public key_id + server order_id';
  step3_verifySignature: 'POST /api/payments/razorpay/verify (server checks HMAC SHA-256 of order_id|payment_id)';
  step4_webhookIdempotency: 'POST /api/webhooks/razorpay (verifies X-Razorpay-Signature, deduplicates event.id)';
  step5_refunds: 'POST /api/admin/payments/:id/refund (server calls Razorpay Refunds API, prevents duplicate refunds)';
}

export interface ShiprocketProductionFlowContract {
  step1_auth: 'Server exchanges SHIPROCKET_API_EMAIL + SHIPROCKET_API_PASSWORD for bearer token (cached in memory/Redis)';
  step2_createOrder: 'POST /api/admin/shipments/create -> https://apiv2.shiprocket.in/v1/external/orders/create/adhoc';
  step3_assignAwb: 'POST https://apiv2.shiprocket.in/v1/external/courier/assign/awb';
  step4_schedulePickup: 'POST https://apiv2.shiprocket.in/v1/external/courier/generate/pickup';
  step5_webhookSync: 'POST /api/webhooks/shiprocket (verifies x-api-key header, appends shipment_events)';
}

export const ORDER_TRANSITIONS: Record<string, string[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Processing', 'Cancelled'],
  Processing: ['Packed', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered', 'Returned'],
  Delivered: ['Returned'],
  Returned: ['Refunded'],
  Cancelled: ['Refunded'],
  Refunded: [],
};

export function isValidOrderTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return false;
  return (ORDER_TRANSITIONS[fromStatus] ?? []).includes(toStatus);
}

export const DEMO_COURIERS = [
  'Delhivery Surface (Demo)',
  'BlueDart Express Air (Demo)',
  'Xpressbees Next-Day (Demo)',
  'DTDC Priority (Demo)',
];

export function generateDemoAwb(): string {
  const digits = Math.floor(1000000000 + Math.random() * 9000000000);
  return `SR-DEMO-${digits}`;
}

export function generateDemoRazorpayTxId(): string {
  const rand = Math.random().toString(36).slice(2, 12).toUpperCase();
  return `pay_demo_${rand}`;
}
