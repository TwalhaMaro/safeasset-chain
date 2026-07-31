const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { prisma } = require("../lib/prisma");
const { env } = require("../config/env");
const { AppError } = require("../utils/appError");
const { serializeUser } = require("../utils/serializers");

async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.active) {
    throw new AppError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    throw new AppError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
  }

  const token = jwt.sign({ role: user.role, email: user.email }, env.jwtSecret, {
    subject: String(user.id),
    expiresIn: "8h"
  });

  return {
    token,
    user: serializeUser(user)
  };
}

async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user) {
    throw new AppError(404, "User not found.", "USER_NOT_FOUND");
  }

  return serializeUser(user);
}

module.exports = {
  login,
  getCurrentUser
};

