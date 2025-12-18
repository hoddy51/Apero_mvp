import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { nanoid } from "nanoid";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { createCheckoutSession, processRefund } from "./stripe";
import { exchangeLineAuthCode, getLineUserProfile, createOrUpdateUserFromLine } from "./lineAuth";
import { sdk } from "./_core/sdk";
import { notifyReservationComplete } from "./lineOfficialAuth";

// Helper to check if user is host or admin
const hostOrAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'host' && ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Host or Admin access required' });
  }
  return next({ ctx });
});

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    upgradeToHost: protectedProcedure.mutation(async ({ ctx }) => {
      await db.updateUserRole(ctx.user.id, "host");
      return { success: true };
    }),
    lineCallback: publicProcedure
      .input(z.object({
        code: z.string(),
        redirectUri: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const tokens = await exchangeLineAuthCode(input.code, input.redirectUri);
          const lineProfile = await getLineUserProfile(tokens.accessToken);
          const user = await createOrUpdateUserFromLine(lineProfile);
          return { success: true, user };
        } catch (error) {
          console.error('[LINE Auth] Callback error:', error);
          throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'LINE authentication failed' });
        }
      }),
    // liffLogin endpoint removed - now using Authorization header for LIFF authentication
  }),

  // ==================== EVENT ROUTES ====================
  events: router({
    // Get public events list
    list: publicProcedure.query(async () => {
      return db.getPublicEvents();
    }),

    // Get single event by ID
    get: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const event = await db.getEventById(input.id);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        // Get current ticket count
        const ticketCount = await db.getActiveTicketCount(input.id);
        return { ...event, currentTickets: ticketCount };
      }),

    // Get events by host (for host dashboard)
    myEvents: protectedProcedure.query(async ({ ctx }) => {
      return db.getEventsByHost(ctx.user.id);
    }),

    // Create new event
    create: hostOrAdminProcedure
      .input(z.object({
        title: z.string().min(1).max(200),
        description: z.string().optional(),
        category: z.string().optional(),
        startsAt: z.number(),
        endsAt: z.number(),
        locationName: z.string().optional(),
        locationUrl: z.string().optional(),
        capacity: z.number().min(1),
        pricePrepaid: z.number().min(0),
        priceOnsite: z.number().min(0),
        onsitePaymentMethods: z.string().optional(),
        cancelPolicyText: z.string().optional(),
        rulesText: z.string().optional(),
        visibility: z.enum(["public", "unlisted"]).default("public"),
        status: z.enum(["draft", "published"]).default("draft"),
        imageUrl: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const eventId = await db.createEvent({
          ...input,
          hostUserId: ctx.user.id,
        });
        return { id: eventId };
      }),

    // Update event
    update: hostOrAdminProcedure
      .input(z.object({
        id: z.number(),
        title: z.string().min(1).max(200).optional(),
        description: z.string().optional(),
        category: z.string().optional(),
        startsAt: z.number().optional(),
        endsAt: z.number().optional(),
        locationName: z.string().optional(),
        locationUrl: z.string().optional(),
        capacity: z.number().min(1).optional(),
        pricePrepaid: z.number().min(0).optional(),
        priceOnsite: z.number().min(0).optional(),
        onsitePaymentMethods: z.string().optional(),
        cancelPolicyText: z.string().optional(),
        rulesText: z.string().optional(),
        visibility: z.enum(["public", "unlisted"]).optional(),
        status: z.enum(["draft", "published", "canceled"]).optional(),
        imageUrl: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const event = await db.getEventById(input.id);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        if (event.hostUserId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        const { id, ...data } = input;
        await db.updateEvent(id, data);
        return { success: true };
      }),

    // Delete event
    delete: hostOrAdminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const event = await db.getEventById(input.id);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        if (event.hostUserId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        await db.deleteEvent(input.id);
        return { success: true };
      }),

    // Get participants for an event (host only)
    participants: hostOrAdminProcedure
      .input(z.object({ eventId: z.number() }))
      .query(async ({ ctx, input }) => {
        const event = await db.getEventById(input.eventId);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        if (event.hostUserId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        const tickets = await db.getTicketsByEvent(input.eventId);
        // Enrich with user info and LINE status
        const enrichedTickets = await Promise.all(tickets.map(async (ticket) => {
          const user = ticket.userId ? await db.getUserById(ticket.userId) : null;
          const lineAccount = ticket.userId ? await db.getLineAccountByUserId(ticket.userId) : null;
          const onsitePayment = ticket.paymentMode === 'onsite' 
            ? await db.getOnsitePaymentByTicketId(ticket.id)
            : null;
          return {
            ...ticket,
            userName: user?.displayName || user?.name || 'Unknown',
            userEmail: user?.email,
            lineLinked: !!lineAccount,
            onsitePayment,
          };
        }));
        return enrichedTickets;
      }),
  }),

  // ==================== TICKET ROUTES ====================
  tickets: router({
    // Create reservation (both prepaid and onsite) - supports guest booking
    reserve: publicProcedure
      .input(z.object({
        eventId: z.number(),
        paymentMode: z.enum(["prepaid", "onsite"]),
        guestName: z.string().min(1),
        guestContact: z.string().min(1),
        termsVersion: z.string(),
        privacyVersion: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const event = await db.getEventById(input.eventId);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        if (event.status !== 'published') {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Event is not available for booking' });
        }
        
        // Check capacity
        const currentCount = await db.getActiveTicketCount(input.eventId);
        if (currentCount >= event.capacity) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Event is fully booked' });
        }

        // Record consent only for logged-in users
        if (ctx.user) {
          await db.createConsent({
            userId: ctx.user.id,
            termsVersion: input.termsVersion,
            privacyVersion: input.privacyVersion,
          });
        }

        // Generate unique QR code
        const qrCode = nanoid(16);

        // Create ticket (userId is null for guest bookings)
        const ticketId = await db.createTicket({
          eventId: input.eventId,
          userId: ctx.user?.id || null,
          qrCode,
          paymentMode: input.paymentMode,
          status: input.paymentMode === 'onsite' ? 'reserved' : 'reserved',
          guestName: input.guestName,
          guestContact: input.guestContact,
        });

        // For prepaid, create pending order
        if (input.paymentMode === 'prepaid') {
          await db.createOrder({
            ticketId,
            amount: event.pricePrepaid,
            status: 'pending',
          });
        }

        // Send LINE notification if user has linked LINE account
        if (ctx.user) {
          const lineUserId = await db.getLineUserIdByUserId(ctx.user.id);
          if (lineUserId) {
            try {
              await notifyReservationComplete(
                lineUserId,
                event.title,
                ticketId,
                new Date(event.startsAt),
                event.locationName || undefined,
                input.paymentMode,
                input.paymentMode === 'prepaid' ? event.pricePrepaid : event.priceOnsite
              );
            } catch (error) {
              console.error('[Reservation] Failed to send LINE notification:', error);
            }
          }
        }

        return { 
          ticketId, 
          qrCode,
          paymentMode: input.paymentMode,
          amount: input.paymentMode === 'prepaid' ? event.pricePrepaid : event.priceOnsite,
        };
      }),

    // Get my tickets
    myTickets: protectedProcedure.query(async ({ ctx }) => {
      const tickets = await db.getTicketsByUser(ctx.user.id);
      // Enrich with event info
      const enrichedTickets = await Promise.all(tickets.map(async (ticket) => {
        const event = await db.getEventById(ticket.eventId);
        return { ...ticket, event };
      }));
      return enrichedTickets;
    }),

    // Get ticket by ID
    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        const ticket = await db.getTicketById(input.id);
        if (!ticket) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Ticket not found' });
        }
        if (ticket.userId !== ctx.user.id && ctx.user.role !== 'admin' && ctx.user.role !== 'host') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        const event = await db.getEventById(ticket.eventId);
        return { ...ticket, event };
      }),

    // Get ticket by QR code (for check-in)
    getByQr: hostOrAdminProcedure
      .input(z.object({ qrCode: z.string() }))
      .query(async ({ input }) => {
        const ticket = await db.getTicketByQrCode(input.qrCode);
        if (!ticket) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Ticket not found' });
        }
        const event = await db.getEventById(ticket.eventId);
        const user = ticket.userId ? await db.getUserById(ticket.userId) : null;
        const onsitePayment = ticket.paymentMode === 'onsite' 
          ? await db.getOnsitePaymentByTicketId(ticket.id)
          : null;
        return { 
          ...ticket, 
          event,
          userName: user?.displayName || user?.name,
          onsitePayment,
        };
      }),

    // Check-in ticket
    checkIn: hostOrAdminProcedure
      .input(z.object({ 
        ticketId: z.number(),
        // For onsite payment
        onsitePayment: z.object({
          method: z.string(),
          amount: z.number(),
        }).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const ticket = await db.getTicketById(input.ticketId);
        if (!ticket) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Ticket not found' });
        }

        // Verify host owns this event
        const event = await db.getEventById(ticket.eventId);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        if (event.hostUserId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }

        // For onsite payment, record the payment first
        if (ticket.paymentMode === 'onsite' && input.onsitePayment) {
          await db.createOnsitePayment({
            ticketId: ticket.id,
            method: input.onsitePayment.method,
            amount: input.onsitePayment.amount,
            paidAt: Date.now(),
            recordedBy: ctx.user.id,
          });
        }

        // Update ticket status
        await db.updateTicket(input.ticketId, {
          status: 'attended',
          checkedInAt: Date.now(),
        });

        return { success: true };
      }),

    // Cancel ticket
    cancel: protectedProcedure
      .input(z.object({ ticketId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const ticket = await db.getTicketById(input.ticketId);
        if (!ticket) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Ticket not found' });
        }
        if (ticket.userId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }

        await db.updateTicket(input.ticketId, {
          status: 'canceled',
          canceledAt: Date.now(),
        });

        return { success: true };
      }),
  }),

  // ==================== LINE ROUTES ====================
  line: router({
    // Link LINE account
    link: protectedProcedure
      .input(z.object({ lineUserId: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.linkLineAccount({
          userId: ctx.user.id,
          lineUserId: input.lineUserId,
          isOptIn: 1,
        });
        return { success: true };
      }),

    // Get LINE status
    status: protectedProcedure.query(async ({ ctx }) => {
      const lineAccount = await db.getLineAccountByUserId(ctx.user.id);
      return { linked: !!lineAccount, isOptIn: lineAccount?.isOptIn === 1 };
    }),

    // Complete LINE authentication (link LINE User ID to logged-in user)
    completeAuth: protectedProcedure
      .input(z.object({ lineUserId: z.string() }))
      .mutation(async ({ ctx, input }) => {
        // Check if LINE User ID is already linked to another user
        const existingUserId = await db.getUserIdByLineUserId(input.lineUserId);
        if (existingUserId && existingUserId !== ctx.user.id) {
          throw new TRPCError({ 
            code: 'CONFLICT', 
            message: 'This LINE account is already linked to another user' 
          });
        }

        // Link LINE User ID to current user
        await db.linkLineAccount({
          userId: ctx.user.id,
          lineUserId: input.lineUserId,
          isOptIn: 1,
        });

        return { success: true };
      }),
  }),

  // ==================== ADMIN ROUTES ====================
  admin: router({
    // Search users
    searchUsers: adminProcedure
      .input(z.object({ query: z.string() }))
      .query(async ({ input }) => {
        return db.searchUsers(input.query);
      }),

    // Search events
    searchEvents: adminProcedure
      .input(z.object({ query: z.string() }))
      .query(async ({ input }) => {
        return db.searchEvents(input.query);
      }),

    // Get all orders (for refund management)
    orders: adminProcedure.query(async () => {
      return db.getAllOrders();
    }),

    // Process refund
    refund: adminProcedure
      .input(z.object({ orderId: z.number() }))
      .mutation(async ({ input }) => {
        const order = await db.getOrderById(input.orderId);
        if (!order) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
        }
        
        // Process Stripe refund if payment intent exists
        if (order.providerPaymentIntentId) {
          try {
            await processRefund(order.providerPaymentIntentId);
          } catch (error: any) {
            console.error('[Admin] Stripe refund failed:', error.message);
            throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Refund failed' });
          }
        }
        
        await db.updateOrder(input.orderId, {
          status: 'refunded',
          refundedAt: Date.now(),
        });
        
        // Update ticket status
        await db.updateTicket(order.ticketId, {
          status: 'refunded',
        });
        
        return { success: true };
      }),
  }),

  // ==================== USERS ROUTES ====================
  users: router({
    // Update user profile
    updateProfile: protectedProcedure
      .input(z.object({
        displayName: z.string().min(1),
        email: z.string().email().nullable().optional(),
        phone: z.string().nullable().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.updateUserProfile(ctx.user.id, {
          displayName: input.displayName,
          email: input.email ?? null,
          phone: input.phone ?? null,
        });
        return { success: true };
      }),

    // Get user profile
    getProfile: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserById(ctx.user.id);
    }),
  }),

  // ==================== PAYMENT ROUTES ====================
  payment: router({
    // Create checkout session for prepaid ticket
    createCheckout: protectedProcedure
      .input(z.object({ ticketId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const ticket = await db.getTicketById(input.ticketId);
        if (!ticket) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Ticket not found' });
        }
        if (ticket.userId !== ctx.user.id) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        if (ticket.paymentMode !== 'prepaid') {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'This ticket does not require prepaid checkout' });
        }
        if (ticket.status === 'paid') {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Ticket already paid' });
        }

        const event = await db.getEventById(ticket.eventId);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }

        const origin = ctx.req.headers.origin || 'http://localhost:3000';
        
        const { url, sessionId } = await createCheckoutSession({
          eventId: event.id,
          eventTitle: event.title,
          ticketId: ticket.id,
          amount: event.pricePrepaid,
          userId: ctx.user.id,
          userEmail: ctx.user.email || '',
          userName: ctx.user.name || ctx.user.displayName || undefined,
          successUrl: `${origin}/reservation/complete/${ticket.id}?payment=success`,
          cancelUrl: `${origin}/events/${event.id}?payment=canceled`,
        });

        // Update order with session ID
        const order = await db.getOrderByTicketId(ticket.id);
        if (order) {
          await db.updateOrder(order.id, {
            providerSessionId: sessionId,
          });
        }

        return { checkoutUrl: url };
      }),
  }),

  // ==================== PARTICIPANT LIST ROUTES ====================
  participants: router({
    // Get participants for an event (public list with display names only)
    list: publicProcedure
      .input(z.object({ eventId: z.number() }))
      .query(async ({ input }) => {
        const setting = await db.getParticipantListSetting(input.eventId);
        if (!setting || !setting.isPublic) {
          return []; // Return empty if not public
        }
        
        const tickets = await db.getTicketsByEvent(input.eventId);
        return tickets
          .filter(t => t.status === 'paid' || t.status === 'attended')
          .map(t => ({
            displayName: t.guestName || 'Anonymous',
            // Don't expose contact info in public list
          }));
      }),

    // Get full participant list (host only - includes contact info)
    fullList: hostOrAdminProcedure
      .input(z.object({ eventId: z.number() }))
      .query(async ({ ctx, input }) => {
        const event = await db.getEventById(input.eventId);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        if (event.hostUserId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        
        const tickets = await db.getTicketsByEvent(input.eventId);
        return tickets
          .filter(t => t.status === 'paid' || t.status === 'attended')
          .map(t => ({
            displayName: t.guestName || 'Anonymous',
            contact: t.guestContact,
            status: t.status,
          }));
      }),

    // Update participant list visibility
    setVisibility: hostOrAdminProcedure
      .input(z.object({ eventId: z.number(), isPublic: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        const event = await db.getEventById(input.eventId);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        if (event.hostUserId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        
        await db.updateParticipantListVisibility(input.eventId, input.isPublic);
        return { success: true };
      }),
  }),

  // ==================== ANNOUNCEMENTS ROUTES ====================
  announcements: router({
    // Get announcements for an event
    list: publicProcedure
      .input(z.object({ eventId: z.number() }))
      .query(async ({ input }) => {
        const announcements = await db.getAnnouncementsByEvent(input.eventId);
        const enriched = await Promise.all(announcements.map(async (ann) => {
          const reactions = await db.getReactionsByAnnouncement(ann.id);
          const reactionSummary = reactions.reduce((acc, r) => {
            acc[r.emoji] = (acc[r.emoji] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          return {
            ...ann,
            reactionSummary,
          };
        }));
        return enriched;
      }),

    // Create announcement (host only)
    create: hostOrAdminProcedure
      .input(z.object({
        eventId: z.number(),
        title: z.string().min(1),
        content: z.string().min(1),
      }))
      .mutation(async ({ ctx, input }) => {
        const event = await db.getEventById(input.eventId);
        if (!event) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
        }
        if (event.hostUserId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        
        const id = await db.createAnnouncement({
          eventId: input.eventId,
          title: input.title,
          content: input.content,
          createdBy: ctx.user.id,
        });
        return { id, success: true };
      }),

    // Add reaction to announcement
    addReaction: publicProcedure
      .input(z.object({
        announcementId: z.number(),
        emoji: z.enum(['👍', '🙏', '🙌', '🎉']),
        guestContact: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const announcement = await db.getAnnouncementById(input.announcementId);
        if (!announcement) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Announcement not found' });
        }
        
        await db.addAnnouncementReaction({
          announcementId: input.announcementId,
          userId: ctx.user?.id || null,
          guestContact: input.guestContact || null,
          emoji: input.emoji,
        });
        return { success: true };
      }),

    // Remove reaction from announcement
    removeReaction: publicProcedure
      .input(z.object({
        announcementId: z.number(),
        emoji: z.enum(['👍', '🙏', '🙌', '🎉']),
      }))
      .mutation(async ({ ctx, input }) => {
        await db.removeAnnouncementReaction(
          input.announcementId,
          ctx.user?.id || null,
          input.emoji
        );
        return { success: true };
      }),

    // Delete announcement (host only)
    delete: hostOrAdminProcedure
      .input(z.object({ announcementId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const announcement = await db.getAnnouncementById(input.announcementId);
        if (!announcement) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Announcement not found' });
        }
        
        const event = await db.getEventById(announcement.eventId);
        if (event && event.hostUserId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
        }
        
        await db.deleteAnnouncement(input.announcementId);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
