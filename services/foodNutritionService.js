const axios = require("axios");

const USDA_BASE_URL = "https://api.nal.usda.gov/fdc/v1";


// ======================================================
// TEXT NORMALIZATION
// ======================================================

const normalizeText = (text = "") =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ");


// ======================================================
// WORD ALIASES
// ======================================================

const aliases = {
  eggs: "egg",
  bananas: "banana",
  apples: "apple",
  oranges: "orange",
  potatoes: "potato",
  tomatoes: "tomato",
  peanuts: "peanut",
  oats: "oat",
  seeds: "seed",
};

const normalizeWord = (word) =>
  aliases[word] || word;

const getWords = (text) =>
  normalizeText(text)
    .split(" ")
    .filter(Boolean)
    .map(normalizeWord);


// ======================================================
// FOOD WORD GROUPS
// ======================================================

const preparationWords = new Set([
  "raw",
  "boiled",
  "cooked",
  "fried",
  "roasted",
  "baked",
  "steamed",
  "grilled",
  "braised",
  "scrambled",
]);

const genericWords = new Set([
  "whole",
  "fresh",
  "plain",
]);


// Foods/categories that should be penalized
// unless explicitly requested.

const unrelatedFoodWords = new Set([
  "cheese",
  "noodle",
  "noodles",
  "flour",
  "powder",
  "juice",
  "sauce",
  "soup",
  "cereal",
  "bread",
  "cake",
  "cookie",
  "candy",
  "chips",

  "buttermilk",

  "butter",
  "paste",

  "breaded",
  "tender",
  "tenders",

  "babyfood",
]);


// Processing methods that should be penalized
// unless requested.

const processedWords = new Set([
  "dehydrated",
  "powder",
  "dried",
  "canned",
  "frozen",
  "sweetened",
  "syrup",
  "breaded",
  "babyfood",
]);


// ======================================================
// APPROXIMATE PIECE WEIGHTS
// ======================================================

const pieceWeights = {
  egg: 50,
  banana: 118,
  apple: 182,
  orange: 131,

  roti: 40,
  chapati: 40,

  idli: 39,

  bread: 28,
};


// ======================================================
// APPROXIMATE HOUSEHOLD UNIT WEIGHTS
// ======================================================

const householdUnitWeights = {
  cup: 240,

  bowl: 250,

  glass: 250,

  tablespoon: 15,
  tablespoons: 15,
  tbsp: 15,

  teaspoon: 5,
  teaspoons: 5,
  tsp: 5,
};


// ======================================================
// GET NUTRIENT
// ======================================================

const findNutrient = (
  food,
  nutrientNames,
  acceptedUnits = []
) => {
  if (!food.foodNutrients) {
    return null;
  }

  return food.foodNutrients.find((item) => {
    const nutrientName = String(
      item.nutrientName || ""
    ).toLowerCase();

    const nameMatched =
      nutrientNames.some(
        (name) =>
          nutrientName ===
          name.toLowerCase()
      );

    if (!nameMatched) {
      return false;
    }

    if (acceptedUnits.length === 0) {
      return true;
    }

    const unit = String(
      item.unitName || ""
    ).toUpperCase();

    return acceptedUnits.includes(unit);
  });
};


const getNutrientValue = (
  food,
  nutrientNames,
  acceptedUnits = []
) => {
  const nutrient = findNutrient(
    food,
    nutrientNames,
    acceptedUnits
  );

  return Number(nutrient?.value) || 0;
};


// ======================================================
// GET CALORIES
// ======================================================

const getCalories = (food) => {

  // First preference:
  // Energy explicitly stored as KCAL.

  const kcalEnergy = findNutrient(
    food,
    ["Energy"],
    ["KCAL"]
  );

  if (kcalEnergy) {
    return Number(kcalEnergy.value) || 0;
  }


  // USDA may use more specific energy names.

  const specificEnergy = findNutrient(
    food,
    [
      "Energy (Atwater General Factors)",
      "Energy (Atwater Specific Factors)",
    ],
    ["KCAL"]
  );

  if (specificEnergy) {
    return Number(specificEnergy.value) || 0;
  }


  // Final fallback:
  // Calculate calories from macros.

  const protein = getNutrientValue(
    food,
    ["Protein"],
    ["G"]
  );

  const carbohydrates = getNutrientValue(
    food,
    ["Carbohydrate, by difference"],
    ["G"]
  );

  const fat = getNutrientValue(
    food,
    ["Total lipid (fat)"],
    ["G"]
  );


  return (
    protein * 4 +
    carbohydrates * 4 +
    fat * 9
  );
};


// ======================================================
// QUERY DETAILS
// ======================================================

const getQueryDetails = (searchQuery) => {
  const words = getWords(searchQuery);

  const preparation =
    words.filter((word) =>
      preparationWords.has(word)
    );

  const identityWords =
    words.filter(
      (word) =>
        !preparationWords.has(word) &&
        !genericWords.has(word)
    );

  return {
    words,
    preparation,
    identityWords,
  };
};


// ======================================================
// SCORE FOOD
// ======================================================

const scoreFood = (
  food,
  searchQuery
) => {
  const query =
    normalizeText(searchQuery);

  const description =
    normalizeText(food.description);

  const queryDetails =
    getQueryDetails(searchQuery);

  const descriptionWords =
    getWords(description);


  let score = 0;


  // ====================================================
  // EXACT DESCRIPTION MATCH
  // ====================================================

  if (description === query) {
    score += 500;
  }


  // ====================================================
  // REQUIRED FOOD IDENTITY
  // ====================================================

  for (
    const identityWord
    of queryDetails.identityWords
  ) {
    if (
      !descriptionWords.includes(
        identityWord
      )
    ) {
      return -10000;
    }

    score += 180;
  }


  // ====================================================
  // FIRST WORD MATCH
  // ====================================================

  if (
    queryDetails.identityWords.length > 0 &&
    descriptionWords[0] ===
      queryDetails.identityWords[0]
  ) {
    score += 150;
  }


  // ====================================================
  // FOOD WORD APPEARS EARLY
  // ====================================================

  for (
    const identityWord
    of queryDetails.identityWords
  ) {
    const position =
      descriptionWords.indexOf(
        identityWord
      );

    if (position === 0) {
      score += 80;
    } else if (position === 1) {
      score += 40;
    }
  }


  // ====================================================
  // PREPARATION MATCHING
  // ====================================================

  for (
    const preparation
    of queryDetails.preparation
  ) {
    if (
      descriptionWords.includes(
        preparation
      )
    ) {
      score += 120;
    } else {
      score -= 40;
    }
  }


  // ====================================================
  // PENALIZE UNRELATED FOOD TYPES
  // ====================================================

  for (
    const unwantedWord
    of unrelatedFoodWords
  ) {
    const normalizedUnwanted =
      normalizeWord(unwantedWord);

    if (
      descriptionWords.includes(
        normalizedUnwanted
      ) &&
      !queryDetails.words.includes(
        normalizedUnwanted
      )
    ) {
      score -= 350;
    }
  }


  // ====================================================
  // PENALIZE UNREQUESTED PROCESSING
  // ====================================================

  for (
    const processedWord
    of processedWords
  ) {
    if (
      descriptionWords.includes(
        processedWord
      ) &&
      !queryDetails.words.includes(
        processedWord
      )
    ) {
      score -= 180;
    }
  }


  // ====================================================
  // SPECIAL IDENTITY PROTECTION

  // ====================================================

  // Milk should not become buttermilk.
  // ====================================================
// FOOD FORM MATCHING
// ====================================================

// Prevent normal milk queries from matching dry milk powder.

if (
  queryDetails.identityWords.includes("milk") &&
  !queryDetails.words.includes("dry")
) {
  if (descriptionWords.includes("dry")) {
    score -= 600;
  }
}


// Prevent normal oats queries from matching oat bran.

if (
  queryDetails.identityWords.includes("oat") &&
  !queryDetails.words.includes("bran")
) {
  if (descriptionWords.includes("bran")) {
    score -= 500;
  }
}


// Prevent sesame seeds from matching sesame meal.

if (
  queryDetails.identityWords.includes("sesame") &&
  queryDetails.identityWords.includes("seed") &&
  !queryDetails.words.includes("meal")
) {
  if (descriptionWords.includes("meal")) {
    score -= 600;
  }
}


// Prefer unprocessed sesame seeds.

if (
  queryDetails.identityWords.includes("sesame") &&
  queryDetails.identityWords.includes("seed")
) {
  if (
    descriptionWords.includes("whole") ||
    descriptionWords.includes("raw")
  ) {
    score += 100;
  }
}


// Prevent generic cooked chicken breast from selecting fried chicken.

if (
  queryDetails.identityWords.includes("chicken") &&
  queryDetails.identityWords.includes("breast") &&
  queryDetails.words.includes("cooked") &&
  !queryDetails.words.includes("fried")
) {
  if (descriptionWords.includes("fried")) {
    score -= 500;
  }
}

  if (
    queryDetails.identityWords.includes(
      "milk"
    ) &&
    descriptionWords.includes(
      "buttermilk"
    )
  ) {
    score -= 700;
  }


  // Sesame seed should not become sesame butter/paste.

  if (
    queryDetails.identityWords.includes(
      "sesame"
    ) &&
    queryDetails.identityWords.includes(
      "seed"
    )
  ) {
    if (
      descriptionWords.includes(
        "butter"
      ) ||
      descriptionWords.includes(
        "paste"
      )
    ) {
      score -= 700;
    }
  }


  // Chicken breast should avoid breaded products.

  if (
    queryDetails.identityWords.includes(
      "chicken"
    ) &&
    queryDetails.identityWords.includes(
      "breast"
    )
  ) {
    if (
      descriptionWords.includes(
        "breaded"
      )
    ) {
      score -= 700;
    }
  }


  // ====================================================
  // DESCRIPTION COMPLEXITY
  // ====================================================

  const extraWordCount =
    Math.max(
      0,

      descriptionWords.length -
        queryDetails.words.length
    );

  score -= extraWordCount * 5;


  // ====================================================
  // USDA DATA QUALITY
  // ====================================================

  if (
    food.dataType === "Foundation"
  ) {
    score += 50;
  }

  if (
    food.dataType === "SR Legacy"
  ) {
    score += 40;
  }


  return score;
};


// ======================================================
// SELECT BEST FOOD
// ======================================================

const selectBestFood = (
  foods,
  foodName
) => {
  if (!foods?.length) {
    return null;
  }


  const scoredFoods = foods
    .map((food) => ({
      food,

      score: scoreFood(
        food,
        foodName
      ),
    }))

    .filter(
      (item) =>
        item.score > -10000
    )

    .sort(
      (a, b) =>
        b.score - a.score
    );


  if (
    scoredFoods.length === 0
  ) {
    return null;
  }


  const bestMatch =
    scoredFoods[0];

  const secondMatch =
    scoredFoods[1];


  let confidence = "high";


  if (
    bestMatch.score < 200
  ) {
    confidence = "low";
  }

  else if (
    secondMatch &&
    bestMatch.score -
      secondMatch.score < 30
  ) {
    confidence = "medium";
  }


  return {
    food:
      bestMatch.food,

    score:
      bestMatch.score,

    confidence,

    candidates:
      scoredFoods
        .slice(0, 5)
        .map((item) => ({
          foodName:
            item.food.description,

          score:
            item.score,

          dataType:
            item.food.dataType,

          fdcId:
            item.food.fdcId,
        })),
  };
};


// ======================================================
// FIND PIECE WEIGHT
// ======================================================

const findPieceWeight = (
  foodName
) => {
  const words =
    getWords(foodName);

  for (const word of words) {
    if (pieceWeights[word]) {
      return {
        food: word,

        grams:
          pieceWeights[word],
      };
    }
  }

  return null;
};


// ======================================================
// CONVERT QUANTITY TO GRAMS
// ======================================================

const convertQuantityToGrams = (
  foodName,
  quantity,
  unit
) => {
  const normalizedUnit =
    normalizeText(unit);


  // GRAMS

  if (
    normalizedUnit === "g" ||
    normalizedUnit === "gram" ||
    normalizedUnit === "grams"
  ) {
    return {
      grams: quantity,

      assumption:
        `${quantity} grams`,
    };
  }


  // KILOGRAMS

  if (
    normalizedUnit === "kg" ||
    normalizedUnit === "kilogram" ||
    normalizedUnit === "kilograms"
  ) {
    return {
      grams:
        quantity * 1000,

      assumption:
        `${quantity} kilograms`,
    };
  }


  // PIECES

  if (
    normalizedUnit === "piece" ||
    normalizedUnit === "pieces" ||
    normalizedUnit === "item" ||
    normalizedUnit === "items"
  ) {
    const pieceWeight =
      findPieceWeight(foodName);


    if (!pieceWeight) {
      throw new Error(
        `Serving weight unavailable for ${foodName}`
      );
    }


    return {
      grams:
        quantity *
        pieceWeight.grams,

      assumption:
        `${quantity} piece(s) × ${pieceWeight.grams} g`,
    };
  }


  // HOUSEHOLD UNITS

  if (
    householdUnitWeights[
      normalizedUnit
    ]
  ) {
    const weight =
      householdUnitWeights[
        normalizedUnit
      ];


    return {
      grams:
        quantity * weight,

      assumption:
        `${quantity} ${unit} × ${weight} g`,
    };
  }


  throw new Error(
    `Unsupported unit: ${unit}`
  );
};


// ======================================================
// ANALYZE FOOD
// ======================================================

const analyzeFood = async (
  foodName,
  quantity = 100,
  unit = "g"
) => {
  if (
    !process.env.USDA_API_KEY
  ) {
    throw new Error(
      "USDA API key is missing"
    );
  }


  const numericQuantity =
    Number(quantity);


  if (
    !Number.isFinite(
      numericQuantity
    ) ||
    numericQuantity <= 0
  ) {
    throw new Error(
      "Quantity must be greater than zero"
    );
  }


  // ====================================================
  // QUANTITY CONVERSION
  // ====================================================

  const quantityResult =
    convertQuantityToGrams(
      foodName,
      numericQuantity,
      unit
    );


  const grams =
    quantityResult.grams;


  // ====================================================
  // USDA SEARCH
  // ====================================================

  const response =
    await axios.get(
      `${USDA_BASE_URL}/foods/search`,

      {
        params: {
          api_key:
            process.env.USDA_API_KEY,

          query:
            foodName,

          pageSize:
            50,

          dataType:
            "Foundation,SR Legacy",
        },
      }
    );


  const foods =
    response.data.foods;


  if (!foods?.length) {
    throw new Error(
      "Food not found"
    );
  }


  // ====================================================
  // SELECT FOOD
  // ====================================================

  const selection =
    selectBestFood(
      foods,
      foodName
    );


  if (!selection) {
    throw new Error(
      "Food not found"
    );
  }


  const food =
    selection.food;


  // ====================================================
  // NUTRITION PER 100 G
  // ====================================================

  const caloriesPer100g =
    getCalories(food);


  const proteinPer100g =
    getNutrientValue(
      food,

      ["Protein"],

      ["G"]
    );


  const carbohydratesPer100g =
    getNutrientValue(
      food,

      [
        "Carbohydrate, by difference",
      ],

      ["G"]
    );


  const fatPer100g =
    getNutrientValue(
      food,

      [
        "Total lipid (fat)",
      ],

      ["G"]
    );


  // ====================================================
  // CALCULATE USER QUANTITY
  // ====================================================

  const multiplier =
    grams / 100;


  // ====================================================
  // RESULT
  // ====================================================

  return {
    searchedFood:
      foodName,

    foodName:
      food.description,

    quantity:
      numericQuantity,

    unit,

    estimatedGrams:
      Number(
        grams.toFixed(1)
      ),

    servingAssumption:
      quantityResult.assumption,


    calories:
      Number(
        (
          caloriesPer100g *
          multiplier
        ).toFixed(1)
      ),


    protein:
      Number(
        (
          proteinPer100g *
          multiplier
        ).toFixed(1)
      ),


    carbohydrates:
      Number(
        (
          carbohydratesPer100g *
          multiplier
        ).toFixed(1)
      ),


    fat:
      Number(
        (
          fatPer100g *
          multiplier
        ).toFixed(1)
      ),


    nutritionPer100g: {
      calories:
        Number(
          caloriesPer100g.toFixed(1)
        ),

      protein:
        Number(
          proteinPer100g.toFixed(1)
        ),

      carbohydrates:
        Number(
          carbohydratesPer100g.toFixed(1)
        ),

      fat:
        Number(
          fatPer100g.toFixed(1)
        ),
    },


    match: {
      confidence:
        selection.confidence,

      score:
        selection.score,
    },


    candidates:
      selection.candidates,


    source:
      "USDA FoodData Central",


    fdcId:
      food.fdcId,


    dataType:
      food.dataType,
  };
};


// ======================================================
// EXPORT
// ======================================================

module.exports = {
  analyzeFood,
};