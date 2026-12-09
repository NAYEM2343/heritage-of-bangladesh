const guideApplicationService = require('../modules/tourism/guideApplication.service');

/**
 * Middleware verifying the authenticated user has a verified, active guide profile.
 * Attaches the normalized guide profile to req.guide.
 */
async function requireVerifiedGuide(req, res, next) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const guide = await guideApplicationService.getMyGuideApplication(
      req.user.id
    );
    if (!guide) {
      return res.status(403).json({
        success: false,
        message: 'Guide profile not found for your account',
      });
    }
    if (!guide.is_verified) {
      return res.status(403).json({
        success: false,
        message: 'Your guide profile has not been verified yet',
      });
    }

    req.guide = guide;
    return next();
  } catch (err) {
    console.error('Require verified guide error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = requireVerifiedGuide;
