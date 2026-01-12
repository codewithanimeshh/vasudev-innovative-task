const AuditLog = require('../models/AuditLog');

const createAuditLog = async (user, action, entityType, entityId, previousState = null, newState = null, metadata = {}, req = null) => {
  try {
    await AuditLog.create({
      user,
      action,
      entityType,
      entityId,
      previousState,
      newState,
      metadata,
      ipAddress: req?.ip || req?.connection?.remoteAddress,
      userAgent: req?.get('user-agent')
    });
  } catch (error) {
    // Don't throw error - audit logging should not break the main flow
    console.error('Audit log creation failed:', error);
  }
};

module.exports = { createAuditLog };


