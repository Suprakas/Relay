const { z } = require('zod');
const { COLORS, THEMES } = require('../models/User');
const { REACTIONS } = require('../models/Message');

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const register = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(40),
  email,
  password: z.string().min(8, 'Use at least 8 characters').max(72),
  color: z.enum(COLORS).optional(),
});

const login = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});

const updateMe = z.object({
  name: z.string().trim().min(2).max(40).optional(),
  color: z.enum(COLORS).optional(),
  theme: z.enum(THEMES).optional(),
});

const createChannel = z.object({
  name: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Use at least 2 characters')
    .max(30)
    .regex(/^[a-z0-9-]+$/, 'Use letters, numbers and dashes'),
  description: z.string().trim().max(140).optional().default(''),
});

// Socket payloads are validated the same way as HTTP bodies.
const sendMessage = z.object({
  channelId: objectId,
  text: z.string().trim().min(1).max(2000),
  clientId: z.string().min(8).max(64),
});

const toggleReaction = z.object({
  messageId: objectId,
  emoji: z.enum(REACTIONS),
});

const channelRef = z.object({ channelId: objectId });
const userRef = z.object({ userId: objectId });

module.exports = {
  objectId,
  register,
  login,
  updateMe,
  createChannel,
  sendMessage,
  toggleReaction,
  channelRef,
  userRef,
};
