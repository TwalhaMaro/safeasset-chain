const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function seedDevelopmentData(prismaClient = prisma) {
  const adminPasswordHash = await bcrypt.hash("AdminPass123!", 10);
  const technicianPasswordHash = await bcrypt.hash("TechPass123!", 10);

  await prismaClient.activityLog.deleteMany();
  await prismaClient.inspection.deleteMany();
  await prismaClient.asset.deleteMany();
  await prismaClient.user.deleteMany();

  const admin = await prismaClient.user.create({
    data: {
      fullName: "System Administrator",
      email: "admin@safeasset.local",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      active: true,
      walletAddress: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7"
    }
  });

  const technician = await prismaClient.user.create({
    data: {
      fullName: "Field Technician",
      email: "technician@safeasset.local",
      passwordHash: technicianPasswordHash,
      role: "TECHNICIAN",
      active: true,
      walletAddress: "0x95BFD6441B0dE882C6AEf16B0bdd08983717C4c7"
    }
  });

  const assets = await Promise.all([
    prismaClient.asset.create({
      data: {
        assetCode: "FE-001",
        name: "Fire Extinguisher",
        category: "Safety",
        serialNumber: "FE-SN-1001",
        manufacturer: "SafeGuard Systems",
        department: "Facilities",
        location: "Block A Corridor",
        installationDate: new Date("2025-01-15T00:00:00.000Z"),
        status: "SAFE",
        description: "Dry powder extinguisher near the east wing staircase.",
        createdById: admin.id
      }
    }),
    prismaClient.asset.create({
      data: {
        assetCode: "GEN-002",
        name: "Backup Generator",
        category: "Power",
        serialNumber: "GEN-SN-2002",
        manufacturer: "PowerLine Industrial",
        department: "Engineering",
        location: "Utility Yard",
        installationDate: new Date("2024-08-10T00:00:00.000Z"),
        status: "WARNING",
        description: "Diesel backup generator for laboratory continuity.",
        createdById: admin.id
      }
    }),
    prismaClient.asset.create({
      data: {
        assetCode: "ELEV-003",
        name: "Passenger Elevator",
        category: "Vertical Transport",
        serialNumber: "ELEV-SN-3003",
        manufacturer: "LiftWorks",
        department: "Facilities",
        location: "Main Administration Building",
        installationDate: new Date("2023-11-20T00:00:00.000Z"),
        status: "OVERDUE",
        description: "Primary elevator serving the main lobby and upper floors.",
        createdById: admin.id
      }
    }),
    prismaClient.asset.create({
      data: {
        assetCode: "MED-004",
        name: "Oxygen Concentrator",
        category: "Medical",
        serialNumber: "MED-SN-4004",
        manufacturer: "MedAir",
        department: "Clinic",
        location: "Treatment Room 2",
        installationDate: new Date("2025-05-05T00:00:00.000Z"),
        status: "UNSAFE",
        description: "Portable oxygen concentrator for outpatient care.",
        createdById: admin.id
      }
    })
  ]);

  const inspectionRows = [
    {
      inspectionCode: "INSP-FE-001",
      assetId: assets[0].id,
      technicianId: technician.id,
      inspectionDate: new Date("2026-06-01T09:00:00.000Z"),
      condition: "SAFE",
      actionTaken: "Pressure checked and seal verified.",
      recommendations: "Routine recheck in six months.",
      notes: "Unit is accessible and properly labelled.",
      nextInspectionDate: new Date("2026-12-01T09:00:00.000Z")
    },
    {
      inspectionCode: "INSP-GEN-002",
      assetId: assets[1].id,
      technicianId: technician.id,
      inspectionDate: new Date("2026-05-10T08:30:00.000Z"),
      condition: "WARNING",
      actionTaken: "Battery voltage drop observed during startup test.",
      recommendations: "Replace battery bank within 30 days.",
      notes: "Generator still starts but startup lag increased.",
      nextInspectionDate: new Date("2026-08-10T08:30:00.000Z")
    },
    {
      inspectionCode: "INSP-ELEV-003",
      assetId: assets[2].id,
      technicianId: technician.id,
      inspectionDate: new Date("2026-01-15T10:00:00.000Z"),
      condition: "OVERDUE",
      actionTaken: "Recorded overdue certification review.",
      recommendations: "Schedule compliance inspection immediately.",
      notes: "Service contractor visit missed.",
      nextInspectionDate: new Date("2026-02-15T10:00:00.000Z")
    },
    {
      inspectionCode: "INSP-MED-004",
      assetId: assets[3].id,
      technicianId: technician.id,
      inspectionDate: new Date("2026-07-01T11:15:00.000Z"),
      condition: "UNSAFE",
      actionTaken: "Removed from active use pending filter replacement.",
      recommendations: "Replace intake filter and recalibrate flow sensor.",
      notes: "Output flow was below expected threshold.",
      nextInspectionDate: new Date("2026-08-05T11:15:00.000Z")
    }
  ];

  await prismaClient.inspection.createMany({ data: inspectionRows });

  await prismaClient.activityLog.createMany({
    data: [
      {
        userId: admin.id,
        action: "SEED_USERS",
        entityType: "User",
        entityId: `${admin.id},${technician.id}`,
        description: "Seeded default admin and technician accounts."
      },
      {
        userId: admin.id,
        action: "SEED_ASSETS",
        entityType: "Asset",
        entityId: assets.map((asset) => asset.id).join(","),
        description: "Seeded development asset records."
      },
      {
        userId: technician.id,
        action: "SEED_INSPECTIONS",
        entityType: "Inspection",
        entityId: inspectionRows.map((row) => row.inspectionCode).join(","),
        description: "Seeded development inspection history."
      }
    ]
  });
}

if (require.main === module) {
  seedDevelopmentData()
    .then(async () => {
      console.log("Seed data inserted successfully.");
      await prisma.$disconnect();
    })
    .catch(async (error) => {
      console.error("Seed failed:", error);
      await prisma.$disconnect();
      process.exit(1);
    });
}

module.exports = {
  seedDevelopmentData
};
