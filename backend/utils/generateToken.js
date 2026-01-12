const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/RefreshToken');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '15m'
  });
};

// Generate Refresh Token
const generateRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d'
  });
};

// Store refresh token in database
const storeRefreshToken = async (userId, token) => {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

  await RefreshToken.create({
    token,
    user: userId,
    expiresAt
  });
};

// Revoke refresh token (for rotation)
const revokeRefreshToken = async (token) => {
  await RefreshToken.findOneAndUpdate(
    { token },
    { isRevoked: true }
  );
};

// Verify refresh token
const verifyRefreshToken = async (token) => {
  try {
    // Check if token exists and is not revoked
    const refreshTokenDoc = await RefreshToken.findOne({
      token,
      isRevoked: false,
      expiresAt: { $gt: new Date() }
    });

    if (!refreshTokenDoc) {
      throw new Error('Invalid or expired refresh token');
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    return decoded;
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};

module.exports = {
  generateToken,
  generateRefreshToken,
  storeRefreshToken,
  revokeRefreshToken,
  verifyRefreshToken
};


