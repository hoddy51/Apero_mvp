import Stripe from 'stripe';
import { ENV } from './_core/env';

// Initialize Stripe with secret key (only if key is provided)
export const stripe = ENV.stripeSecretKey
  ? new Stripe(ENV.stripeSecretKey, {
      // @ts-ignore - Using latest API version
    })
  : null;

// Create checkout session for event ticket
export async function createCheckoutSession(params: {
  eventId: number;
  eventTitle: string;
  ticketId: number;
  amount: number;
  userId: number;
  userEmail: string;
  userName?: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ url: string; sessionId: string }> {
  if (!stripe) {
    throw new Error('Stripe is not configured');
  }
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'jpy',
          product_data: {
            name: params.eventTitle,
            description: `イベントチケット - ${params.eventTitle}`,
          },
          unit_amount: params.amount,
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    customer_email: params.userEmail,
    client_reference_id: params.userId.toString(),
    metadata: {
      user_id: params.userId.toString(),
      ticket_id: params.ticketId.toString(),
      event_id: params.eventId.toString(),
      customer_email: params.userEmail,
      customer_name: params.userName || '',
    },
    allow_promotion_codes: true,
  });

  return {
    url: session.url || '',
    sessionId: session.id,
  };
}

// Process refund
export async function processRefund(paymentIntentId: string): Promise<{ refundId: string }> {
  if (!stripe) {
    throw new Error('Stripe is not configured');
  }
  const refund = await stripe.refunds.create({
    payment_intent: paymentIntentId,
  });

  return {
    refundId: refund.id,
  };
}

// Verify webhook signature
export function verifyWebhookSignature(
  payload: Buffer,
  signature: string,
  webhookSecret: string
): Stripe.Event {
  if (!stripe) {
    throw new Error('Stripe is not configured');
  }
  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}
