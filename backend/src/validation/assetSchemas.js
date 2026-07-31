const { z } = require("zod");
const { ASSET_STATUSES } = require("../constants/enums");

const trimmedOptionalString = z.string().trim().min(1).optional().nullable();

const assetPayloadSchema = z.object({
  assetCode: z.string().trim().min(3).max(50).transform((value) => value.toUpperCase()),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  serialNumber: trimmedOptionalString,
  manufacturer: trimmedOptionalString,
  department: trimmedOptionalString,
  location: trimmedOptionalString,
  installationDate: z.coerce.date().optional().nullable(),
  status: z.enum(ASSET_STATUSES),
  description: trimmedOptionalString
});

const assetUpdateSchema = assetPayloadSchema;

const assetStatusSchema = z.object({
  status: z.enum(ASSET_STATUSES)
});

const assetQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
  status: z.enum(ASSET_STATUSES).optional(),
  category: z.string().trim().optional(),
  department: z.string().trim().optional(),
  location: z.string().trim().optional()
});

module.exports = {
  assetPayloadSchema,
  assetUpdateSchema,
  assetStatusSchema,
  assetQuerySchema
};

