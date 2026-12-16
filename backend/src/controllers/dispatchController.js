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

export const getDispatchOverview = async (req, res, next) => {
  try {
    const [orders, drivers] = await Promise.all([
      prisma.order.findMany({
        orderBy: { orderDate: "desc" },
        include: { items: true, timeline: { orderBy: { id: "asc" } } },
      }),
      prisma.driver.findMany({ orderBy: { id: "asc" } }),
    ]);

    return res.status(200).json({
      success: true,
      orders: orders.map(formatOrder),
      drivers,
    });
  } catch (err) {
    return next(err);
  }
};

export const dispatchAssignDriver = async (req, res, next) => {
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

export const dispatchUpdateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const status = String(req.body?.status || "").trim();
    const note = String(req.body?.note || "").trim();

    if (!VALID_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status" });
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
