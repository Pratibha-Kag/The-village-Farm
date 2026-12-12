import "dotenv/config";
import crypto from "node:crypto";
import { prisma } from "../src/config/database.js";
import {
  INITIAL_PRODUCTS,
  INITIAL_BATCHES,
  INITIAL_DRIVERS,
  INITIAL_ORDERS,
  INITIAL_INVENTORY,
  INITIAL_PURCHASES,
  INITIAL_EXPENSES,
  INITIAL_CUSTOMERS,
  FARM_SETTINGS,
} from "../../frontend/src/data/initialData.js";

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
};

async function main() {
  console.log("Seeding The Village Farm database...");

  // 1. Products
  for (const prod of INITIAL_PRODUCTS) {
    await prisma.product.upsert({
      where: { id: prod.id },
      update: {},
      create: {
        id: prod.id,
        name: prod.name,
        category: prod.category,
        subtitle: prod.subtitle ?? null,
        priceText: prod.priceText ?? null,
        price: prod.price,
        mrp: prod.mrp ?? null,
        discountTag: prod.discountTag ?? null,
        trending: Boolean(prod.trending),
        unit: prod.unit,
        weight: prod.weight ?? null,
        stock: prod.stock,
        image: prod.image ?? null,
        description: prod.description ?? null,
        origin: prod.origin ?? null,
        freshness: prod.freshness ?? null,
        storage: prod.storage ?? null,
        isAvailable: prod.isAvailable ?? true,
        customisable: Boolean(prod.customisable),
        tagText: prod.tagText ?? null,
        rating: prod.rating ?? 5.0,
        reviewsCount: prod.reviewsCount ?? 0,
        isPopular: Boolean(prod.isPopular),
      },
    });
  }

  // 2. Drivers
  for (const drv of INITIAL_DRIVERS) {
    await prisma.driver.upsert({
      where: { id: drv.id },
      update: {},
      create: {
        id: drv.id,
        name: drv.name,
        phone: drv.phone,
        vehicle: drv.vehicle,
        status: drv.status,
        activeDeliveries: drv.activeDeliveries,
        completedToday: drv.completedToday,
        rating: drv.rating,
        currentLocation: drv.currentLocation,
      },
    });
  }

  // 3. Customers
  for (const cust of INITIAL_CUSTOMERS) {
    await prisma.customer.upsert({
      where: { id: cust.id },
      update: {},
      create: {
        id: cust.id,
        name: cust.name,
        phone: cust.phone,
        email: cust.email ?? null,
        address: cust.address,
        totalOrders: cust.totalOrders,
        lifetimeSpend: cust.lifetimeSpend,
        lastOrderDate: cust.lastOrderDate ?? null,
      },
    });
  }

  // 4. Demo Users (for Admin, Dispatch, Driver, Customer roles)
  const demoUsers = [
    {
      email: "admin@thevillagefarm.in",
      name: "Farm Administrator",
      role: "ADMIN",
      driverId: null,
    },
    {
      email: "dispatch@thevillagefarm.in",
      name: "Dispatch Manager",
      role: "DISPATCH",
      driverId: null,
    },
    {
      email: "rajesh.driver@thevillagefarm.in",
      name: "Ramesh Kumar",
      role: "DRIVER",
      driverId: "drv-1",
    },
    {
      email: "customer@thevillagefarm.in",
      name: "Ananya Sharma",
      role: "CUSTOMER",
      driverId: null,
    },
  ];

  for (const u of demoUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        passwordHash: hashPassword("farm2026!secure"),
        name: u.name,
        role: u.role,
        driverId: u.driverId,
      },
    });
  }

  // 5. Orders, OrderItems, OrderTimeline
  const validProductIds = new Set(INITIAL_PRODUCTS.map((p) => p.id));

  for (const ord of INITIAL_ORDERS) {
    const existingOrder = await prisma.order.findUnique({ where: { id: ord.id } });
    if (existingOrder) continue;

    const matchedCustomer = await prisma.customer.findUnique({
      where: { phone: ord.customerPhone },
    });

    await prisma.order.create({
      data: {
        id: ord.id,
        customerId: matchedCustomer ? matchedCustomer.id : null,
        customerName: ord.customerName,
        customerPhone: ord.customerPhone,
        deliveryAddress: ord.deliveryAddress,
        landmark: ord.landmark ?? null,
        instructions: ord.instructions ?? null,
        orderDate: new Date(ord.orderDate),
        subtotal: ord.subtotal,
        deliveryFee: ord.deliveryFee,
        total: ord.total,
        paymentMethod: ord.paymentMethod,
        paymentStatus: ord.paymentStatus,
        orderStatus: ord.orderStatus,
        assignedDriverId: ord.assignedDriverId ?? null,
        assignedDriverName: ord.assignedDriverName ?? "Unassigned",
        assignedDriverPhone: ord.assignedDriverPhone ?? "",
        estimatedDeliveryTime: ord.estimatedDeliveryTime ?? null,
        deliveredAt: ord.deliveredAt ?? null,
        lat: ord.coordinates?.lat ?? null,
        lng: ord.coordinates?.lng ?? null,
        items: {
          create: ord.items.map((item) => ({
            productId: validProductIds.has(item.productId) ? item.productId : null,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
        },
        timeline: {
          create: ord.timeline.map((step) => ({
            status: step.status,
            time: step.time,
            note: step.note,
          })),
        },
      },
    });
  }

  // 6. Inventory
  for (const inv of INITIAL_INVENTORY) {
    await prisma.inventoryItem.upsert({
      where: { id: inv.id },
      update: {},
      create: {
        id: inv.id,
        name: inv.name,
        category: inv.category,
        unit: inv.unit,
        available: inv.available,
        reserved: inv.reserved ?? 0,
        minThreshold: inv.minThreshold,
        status: inv.status,
      },
    });
  }

  // 7. Batches
  for (const batch of INITIAL_BATCHES) {
    await prisma.batch.upsert({
      where: { id: batch.id },
      update: {},
      create: {
        id: batch.id,
        shed: batch.shed,
        breed: batch.breed,
        arrivalDate: batch.arrivalDate,
        initialBirds: batch.initialBirds,
        currentLiveCount: batch.currentLiveCount,
        mortality: batch.mortality,
        mortalityRate: batch.mortalityRate,
        ageDays: batch.ageDays,
        feedConsumedKg: batch.feedConsumedKg,
        avgWeightKg: batch.avgWeightKg,
        status: batch.status,
        healthStatus: batch.healthStatus,
        notes: batch.notes ?? null,
      },
    });
  }

  // 8. Purchases
  for (const pur of INITIAL_PURCHASES) {
    await prisma.purchase.upsert({
      where: { id: pur.id },
      update: {},
      create: {
        id: pur.id,
        date: pur.date,
        supplier: pur.supplier,
        item: pur.item,
        category: pur.category,
        quantity: pur.quantity,
        unit: pur.unit,
        unitCost: pur.unitCost,
        total: pur.total,
        paymentStatus: pur.paymentStatus,
      },
    });
  }

  // 9. Expenses
  for (const exp of INITIAL_EXPENSES) {
    await prisma.expense.upsert({
      where: { id: exp.id },
      update: {},
      create: {
        id: exp.id,
        date: exp.date,
        category: exp.category,
        title: exp.title,
        amount: exp.amount,
        notes: exp.notes ?? null,
      },
    });
  }

  // 10. AppSettings
  await prisma.appSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      farmName: FARM_SETTINGS.farmName,
      tagline: FARM_SETTINGS.tagline,
      phone: FARM_SETTINGS.phone,
      whatsapp: FARM_SETTINGS.whatsapp,
      email: FARM_SETTINGS.email,
      farmAddress: FARM_SETTINGS.farmAddress,
      deliveryRadiusKm: FARM_SETTINGS.deliveryRadiusKm,
      freeDeliveryThreshold: FARM_SETTINGS.freeDeliveryThreshold,
      deliveryFee: FARM_SETTINGS.deliveryFee,
      taxRatePercent: FARM_SETTINGS.taxRatePercent,
      allowCOD: FARM_SETTINGS.allowCOD,
      allowUPI: FARM_SETTINGS.allowUPI,
      allowOnlineGateway: FARM_SETTINGS.allowOnlineGateway,
      operatingHours: FARM_SETTINGS.operatingHours,
      mapCenterLat: FARM_SETTINGS.mapCenter.lat,
      mapCenterLng: FARM_SETTINGS.mapCenter.lng,
    },
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
