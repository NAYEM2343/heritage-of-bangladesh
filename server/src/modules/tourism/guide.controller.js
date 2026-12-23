const guideService = require('./guide.service');
const bookingService = require('./booking.service');

function parsePositiveInt(val) {
  if (typeof val !== 'string' && typeof val !== 'number') return null;
  const str = String(val).trim();
  if (!/^[1-9]\d*$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

function parseNonNegativeInt(val) {
  if (typeof val !== 'string' && typeof val !== 'number') return null;
  const str = String(val).trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) ? num : null;
}

async function list(req, res) {
  try {
    const { district_id, division_id, language, max_rate, q, search, sort, limit, offset } = req.query;

    let parsedDistrictId;
    if (district_id !== undefined && district_id !== '') {
      parsedDistrictId = parsePositiveInt(district_id);
      if (parsedDistrictId === null) {
        return res.status(400).json({ success: false, message: 'Invalid district_id; must be a positive integer' });
      }
    }

    let parsedDivisionId;
    if (division_id !== undefined && division_id !== '') {
      parsedDivisionId = parsePositiveInt(division_id);
      if (parsedDivisionId === null) {
        return res.status(400).json({ success: false, message: 'Invalid division_id; must be a positive integer' });
      }
    }

    let cleanLanguage;
    if (language !== undefined && language !== '') {
      if (typeof language !== 'string' || language.trim().length > 50) {
        return res.status(400).json({ success: false, message: 'Invalid language filter' });
      }
      cleanLanguage = language.trim();
    }

    let parsedMaxRate;
    if (max_rate !== undefined && max_rate !== '') {
      if (typeof max_rate !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid max_rate; must be a non-negative number' });
      }
      const trimmedRate = max_rate.trim();
      if (trimmedRate !== '') {
        const rateNum = Number(trimmedRate);
        if (!Number.isFinite(rateNum) || rateNum < 0) {
          return res.status(400).json({ success: false, message: 'Invalid max_rate; must be a non-negative number' });
        }
        parsedMaxRate = rateNum;
      }
    }

    const rawKeyword = q !== undefined ? q : search;
    let keyword;
    if (rawKeyword !== undefined) {
      if (typeof rawKeyword !== 'string') {
        return res.status(400).json({ success: false, message: 'Invalid search query; must be a string' });
      }
      const trimmed = rawKeyword.trim();
      if (trimmed.length > 100) {
        return res.status(400).json({ success: false, message: 'Search query must not exceed 100 characters' });
      }
      if (trimmed.length > 0) {
        keyword = trimmed;
      }
    }

    let sortKey = 'newest';
    if (sort !== undefined && sort !== '') {
      if (typeof sort !== 'string' || !Object.prototype.hasOwnProperty.call(guideService.SORT_OPTIONS, sort)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sort option; allowed: ${Object.keys(guideService.SORT_OPTIONS).join(', ')}`,
        });
      }
      sortKey = sort;
    }

    let lim = 20;
    if (limit !== undefined && limit !== '') {
      lim = parsePositiveInt(limit);
      if (lim === null || lim > 100) {
        return res.status(400).json({ success: false, message: 'Invalid limit; must be an integer between 1 and 100' });
      }
    }

    let off = 0;
    if (offset !== undefined && offset !== '') {
      off = parseNonNegativeInt(offset);
      if (off === null) {
        return res.status(400).json({ success: false, message: 'Invalid offset; must be a non-negative integer' });
      }
    }

    const { guides, total } = await guideService.listPublicGuides({
      district_id: parsedDistrictId,
      division_id: parsedDivisionId,
      language: cleanLanguage,
      max_rate: parsedMaxRate,
      q: keyword,
      sort: sortKey,
      limit: lim,
      offset: off,
    });

    return res.status(200).json({
      success: true,
      data: guides,
      pagination: { total, limit: lim, offset: off },
    });
  } catch (err) {
    console.error('List guides error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function getById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid guide id parameter' });
    }
    const viewerUserId = req.user?.id ?? null;
    const guide = await guideService.getPublicGuideById(id, { viewerUserId });
    if (!guide) {
      return res.status(404).json({ success: false, message: 'Guide not found' });
    }
    return res.status(200).json({ success: true, data: guide });
  } catch (err) {
    console.error('Get guide error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function createBooking(req, res) {
  try {
    const guideId = parsePositiveInt(req.params.id);
    if (!guideId) {
      return res.status(400).json({ success: false, message: 'Invalid guide id parameter' });
    }
    const booking = await bookingService.createGuideBooking(req.user.id, guideId, req.body);
    return res.status(201).json({
      success: true,
      message: 'Tour inquiry submitted successfully.',
      data: booking,
    });
  } catch (err) {
    if (err instanceof bookingService.BookingError) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Create guide booking error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function listMyBookings(req, res) {
  try {
    const bookings = await bookingService.listMyBookings(req.user.id);
    return res.status(200).json({ success: true, data: bookings });
  } catch (err) {
    console.error('List my bookings error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function cancelMyBooking(req, res) {
  try {
    const bookingId = parsePositiveInt(req.params.bookingId);
    if (!bookingId) {
      return res.status(400).json({ success: false, message: 'Invalid booking id parameter' });
    }
    const updated = await bookingService.cancelMyBooking(req.user.id, bookingId);
    return res.status(200).json({
      success: true,
      message: 'Booking request cancelled.',
      data: updated,
    });
  } catch (err) {
    if (err instanceof bookingService.BookingError) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Cancel guide booking error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function listMyInquiries(req, res) {
  try {
    const inquiries = await bookingService.listIncomingGuideBookings(req.user.id);
    return res.status(200).json({ success: true, data: inquiries });
  } catch (err) {
    console.error('List guide inquiries error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

async function updateInquiryStatus(req, res) {
  try {
    const bookingId = parsePositiveInt(req.params.bookingId);
    if (!bookingId) {
      return res.status(400).json({ success: false, message: 'Invalid booking id parameter' });
    }
    const updated = await bookingService.respondToGuideBooking(
      req.user.id,
      bookingId,
      req.body?.status
    );
    return res.status(200).json({
      success: true,
      message: `Inquiry marked as ${updated.status}.`,
      data: updated,
    });
  } catch (err) {
    if (err instanceof bookingService.BookingError) {
      return res.status(err.statusCode).json({ success: false, message: err.message });
    }
    console.error('Update guide inquiry status error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  list,
  getById,
  createBooking,
  listMyBookings,
  cancelMyBooking,
  listMyInquiries,
  updateInquiryStatus,
};
