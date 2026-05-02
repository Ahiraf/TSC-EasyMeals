import express from 'express';
import BulkOrder from '../models/BulkOrder.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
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

// GET /my - MUST come before POST / and GET / to avoid route conflicts
router.get('/my', authenticate, async (req, res) => {
  try {
    const bulkOrders = await BulkOrder.find({ user: req.user.id }).sort({ createdAt: -1 });
    return res.json({ bulkOrders });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load your bulk orders.' });
  }
});

router.delete('/my/cleanup-old', authenticate, async (req, res) => {
  try {
    const days = getCleanupDays(req.query.olderThanDays ?? req.body?.olderThanDays);
    const cutoffDate = getCleanupCutoffDate(days);

    const result = await BulkOrder.deleteMany({
      user: req.user.id,
      createdAt: { $lte: cutoffDate },
      status: { $in: ['confirmed', 'completed', 'cancelled', 'rejected'] },
    });

    return res.json({
      message: `Deleted ${result.deletedCount || 0} old bulk order(s).`,
      deletedCount: result.deletedCount || 0,
      olderThanDays: days,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete old bulk orders.' });
  }
});

// POST / - Create new bulk order
router.post('/', authenticate, async (req, res) => {
  try {
    const {
      meetingTitle,
      meetingDate,
      meetingTime,
      location,
      attendees,
      items = [],
      totalAmount,
      mealSubtotal,
      quietZoneBooking = false,
      quietZoneCost = 0,
      notes = '',
      university,
    } = req.body;

    if (!meetingTitle || !meetingDate || !meetingTime || !location || !totalAmount) {
      return res.status(400).json({ message: 'Missing required bulk order fields.' });
    }

    if (!['department', 'tsc'].includes(location)) {
      return res.status(400).json({ message: 'Invalid location.' });
    }

    const bulkOrder = await BulkOrder.create({
      user: req.user.id,
      meetingTitle,
      meetingDate,
      meetingTime,
      location,
      attendees: attendees || 0,
      items,
      totalAmount: Number(totalAmount),
      mealSubtotal: Number(mealSubtotal),
      quietZoneBooking,
      quietZoneCost: Number(quietZoneCost),
      notes,
      university: university || req.user.university,
    });

    return res.status(201).json({ bulkOrder });
  } catch (error) {
    console.error('Bulk order creation error:', error);
    return res.status(500).json({ message: 'Failed to create bulk order.' });
  }
});

// GET / - Admin endpoint to list all bulk orders
router.get('/', authenticate, requireAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = { status: status || { $ne: 'cancelled' } };

    const bulkOrders = await BulkOrder.find(query)
      .populate('user', 'name email university role')
      .sort({ meetingDate: -1, createdAt: -1 });

    const filtered = search
      ? bulkOrders.filter((order) => {
          const term = search.toLowerCase();
          return (
            order.id.toLowerCase().includes(term) ||
            order.meetingTitle.toLowerCase().includes(term) ||
            order.user?.name?.toLowerCase().includes(term)
          );
        })
      : bulkOrders;

    return res.json({ bulkOrders: filtered });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load bulk orders.' });
  }
});

// PATCH /:id - Update bulk order (admin only)
router.patch('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const updates = {};
    if (req.body.status) updates.status = req.body.status;
    if (req.body.paymentStatus) updates.paymentStatus = req.body.paymentStatus;
    if (req.body.notes !== undefined) updates.notes = req.body.notes;

    const bulkOrder = await BulkOrder.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('user', 'name email university role');

    if (!bulkOrder) {
      return res.status(404).json({ message: 'Bulk order not found.' });
    }

    return res.json({ bulkOrder });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update bulk order.' });
  }
});

// POST /:id/cancel - Cancel own pending unpaid bulk order
router.post('/:id/cancel', authenticate, async (req, res) => {
  try {
    const bulkOrder = await BulkOrder.findById(req.params.id);

    if (!bulkOrder) {
      return res.status(404).json({ message: 'Bulk order not found.' });
    }

    if (bulkOrder.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to cancel this order.' });
    }

    if (bulkOrder.status === 'cancelled') {
      return res.json({ bulkOrder, message: 'Bulk order is already cancelled.' });
    }

    if (bulkOrder.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending bulk orders can be cancelled.' });
    }

    if (bulkOrder.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Paid bulk orders cannot be cancelled from this screen.' });
    }

    bulkOrder.status = 'cancelled';
    await bulkOrder.save();

    return res.json({ bulkOrder, message: 'Bulk order cancelled successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to cancel bulk order.' });
  }
});

// POST /:id/pay - Process payment for bulk order
router.post('/:id/pay', authenticate, async (req, res) => {
  try {
    const { paymentMethod = 'bkash' } = req.body;

    const bulkOrder = await BulkOrder.findById(req.params.id);

    if (!bulkOrder) {
      return res.status(404).json({ message: 'Bulk order not found.' });
    }

    if (bulkOrder.user.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to pay this order.' });
    }

    if (bulkOrder.status === 'cancelled' || bulkOrder.status === 'rejected') {
      return res.status(400).json({ message: 'Cancelled/rejected bulk orders cannot be paid.' });
    }

    if (bulkOrder.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending bulk orders can be paid.' });
    }

    bulkOrder.paymentStatus = 'paid';
    bulkOrder.paymentMethod = paymentMethod;
    await bulkOrder.save();

    return res.json({
      bulkOrder,
      message: 'Payment completed successfully.',
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to process payment.' });
  }
});

// DELETE /:id - Delete a bulk order (owner or admin)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const bulkOrder = await BulkOrder.findById(req.params.id);
    if (!bulkOrder) {
      return res.status(404).json({ message: 'Bulk order not found.' });
    }

    // Allow admin or the order owner to delete
    const isOwner = bulkOrder.user?.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to delete this bulk order.' });
    }

    await bulkOrder.deleteOne();
    return res.json({ message: 'Bulk order deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete bulk order.' });
  }
});

export default router;
