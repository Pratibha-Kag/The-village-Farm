import { prisma } from "../config/database.js";

const VALID_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "in_transit",
  "delivered",
  "cancelled",
];

const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Packed",
  in_transit: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const formatOrder = (order) => {
  const { lat, lng, ...rest } = order;
  return {
    ...rest,
    coordinates: lat != null && lng != null ? { lat, lng } : null,
  };
};

// --- ORDERS ---
export const getAdminOrders = async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { orderDate: "desc" },
      include: { items: true, timeline: { orderBy: { id: "asc" } } },
    });
    return res.status(200).json({
      success: true,
      orders: orders.map(formatOrder),
    });
  } catch (err) {
    return next(err);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const status = String(req.body?.status || "").trim();
    const note = String(req.body?.note || "").trim();

    if (!VALID_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const updated = await prisma.order.update({
      where: { id },
      data: {
        orderStatus: status,
        deliveredAt: status === "delivered" ? timeStr : existing.deliveredAt,
        paymentStatus:
          status === "delivered" && existing.paymentMethod !== "Verified Online Gateway"
            ? "Paid"
            : existing.paymentStatus,
        timeline: {
          create: {
            status: STATUS_LABELS[status] || status,
            time: timeStr,
            note: note || `Order marked as ${STATUS_LABELS[status] || status}`,
          },
        },
      },
      include: { items: true, timeline: { orderBy: { id: "asc" } } },
    });

    return res.status(200).json({ success: true, order: formatOrder(updated) });
  } catch (err) {
    return next(err);
  }
};

export const assignOrderDriver = async (req, res, next) => {
  try {
    const { id } = req.params;
    const driverId = String(req.body?.driverId || "").trim();

    if (!driverId) {
      return res.status(400).json({ success: false, message: "driverId is required" });
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) {
        const err = new Error("Order not found");
        err.statusCode = 404;
        throw err;
      }

      const driver = await tx.driver.findUnique({ where: { id: driverId } });
      if (!driver) {
        const err = new Error("Driver not found");
        err.statusCode = 404;
        throw err;
      }

      await tx.driver.update({
        where: { id: driver.id },
        data: { activeDeliveries: driver.activeDeliveries + 1 },
      });

      return tx.order.update({
        where: { id },
        data: {
          assignedDriverId: driver.id,
          assignedDriverName: driver.name,
          assignedDriverPhone: driver.phone,
          orderStatus: order.orderStatus === "pending" ? "confirmed" : order.orderStatus,
          timeline: {
            create: {
              status: "Driver Assigned",
              time: timeStr,
              note: `Assigned to ${driver.name} (${driver.vehicle})`,
            },
          },
        },
        include: { items: true, timeline: { orderBy: { id: "asc" } } },
      });
    });

    return res.status(200).json({ success: true, order: formatOrder(updated) });
  } catch (err) {
    return next(err);
  }
};

// --- PRODUCTS ---
export const getAdminProducts = async (req, res, next) => {
  try {
    const products = await prisma.product.findMany({ orderBy: { createdAt: "desc" } });
    return res.status(200).json({ success: true, products });
  } catch (err) {
    return next(err);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      category,
      price,
      unit,
      weight,
      stock,
      description,
      origin,
      freshness,
      storage,
      image,
    } = req.body || {};

    const numPrice = Number(price);
    const numStock = Number(stock ?? 0);

    if (!String(name || "").trim() || !String(category || "").trim() || !String(unit || "").trim()) {
      return res.status(400).json({ success: false, message: "Name, category, and unit are required" });
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0 || !Number.isInteger(numStock) || numStock < 0) {
      return res.status(400).json({ success: false, message: "Valid positive price and non-negative integer stock are required" });
    }

    const product = await prisma.product.create({
      data: {
        id: `prod-${Date.now()}`,
        name: String(name).trim(),
        category: String(category).trim(),
        price: numPrice,
        unit: String(unit).trim(),
        weight: weight ? String(weight).trim() : null,
        stock: numStock,
        image: image || "/images/whole_chicken.jpg",
        description: description ? String(description).trim() : null,
        origin: origin ? String(origin).trim() : null,
        freshness: freshness ? String(freshness).trim() : null,
        storage: storage ? String(storage).trim() : null,
        isAvailable: numStock > 0,
      },
    });

    return res.status(201).json({ success: true, product });
  } catch (err) {
    return next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const body = req.body || {};
    const data = {};
    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.category !== undefined) data.category = String(body.category).trim();
    if (body.unit !== undefined) data.unit = String(body.unit).trim();
    if (body.weight !== undefined) data.weight = String(body.weight).trim();
    if (body.description !== undefined) data.description = String(body.description).trim();
    if (body.origin !== undefined) data.origin = String(body.origin).trim();
    if (body.freshness !== undefined) data.freshness = String(body.freshness).trim();
    if (body.storage !== undefined) data.storage = String(body.storage).trim();
    if (body.isAvailable !== undefined) data.isAvailable = Boolean(body.isAvailable);

    if (body.price !== undefined) {
      const numPrice = Number(body.price);
      if (!Number.isFinite(numPrice) || numPrice <= 0) {
        return res.status(400).json({ success: false, message: "Price must be greater than 0" });
      }
      data.price = numPrice;
    }

    if (body.stock !== undefined) {
      const numStock = Number(body.stock);
      if (!Number.isInteger(numStock) || numStock < 0) {
        return res.status(400).json({ success: false, message: "Stock must be a non-negative integer" });
      }
      data.stock = numStock;
    }

    const product = await prisma.product.update({ where: { id }, data });
    return res.status(200).json({ success: true, product });
  } catch (err) {
    return next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    await prisma.product.delete({ where: { id } });
    return res.status(200).json({ success: true, message: "Product deleted" });
  } catch (err) {
    return next(err);
  }
};

// --- INVENTORY ---
export const getInventory = async (req, res, next) => {
  try {
    const inventory = await prisma.inventoryItem.findMany({ orderBy: { id: "asc" } });
    return res.status(200).json({ success: true, inventory });
  } catch (err) {
    return next(err);
  }
};

export const createInventoryItem = async (req, res, next) => {
  try {
    const { name, category, unit, available, minThreshold } = req.body || {};
    const numAvail = Number(available);
    const numMin = Number(minThreshold);

    if (!String(name || "").trim() || !String(category || "").trim() || !String(unit || "").trim()) {
      return res.status(400).json({ success: false, message: "Name, category, and unit are required" });
    }
    if (!Number.isFinite(numAvail) || numAvail < 0 || !Number.isFinite(numMin) || numMin < 1) {
      return res.status(400).json({ success: false, message: "Valid available quantity and minThreshold >= 1 required" });
    }

    const item = await prisma.inventoryItem.create({
      data: {
        id: `inv-${Date.now()}`,
        name: String(name).trim(),
        category: String(category).trim(),
        unit: String(unit).trim(),
        available: numAvail,
        reserved: 0,
        minThreshold: numMin,
        status: numAvail <= numMin ? "Low Stock" : "Good",
      },
    });

    return res.status(201).json({ success: true, item });
  } catch (err) {
    return next(err);
  }
};

export const adjustInventoryStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const newQty = Number(req.body?.available);
    const reason = String(req.body?.reason || "Routine Stock Adjustment").trim();

    if (!Number.isFinite(newQty) || newQty < 0) {
      return res.status(400).json({ success: false, message: "Valid non-negative quantity required" });
    }

    const item = await prisma.$transaction(async (tx) => {
      const existing = await tx.inventoryItem.findUnique({ where: { id } });
      if (!existing) {
        const err = new Error("Inventory item not found");
        err.statusCode = 404;
        throw err;
      }

      const updated = await tx.inventoryItem.update({
        where: { id },
        data: {
          available: newQty,
          status: newQty <= existing.minThreshold ? "Low Stock" : "Good",
        },
      });

      await tx.stockMovement.create({
        data: {
          inventoryItemId: id,
          previousQty: existing.available,
          newQty,
          reason,
        },
      });

      return updated;
    });

    return res.status(200).json({ success: true, item });
  } catch (err) {
    return next(err);
  }
};

// --- BATCHES ---
export const getBatches = async (req, res, next) => {
  try {
    const batches = await prisma.batch.findMany({ orderBy: { createdAt: "desc" } });
    return res.status(200).json({ success: true, batches });
  } catch (err) {
    return next(err);
  }
};

export const createBatch = async (req, res, next) => {
  try {
    const { shed, breed, arrivalDate, initialBirds, currentLiveCount, ageDays, avgWeightKg, status, notes } =
      req.body || {};

    const numInit = Number(initialBirds);
    const numLive = Number(currentLiveCount);
    const numAge = Number(ageDays);
    const numWeight = Number(avgWeightKg);

    if (!String(shed || "").trim() || !String(breed || "").trim() || !String(arrivalDate || "").trim()) {
      return res.status(400).json({ success: false, message: "Shed, breed, and arrivalDate are required" });
    }
    if (!Number.isInteger(numInit) || numInit < 1 || !Number.isInteger(numLive) || numLive < 0) {
      return res.status(400).json({ success: false, message: "Valid initialBirds and currentLiveCount required" });
    }

    const mortality = Math.max(0, numInit - numLive);
    const mortalityRate = `${((mortality / numInit) * 100).toFixed(1)}%`;

    const batch = await prisma.batch.create({
      data: {
        id: `BATCH-${Date.now().toString().slice(-6)}`,
        shed: String(shed).trim(),
        breed: String(breed).trim(),
        arrivalDate: String(arrivalDate).trim(),
        initialBirds: numInit,
        currentLiveCount: numLive,
        mortality,
        mortalityRate,
        ageDays: Number.isInteger(numAge) && numAge >= 1 ? numAge : 1,
        avgWeightKg: Number.isFinite(numWeight) && numWeight >= 0 ? numWeight : 0.12,
        status: status ? String(status).trim() : "Brooding / Nursery",
        notes: notes ? String(notes).trim() : null,
      },
    });

    return res.status(201).json({ success: true, batch });
  } catch (err) {
    return next(err);
  }
};

export const updateBatch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await prisma.batch.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Batch not found" });
    }

    const body = req.body || {};
    const numInit = body.initialBirds !== undefined ? Number(body.initialBirds) : existing.initialBirds;
    const numLive =
      body.currentLiveCount !== undefined ? Number(body.currentLiveCount) : existing.currentLiveCount;

    if (!Number.isInteger(numInit) || numInit < 1 || !Number.isInteger(numLive) || numLive < 0) {
      return res.status(400).json({ success: false, message: "Valid bird counts required" });
    }

    const mortality = Math.max(0, numInit - numLive);
    const mortalityRate = `${((mortality / numInit) * 100).toFixed(1)}%`;

    const batch = await prisma.batch.update({
      where: { id },
      data: {
        shed: body.shed !== undefined ? String(body.shed).trim() : existing.shed,
        breed: body.breed !== undefined ? String(body.breed).trim() : existing.breed,
        arrivalDate: body.arrivalDate !== undefined ? String(body.arrivalDate).trim() : existing.arrivalDate,
        initialBirds: numInit,
        currentLiveCount: numLive,
        mortality,
        mortalityRate,
        ageDays: body.ageDays !== undefined ? Number(body.ageDays) : existing.ageDays,
        avgWeightKg: body.avgWeightKg !== undefined ? Number(body.avgWeightKg) : existing.avgWeightKg,
        status: body.status !== undefined ? String(body.status).trim() : existing.status,
        notes: body.notes !== undefined ? String(body.notes).trim() : existing.notes,
      },
    });

    return res.status(200).json({ success: true, batch });
  } catch (err) {
    return next(err);
  }
};

// --- PURCHASES & EXPENSES ---
export const getPurchases = async (req, res, next) => {
  try {
    const purchases = await prisma.purchase.findMany({ orderBy: { createdAt: "desc" } });
    return res.status(200).json({ success: true, purchases });
  } catch (err) {
    return next(err);
  }
};

export const createPurchase = async (req, res, next) => {
  try {
    const { supplier, item, category, quantity, unit, unitCost } = req.body || {};
    const numQty = Number(quantity);
    const numCost = Number(unitCost);

    if (!String(supplier || "").trim() || !String(item || "").trim() || !String(unit || "").trim()) {
      return res.status(400).json({ success: false, message: "Supplier, item, and unit are required" });
    }
    if (!Number.isFinite(numQty) || numQty <= 0 || !Number.isFinite(numCost) || numCost <= 0) {
      return res.status(400).json({ success: false, message: "Quantity and unitCost must be greater than 0" });
    }

    const purchase = await prisma.purchase.create({
      data: {
        id: `PUR-${Date.now().toString().slice(-6)}`,
        date: new Date().toISOString().split("T")[0],
        supplier: String(supplier).trim(),
        item: String(item).trim(),
        category: String(category || "Feed").trim(),
        quantity: numQty,
        unit: String(unit).trim(),
        unitCost: numCost,
        total: numQty * numCost,
        paymentStatus: "Paid",
      },
    });

    return res.status(201).json({ success: true, purchase });
  } catch (err) {
    return next(err);
  }
};

export const getExpenses = async (req, res, next) => {
  try {
    const expenses = await prisma.expense.findMany({ orderBy: { createdAt: "desc" } });
    return res.status(200).json({ success: true, expenses });
  } catch (err) {
    return next(err);
  }
};

export const createExpense = async (req, res, next) => {
  try {
    const { category, title, amount, notes } = req.body || {};
    const numAmount = Number(amount);

    if (!String(title || "").trim() || !Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: "Title and positive amount are required" });
    }

    const expense = await prisma.expense.create({
      data: {
        id: `EXP-${Date.now().toString().slice(-6)}`,
        date: new Date().toISOString().split("T")[0],
        category: String(category || "Utilities & Cold Chain").trim(),
        title: String(title).trim(),
        amount: numAmount,
        notes: notes ? String(notes).trim() : null,
      },
    });

    return res.status(201).json({ success: true, expense });
  } catch (err) {
    return next(err);
  }
};

// --- CUSTOMERS & DRIVERS ---
export const getCustomers = async (req, res, next) => {
  try {
    const customers = await prisma.customer.findMany({ orderBy: { lifetimeSpend: "desc" } });
    return res.status(200).json({ success: true, customers });
  } catch (err) {
    return next(err);
  }
};

export const getDrivers = async (req, res, next) => {
  try {
    const drivers = await prisma.driver.findMany({ orderBy: { id: "asc" } });
    return res.status(200).json({ success: true, drivers });
  } catch (err) {
    return next(err);
  }
};

export const createDriver = async (req, res, next) => {
  try {
    const { name, phone, vehicle } = req.body || {};
    if (!String(name || "").trim() || !String(phone || "").trim() || !String(vehicle || "").trim()) {
      return res.status(400).json({ success: false, message: "Name, phone, and vehicle are required" });
    }

    const driver = await prisma.driver.create({
      data: {
        id: `drv-${Date.now()}`,
        name: String(name).trim(),
        phone: String(phone).trim(),
        vehicle: String(vehicle).trim(),
        status: "Available",
      },
    });

    return res.status(201).json({ success: true, driver });
  } catch (err) {
    return next(err);
  }
};

// --- SETTINGS & REPORTS ---
export const updateAdminSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const data = {};

    if (body.farmName !== undefined) data.farmName = String(body.farmName).trim();
    if (body.tagline !== undefined) data.tagline = String(body.tagline).trim();
    if (body.phone !== undefined) data.phone = String(body.phone).trim();
    if (body.whatsapp !== undefined) data.whatsapp = String(body.whatsapp).trim();
    if (body.email !== undefined) data.email = String(body.email).trim();
    if (body.farmAddress !== undefined) data.farmAddress = String(body.farmAddress).trim();
    if (body.operatingHours !== undefined) data.operatingHours = String(body.operatingHours).trim();
    if (body.allowCOD !== undefined) data.allowCOD = Boolean(body.allowCOD);
    if (body.allowUPI !== undefined) data.allowUPI = Boolean(body.allowUPI);
    if (body.allowOnlineGateway !== undefined) data.allowOnlineGateway = Boolean(body.allowOnlineGateway);
    if (body.deliveryRadiusKm !== undefined) data.deliveryRadiusKm = Math.max(1, Number(body.deliveryRadiusKm));
    if (body.freeDeliveryThreshold !== undefined)
      data.freeDeliveryThreshold = Math.max(0, Number(body.freeDeliveryThreshold));
    if (body.deliveryFee !== undefined) data.deliveryFee = Math.max(0, Number(body.deliveryFee));

    const updated = await prisma.appSettings.update({
      where: { id: 1 },
      data,
    });

    const { mapCenterLat, mapCenterLng, ...rest } = updated;
    return res.status(200).json({
      success: true,
      settings: {
        ...rest,
        mapCenter: { lat: mapCenterLat, lng: mapCenterLng },
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const getAdminReports = async (req, res, next) => {
  try {
    const [orders, purchases, expenses, batches, inventory, categoryFeedback] = await Promise.all([
      prisma.order.findMany(),
      prisma.purchase.findMany(),
      prisma.expense.findMany(),
      prisma.batch.findMany(),
      prisma.inventoryItem.findMany(),
      prisma.categoryFeedback.findMany({ orderBy: { createdAt: "desc" } }),
    ]);

    const nonCancelled = orders.filter((o) => o.orderStatus !== "cancelled");
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
    const totalSuppliesCost = purchases.reduce((sum, p) => sum + p.total, 0);
    const totalOperatingExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalLiveBirds = batches.reduce((sum, b) => sum + b.currentLiveCount, 0);
    const lowStockCount = inventory.filter((i) => i.status === "Low Stock").length;

    return res.status(200).json({
      success: true,
      summary: {
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.orderStatus === "pending").length,
        deliveredOrders: orders.filter((o) => o.orderStatus === "delivered").length,
        totalRevenue,
        totalSuppliesCost,
        totalOperatingExpenses,
        totalRecordedOutflow: totalSuppliesCost + totalOperatingExpenses,
        estimatedGrossMargin: Math.max(0, totalRevenue - totalSuppliesCost * 0.4),
        totalLiveBirds,
        lowStockCount,
        categoryFeedbackCount: categoryFeedback.length,
      },
      categoryFeedback,
    });
  } catch (err) {
    return next(err);
  }
};
