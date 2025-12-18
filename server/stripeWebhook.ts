import express, { Express, Request, Response } from 'express';
import { stripe, verifyWebhookSignature } from './stripe';
import { ENV } from './_core/env';
import * as db from './db';

export function registerStripeWebhook(app: Express) {
  // Skip webhook registration if Stripe is not configured
  if (!stripe || !ENV.stripeWebhookSecret) {
    console.log('[Stripe Webhook] Stripe not configured, skipping webhook endpoint');
    return;
  }

  // Stripe webhook endpoint - needs raw body for signature verification
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json' }),
    async (req: Request, res: Response) => {
      const signature = req.headers['stripe-signature'] as string;

      if (!signature) {
        console.error('[Stripe Webhook] Missing signature');
        return res.status(400).json({ error: 'Missing signature' });
      }

      let event;

      try {
        event = verifyWebhookSignature(
          req.body,
          signature,
          ENV.stripeWebhookSecret
        );
      } catch (err: any) {
        console.error('[Stripe Webhook] Signature verification failed:', err.message);
        return res.status(400).json({ error: 'Invalid signature' });
      }

      console.log(`[Stripe Webhook] Received event: ${event.type} (${event.id})`);

      // Handle test events
      if (event.id.startsWith('evt_test_')) {
        console.log('[Stripe Webhook] Test event detected, returning verification response');
        return res.json({ verified: true });
      }

      try {
        switch (event.type) {
          case 'checkout.session.completed': {
            const session = event.data.object as any;
            
            // Extract metadata
            const ticketId = parseInt(session.metadata?.ticket_id || '0');
            const userId = parseInt(session.metadata?.user_id || '0');
            const paymentIntentId = session.payment_intent;

            console.log(`[Stripe Webhook] Checkout completed - Ticket: ${ticketId}, User: ${userId}`);

            if (ticketId > 0) {
              // Update order with payment intent
              const order = await db.getOrderByTicketId(ticketId);
              if (order) {
                await db.updateOrder(order.id, {
                  status: 'paid',
                  providerPaymentIntentId: paymentIntentId,
                  paidAt: Date.now(),
                });
              }

              // Update ticket status
              await db.updateTicket(ticketId, {
                status: 'paid',
              });

              console.log(`[Stripe Webhook] Order and ticket updated successfully`);
            }
            break;
          }

          case 'payment_intent.succeeded': {
            const paymentIntent = event.data.object as any;
            console.log(`[Stripe Webhook] Payment succeeded: ${paymentIntent.id}`);
            break;
          }

          case 'payment_intent.payment_failed': {
            const paymentIntent = event.data.object as any;
            console.log(`[Stripe Webhook] Payment failed: ${paymentIntent.id}`);
            break;
          }

          default:
            console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
        }

        res.json({ received: true });
      } catch (error: any) {
        console.error('[Stripe Webhook] Error processing event:', error.message);
        res.status(500).json({ error: 'Webhook handler failed' });
      }
    }
  );
}
