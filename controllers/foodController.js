const FoodEntry = require("../models/FoodEntry");

// Add a new food entry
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
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Get today's food entries and nutrition totals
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
    }).sort({ loggedAt: -1 });

    const totals = foodEntries.reduce(
      (result, entry) => {
        result.calories += entry.calories;
        result.protein += entry.protein;
        result.carbohydrates += entry.carbohydrates;
        result.fat += entry.fat;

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
      message: "Today's food entries retrieved successfully",
      totalEntries: foodEntries.length,
      totals,
      foodEntries,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Delete a food entry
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
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = {
  addFoodEntry,
  getTodayFoodEntries,
  deleteFoodEntry,
};