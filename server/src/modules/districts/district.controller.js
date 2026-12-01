const districtService = require('./district.service');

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

/**
 * GET /api/divisions
 */
async function listDivisions(req, res) {
  try {
    const divisions = await districtService.listDivisions();
    return res.status(200).json({ success: true, data: divisions });
  } catch (err) {
    console.error('List divisions error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/divisions/:id
 */
async function getDivisionById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid division id parameter' });
    }
    const division = await districtService.getDivisionById(id);
    if (!division) {
      return res.status(404).json({ success: false, message: 'Division not found' });
    }
    return res.status(200).json({ success: true, data: division });
  } catch (err) {
    console.error('Get division error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/districts
 * Optional query params: division_id, q / search, limit, offset
 */
async function listDistricts(req, res) {
  try {
    const { division_id, q, search, limit, offset } = req.query;

    let parsedDivisionId;
    if (division_id !== undefined && division_id !== '') {
      parsedDivisionId = parsePositiveInt(division_id);
      if (parsedDivisionId === null) {
        return res.status(400).json({
          success: false,
          message: 'Invalid division_id; must be a positive integer',
        });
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

    let parsedLimit;
    if (limit !== undefined && limit !== '') {
      parsedLimit = parsePositiveInt(limit);
      if (parsedLimit === null || parsedLimit > 100) {
        return res.status(400).json({
          success: false,
          message: 'Invalid limit; must be an integer between 1 and 100',
        });
      }
    }

    let parsedOffset = 0;
    if (offset !== undefined && offset !== '') {
      parsedOffset = parseNonNegativeInt(offset);
      if (parsedOffset === null) {
        return res.status(400).json({
          success: false,
          message: 'Invalid offset; must be a non-negative integer',
        });
      }
    }

    const { districts, total } = await districtService.listDistricts({
      division_id: parsedDivisionId,
      q: keyword,
      limit: parsedLimit,
      offset: parsedOffset,
    });

    const response = {
      success: true,
      data: districts,
      pagination: {
        total,
        limit: parsedLimit !== undefined ? parsedLimit : districts.length,
        offset: parsedOffset,
      },
    };
    return res.status(200).json(response);
  } catch (err) {
    console.error('List districts error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

/**
 * GET /api/districts/:id
 */
async function getDistrictById(req, res) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid district id parameter' });
    }
    const district = await districtService.getDistrictById(id);
    if (!district) {
      return res.status(404).json({ success: false, message: 'District not found' });
    }
    return res.status(200).json({ success: true, data: district });
  } catch (err) {
    console.error('Get district error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  listDivisions,
  getDivisionById,
  listDistricts,
  getDistrictById,
};
