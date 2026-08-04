const { z } = require("zod");

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const inspectionCodeParamSchema = z.object({
  inspectionCode: z.string().trim().min(1).max(100)
});

module.exports = {
  idParamSchema,
  inspectionCodeParamSchema
};
