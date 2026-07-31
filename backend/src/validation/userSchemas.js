const { z } = require("zod");
const { USER_ROLES } = require("../constants/enums");

const userCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(100),
  role: z.enum(USER_ROLES),
  active: z.boolean().optional().default(true)
});

const userStatusSchema = z.object({
  active: z.boolean()
});

module.exports = {
  userCreateSchema,
  userStatusSchema
};

