const sellerProductService = require('../modules/marketplace/sellerProduct.service');

/**
 * Middleware verifying the authenticated user has an approved, active seller record.
 * Attaches the normalized seller profile to req.seller.
 */
async function requireApprovedSeller(req, res, next) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const seller = await sellerProductService.getApprovedSellerByUserId(
      req.user.id
    );
    if (!seller) {
      return res.status(403).json({
        success: false,
        message: 'Seller profile not found for your account',
      });
    }
    if (!seller.is_approved) {
      return res.status(403).json({
        success: false,
        message: 'Your seller profile has not been approved yet',
      });
    }
    if (!seller.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Your seller profile is currently inactive',
      });
    }

    req.seller = seller;
    return next();
  } catch (err) {
    console.error('Require approved seller error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = requireApprovedSeller;
