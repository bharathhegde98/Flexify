import { Router } from "express";
import Stripe from "stripe";
import { verifyJwt, requireRole } from "../middleware/auth";
import { BookingModel } from "../models/Booking";
import { UserModel } from "../models/User";
import { ProviderModel } from "../models/Provider";
import { sendEmail, sendRealTimeNotification } from "../services/notifications";

const router = Router();
const stripeSecret = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecret ? new Stripe(stripeSecret) : undefined;

// Create payment intent for booking
router.post("/create-intent", verifyJwt, requireRole("user"), async (req, res) => {
	if (!stripe) return res.status(501).json({ error: "Stripe not configured" });
	
	try {
		const { amount, currency, providerId, bookingId } = req.body || {};
		if (!amount || !currency) return res.status(400).json({ error: "Missing amount/currency" });

		let booking = null as any;
		if (bookingId) {
			booking = await BookingModel.findById(bookingId);
			if (!booking) return res.status(404).json({ error: "Booking not found" });
			if (String(booking.userId) !== req.user!.userId) return res.status(403).json({ error: "Forbidden" });
		} else if (providerId) {
			// Create a new booking if none exists
			booking = await BookingModel.create({ 
				userId: req.user!.userId, 
				providerId, 
				amount, 
				currency, 
				status: "payment_pending",
				serviceType: "Service",
				description: "Service booking",
				preferredDate: new Date(),
				preferredTime: "09:00",
				address: "To be specified",
				contactPhone: "To be specified"
			});
		}

		// Create Stripe payment intent
		const intent = await stripe.paymentIntents.create({ 
			amount, 
			currency, 
			metadata: { 
				bookingId: String(booking?._id || ""),
				userId: req.user!.userId,
				providerId: providerId || booking?.providerId
			},
			automatic_payment_methods: {
				enabled: true,
			},
		});

		if (booking) {
			booking.paymentIntentId = intent.id;
			booking.clientSecret = intent.client_secret || undefined;
			booking.status = "payment_intent_created";
			await booking.save();
		}

		return res.json({ 
			clientSecret: intent.client_secret, 
			bookingId: booking?._id,
			paymentIntentId: intent.id
		});
	} catch (error) {
		console.error('Payment intent creation error:', error);
		return res.status(500).json({ error: "Failed to create payment intent" });
	}
});

// Confirm payment and update booking status
router.post("/confirm", verifyJwt, requireRole("user"), async (req, res) => {
	try {
		const { bookingId, paymentIntentId } = req.body || {};
		if (!bookingId) return res.status(400).json({ error: "Missing bookingId" });
		
		const booking = await BookingModel.findById(bookingId);
		if (!booking) return res.status(404).json({ error: "Booking not found" });
		if (String(booking.userId) !== req.user!.userId) return res.status(403).json({ error: "Forbidden" });

		// Verify payment with Stripe
		if (paymentIntentId && stripe) {
			try {
				const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
				if (paymentIntent.status !== 'succeeded') {
					return res.status(400).json({ error: "Payment not completed" });
				}
			} catch (stripeError) {
				console.error('Stripe verification error:', stripeError);
				return res.status(400).json({ error: "Payment verification failed" });
			}
		}

		// Update booking status
		booking.status = "confirmed";
		await booking.save();

		// Send notifications
		try {
			const user = await UserModel.findById(booking.userId);
			const provider = await ProviderModel.findById(booking.providerId);
			const providerUser = provider ? await UserModel.findById(provider.userId) : null;
			
			// Email notifications
			if (user?.email) {
				await sendEmail(
					user.email, 
					"Payment Confirmed", 
					`Your payment of ${(booking.amount / 100).toFixed(2)} ${booking.currency.toUpperCase()} has been confirmed. Your booking is now active.`
				);
			}
			if (providerUser?.email) {
				await sendEmail(
					providerUser.email, 
					"Payment Received", 
					`Payment received for booking #${booking._id.slice(-6)}. Amount: ${(booking.amount / 100).toFixed(2)} ${booking.currency.toUpperCase()}.`
				);
			}

			// Real-time notifications
			await sendRealTimeNotification(booking.userId.toString(), 'payment-confirmed', {
				type: 'payment-confirmed',
				message: 'Payment confirmed successfully',
				booking: { id: booking._id, amount: booking.amount, currency: booking.currency }
			});

			if (providerUser) {
				await sendRealTimeNotification(providerUser._id.toString(), 'payment-received', {
					type: 'payment-received',
					message: 'Payment received for your service',
					booking: { id: booking._id, amount: booking.amount, currency: booking.currency }
				});
			}
		} catch (notificationError) {
			console.error('Notification error:', notificationError);
			// Don't fail the payment confirmation for notification errors
		}

		return res.json(booking);
	} catch (error) {
		console.error('Payment confirmation error:', error);
		return res.status(500).json({ error: "Failed to confirm payment" });
	}
});

// Get payment status
router.get("/status/:bookingId", verifyJwt, requireRole("user"), async (req, res) => {
	try {
		const { bookingId } = req.params;
		const booking = await BookingModel.findById(bookingId);
		
		if (!booking) return res.status(404).json({ error: "Booking not found" });
		if (String(booking.userId) !== req.user!.userId) return res.status(403).json({ error: "Forbidden" });

		let paymentStatus = 'unknown';
		if (stripe && booking.paymentIntentId) {
			try {
				const paymentIntent = await stripe.paymentIntents.retrieve(booking.paymentIntentId);
				paymentStatus = paymentIntent.status;
			} catch (error) {
				console.error('Error fetching payment status:', error);
			}
		}

		return res.json({
			bookingId: booking._id,
			status: booking.status,
			paymentStatus,
			amount: booking.amount,
			currency: booking.currency
		});
	} catch (error) {
		console.error('Payment status error:', error);
		return res.status(500).json({ error: "Failed to get payment status" });
	}
});

// Refund payment (admin only)
router.post("/refund", verifyJwt, requireRole("admin"), async (req, res) => {
	if (!stripe) return res.status(501).json({ error: "Stripe not configured" });
	
	try {
		const { bookingId, reason } = req.body || {};
		if (!bookingId) return res.status(400).json({ error: "Missing bookingId" });

		const booking = await BookingModel.findById(bookingId);
		if (!booking) return res.status(404).json({ error: "Booking not found" });
		if (!booking.paymentIntentId) return res.status(400).json({ error: "No payment to refund" });

		// Create refund in Stripe
		const refund = await stripe.refunds.create({
			payment_intent: booking.paymentIntentId,
			reason: reason || 'requested_by_customer'
		});

		// Update booking status
		booking.status = "refunded";
		await booking.save();

		// Send notifications
		try {
			const user = await UserModel.findById(booking.userId);
			if (user?.email) {
				await sendEmail(
					user.email,
					"Payment Refunded",
					`Your payment of ${(booking.amount / 100).toFixed(2)} ${booking.currency.toUpperCase()} has been refunded. Reason: ${reason || 'Requested by customer'}.`
				);
			}
		} catch (notificationError) {
			console.error('Refund notification error:', notificationError);
		}

		return res.json({ 
			message: "Refund processed successfully",
			refundId: refund.id,
			booking: booking
		});
	} catch (error) {
		console.error('Refund error:', error);
		return res.status(500).json({ error: "Failed to process refund" });
	}
});

export default router;


