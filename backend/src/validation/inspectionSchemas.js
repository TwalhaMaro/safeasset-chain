const { z } = require("zod");
const { INSPECTION_CONDITIONS } = require("../constants/enums");

const MAX_FUTURE_INSPECTION_MS = 24 * 60 * 60 * 1000;

const inspectionPayloadSchema = z
  .object({
    assetId: z.coerce.number().int().positive(),
    inspectionDate: z.coerce.date(),
    condition: z.enum(INSPECTION_CONDITIONS),
    actionTaken: z.string().trim().optional().nullable(),
    recommendations: z.string().trim().optional().nullable(),
    notes: z.string().trim().optional().nullable(),
    nextInspectionDate: z.coerce.date().optional().nullable()
  })
  .superRefine((value, context) => {
    if (value.inspectionDate.getTime() > Date.now() + MAX_FUTURE_INSPECTION_MS) {
      context.addIssue({
        code: "custom",
        path: ["inspectionDate"],
        message: "Inspection date cannot be unreasonably in the future."
      });
    }

    if (
      value.nextInspectionDate &&
      value.nextInspectionDate.getTime() <= value.inspectionDate.getTime()
    ) {
      context.addIssue({
        code: "custom",
        path: ["nextInspectionDate"],
        message: "Next inspection date must be later than inspection date."
      });
    }
  });

const inspectionQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
  search: z.string().trim().min(1).optional(),
  assetId: z.coerce.number().int().positive().optional(),
  technicianId: z.coerce.number().int().positive().optional(),
  condition: z.enum(INSPECTION_CONDITIONS).optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional()
});

module.exports = {
  inspectionPayloadSchema,
  inspectionQuerySchema
};
