export type TemplateIngredient = { name: string; quantity: number; unit: string; optional?: boolean };

export type RecipeTemplate = {
  id: string;
  title: string;
  keywords: string[];
  description: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  difficulty: "easy" | "medium" | "hard";
  equipment: string[];
  ingredients: TemplateIngredient[];
  steps: { title: string; instruction: string; timerSeconds: number | null; tip: string | null; ingredients: TemplateIngredient[] }[];
  substitutions: string;
};

const bowl = (name: string, quantity: number, unit: string, optional = false): TemplateIngredient => ({ name, quantity, unit, optional });

export const RECIPE_TEMPLATES: RecipeTemplate[] = [
  {
    id: "yogurt-bowl",
    title: "Yogurt bowl",
    keywords: ["yogurt bowl", "yoghurt bowl"],
    description: "A cold bowl built from the yogurt and fruit already in the fridge.",
    prepMinutes: 5,
    cookMinutes: 0,
    servings: 1,
    difficulty: "easy",
    equipment: ["bowl", "spoon"],
    ingredients: [bowl("yogurt", 150, "g"), bowl("banana", 1, "piece", true), bowl("granola", 30, "g", true), bowl("honey", 10, "g", true)],
    steps: [
      { title: "Spoon the yogurt", instruction: "Add 150 g of yogurt to a bowl.", timerSeconds: null, tip: "Thick yogurt holds the toppings better.", ingredients: [bowl("yogurt", 150, "g")] },
      { title: "Add toppings", instruction: "Add the fruit and crunchy toppings you have, then drizzle honey if you are using it.", timerSeconds: null, tip: null, ingredients: [bowl("banana", 1, "piece", true), bowl("granola", 30, "g", true)] },
    ],
    substitutions: "Berries can stand in for banana. Skip granola if it is not in the fridge.",
  },
  {
    id: "smoothie",
    title: "Smoothie",
    keywords: ["smoothie"],
    description: "A blended drink from fruit and yogurt on hand.",
    prepMinutes: 5,
    cookMinutes: 0,
    servings: 1,
    difficulty: "easy",
    equipment: ["blender"],
    ingredients: [bowl("banana", 1, "piece"), bowl("yogurt", 100, "g", true), bowl("milk", 150, "ml", true)],
    steps: [{ title: "Blend", instruction: "Blend the fruit with yogurt or milk until smooth.", timerSeconds: 30, tip: "Add a splash more liquid if the blender stalls.", ingredients: [bowl("banana", 1, "piece")] }],
    substitutions: "Any soft fruit can replace banana. Use yogurt if there is no milk.",
  },
  {
    id: "fried-rice",
    title: "Fried rice",
    keywords: ["fried rice"],
    description: "A hot pan of rice with the vegetables and protein already saved.",
    prepMinutes: 10,
    cookMinutes: 10,
    servings: 1,
    difficulty: "easy",
    equipment: ["pan", "spatula"],
    ingredients: [bowl("rice", 200, "g"), bowl("egg", 1, "piece", true), bowl("soy sauce", 15, "ml", true)],
    steps: [
      { title: "Heat the pan", instruction: "Warm a pan over medium-high heat.", timerSeconds: null, tip: "Cold rice fries better than freshly steamed rice.", ingredients: [] },
      { title: "Fry", instruction: "Add the rice and egg. Stir until the egg is cooked and the rice is hot.", timerSeconds: 360, tip: null, ingredients: [bowl("rice", 200, "g"), bowl("egg", 1, "piece", true)] },
    ],
    substitutions: "Any cooked grain can stand in for rice.",
  },
  {
    id: "omelette",
    title: "Omelette",
    keywords: ["omelette", "omelet"],
    description: "A folded egg dish for one.",
    prepMinutes: 5,
    cookMinutes: 5,
    servings: 1,
    difficulty: "easy",
    equipment: ["pan", "spatula"],
    ingredients: [bowl("egg", 2, "piece")],
    steps: [{ title: "Cook the eggs", instruction: "Beat 2 eggs, pour them into a warm pan, and fold when the bottom is set.", timerSeconds: 180, tip: "Keep the heat medium so the outside does not brown before the center sets.", ingredients: [bowl("egg", 2, "piece")] }],
    substitutions: "Two eggs is the base. Add a saved vegetable only if it is in the fridge.",
  },
  {
    id: "scrambled-eggs",
    title: "Scrambled eggs",
    keywords: ["scrambled eggs", "scramble"],
    description: "Soft eggs cooked slowly.",
    prepMinutes: 2,
    cookMinutes: 4,
    servings: 1,
    difficulty: "easy",
    equipment: ["pan", "spatula"],
    ingredients: [bowl("egg", 2, "piece")],
    steps: [{ title: "Scramble", instruction: "Stir 2 eggs in a warm pan until they are just set.", timerSeconds: 180, tip: "Take them off while they still look slightly wet.", ingredients: [bowl("egg", 2, "piece")] }],
    substitutions: "No extra ingredients are required.",
  },
  {
    id: "pasta",
    title: "Pasta",
    keywords: ["pasta", "spaghetti", "noodles"],
    description: "Boiled pasta with a simple finish.",
    prepMinutes: 5,
    cookMinutes: 12,
    servings: 1,
    difficulty: "easy",
    equipment: ["pot"],
    ingredients: [bowl("pasta", 100, "g")],
    steps: [{ title: "Boil", instruction: "Boil the pasta until tender, then drain it.", timerSeconds: 600, tip: "Salt the water.", ingredients: [bowl("pasta", 100, "g")] }],
    substitutions: "Any long or short pasta shape works.",
  },
  {
    id: "sandwich",
    title: "Sandwich",
    keywords: ["sandwich"],
    description: "A sandwich from bread and a filling already in the fridge.",
    prepMinutes: 5,
    cookMinutes: 0,
    servings: 1,
    difficulty: "easy",
    equipment: ["knife"],
    ingredients: [bowl("bread", 2, "slice")],
    steps: [{ title: "Assemble", instruction: "Spread or layer what you have between two slices of bread.", timerSeconds: null, tip: null, ingredients: [bowl("bread", 2, "slice")] }],
    substitutions: "Any bread works. Do not add a filling that is not in the fridge.",
  },
  {
    id: "toast",
    title: "Toast",
    keywords: ["toast"],
    description: "Toasted bread with toppings you already own.",
    prepMinutes: 2,
    cookMinutes: 3,
    servings: 1,
    difficulty: "easy",
    equipment: ["toaster"],
    ingredients: [bowl("bread", 1, "slice")],
    steps: [{ title: "Toast", instruction: "Toast the bread, then add a topping only if it is already in the fridge.", timerSeconds: 180, tip: null, ingredients: [bowl("bread", 1, "slice")] }],
    substitutions: "Any sliced bread works.",
  },
  {
    id: "rice-bowl",
    title: "Rice bowl",
    keywords: ["rice bowl"],
    description: "A bowl of rice with toppings from the fridge.",
    prepMinutes: 5,
    cookMinutes: 15,
    servings: 1,
    difficulty: "easy",
    equipment: ["pot", "bowl"],
    ingredients: [bowl("rice", 150, "g")],
    steps: [{ title: "Warm the rice", instruction: "Heat 150 g of rice and add toppings that are already saved.", timerSeconds: null, tip: null, ingredients: [bowl("rice", 150, "g")] }],
    substitutions: "Cooked rice is the base.",
  },
  {
    id: "stir-fry",
    title: "Stir-fry",
    keywords: ["stir fry", "stir-fry"],
    description: "A fast pan of vegetables and protein from the fridge.",
    prepMinutes: 10,
    cookMinutes: 8,
    servings: 1,
    difficulty: "easy",
    equipment: ["pan", "spatula"],
    ingredients: [bowl("vegetable", 150, "g")],
    steps: [{ title: "Stir", instruction: "Stir the vegetables in a hot pan until tender-crisp.", timerSeconds: 360, tip: "Keep the food moving.", ingredients: [bowl("vegetable", 150, "g")] }],
    substitutions: "Use whichever vegetables are actually saved.",
  },
  {
    id: "salad",
    title: "Salad",
    keywords: ["salad"],
    description: "A cold plate of leaves and extras from the fridge.",
    prepMinutes: 8,
    cookMinutes: 0,
    servings: 1,
    difficulty: "easy",
    equipment: ["bowl", "knife"],
    ingredients: [bowl("lettuce", 80, "g")],
    steps: [{ title: "Toss", instruction: "Toss the leaves with any saved extras.", timerSeconds: null, tip: "Dry the leaves so the dressing sticks.", ingredients: [bowl("lettuce", 80, "g")] }],
    substitutions: "Spinach can stand in for lettuce.",
  },
  {
    id: "soup",
    title: "Soup",
    keywords: ["soup"],
    description: "A small pot of soup from saved vegetables.",
    prepMinutes: 10,
    cookMinutes: 20,
    servings: 1,
    difficulty: "easy",
    equipment: ["pot"],
    ingredients: [bowl("vegetable", 150, "g")],
    steps: [{ title: "Simmer", instruction: "Simmer the vegetables in water until soft.", timerSeconds: 900, tip: "Taste for salt at the end.", ingredients: [bowl("vegetable", 150, "g")] }],
    substitutions: "Any saved vegetable can go in the pot.",
  },
  {
    id: "overnight-oats",
    title: "Overnight oats",
    keywords: ["overnight oats", "oats"],
    description: "Oats soaked overnight.",
    prepMinutes: 5,
    cookMinutes: 0,
    servings: 1,
    difficulty: "easy",
    equipment: ["jar"],
    ingredients: [bowl("oats", 50, "g"), bowl("milk", 120, "ml")],
    steps: [{ title: "Soak", instruction: "Stir the oats and milk, then refrigerate overnight.", timerSeconds: null, tip: "They are ready after about 8 hours.", ingredients: [bowl("oats", 50, "g"), bowl("milk", 120, "ml")] }],
    substitutions: "Yogurt can replace part of the milk.",
  },
];

export function matchTemplate(text: string): RecipeTemplate | null {
  const value = text.toLowerCase();
  const ranked = RECIPE_TEMPLATES.flatMap((template) => template.keywords.map((keyword) => ({ template, keyword }))).sort((a, b) => b.keyword.length - a.keyword.length);
  return ranked.find((item) => value.includes(item.keyword))?.template ?? null;
}

export function isRecipeRequest(text: string): boolean {
  if (matchTemplate(text)) return true;
  return /\b(recipe|what should i cook|what can i cook|make me something|cook something)\b/i.test(text);
}

export function isCancelRequest(text: string): boolean {
  return /^(never mind|nevermind|cancel( that)?|stop that|forget it)\b/i.test(text.trim());
}
