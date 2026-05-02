import express from 'express';
import EventOrder from '../models/EventOrder.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const FACULTY_EVENT_DISCOUNT_PERCENTAGE = 15;
const DEFAULT_OLD_DELETE_DAYS = 180;
const MIN_OLD_DELETE_DAYS = 30;

const getCleanupDays = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_OLD_DELETE_DAYS;
  return Math.max(MIN_OLD_DELETE_DAYS, Math.floor(parsed));
};

const getCleanupCutoffDate = (days) => {
  const now = Date.now();
  return new Date(now - days * 24 * 60 * 60 * 1000);
};

router.post('/', authenticate, async (req, res) => {
  try {
    const {
      eventName,
      eventDate,
      venue,
      totalQuantity,
      totalAmount,
      items = [],
      notes = '',
      university,
    } = req.body;

    if (!eventName || !eventDate || !venue || !totalQuantity || totalAmount === undefined) {
      return res.status(400).json({ message: 'Missing required event order fields.' });
    }

    const parsedTotalAmount = Number(totalAmount);
    const finalTotalAmount =
      req.user.role === 'faculty'
        ? Math.round(parsedTotalAmount * (1 - FACULTY_EVENT_DISCOUNT_PERCENTAGE / 100))
        : parsedTotalAmount;

    const eventOrder = await EventOrder.create({
      user: req.user.id,
      eventName,
      eventDate,
      venue,
      totalQuantity: Number(totalQuantity),
      totalAmount: finalTotalAmount,
      items,
      notes,
      university: university || req.user.university,
    });

    return res.status(201).json({ eventOrder });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create event order.' });
  }
});

router.get('/my', authenticate, async (req, res) => {
  try {
    const eventOrders = await EventOrder.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.json({ eventOrders });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load your event orders.' });
  }
});

router.delete('/my/cleanup-old', authenticate, async (req, res) => {
  try {
    const days = getCleanupDays(req.query.olderThanDays ?? req.body?.olderThanDays);
    const cutoffDate = getCleanupCutoffDate(days);

    const result = await EventOrder.deleteMany({
      user: req.user.id,
      createdAt: { $lte: cutoffDate },
      status: { $in: ['confirmed', 'completed', 'cancelled', 'rejected'] },
    });

    return res.json({
      message: `Deleted ${result.deletedCount || 0} old booking(s).`,
      deletedCount: result.deletedCount || 0,
      olderThanDays: days,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete old event bookings.' });
  }
});

router.post('/:id/cancel', authenticate, async (req, res) => {
  try {
    const eventOrder = await EventOrder.findById(req.params.id);

    if (!eventOrder) {
      return res.status(404).json({ message: 'Event order not found.' });
    }

    if (eventOrder.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to cancel this event order.' });
    }

    if (eventOrder.status === 'cancelled') {
      return res.json({ eventOrder, message: 'Event order is already cancelled.' });
    }

    if (eventOrder.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending event orders can be cancelled.' });
    }

    if (eventOrder.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Paid event orders cannot be cancelled from this screen.' });
    }

    eventOrder.status = 'cancelled';
    await eventOrder.save();

    return res.json({ eventOrder, message: 'Event order cancelled successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to cancel event order.' });
  }
});

router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status) {
      query.status = status;
    }

    const eventOrders = await EventOrder.find(query)
      .populate('user', 'name email university role')
      .sort({ eventDate: -1, createdAt: -1 });

    const filtered = search
      ? eventOrders.filter((order) => {
          const term = search.toLowerCase();
          return (
            order.id.toLowerCase().includes(term) ||
            order.eventName.toLowerCase().includes(term) ||
            order.venue.toLowerCase().includes(term) ||
            order.user?.name?.toLowerCase().includes(term)
          );
        })
      : eventOrders;

    return res.json({ eventOrders: filtered });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load event orders.' });
  }
});

router.patch('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const updates = {};
    if (req.body.status) updates.status = req.body.status;
    if (req.body.notes !== undefined) updates.notes = req.body.notes;
    if (req.body.paymentStatus) updates.paymentStatus = req.body.paymentStatus;

    const eventOrder = await EventOrder.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('user', 'name email university role');

    if (!eventOrder) {
      return res.status(404).json({ message: 'Event order not found.' });
    }

    return res.json({ eventOrder });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update event order.' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const eventOrder = await EventOrder.findById(req.params.id);
    if (!eventOrder) {
      return res.status(404).json({ message: 'Event order not found.' });
    }

    // Allow admin or the order owner to delete
    const isOwner = eventOrder.user?.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to delete this event order.' });
    }

    await eventOrder.deleteOne();
    return res.json({ message: 'Event order deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete event order.' });
  }
});

export default router;
