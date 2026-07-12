const mongoose = require("mongoose");

const nutritionProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    age: {
      type: Number,
      required: true,
      min: 13,
      max: 120,
    },

    gender: {
      type: String,
      required: true,
      enum: ["male", "female", "other"],
    },

    height: {
      type: Number,
      required: true,
      min: 50,
      max: 300,
    },

    weight: {
      type: Number,
      required: true,
      min: 20,
      max: 500,
    },

    activityLevel: {
      type: String,
      required: true,
      enum: [
        "sedentary",
        "lightly_active",
        "moderately_active",
        "very_active",
      ],
    },

    fitnessGoal: {
      type: String,
      required: true,
      enum: [
        "weight_loss",
        "maintenance",
        "muscle_gain",
      ],
    },

    dietaryPreference: {
      type: String,
      required: true,
      enum: [
        "vegetarian",
        "non_vegetarian",
        "vegan",
      ],
    },
  },
  {
    timestamps: true,
  }
);

const NutritionProfile = mongoose.model(
  "NutritionProfile",
  nutritionProfileSchema
);

module.exports = NutritionProfile;