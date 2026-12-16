import { prisma } from "../config/database.js";

const VALID_DRIVER_STATUSES = ["in_transit", "delivered", "cancelled"];

const STATUS_LABELS = {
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

export const getDriverOrders = async (req, res, next) => {
  try {
    const driverId =
      req.user.role === "DRIVER"
        ? req.user.driverId
        : String(req.query.driverId || req.user.driverId || "drv-1").trim();

    if (!driverId) {
      return res.status(400).json({
        success: false,
        message: "Driver profile is not linked to this account",
      });
    }

    const [driver, orders] = await Promise.all([
      prisma.driver.findUnique({ where: { id: driverId } }),
      prisma.order.findMany({
        where: { assignedDriverId: driverId },
        orderBy: { orderDate: "desc" },
        include: { items: true, timeline: { orderBy: { id: "asc" } } },
      }),
    ]);

    if (!driver) {
      return res.status(404).json({ success: false, message: "Driver not found" });
    }

    return res.status(200).json({
      success: true,
      driver,
      orders: orders.map(formatOrder),
    });
  } catch (err) {
    return next(err);
  }
};

export const updateDriverDeliveryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const status = String(req.body?.status || "").trim();
    const note = String(req.body?.note || "").trim();
    const paymentCollected = req.body?.paymentCollected === true;

    if (!VALID_DRIVER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid driver delivery status",
      });
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id } });
      if (!existing) {
        const err = new Error("Order not found");
        err.statusCode = 404;
        throw err;
      }

      if (
        req.user.role === "DRIVER" &&
        (!req.user.driverId || existing.assignedDriverId !== req.user.driverId)
      ) {
        const err = new Error("You can only update orders assigned to your linked driver profile");
        err.statusCode = 403;
        throw err;
      }

      if (
        status === "delivered" &&
        ["Cash On Delivery", "UPI On Delivery"].includes(existing.paymentMethod) &&
        !paymentCollected
      ) {
        const err = new Error("Confirm collection of the due payment before completing this delivery");
        err.statusCode = 400;
        throw err;
      }

      const updatedOrder = await tx.order.update({
        where: { id },
        data: {
          orderStatus: status,
          deliveredAt: status === "delivered" ? timeStr : existing.deliveredAt,
          paymentStatus:
            status === "delivered" &&
            existing.paymentMethod !== "Verified Online Gateway" &&
            paymentCollected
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

      let updatedDriver = null;
      if (status === "delivered" && existing.assignedDriverId) {
        const drv = await tx.driver.findUnique({ where: { id: existing.assignedDriverId } });
        if (drv) {
          updatedDriver = await tx.driver.update({
            where: { id: drv.id },
            data: {
              activeDeliveries: Math.max(0, drv.activeDeliveries - 1),
              completedToday: drv.completedToday + 1,
            },
          });
        }
      }

      return { updatedOrder, updatedDriver };
    });

    return res.status(200).json({
      success: true,
      order: formatOrder(result.updatedOrder),
      driver: result.updatedDriver,
    });
  } catch (err) {
    return next(err);
  }
};
