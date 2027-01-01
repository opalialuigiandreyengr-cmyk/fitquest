import { z } from "zod";

/** Calories and protein are for ONE portion. */
export type Food = { id: string; name: string; portion: string; kcal: number; proteinG: number };

export const FOOD_GROUPS = {
  mine: "My foods",
  silog: "Silog",
  rice: "Rice & bread",
  ulam: "Meat ulam",
  fish: "Fish & egg",
  soup: "Sabaw",
  gulay: "Gulay",
  noodles: "Noodles",
  merienda: "Merienda",
  drinks: "Drinks",
} as const;
export type FoodGroup = keyof typeof FOOD_GROUPS;

/** Own foods, and built-in ones with corrected numbers, kept on the hero's document. */
export const MAX_OWN_FOODS = 150;
export const FOOD_LIMITS = { kcal: 3000, proteinG: 200 };

const number = (max: number, what: string) =>
  z.number(`Enter the ${what}.`).min(0, `Enter the ${what}, from 0 to ${max}.`).max(max, `Enter the ${what}, from 0 to ${max}.`);

export const foodSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]{2,40}$/, "That food wasn't valid."),
    name: z.string().trim().min(2, "Give the food a name.").max(50, "Keep the name under 50 characters."),
    portion: z.string().trim().min(1, "Say how much one portion is, like 1 cup.").max(60, "Keep the portion under 60 characters."),
    kcal: number(FOOD_LIMITS.kcal, "calories").transform(Math.round),
    proteinG: number(FOOD_LIMITS.proteinG, "protein").transform((g) => round1(g)),
  })
  // A gram of protein is 4 kcal. The slack allows for rounding on food labels.
  .refine((f) => f.proteinG * 4 <= f.kcal * 1.15 + 5, {
    path: ["proteinG"],
    message: "That's more protein than those calories can hold. Check both numbers.",
  });

export const round1 = (n: number) => Math.round(n * 10) / 10;

/** Reads a typed amount, accepting a decimal comma. NaN when it isn't a number. */
export const parseAmount = (text: string) => Number(text.trim().replace(",", ".") || NaN);

type Row = [id: string, name: string, portion: string, kcal: number, proteinG: number, alsoCalled?: string];

// Typical home and carinderia portions. These are estimates: recipes, oil and serving size vary a lot.
const ROWS: Record<Exclude<FoodGroup, "mine">, Row[]> = {
  silog: [
    ["tapsilog", "Tapsilog", "1 plate: beef tapa, 1 cup garlic rice, 1 egg", 600, 32, "tapa baka"],
    ["tocilog", "Tocilog", "1 plate: tocino, 1 cup garlic rice, 1 egg", 600, 26, "tosilog tocino baboy pork"],
    ["longsilog", "Longsilog", "1 plate: 2 longganisa, 1 cup garlic rice, 1 egg", 640, 23, "longganisa sausage"],
    ["bangsilog", "Bangsilog", "1 plate: half bangus, 1 cup garlic rice, 1 egg", 580, 33, "bangus milkfish isda"],
    ["hotsilog", "Hotsilog", "1 plate: 2 hotdogs, 1 cup garlic rice, 1 egg", 600, 21, "hotdog"],
    ["cornsilog", "Cornsilog", "1 plate: corned beef, 1 cup garlic rice, 1 egg", 560, 26, "corned beef"],
    ["spamsilog", "Spamsilog", "1 plate: 2 slices, 1 cup garlic rice, 1 egg", 530, 18, "luncheon meat"],
  ],
  rice: [
    ["rice", "White rice", "1 cup, cooked", 205, 4, "kanin plain"],
    ["garlic-rice", "Garlic rice (sinangag)", "1 cup", 250, 5, "fried kanin"],
    ["brown-rice", "Brown rice", "1 cup, cooked", 215, 5, "kanin"],
    ["pandesal", "Pandesal", "1 small piece, 30 g", 90, 3, "tinapay bread"],
    ["loaf-bread", "Loaf bread", "1 slice", 75, 2.5, "tasty tinapay"],
    ["oatmeal", "Oatmeal", "1 cup, cooked in water", 150, 5, "oats"],
  ],
  ulam: [
    ["chicken-adobo", "Chicken adobo", "1 cup with sauce", 330, 28, "manok"],
    ["pork-adobo", "Pork adobo", "1 cup with sauce", 450, 25, "baboy"],
    ["chicken-inasal", "Chicken inasal", "1 leg and thigh", 340, 33, "manok paa grilled bbq"],
    ["fried-chicken", "Fried chicken", "1 thigh with skin", 250, 19, "manok prito"],
    ["chicken-breast", "Grilled chicken breast", "1 piece, 120 g cooked", 200, 37, "manok skinless"],
    ["chicken-afritada", "Chicken afritada", "1 cup", 290, 23, "manok apritada"],
    ["pork-menudo", "Pork menudo", "1 cup", 320, 20, "baboy"],
    ["pork-giniling", "Pork giniling", "1 cup", 330, 21, "ground baboy picadillo"],
    ["pork-sisig", "Pork sisig", "1 cup", 500, 25, "baboy"],
    ["lechon-kawali", "Lechon kawali", "1 cup, about 100 g", 500, 20, "baboy crispy pork belly"],
    ["grilled-liempo", "Grilled liempo", "1 piece, 100 g", 400, 20, "inihaw baboy pork belly"],
    ["bicol-express", "Bicol express", "1 cup", 450, 18, "baboy pork gata"],
    ["dinuguan", "Dinuguan", "1 cup", 350, 23, "baboy pork blood"],
    ["beef-kaldereta", "Beef kaldereta", "1 cup", 370, 25, "baka caldereta"],
    ["bistek", "Bistek Tagalog", "1 cup", 300, 27, "baka beef steak"],
    ["kare-kare", "Kare-kare", "1 cup", 400, 25, "baka beef peanut"],
    ["lumpiang-shanghai", "Lumpiang shanghai", "5 small pieces", 300, 11, "baboy pork lumpia"],
  ],
  fish: [
    ["fried-egg", "Fried egg", "1 egg", 90, 6, "itlog prito"],
    ["boiled-egg", "Boiled egg", "1 egg", 75, 6, "itlog nilaga"],
    ["fried-bangus", "Fried bangus", "Half a medium fish, 100 g", 230, 22, "isda milkfish prito"],
    ["fried-tilapia", "Fried tilapia", "1 medium fish", 200, 24, "isda prito"],
    ["grilled-tuna", "Grilled tuna", "1 slice, 100 g", 150, 28, "isda inihaw"],
    ["canned-tuna", "Canned tuna in water", "1 can, drained", 120, 26, "isda delata"],
    ["sardines", "Sardines in tomato sauce", "1 can, 155 g", 180, 19, "isda sardinas delata"],
    ["tuyo", "Tuyo", "3 pieces", 60, 10, "isda dried fish herring"],
    ["tortang-talong", "Tortang talong", "1 piece", 200, 8, "eggplant omelette itlog"],
    ["tokwa", "Fried tokwa", "1 block, 100 g", 200, 14, "tofu"],
  ],
  soup: [
    ["pork-sinigang", "Pork sinigang", "1 bowl", 330, 22, "baboy sabaw"],
    ["shrimp-sinigang", "Shrimp sinigang", "1 bowl", 160, 20, "hipon sabaw"],
    ["chicken-tinola", "Chicken tinola", "1 bowl", 260, 25, "manok sabaw"],
    ["nilaga", "Nilagang baka", "1 bowl", 320, 27, "beef bulalo sabaw"],
    ["arroz-caldo", "Arroz caldo", "1 bowl", 300, 15, "lugaw manok chicken congee goto"],
    ["batchoy", "La Paz batchoy", "1 bowl", 450, 22, "noodle soup"],
    ["beef-mami", "Beef mami", "1 bowl", 400, 20, "baka noodle soup"],
  ],
  gulay: [
    ["monggo", "Ginisang monggo", "1 cup", 230, 14, "munggo mung beans"],
    ["pinakbet", "Pinakbet", "1 cup", 150, 6, "pakbet vegetables"],
    ["chopsuey", "Chopsuey", "1 cup", 150, 9, "vegetables"],
    ["laing", "Laing", "1 cup", 300, 7, "gabi taro gata"],
    ["ampalaya", "Ampalaya with egg", "1 cup", 130, 7, "itlog bitter melon"],
    ["kangkong", "Adobong kangkong", "1 cup", 100, 4, "water spinach"],
    ["lumpiang-togue", "Lumpiang togue", "1 piece, fried", 180, 4, "toge vegetable lumpia gulay"],
  ],
  noodles: [
    ["pancit-canton", "Pancit canton", "1 cup", 320, 13, "noodles"],
    ["pancit-bihon", "Pancit bihon", "1 cup", 250, 9, "noodles"],
    ["palabok", "Pancit palabok", "1 cup", 370, 15, "noodles"],
    ["spaghetti", "Filipino spaghetti", "1 cup", 330, 12, "pasta"],
    ["instant-canton", "Instant pancit canton", "1 pack, 60 g", 280, 6, "noodles"],
    ["instant-noodles", "Instant noodle soup", "1 pack, 55 g", 250, 5, "mami"],
  ],
  merienda: [
    ["lakatan", "Banana (lakatan)", "1 medium", 100, 1, "saging fruit prutas"],
    ["mango", "Ripe mango", "1 medium", 130, 1.5, "mangga fruit prutas"],
    ["banana-cue", "Banana cue", "1 stick, 2 bananas", 300, 2, "saging"],
    ["turon", "Turon", "1 piece", 200, 2, "saging banana lumpia"],
    ["siopao", "Siopao asado", "1 large piece", 400, 13, "bun baboy"],
    ["siomai", "Pork siomai", "4 pieces", 220, 11, "baboy dumpling"],
    ["fishballs", "Fishballs", "10 pieces with sauce", 150, 7, "street food"],
    ["balut", "Balut", "1 egg", 190, 14, "itlog duck"],
    ["peanuts", "Peanuts", "1/4 cup", 210, 9, "mani"],
    ["taho", "Taho", "1 cup", 180, 7, "soy arnibal sago"],
    ["champorado", "Champorado", "1 bowl", 280, 6, "chocolate rice"],
    ["puto", "Puto", "2 small pieces", 130, 2, "kakanin rice cake"],
    ["bibingka", "Bibingka", "1 piece", 300, 6, "kakanin rice cake"],
    ["halo-halo", "Halo-halo", "1 tall glass", 400, 8, "dessert"],
  ],
  drinks: [
    ["coffee-3in1", "3-in-1 coffee", "1 sachet", 90, 1, "kape"],
    ["black-coffee", "Black coffee", "1 cup, no sugar", 2, 0, "kape"],
    ["milk", "Full cream milk", "1 glass, 250 ml", 155, 8, "gatas"],
    ["whey", "Whey protein", "1 scoop in water", 120, 24, "shake powder"],
    ["buko-juice", "Buko juice", "1 glass, unsweetened", 45, 1, "coconut water"],
    ["softdrink", "Regular softdrink", "1 can, 330 ml", 140, 0, "soda cola"],
    ["milk-tea", "Milk tea with pearls", "1 medium cup", 350, 4, "boba"],
    ["beer", "Beer", "1 bottle, 330 ml", 140, 1, "alcohol"],
  ],
};

export type ListedFood = Food & { group: FoodGroup; search: string };

const clean = (text: string) => text.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim();

export const STARTER_FOODS: ListedFood[] = Object.entries(ROWS).flatMap(([group, rows]) =>
  rows.map(([id, name, portion, kcal, proteinG, also = ""]) => ({
    id, name, portion, kcal, proteinG, group: group as FoodGroup, search: clean(`${name} ${also}`),
  })),
);
const STARTER_IDS = new Set(STARTER_FOODS.map((f) => f.id));
export const isStarter = (id: string) => STARTER_IDS.has(id);

/** The owner's foods first, then the starter list with any corrected numbers. */
export function foodList(own: Food[] = []): ListedFood[] {
  const fixed = new Map(own.map((f) => [f.id, f]));
  return [
    ...own.filter((f) => !isStarter(f.id)).map((f) => ({ ...f, group: "mine" as const, search: clean(f.name) })),
    ...STARTER_FOODS.map((f) => ({ ...f, ...fixed.get(f.id) })),
  ];
}

/** Foods matching every typed word, in any order. "karekare" finds "Kare-kare". */
export function findFoods(foods: ListedFood[], text: string): ListedFood[] {
  const words = clean(text).split(" ");
  return foods.filter((f) => words.every((w) => f.search.includes(w) || clean(f.name).replaceAll(" ", "").includes(w)));
}

/** Adds or replaces a food. Null when the list is full. */
export function saveFood(own: Food[] = [], food: Food): Food[] | null {
  if (own.some((f) => f.id === food.id)) return own.map((f) => (f.id === food.id ? food : f));
  return own.length < MAX_OWN_FOODS ? [food, ...own] : null;
}

/** A food eaten lately, with the portions used last time. */
export type RecentFood = { id: string; qty: number };
const RECENTS_KEPT = 30;
export const RECENTS_SHOWN = 6;
export const MAX_FAVORITES = 20;

/** Newest first, each food once. */
export const addRecent = (recent: RecentFood[] = [], id: string, qty: number): RecentFood[] =>
  [{ id, qty }, ...recent.filter((r) => r.id !== id)].slice(0, RECENTS_KEPT);

/** Null when favorites are full. */
export function setFavorite(favorites: string[] = [], id: string, on: boolean): string[] | null {
  const others = favorites.filter((f) => f !== id);
  if (!on) return others;
  if (others.length < favorites.length) return favorites;
  return favorites.length < MAX_FAVORITES ? [...favorites, id] : null;
}

export type UsualFood = { food: ListedFood; qty: number };

/** The shortcuts at the top of the food window. Deleted foods drop out, and favorites aren't repeated. */
export function usualFoods(foods: ListedFood[], favorites: string[] = [], recent: RecentFood[] = []) {
  const byId = new Map(foods.map((f) => [f.id, f]));
  const usual = (id: string): UsualFood[] => {
    const food = byId.get(id);
    return food ? [{ food, qty: recent.find((r) => r.id === id)?.qty ?? 1 }] : [];
  };
  return {
    favorites: favorites.flatMap(usual),
    recent: recent.filter((r) => !favorites.includes(r.id)).flatMap((r) => usual(r.id)).slice(0, RECENTS_SHOWN),
  };
}
