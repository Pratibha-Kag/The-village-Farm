import { prisma } from "../config/database.js";

export const getStoreProducts = async (req, res, next) => {
  try {
    const category = String(req.query.category || "").trim();
    const search = String(req.query.search || "").trim().toLowerCase();
    const sort = String(req.query.sort || "popularity").trim();

    let products = await prisma.product.findMany();

    if (category && category.toLowerCase() !== "all") {
      products = products.filter(
        (p) => p.category.toLowerCase() === category.toLowerCase()
      );
    }

    if (search) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          (p.description || "").toLowerCase().includes(search)
      );
    }

    if (sort === "price-low") {
      products.sort((a, b) => a.price - b.price);
    } else if (sort === "price-high") {
      products.sort((a, b) => b.price - a.price);
    } else if (sort === "rating") {
      products.sort((a, b) => b.rating - a.rating);
    } else {
      products.sort(
        (a, b) => Number(b.isPopular) - Number(a.isPopular) || b.reviewsCount - a.reviewsCount
      );
    }

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (err) {
    return next(err);
  }
};

export const getStoreSettings = async (req, res, next) => {
  try {
    const row = await prisma.appSettings.findUnique({ where: { id: 1 } });
    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Farm settings not initialized",
      });
    }

    const { mapCenterLat, mapCenterLng, ...rest } = row;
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

export const submitCategoryFeedback = async (req, res, next) => {
  try {
    const category = String(req.body?.category || "").trim();
    const contact = req.body?.contact ? String(req.body.contact).trim() : null;
    const voted = req.body?.voted !== undefined ? Boolean(req.body.voted) : true;

    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Category is required",
      });
    }

    const feedback = await prisma.categoryFeedback.create({
      data: {
        category,
        voted,
        contact,
      },
    });

    return res.status(201).json({
      success: true,
      feedback,
    });
  } catch (err) {
    return next(err);
  }
};
