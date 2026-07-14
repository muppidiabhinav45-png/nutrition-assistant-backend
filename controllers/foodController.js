const FoodEntry = require("../models/FoodEntry");

const {
  analyzeFood,
  analyzeFoodByFdcId,
} = require("../services/foodNutritionService");


// ======================================================
// ADD FOOD ENTRY
// ======================================================

const addFoodEntry = async (req, res) => {
  try {
    const {
      foodName,
      quantity,
      mealType,
      calories,
      protein,
      carbohydrates,
      fat,
    } = req.body;

    if (
      !foodName ||
      quantity == null ||
      !mealType ||
      calories == null ||
      protein == null ||
      carbohydrates == null ||
      fat == null
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all food details",
      });
    }

    const foodEntry = await FoodEntry.create({
      user: req.user._id,
      foodName,
      quantity,
      mealType,
      calories,
      protein,
      carbohydrates,
      fat,
    });

    return res.status(201).json({
      success: true,
      message: "Food entry added successfully",
      foodEntry,
    });
  } catch (error) {
    console.error(
      "Add food entry error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// ======================================================
// GET TODAY'S FOOD ENTRIES
// ======================================================

const getTodayFoodEntries = async (req, res) => {
  try {
    const startOfDay = new Date();

    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();

    endOfDay.setHours(24, 0, 0, 0);

    const foodEntries = await FoodEntry.find({
      user: req.user._id,

      loggedAt: {
        $gte: startOfDay,
        $lt: endOfDay,
      },
    }).sort({
      loggedAt: -1,
    });

    const totals = foodEntries.reduce(
      (result, entry) => {
        result.calories +=
          Number(entry.calories) || 0;

        result.protein +=
          Number(entry.protein) || 0;

        result.carbohydrates +=
          Number(entry.carbohydrates) || 0;

        result.fat +=
          Number(entry.fat) || 0;

        return result;
      },
      {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
      }
    );

    return res.status(200).json({
      success: true,

      message:
        "Today's food entries retrieved successfully",

      totalEntries: foodEntries.length,

      totals,

      foodEntries,
    });
  } catch (error) {
    console.error(
      "Get food entries error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// ======================================================
// DELETE FOOD ENTRY
// ======================================================

const deleteFoodEntry = async (req, res) => {
  try {
    const foodEntry = await FoodEntry.findOne({
      _id: req.params.id,

      user: req.user._id,
    });

    if (!foodEntry) {
      return res.status(404).json({
        success: false,
        message: "Food entry not found",
      });
    }

    await foodEntry.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Food entry deleted successfully",
    });
  } catch (error) {
    console.error(
      "Delete food entry error:",
      error.message
    );

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// ======================================================
// ANALYZE FOOD USING SEARCH QUERY
// ======================================================

const analyzeFoodEntry = async (req, res) => {
  try {
    const {
      foodName,
      quantity,
      unit = "g",
    } = req.body;

    if (
      !foodName ||
      quantity == null
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Please provide food name and quantity",
      });
    }

    const numericQuantity =
      Number(quantity);

    if (
      !Number.isFinite(numericQuantity) ||
      numericQuantity <= 0
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Quantity must be greater than zero",
      });
    }

    const nutrition =
      await analyzeFood(
        foodName,
        numericQuantity,
        unit
      );

    return res.status(200).json({
      success: true,

      message:
        "Food analyzed successfully",

      requiresConfirmation:
        nutrition.match?.confidence !== "high",

      nutrition,
    });
  } catch (error) {
    console.error(
      "Food analysis error:",
      error.message
    );

    if (
      error.message === "Food not found"
    ) {
      return res.status(404).json({
        success: false,
        message: "Food not found",
      });
    }

    if (
      error.message ===
        "Quantity must be greater than zero" ||
      error.message.startsWith(
        "Unsupported unit"
      ) ||
      error.message.startsWith(
        "Serving weight unavailable"
      )
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,

      message:
        "Unable to analyze food",

      error: error.message,
    });
  }
};


// ======================================================
// ANALYZE USER-SELECTED FOOD USING FDC ID
// ======================================================

const analyzeSelectedFood = async (
  req,
  res
) => {
  try {
    const {
      fdcId,
      quantity,
      unit = "g",
      originalFoodName = "",
    } = req.body;

    if (
      fdcId == null ||
      quantity == null
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Please provide FDC ID and quantity",
      });
    }

    const numericFdcId =
      Number(fdcId);

    const numericQuantity =
      Number(quantity);

    if (
      !Number.isFinite(numericFdcId) ||
      numericFdcId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid FDC ID",
      });
    }

    if (
      !Number.isFinite(numericQuantity) ||
      numericQuantity <= 0
    ) {
      return res.status(400).json({
        success: false,

        message:
          "Quantity must be greater than zero",
      });
    }

    const nutrition =
      await analyzeFoodByFdcId(
        numericFdcId,
        numericQuantity,
        unit,
        originalFoodName
      );

    return res.status(200).json({
      success: true,

      message:
        "Selected food analyzed successfully",

      requiresConfirmation: false,

      nutrition,
    });
  } catch (error) {
    console.error(
      "Selected food analysis error:",
      error.message
    );

    if (
      error.message === "Invalid FDC ID" ||
      error.message === "Food not found" ||
      error.message ===
        "Quantity must be greater than zero" ||
      error.message.startsWith(
        "Unsupported unit"
      ) ||
      error.message.startsWith(
        "Serving weight unavailable"
      )
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,

      message:
        "Unable to analyze selected food",

      error: error.message,
    });
  }
};


// ======================================================
// EXPORT CONTROLLER FUNCTIONS
// ======================================================

module.exports = {
  addFoodEntry,
  getTodayFoodEntries,
  deleteFoodEntry,
  analyzeFoodEntry,
  analyzeSelectedFood,
};