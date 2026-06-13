const { v4: uuidv4 } = require('uuid');
const axios = require('axios');

const JITSI_URL = process.env.JITSI_URL || 'https://meet.jit.si';
const JITSI_APP_ID = process.env.JITSI_APP_ID || 'vpaas-magic-cookie-a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z';

// Generate Jitsi meeting link
const generateMeetingLink = (requestId) => {
  const roomName = `skill-swap-${requestId}-${uuidv4()}`;
  const meetingUrl = `${JITSI_URL}/${roomName}`;
  
  return {
    meetingUrl,
    roomName,
    jitsiUrl: meetingUrl
  };
};

// Create JWT token for Jitsi
const generateJitsiToken = (roomName, userName, userId) => {
  const jwt = require('jsonwebtoken');
  
  const payload = {
    context: {
      user: {
        name: userName,
        id: userId,
        avatar: ''
      },
      features: {
        livestreaming: false,
        recording: true,
        transcription: false,
        'outbound-call': true
      }
    },
    aud: 'jitsi',
    iss: 'chat',
    sub: JITSI_APP_ID,
    room: roomName,
    exp: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
  };

  return jwt.sign(payload, process.env.JITSI_APP_SECRET || 'your-app-secret');
};

// Start video session
const startVideoSession = async (requestId, userId, userName) => {
  try {
    const { meetingUrl, roomName } = generateMeetingLink(requestId);
    const token = generateJitsiToken(roomName, userName, userId);

    return {
      success: true,
      meetingUrl,
      roomName,
      token,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    };
  } catch (error) {
    console.error('Start video session error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// End video session
const endVideoSession = async (sessionId) => {
  try {
    // In a real implementation, you might call Jitsi API to end the session
    // For now, we'll just update the session status in the database
    const { Session } = require('../models');
    
    await Session.update(
      { 
        status: 'ended',
        endedAt: new Date()
      },
      { where: { id: sessionId } }
    );

    return { success: true };
  } catch (error) {
    console.error('End video session error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  generateMeetingLink,
  generateJitsiToken,
  startVideoSession,
  endVideoSession,
  JITSI_URL
};
