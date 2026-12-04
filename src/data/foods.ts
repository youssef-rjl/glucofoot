// Tunisian staples described by composition cues (not calories). Classification is qualitative
// and based on usual home recipes; recipes vary. Not validated by a dietitian (see limitations).

export type CarbBase = 'refined_grain' | 'whole_grain' | 'legume' | 'sugar' | 'fruit' | 'none';
export type Group = 'vegetable' | 'legume' | 'whole_grain' | 'refined_grain' | 'protein' | 'fat' | 'dairy' | 'fruit' | 'sweet' | 'sugary_drink' | 'water';

export interface Food {
  id: string;
  name: string; // Tunisian / French usual name
  en: string;
  groups: Group[];
  carbBase: CarbBase;
  fiberSource: boolean;
}

export const FOODS: Food[] = [
  { id: 'couscous_white', name: 'Couscous (semoule blanche)', en: 'Couscous, refined semolina', groups: ['refined_grain'], carbBase: 'refined_grain', fiberSource: false },
  { id: 'couscous_barley', name: 'Couscous d\'orge / borghol', en: 'Barley couscous / bulgur', groups: ['whole_grain'], carbBase: 'whole_grain', fiberSource: true },
  { id: 'khobz_white', name: 'Khobz (baguette blanche)', en: 'White bread', groups: ['refined_grain'], carbBase: 'refined_grain', fiberSource: false },
  { id: 'tabouna', name: 'Tabouna (farine blanche)', en: 'Tabouna flatbread, white flour', groups: ['refined_grain'], carbBase: 'refined_grain', fiberSource: false },
  { id: 'khobz_chair', name: 'Khobz chaïr / pain complet', en: 'Barley or wholemeal bread', groups: ['whole_grain'], carbBase: 'whole_grain', fiberSource: true },
  { id: 'makrouna', name: 'Makrouna (pâtes)', en: 'Pasta', groups: ['refined_grain'], carbBase: 'refined_grain', fiberSource: false },
  { id: 'rice', name: 'Riz blanc', en: 'White rice', groups: ['refined_grain'], carbBase: 'refined_grain', fiberSource: false },
  { id: 'chorba_frik', name: 'Chorba frik', en: 'Green-wheat soup', groups: ['whole_grain', 'vegetable'], carbBase: 'whole_grain', fiberSource: true },
  { id: 'lablabi', name: 'Lablabi (sans pain)', en: 'Chickpea soup, no bread', groups: ['legume', 'fat'], carbBase: 'legume', fiberSource: true },
  { id: 'loubia', name: 'Loubia', en: 'White bean stew', groups: ['legume'], carbBase: 'legume', fiberSource: true },
  { id: 'adas', name: 'Adès (lentilles)', en: 'Lentils', groups: ['legume'], carbBase: 'legume', fiberSource: true },
  { id: 'mloukhia', name: 'Mloukhia', en: 'Jute-leaf stew with meat', groups: ['vegetable', 'protein', 'fat'], carbBase: 'none', fiberSource: true },
  { id: 'ojja', name: 'Ojja', en: 'Eggs with tomato and pepper', groups: ['protein', 'vegetable'], carbBase: 'none', fiberSource: true },
  { id: 'mechouia', name: 'Salade méchouia', en: 'Grilled pepper and tomato salad', groups: ['vegetable'], carbBase: 'none', fiberSource: true },
  { id: 'salade_tn', name: 'Salade tunisienne', en: 'Tunisian salad', groups: ['vegetable'], carbBase: 'none', fiberSource: true },
  { id: 'fish', name: 'Poisson grillé', en: 'Grilled fish', groups: ['protein'], carbBase: 'none', fiberSource: false },
  { id: 'chicken', name: 'Poulet', en: 'Chicken', groups: ['protein'], carbBase: 'none', fiberSource: false },
  { id: 'eggs', name: 'Œufs', en: 'Eggs', groups: ['protein'], carbBase: 'none', fiberSource: false },
  { id: 'olive_oil', name: 'Huile d\'olive', en: 'Olive oil', groups: ['fat'], carbBase: 'none', fiberSource: false },
  { id: 'olives', name: 'Olives', en: 'Olives', groups: ['fat'], carbBase: 'none', fiberSource: false },
  { id: 'raib', name: 'Raïb / lben / yaourt nature', en: 'Plain fermented milk / yogurt', groups: ['dairy'], carbBase: 'none', fiberSource: false },
  { id: 'fruit', name: 'Fruit frais (orange, pomme…)', en: 'Fresh fruit', groups: ['fruit'], carbBase: 'fruit', fiberSource: true },
  { id: 'dates', name: 'Dattes (deglet nour)', en: 'Dates', groups: ['fruit', 'sweet'], carbBase: 'sugar', fiberSource: false },
  { id: 'bambalouni', name: 'Bambalouni / pâtisserie', en: 'Sweet fried dough / pastry', groups: ['sweet', 'refined_grain', 'fat'], carbBase: 'sugar', fiberSource: false },
  { id: 'brik', name: 'Brik', en: 'Fried pastry sheet with egg', groups: ['refined_grain', 'protein', 'fat'], carbBase: 'refined_grain', fiberSource: false },
  { id: 'the_sucre', name: 'Thé à la menthe sucré', en: 'Sweetened mint tea', groups: ['sugary_drink'], carbBase: 'sugar', fiberSource: false },
  { id: 'soda_jus', name: 'Soda / jus sucré', en: 'Soda / sweetened juice', groups: ['sugary_drink'], carbBase: 'sugar', fiberSource: false },
  { id: 'cafe_sans_sucre', name: 'Café / thé sans sucre', en: 'Coffee / tea, no sugar', groups: ['water'], carbBase: 'none', fiberSource: false },
  { id: 'water', name: 'Eau', en: 'Water', groups: ['water'], carbBase: 'none', fiberSource: false },
];

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));
