const axios = require("axios");

const USDA_BASE_URL = "https://api.nal.usda.gov/fdc/v1";


// NORMALIZE TEXT

const normalizeText = (text = "") => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ");
};


// APPROXIMATE COMMON SERVING WEIGHTS

const servingWeights = {
  egg: 50,
  eggs: 50,

  banana: 118,
  bananas: 118,

  apple: 182,
  apples: 182,

  orange: 131,
  oranges: 131,

  roti: 40,
  rotis: 40,

  chapati: 40,
  chapatis: 40,

  idli: 39,
  idlis: 39,

  bread: 28,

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


// GET NUTRIENT VALUE

const getNutrientValue = (
  food,
  nutrientNames,
  acceptedUnits = []
) => {
  const nutrient = food.foodNutrients?.find((item) => {
    const correctName = nutrientNames.includes(
      item.nutrientName
    );

    if (!correctName) {
      return false;
    }

    if (acceptedUnits.length === 0) {
      return true;
    }

    return acceptedUnits.includes(
      String(item.unitName || "").toUpperCase()
    );
  });

  return Number(nutrient?.value) || 0;
};


// SINGULARIZE WORD

const singularizeWord = (word) => {
  if (word.endsWith("ies")) {
    return `${word.slice(0, -3)}y`;
  }

  if (word.endsWith("es")) {
    return word.slice(0, -2);
  }

  if (
    word.endsWith("s") &&
    word.length > 3
  ) {
    return word.slice(0, -1);
  }

  return word;
};


// GET NORMALIZED WORDS

const getNormalizedWords = (text) => {
  return normalizeText(text)
    .split(" ")
    .filter(Boolean)
    .map(singularizeWord);
};


// FOOD MATCHING SCORE

const scoreFood = (food, searchQuery) => {
  const query = normalizeText(searchQuery);

  const description = normalizeText(
    food.description
  );

  const queryWords = getNormalizedWords(query);

  const descriptionWords =
    getNormalizedWords(description);


  // COOKING WORDS

  const cookingWords = [
    "raw",
    "boiled",
    "cooked",
    "fried",
    "roasted",
    "scrambled",
  ];


  // REMOVE COOKING WORDS TO FIND ACTUAL FOOD

  const coreQueryWords = queryWords.filter(
    (word) => !cookingWords.includes(word)
  );


  // RESULT MUST CONTAIN ACTUAL FOOD WORD

  const containsCoreFood =
    coreQueryWords.every((word) =>
      descriptionWords.includes(word)
    );


  // REJECT WRONG FOODS

  if (!containsCoreFood) {
    return -10000;
  }


  let score = 100;


  // EXACT MATCH

  if (description === query) {
    score += 100;
  }


  // REWARD CORE FOOD WORDS

  coreQueryWords.forEach((word) => {
    if (descriptionWords.includes(word)) {
      score += 50;
    }
  });


  // COOKING METHOD MATCHING

  cookingWords.forEach((word) => {
    if (
      queryWords.includes(word) &&
      descriptionWords.includes(word)
    ) {
      score += 60;
    }

    if (
      queryWords.includes(word) &&
      !descriptionWords.includes(word)
    ) {
      score -= 40;
    }
  });


  // DATA QUALITY

  if (food.dataType === "Foundation") {
    score += 30;
  }

  if (food.dataType === "SR Legacy") {
    score += 25;
  }


  // AVOID UNREQUESTED PROCESSED FOODS

  const unwantedWords = [
    "dehydrated",
    "powder",
    "dried",
    "canned",
    "frozen",
    "juice",
    "chips",
    "sweetened",
    "syrup",
    "babyfood",
  ];

  unwantedWords.forEach((word) => {
    if (
      descriptionWords.includes(word) &&
      !queryWords.includes(word)
    ) {
      score -= 80;
    }
  });


  return score;
};


// SELECT BEST FOOD

const selectBestFood = (
  foods,
  foodName
) => {
  if (!foods || foods.length === 0) {
    return null;
  }


  const scoredFoods = foods.map((food) => ({
    food,

    score: scoreFood(
      food,
      foodName
    ),
  }));


  scoredFoods.sort(
    (a, b) => b.score - a.score
  );


  const bestMatch = scoredFoods[0];


  // DO NOT ACCEPT COMPLETELY WRONG MATCHES

  if (
    !bestMatch ||
    bestMatch.score <= -10000
  ) {
    return null;
  }


  return bestMatch.food;
};


// CONVERT QUANTITY TO GRAMS

const convertQuantityToGrams = (
  foodName,
  quantity,
  unit
) => {
  const normalizedUnit = normalizeText(unit);

  const normalizedFood = normalizeText(foodName);


  // GRAMS

  if (
    normalizedUnit === "g" ||
    normalizedUnit === "gram" ||
    normalizedUnit === "grams"
  ) {
    return {
      grams: quantity,

      assumption: `${quantity} grams`,
    };
  }


  // KILOGRAMS

  if (
    normalizedUnit === "kg" ||
    normalizedUnit === "kilogram" ||
    normalizedUnit === "kilograms"
  ) {
    return {
      grams: quantity * 1000,

      assumption: `${quantity} kilograms`,
    };
  }


  // PIECES / ITEMS

  if (
    normalizedUnit === "piece" ||
    normalizedUnit === "pieces" ||
    normalizedUnit === "item" ||
    normalizedUnit === "items"
  ) {
    const foodKey = Object.keys(
      servingWeights
    ).find((key) =>
      normalizedFood.includes(key)
    );


    if (!foodKey) {
      throw new Error(
        `Serving weight unavailable for ${foodName}`
      );
    }


    const weightPerPiece =
      servingWeights[foodKey];


    return {
      grams:
        quantity * weightPerPiece,

      assumption:
        `${quantity} piece(s) × ${weightPerPiece} g`,
    };
  }


  // HOUSEHOLD UNITS

  if (servingWeights[normalizedUnit]) {
    const weightPerUnit =
      servingWeights[normalizedUnit];


    return {
      grams:
        quantity * weightPerUnit,

      assumption:
        `${quantity} ${unit} × ${weightPerUnit} g`,
    };
  }


  throw new Error(
    `Unsupported unit: ${unit}`
  );
};


// ANALYZE FOOD

const analyzeFood = async (
  foodName,
  quantity = 100,
  unit = "g"
) => {
  if (!process.env.USDA_API_KEY) {
    throw new Error(
      "USDA API key is missing"
    );
  }


  const numericQuantity = Number(quantity);


  if (
    !Number.isFinite(numericQuantity) ||
    numericQuantity <= 0
  ) {
    throw new Error(
      "Quantity must be greater than zero"
    );
  }


  // CONVERT USER QUANTITY TO GRAMS

  const quantityResult =
    convertQuantityToGrams(
      foodName,
      numericQuantity,
      unit
    );


  const grams = quantityResult.grams;


  // SEARCH USDA

  const response = await axios.get(
    `${USDA_BASE_URL}/foods/search`,
    {
      params: {
        api_key:
          process.env.USDA_API_KEY,

        query: foodName,

        pageSize: 50,

        dataType:
          "Foundation,SR Legacy",
      },
    }
  );


  const foods = response.data.foods;


  if (!foods || foods.length === 0) {
    throw new Error("Food not found");
  }


  // SELECT BEST MATCH

  const food = selectBestFood(
    foods,
    foodName
  );


  if (!food) {
    throw new Error("Food not found");
  }


  // GET NUTRIENTS PER 100 GRAMS

  const caloriesPer100g =
    getNutrientValue(
      food,
      ["Energy"],
      ["KCAL"]
    );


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
      ["Total lipid (fat)"],
      ["G"]
    );


  // CALCULATE NUTRITION

  const multiplier = grams / 100;


  return {
    searchedFood: foodName,

    foodName: food.description,

    quantity: numericQuantity,

    unit,

    estimatedGrams:
      Number(grams.toFixed(1)),

    servingAssumption:
      quantityResult.assumption,

    calories: Number(
      (
        caloriesPer100g *
        multiplier
      ).toFixed(1)
    ),

    protein: Number(
      (
        proteinPer100g *
        multiplier
      ).toFixed(1)
    ),

    carbohydrates: Number(
      (
        carbohydratesPer100g *
        multiplier
      ).toFixed(1)
    ),

    fat: Number(
      (
        fatPer100g *
        multiplier
      ).toFixed(1)
    ),

    nutritionPer100g: {
      calories: Number(
        caloriesPer100g.toFixed(1)
      ),

      protein: Number(
        proteinPer100g.toFixed(1)
      ),

      carbohydrates: Number(
        carbohydratesPer100g.toFixed(1)
      ),

      fat: Number(
        fatPer100g.toFixed(1)
      ),
    },

    source:
      "USDA FoodData Central",

    fdcId: food.fdcId,

    dataType: food.dataType,
  };
};


// EXPORT

module.exports = {
  analyzeFood,
};