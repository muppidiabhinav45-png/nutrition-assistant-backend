const NutritionProfile = require("../models/NutritionProfile");
const calculateNutritionTargets = require("../services/nutritionCalculator");

// Create or update the logged-in user's nutrition profile
const createOrUpdateProfile = async (req, res) => {
  try {
    const {
      age,
      gender,
      height,
      weight,
      activityLevel,
      fitnessGoal,
      dietaryPreference,
    } = req.body;

    // Check if all required fields are provided
    if (
      !age ||
      !gender ||
      !height ||
      !weight ||
      !activityLevel ||
      !fitnessGoal ||
      !dietaryPreference
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all nutrition profile details",
      });
    }

    // Check whether the user already has a nutrition profile
    let profile = await NutritionProfile.findOne({
      user: req.user._id,
    });

    // Update existing profile
    if (profile) {
      profile.age = age;
      profile.gender = gender;
      profile.height = height;
      profile.weight = weight;
      profile.activityLevel = activityLevel;
      profile.fitnessGoal = fitnessGoal;
      profile.dietaryPreference = dietaryPreference;

      await profile.save();

      return res.status(200).json({
        success: true,
        message: "Nutrition profile updated successfully",
        profile,
      });
    }

    // Create new nutrition profile
    profile = await NutritionProfile.create({
      user: req.user._id,
      age,
      gender,
      height,
      weight,
      activityLevel,
      fitnessGoal,
      dietaryPreference,
    });

    return res.status(201).json({
      success: true,
      message: "Nutrition profile created successfully",
      profile,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Get the logged-in user's nutrition profile
const getProfile = async (req, res) => {
  try {
    // Find the nutrition profile belonging to logged-in user
    const profile = await NutritionProfile.findOne({
      user: req.user._id,
    });

    // Check whether profile exists
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Nutrition profile not found",
      });
    }

    // Calculate personalized nutrition targets
    const nutritionTargets = calculateNutritionTargets(profile);

    // Return profile and calculated nutrition targets
    return res.status(200).json({
      success: true,
      message: "Nutrition profile retrieved successfully",
      profile,
      nutritionTargets,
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
  createOrUpdateProfile,
  getProfile,
};