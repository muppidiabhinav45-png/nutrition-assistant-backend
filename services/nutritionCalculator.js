const calculateNutritionTargets = (profile) => {
  const {
    age,
    gender,
    height,
    weight,
    activityLevel,
    fitnessGoal,
  } = profile;

  // Calculate BMR using Mifflin-St Jeor Equation
  let bmr;

  if (gender === "male") {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else if (gender === "female") {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 78;
  }

  // Activity multipliers
  const activityMultipliers = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
  };

  const activityMultiplier =
    activityMultipliers[activityLevel];

  // Calculate TDEE
  const tdee = bmr * activityMultiplier;

  // Adjust calories according to fitness goal
  let targetCalories = tdee;

  if (fitnessGoal === "weight_loss") {
    targetCalories = tdee - 500;
  } else if (fitnessGoal === "muscle_gain") {
    targetCalories = tdee + 300;
  }

  // Calculate protein target
  let proteinPerKg = 1.6;

  if (fitnessGoal === "weight_loss") {
    proteinPerKg = 1.8;
  } else if (fitnessGoal === "muscle_gain") {
    proteinPerKg = 2.0;
  }

  const proteinTarget = weight * proteinPerKg;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetCalories: Math.round(targetCalories),
    proteinTarget: Math.round(proteinTarget),
  };
};

module.exports = calculateNutritionTargets;
