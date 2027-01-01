import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { BCRYPT_COST } from "../src/types/auth";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

interface SystemPolicy {
  name: string;
  description: string;
  actions: string[];
}

interface SystemRole {
  name: string;
  description: string;
  policy: string;
}

const SYSTEM_POLICIES: SystemPolicy[] = [
  {
    name: "AdministratorAccess",
    description: "Full access to every resource",
    actions: ["*"],
  },
  {
    name: "AnalystAccess",
    description: "Manage locations, datasets, models and evaluations; run predictions",
    actions: [
      "location:*",
      "dataset:*",
      "model:*",
      "evaluation:*",
      "prediction:Read",
      "prediction:Run",
      "feedback:Read",
      "feedback:Submit",
      "contact:Submit",
      "chat:Use",
      "dashboard:Read",
    ],
  },
  {
    name: "ViewerAccess",
    description: "Read-only access; can run predictions",
    actions: [
      "location:Read",
      "dataset:Read",
      "model:Read",
      "evaluation:Read",
      "prediction:Read",
      "prediction:Run",
      "feedback:Read",
      "feedback:Submit",
      "contact:Submit",
      "chat:Use",
      "dashboard:Read",
    ],
  },
];

const SYSTEM_ROLES: SystemRole[] = [
  { name: "Admin", description: "Full access", policy: "AdministratorAccess" },
  { name: "Analyst", description: "Manages data and models", policy: "AnalystAccess" },
  { name: "Viewer", description: "Views data and runs predictions", policy: "ViewerAccess" },
];

const ADMIN_USER = {
  firstName: "System",
  lastName: "Admin",
  email: "admin@animo.local",
  password: "ChangeMe123!",
  role: "Admin",
};

const DEFAULT_MODEL = { name: "ARIMA(1,1,1)", p: 1, d: 1, q: 1 };

// The client's study provinces. A starting point only: admins edit them in Settings → Locations.
const STUDY_LOCATIONS = [
  {
    province: "Nueva Ecija",
    region: "Central Luzon · Region III",
    latitude: 15.5784,
    longitude: 120.9726,
    description:
      "Widely known as the Rice Granary of the Philippines, supported by extensive national irrigation systems and alluvial plains.",
  },
  {
    province: "Pangasinan",
    region: "Ilocos Region · Region I",
    latitude: 15.8949,
    longitude: 120.2863,
    description:
      "One of the country's leading rice producers, with broad lowland plains along the Agno River basin.",
  },
  {
    province: "South Cotabato",
    region: "SOCCSKSARGEN · Region XII",
    latitude: 6.2969,
    longitude: 124.8511,
    description:
      "A major rice-producing province of Mindanao, with irrigated lowlands in the Koronadal and Allah valleys.",
  },
];

async function seedPolicies() {
  for (const { name, description, actions } of SYSTEM_POLICIES) {
    await prisma.policy.upsert({
      where: { name },
      update: {
        description,
        isSystem: true,
        statements: {
          deleteMany: {},
          create: { effect: "ALLOW", actions, resources: ["*"] },
        },
      },
      create: {
        name,
        description,
        isSystem: true,
        statements: { create: { effect: "ALLOW", actions, resources: ["*"] } },
      },
    });
  }
}

async function seedRoles() {
  for (const { name, description, policy } of SYSTEM_ROLES) {
    const { id: policyId } = await prisma.policy.findUniqueOrThrow({
      where: { name: policy },
    });
    const role = await prisma.role.upsert({
      where: { name },
      update: { description, isSystem: true },
      create: { name, description, isSystem: true },
    });
    await prisma.rolePolicy.upsert({
      where: { roleId_policyId: { roleId: role.id, policyId } },
      update: {},
      create: { roleId: role.id, policyId },
    });
  }
}

async function seedAdmin() {
  const email = ADMIN_USER.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  const user =
    existing ??
    (await prisma.user.create({
      data: {
        firstName: ADMIN_USER.firstName,
        lastName: ADMIN_USER.lastName,
        email,
        passwordHash: await bcrypt.hash(ADMIN_USER.password, BCRYPT_COST),
      },
    }));
  const { id: roleId } = await prisma.role.findUniqueOrThrow({
    where: { name: ADMIN_USER.role },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId } },
    update: {},
    create: { userId: user.id, roleId },
  });
}

// Leaves isActive alone on re-seed so an admin's choice of active model is kept,
// and only activates a newly created default when no other model is active.
async function seedDefaultModel() {
  const { name, p, d, q } = DEFAULT_MODEL;
  const hasActive = (await prisma.arimaModel.count({ where: { isActive: true } })) > 0;
  await prisma.arimaModel.upsert({
    where: { name },
    update: {},
    create: { name, p, d, q, isActive: !hasActive },
  });
}

// Creates the singleton with the schema defaults (Forest & Gold, light mode); never overwrites saved values.
async function seedAppSettings() {
  await prisma.appSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}

// Not an upsert: Postgres treats NULLs as distinct in the unique index, so (province, NULL, NULL) never matches.
// Existing rows are left alone, so an admin's edits are kept.
async function seedStudyLocations() {
  for (const location of STUDY_LOCATIONS) {
    const existing = await prisma.location.findFirst({
      where: { province: location.province, municipality: null, barangay: null },
      select: { id: true },
    });
    if (!existing) await prisma.location.create({ data: location });
  }
}

async function main() {
  await seedPolicies();
  await seedRoles();
  await seedAdmin();
  await seedDefaultModel();
  await seedAppSettings();
  await seedStudyLocations();
  console.log("Seeded system policies, roles, admin user, default ARIMA model, app settings and study locations");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
