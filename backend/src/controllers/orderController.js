import { prisma } from "../config/database.js";

const formatOrderResponse = (order) => {
  const { lat, lng, ...rest } = order;
  return {
    ...rest,
    coordinates: lat != null && lng != null ? { lat, lng } : null,
  };
};

export const createOrder = async (req, res, next) => {
  try {
    const {
      name,
      phone,
      email,
      address,
      landmark,
      instructions,
      deliverySlot,
      cutPreference,
      skinPreference,
      addressType,
      paymentMethod,
      items,
    } = req.body || {};

    const cleanName = String(name || "").trim();
    const rawDigits = String(phone || "").replace(/[^0-9]/g, "");
    const cleanAddress = String(address || "").trim();

    if (!cleanName || rawDigits.length < 10 || !cleanAddress) {
      return res.status(400).json({
        success: false,
        message: "Name, valid 10-digit phone, and delivery address are required",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order must contain at least one item",
      });
    }

    const formattedPhone = `+91 ${rawDigits.slice(-10)}`;
    const chosenPayment = paymentMethod || "Cash On Delivery";
    const allowedPaymentMethods = ["Cash On Delivery", "UPI On Delivery", "Verified Online Gateway"];
    if (!allowedPaymentMethods.includes(chosenPayment)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported payment method",
      });
    }
    // No payment provider is integrated. A client-selected method cannot prove payment.
    const paymentStatus = "Pending";
    const orderNumber = `TVF-${Math.floor(10000 + Math.random() * 90000)}`;
    const currentTime = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const createdOrder = await prisma.$transaction(async (tx) => {
      const settings = await tx.appSettings.findUnique({ where: { id: 1 } });
      const freeThreshold = settings?.freeDeliveryThreshold ?? 750;
      const baseDeliveryFee = settings?.deliveryFee ?? 40;

      const orderItemsData = [];
      let subtotal = 0;

      for (const reqItem of items) {
        const qty = Number(reqItem.quantity);
        if (!reqItem.productId || !Number.isInteger(qty) || qty <= 0) {
          const err = new Error("Each item must have a valid productId and positive integer quantity");
          err.statusCode = 400;
          throw err;
        }

        const product = await tx.product.findUnique({
          where: { id: reqItem.productId },
        });

        if (!product || !product.isAvailable || product.stock < qty) {
          const err = new Error(
            `Insufficient stock for ${product ? product.name : reqItem.productId}`
          );
          err.statusCode = 400;
          throw err;
        }

        const newStock = product.stock - qty;
        await tx.product.update({
          where: { id: product.id },
          data: {
            stock: newStock,
            isAvailable: newStock > 0,
          },
        });

        subtotal += product.price * qty;
        orderItemsData.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: qty,
        });
      }

      const deliveryFee = subtotal === 0 || subtotal >= freeThreshold ? 0 : baseDeliveryFee;
      const total = subtotal + deliveryFee;
      const todayStr = new Date().toISOString().split("T")[0];

      const existingCustomer = await tx.customer.findUnique({
        where: { phone: formattedPhone },
      });

      let customerRecord;
      if (existingCustomer) {
        customerRecord = await tx.customer.update({
          where: { id: existingCustomer.id },
          data: {
            name: cleanName,
            email: email || existingCustomer.email,
            address: cleanAddress,
            totalOrders: existingCustomer.totalOrders + 1,
            lifetimeSpend: existingCustomer.lifetimeSpend + total,
            lastOrderDate: todayStr,
          },
        });
      } else {
        customerRecord = await tx.customer.create({
          data: {
            id: `CUST-${Date.now().toString().slice(-6)}`,
            name: cleanName,
            phone: formattedPhone,
            email: email || "customer@villagefarm.in",
            address: cleanAddress,
            totalOrders: 1,
            lifetimeSpend: total,
            lastOrderDate: todayStr,
          },
        });
      }

      return tx.order.create({
        data: {
          id: orderNumber,
          customerId: customerRecord.id,
          customerName: cleanName,
          customerPhone: formattedPhone,
          deliveryAddress: cleanAddress,
          landmark: landmark || "",
          instructions: instructions || "Standard farm delivery",
          deliverySlot: deliverySlot || "Morning Batch (7:00 AM – 10:00 AM)",
          cutPreference: cutPreference || "Normal Curry Cut",
          skinPreference: skinPreference || "Skinless",
          addressType: addressType || "Home",
          subtotal,
          deliveryFee,
          total,
          paymentMethod: chosenPayment,
          paymentStatus,
          orderStatus: "pending",
          assignedDriverName: "Unassigned",
          assignedDriverPhone: "",
          estimatedDeliveryTime: "60-90 mins",
          lat: 12.92 + (Math.random() - 0.5) * 0.05,
          lng: 77.67 + (Math.random() - 0.5) * 0.05,
          items: { create: orderItemsData },
          timeline: {
            create: [
              {
                status: "Placed",
                time: currentTime,
                note: `Order received via website (${chosenPayment})`,
              },
            ],
          },
        },
        include: {
          items: true,
          timeline: true,
        },
      });
    });

    return res.status(201).json({
      success: true,
      order: formatOrderResponse(createdOrder),
    });
  } catch (err) {
    return next(err);
  }
};

export const trackOrder = async (req, res, next) => {
  try {
    const rawQuery = String(req.query.query || "").trim().replace(/^#/, "");
    if (!rawQuery) {
      return res.status(400).json({
        success: false,
        message: "Order ID or phone number is required",
      });
    }

    const digitsOnly = rawQuery.replace(/[^0-9]/g, "");

    let order = await prisma.order.findUnique({
      where: { id: rawQuery.toUpperCase() },
      include: { items: true, timeline: true },
    });

    if (!order && digitsOnly.length >= 10) {
      const phoneSuffix = digitsOnly.slice(-10);
      order = await prisma.order.findFirst({
        where: {
          customerPhone: { contains: phoneSuffix },
        },
        orderBy: { orderDate: "desc" },
        include: { items: true, timeline: true },
      });
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order "${rawQuery}" not found`,
      });
    }

    return res.status(200).json({
      success: true,
      order: formatOrderResponse(order),
    });
  } catch (err) {
    return next(err);
  }
};
