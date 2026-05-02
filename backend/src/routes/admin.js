import express from 'express';
import Order from '../models/Order.js';
import EventOrder from '../models/EventOrder.js';
import BulkOrder from '../models/BulkOrder.js';
import FacultyReservation from '../models/FacultyReservation.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();
const DEFAULT_OLD_DELETE_DAYS = 180;
const MIN_OLD_DELETE_DAYS = 30;

const CLEANUP_TARGETS = ['orders', 'payments', 'bookings', 'bulkOrders', 'reservations'];

const getCleanupDays = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_OLD_DELETE_DAYS;
  return Math.max(MIN_OLD_DELETE_DAYS, Math.floor(parsed));
};

const getCleanupCutoffDate = (days) => {
  const now = Date.now();
  return new Date(now - days * 24 * 60 * 60 * 1000);
};

const parseCleanupTargets = (value) => {
  if (!value) return [...CLEANUP_TARGETS];

  let rawTargets = [];
  if (Array.isArray(value)) {
    rawTargets = value;
  } else if (typeof value === 'string') {
    rawTargets = value.split(',').map((item) => item.trim()).filter(Boolean);
  }

  const aliasMap = {
    events: 'bookings',
    eventOrders: 'bookings',
    eventBookings: 'bookings',
    bulk: 'bulkOrders',
    bulkorders: 'bulkOrders',
    orderPayments: 'payments',
  };

  const normalized = rawTargets
    .map((target) => aliasMap[target] || target)
    .filter((target) => CLEANUP_TARGETS.includes(target));

  return Array.from(new Set(normalized));
};

router.delete('/cleanup-old', authenticate, requireAdmin, async (req, res) => {
  try {
    const days = getCleanupDays(req.query.olderThanDays ?? req.body?.olderThanDays);
    const cutoffDate = getCleanupCutoffDate(days);
    const targets = parseCleanupTargets(req.body?.targets ?? req.query.targets);

    if (targets.length === 0) {
      return res.status(400).json({ message: 'Invalid cleanup targets provided.' });
    }

    const deleted = {
      orders: 0,
      payments: 0,
      bookings: 0,
      bulkOrders: 0,
      reservations: 0,
    };

    if (targets.includes('orders')) {
      const ordersResult = await Order.deleteMany({
        createdAt: { $lte: cutoffDate },
        paymentStatus: 'pending',
        status: { $in: ['confirmed', 'completed', 'cancelled'] },
      });
      deleted.orders = ordersResult.deletedCount || 0;
    }

    if (targets.includes('payments')) {
      const paymentsResult = await Order.deleteMany({
        createdAt: { $lte: cutoffDate },
        paymentStatus: 'paid',
        status: { $in: ['confirmed', 'completed', 'cancelled'] },
      });
      deleted.payments = paymentsResult.deletedCount || 0;
    }

    if (targets.includes('bookings')) {
      const bookingsResult = await EventOrder.deleteMany({
        createdAt: { $lte: cutoffDate },
        status: { $in: ['confirmed', 'completed', 'cancelled', 'rejected'] },
      });
      deleted.bookings = bookingsResult.deletedCount || 0;
    }

    if (targets.includes('bulkOrders')) {
      const bulkOrdersResult = await BulkOrder.deleteMany({
        createdAt: { $lte: cutoffDate },
        status: { $in: ['confirmed', 'completed', 'cancelled', 'rejected'] },
      });
      deleted.bulkOrders = bulkOrdersResult.deletedCount || 0;
    }

    if (targets.includes('reservations')) {
      const reservationsResult = await FacultyReservation.deleteMany({
        createdAt: { $lte: cutoffDate },
        status: { $in: ['checked-in', 'completed', 'cancelled'] },
      });
      deleted.reservations = reservationsResult.deletedCount || 0;
    }

    const deletedCount = Object.values(deleted).reduce((sum, count) => sum + count, 0);

    return res.json({
      message: `Deleted ${deletedCount} old record(s).`,
      deletedCount,
      deleted,
      olderThanDays: days,
      targets,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete old records.' });
  }
});

router.get('/dashboard', authenticate, requireAdmin, async (_req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [orders, eventOrders, facultyReservations] = await Promise.all([
      Order.find().populate('user', 'name email university role').sort({ createdAt: -1 }).limit(50),
      EventOrder.find().populate('user', 'name email university role').sort({ createdAt: -1 }).limit(20),
      FacultyReservation.find().populate('user', 'name email university role').sort({ createdAt: -1 }).limit(20),
    ]);

    const completedOrders = orders.filter((order) =>
      ['confirmed', 'completed'].includes(order.status)
    );

    const totalRevenue = completedOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const totalOrdersToday = orders.filter((order) => new Date(order.createdAt) >= todayStart).length;
    const pendingOrders = orders.filter((order) => order.status === 'pending').length;
    const pendingEventBookings = eventOrders.filter((order) => order.status === 'pending').length;
    const pendingFacultyReservations = facultyReservations.filter(
      (reservation) => reservation.status === 'reserved'
    ).length;

    return res.json({
      stats: {
        totalOrdersToday,
        pendingOrders,
        completedOrders: completedOrders.length,
        totalRevenue,
        eventBookingRequests: pendingEventBookings,
        facultyReservationRequests: pendingFacultyReservations,
      },
      recentOrders: orders.slice(0, 5),
      recentEventOrders: eventOrders.slice(0, 5),
      recentFacultyReservations: facultyReservations.slice(0, 5),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load dashboard data.' });
  }
});

router.get('/faculty-reservations', authenticate, requireAdmin, async (req, res) => {
  try {
    const { status, university } = req.query;
    const query = {};

    if (status) query.status = status;
    if (university) query.university = university;

    const reservations = await FacultyReservation.find(query)
      .populate('user', 'name email university role department')
      .sort({ reservedDate: -1, createdAt: -1 });

    return res.json({ reservations });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load faculty reservations.' });
  }
});

router.patch('/faculty-reservations/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { status, notes } = req.body;
    const allowedStatuses = ['reserved', 'checked-in', 'completed', 'cancelled'];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid reservation status.' });
    }

    const update = {};
    if (status) update.status = status;
    if (typeof notes === 'string') update.notes = notes.trim();

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: 'No update fields provided.' });
    }

    const reservation = await FacultyReservation.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    }).populate('user', 'name email university role department');

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }

    return res.json({ reservation, message: 'Reservation updated successfully.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update reservation.' });
  }
});


router.delete('/faculty-reservations/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const reservation = await FacultyReservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found.' });
    }

    await reservation.deleteOne();
    return res.json({ message: 'Reservation deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete reservation.' });
  }
});

export default router;
