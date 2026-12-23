const pool = require('../../config/db');

class BookingError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 30;
const MAX_GUESTS = 20;
const MAX_REQUEST_LEN = 1000;

function getTodayUtcIso() {
  return new Date().toISOString().slice(0, 10);
}

function parseUtcDate(str) {
  if (typeof str !== 'string' || !DATE_RE.test(str.trim())) return null;
  const clean = str.trim();
  const [y, m, d] = clean.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== clean) {
    return null;
  }
  return { iso: clean, ms: dt.getTime() };
}

function computeInclusiveDays(startIso, endIso) {
  const s = parseUtcDate(startIso);
  const e = parseUtcDate(endIso);
  if (!s || !e) return null;
  return Math.floor((e.ms - s.ms) / 86400000) + 1;
}

function formatIsoDate(value) {
  if (!value) return null;
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return null;
}

function normalizeBookingRow(row) {
  if (!row) return row;
  return {
    ...row,
    tour_start_date: formatIsoDate(row.tour_start_date),
    tour_end_date: formatIsoDate(row.tour_end_date),
    guests_count: Number(row.guests_count),
    total_amount: Number(row.total_amount),
  };
}

async function createGuideBooking(travelerUserId, guideId, payload = {}) {
  const districtId = Number(payload.district_id);
  if (!Number.isInteger(districtId) || districtId <= 0) {
    throw new BookingError('Invalid district_id; must be a positive integer.', 400);
  }

  const start = parseUtcDate(payload.tour_start_date);
  const end = parseUtcDate(payload.tour_end_date);
  if (!start || !end) {
    throw new BookingError('tour_start_date and tour_end_date must be valid YYYY-MM-DD dates.', 400);
  }

  const todayIso = getTodayUtcIso();
  if (start.iso < todayIso) {
    throw new BookingError('tour_start_date cannot be in the past.', 400);
  }

  const days = computeInclusiveDays(start.iso, end.iso);
  if (!days || days < 1) {
    throw new BookingError('tour_end_date must be on or after tour_start_date.', 400);
  }
  if (days > MAX_DAYS) {
    throw new BookingError(`Tour duration cannot exceed ${MAX_DAYS} days.`, 400);
  }

  const guestsRaw = payload.guests_count ?? 1;
  const guestsCount = Number(guestsRaw);
  if (!Number.isInteger(guestsCount) || guestsCount < 1 || guestsCount > MAX_GUESTS) {
    throw new BookingError(`guests_count must be an integer between 1 and ${MAX_GUESTS}.`, 400);
  }

  const rawRequests = payload.special_requests;
  let specialRequests = null;
  if (rawRequests !== undefined && rawRequests !== null) {
    if (typeof rawRequests !== 'string') {
      throw new BookingError('special_requests must be text.', 400);
    }
    const trimmed = rawRequests.trim();
    if (trimmed.length > MAX_REQUEST_LEN) {
      throw new BookingError(`special_requests must not exceed ${MAX_REQUEST_LEN} characters.`, 400);
    }
    specialRequests = trimmed || null;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [guideRows] = await connection.query(
      `SELECT g.id, g.user_id, g.daily_rate, g.is_verified, g.is_active,
              u.full_name AS guide_name
       FROM guides g
       INNER JOIN users u ON u.id = g.user_id
       WHERE g.id = ? AND g.is_verified = 1 AND g.is_active = 1 AND u.account_status = 'ACTIVE'
       LIMIT 1`,
      [guideId]
    );
    if (!guideRows.length) {
      throw new BookingError('Verified active guide not found.', 404);
    }

    const guide = guideRows[0];
    if (Number(guide.user_id) === Number(travelerUserId)) {
      throw new BookingError('You cannot submit a booking request to your own guide profile.', 400);
    }

    const [districtRows] = await connection.query(
      'SELECT id, name FROM districts WHERE id = ? LIMIT 1',
      [districtId]
    );
    if (!districtRows.length) {
      throw new BookingError('Selected district was not found.', 400);
    }

    const totalAmount = Number((days * Number(guide.daily_rate)).toFixed(2));

    const [insertRes] = await connection.query(
      `INSERT INTO guide_bookings (
         traveler_user_id, guide_id, district_id,
         tour_start_date, tour_end_date, guests_count,
         total_amount, status, special_requests
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
      [
        travelerUserId,
        guideId,
        districtId,
        start.iso,
        end.iso,
        guestsCount,
        totalAmount.toFixed(2),
        specialRequests,
      ]
    );

    const [createdRows] = await connection.query(
      `SELECT gb.id, gb.traveler_user_id, gb.guide_id, gb.district_id,
              gb.tour_start_date, gb.tour_end_date, gb.guests_count,
              gb.total_amount, gb.status, gb.special_requests,
              gb.created_at, gb.updated_at,
              u.full_name AS guide_name,
              d.name AS district_name
       FROM guide_bookings gb
       INNER JOIN guides g ON g.id = gb.guide_id
       INNER JOIN users u ON u.id = g.user_id
       INNER JOIN districts d ON d.id = gb.district_id
       WHERE gb.id = ?
       LIMIT 1`,
      [insertRes.insertId]
    );

    await connection.commit();
    return normalizeBookingRow(
      createdRows[0] || {
        id: insertRes.insertId,
        traveler_user_id: travelerUserId,
        guide_id: guideId,
        district_id: districtId,
        tour_start_date: start.iso,
        tour_end_date: end.iso,
        guests_count: guestsCount,
        total_amount: totalAmount,
        status: 'PENDING',
        special_requests: specialRequests,
        guide_name: guide.guide_name,
        district_name: districtRows[0].name,
      }
    );
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function listMyBookings(travelerUserId) {
  const [rows] = await pool.query(
    `SELECT gb.id, gb.guide_id, gb.district_id,
            gb.tour_start_date, gb.tour_end_date, gb.guests_count,
            gb.total_amount, gb.status, gb.special_requests,
            gb.created_at, gb.updated_at,
            u.full_name AS guide_name, u.email AS guide_email, u.phone AS guide_phone,
            d.name AS district_name
     FROM guide_bookings gb
     INNER JOIN guides g ON g.id = gb.guide_id
     INNER JOIN users u ON u.id = g.user_id
     INNER JOIN districts d ON d.id = gb.district_id
     WHERE gb.traveler_user_id = ?
     ORDER BY gb.created_at DESC, gb.id DESC`,
    [travelerUserId]
  );
  return (rows || []).map(normalizeBookingRow);
}

async function cancelMyBooking(travelerUserId, bookingId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT id, traveler_user_id, status
       FROM guide_bookings
       WHERE id = ? AND traveler_user_id = ?
       LIMIT 1 FOR UPDATE`,
      [bookingId, travelerUserId]
    );

    if (!rows.length) {
      throw new BookingError('Booking request not found.', 404);
    }

    if (rows[0].status !== 'PENDING') {
      throw new BookingError('Only pending booking requests can be cancelled.', 409);
    }

    await connection.query(
      `UPDATE guide_bookings SET status = 'CANCELLED' WHERE id = ?`,
      [bookingId]
    );

    await connection.commit();
    return { id: Number(bookingId), status: 'CANCELLED' };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function listIncomingGuideBookings(guideUserId) {
  const [rows] = await pool.query(
    `SELECT gb.id, gb.traveler_user_id, gb.guide_id, gb.district_id,
            gb.tour_start_date, gb.tour_end_date, gb.guests_count,
            gb.total_amount, gb.status, gb.special_requests,
            gb.created_at, gb.updated_at,
            tu.full_name AS traveler_name, tu.email AS traveler_email, tu.phone AS traveler_phone,
            d.name AS district_name
     FROM guide_bookings gb
     INNER JOIN guides g ON g.id = gb.guide_id
     INNER JOIN users tu ON tu.id = gb.traveler_user_id
     INNER JOIN districts d ON d.id = gb.district_id
     WHERE g.user_id = ?
     ORDER BY gb.created_at DESC, gb.id DESC`,
    [guideUserId]
  );
  return (rows || []).map(normalizeBookingRow);
}

async function respondToGuideBooking(guideUserId, bookingId, nextStatus) {
  const normalized = typeof nextStatus === 'string' ? nextStatus.trim().toUpperCase() : '';
  if (normalized !== 'CONFIRMED' && normalized !== 'DECLINED') {
    throw new BookingError('Status must be CONFIRMED or DECLINED.', 400);
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT gb.id, gb.status, g.user_id AS guide_user_id
       FROM guide_bookings gb
       INNER JOIN guides g ON g.id = gb.guide_id
       WHERE gb.id = ? AND g.user_id = ?
       LIMIT 1 FOR UPDATE`,
      [bookingId, guideUserId]
    );

    if (!rows.length) {
      throw new BookingError('Guide inquiry not found.', 404);
    }

    if (rows[0].status !== 'PENDING') {
      throw new BookingError('Only pending inquiries can be updated.', 409);
    }

    await connection.query(
      `UPDATE guide_bookings SET status = ? WHERE id = ?`,
      [normalized, bookingId]
    );

    await connection.commit();
    return { id: Number(bookingId), status: normalized };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  BookingError,
  createGuideBooking,
  listMyBookings,
  cancelMyBooking,
  listIncomingGuideBookings,
  respondToGuideBooking,
};
