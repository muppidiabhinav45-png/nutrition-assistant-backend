const NutritionProfile = require("../models/NutritionProfile");
const FoodEntry = require("../models/FoodEntry");
const calculateNutritionTargets = require("../services/nutritionCalculator");

// Get daily nutrition dashboard summary
const getDailySummary = async (req, res) => {
  try {
    // Find logged-in user's nutrition profile
    const profile = await NutritionProfile.findOne({
      user: req.user._id,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Nutrition profile not found",
      });
    }

    // Calculate personalized nutrition targets
    const nutritionTargets = calculateNutritionTargets(profile);

    // Get beginning of today
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // Get beginning of tomorrow
    const endOfDay = new Date();
    endOfDay.setHours(24, 0, 0, 0);

    // Find today's food entries
    const foodEntries = await FoodEntry.find({
      user: req.user._id,
      loggedAt: {
        $gte: startOfDay,
        $lt: endOfDay,
      },
    });

    // Calculate consumed nutrition
    const consumed = foodEntries.reduce(
      (totals, entry) => {
        totals.calories += entry.calories;
        totals.protein += entry.protein;
        totals.carbohydrates += entry.carbohydrates;
        totals.fat += entry.fat;

        return totals;
      },
      {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
      }
    );

    // Calculate remaining targets
    const remaining = {
      calories: Math.max(
        nutritionTargets.targetCalories - consumed.calories,
        0
      ),

      protein: Math.max(
        nutritionTargets.proteinTarget - consumed.protein,
        0
      ),
    };

    // Calculate progress percentages
    const progress = {
      calories: Math.round(
        (consumed.calories / nutritionTargets.targetCalories) * 100
      ),

      protein: Math.round(
        (consumed.protein / nutritionTargets.proteinTarget) * 100
      ),
    };

    return res.status(200).json({
      success: true,
      message: "Daily nutrition summary retrieved successfully",

      targets: nutritionTargets,

      consumed,

      remaining,

      progress,

      totalFoodEntries: foodEntries.length,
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
  getDailySummary,
};