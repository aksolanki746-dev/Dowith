import { Product, ProductCategory } from '../types/shopping';

// Cleaned: All mock products deleted per requirement. Only products from user's website are added via Admin Dashboard.
export const INITIAL_PRODUCTS: Product[] = [];

export interface StoreCategoryItem {
  id: 'all' | ProductCategory;
  name: string;
  shortName: string;
  emoji: string;
  icon: string;
  keywords: string[];
}

export const CATEGORIES: StoreCategoryItem[] = [
  {
    id: 'all',
    name: 'All Categories',
    shortName: 'All Products',
    emoji: '✨',
    icon: 'Sparkles',
    keywords: []
  },
  {
    id: 'stationery_set',
    name: 'Stationery Set',
    shortName: 'Stationery Set',
    emoji: '✏️',
    icon: 'Package',
    keywords: [
      'stationery',
      'stationary',
      'stationery set',
      'stationary set',
      'geometry box',
      'pen',
      'pencil',
      'notebook',
      'eraser',
      'sharpener',
      'marker',
      'diary',
      'highlighter',
      'geometry',
      'compass',
      'ruler',
      'scale',
      'paper',
      'register',
      'file',
      'folder',
      'sticky notes',
      'pen set',
      'pencil set',
      'school set',
      'drawing set',
      'office set',
      'study set'
    ]
  },
  {
    id: 'home',
    name: 'Home & Living',
    shortName: 'Home & Living',
    emoji: '🏠',
    icon: 'Home',
    keywords: ['home', 'living', 'decor', 'lamp', 'furniture', 'organizer', 'bedding', 'cushion', 'curtain', 'clock', 'wall', 'vase', 'storage', 'room']
  },
  {
    id: 'experiments',
    name: 'Experiments & Science Kits',
    shortName: 'Experiments',
    emoji: '🧪',
    icon: 'FlaskConical',
    keywords: ['experiment', 'experiments', 'science', 'lab', 'stem', 'robotics', 'microscope', 'chemistry', 'physics', 'circuit', 'magnet', 'telescope', 'solar', 'project kit', 'diy kit']
  },
  {
    id: 'gadgets',
    name: 'Gadgets & Wearables',
    shortName: 'Gadgets',
    emoji: '⌚',
    icon: 'Watch',
    keywords: ['gadget', 'gadgets', 'wearable', 'smartwatch', 'watch', 'tracker', 'drone', 'camera', 'mini', 'portable', 'usb', 'led', 'smart']
  },
  {
    id: 'electronics',
    name: 'Electronics',
    shortName: 'Electronics',
    emoji: '🎧',
    icon: 'Headphones',
    keywords: ['electronics', 'electronic', 'headphone', 'earbuds', 'speaker', 'charger', 'powerbank', 'phone', 'laptop', 'keyboard', 'mouse', 'tablet', 'bluetooth', 'audio']
  },
  {
    id: 'books_school',
    name: 'Books & School Supplies',
    shortName: 'Books & School',
    emoji: '📚',
    icon: 'BookOpen',
    keywords: ['book', 'books', 'school', 'bag', 'backpack', 'lunch box', 'water bottle', 'atlas', 'dictionary', 'exam', 'student', 'study']
  },
  {
    id: 'art_craft',
    name: 'Art & Craft Supplies',
    shortName: 'Art & Craft',
    emoji: '🎨',
    icon: 'Palette',
    keywords: ['art', 'craft', 'paint', 'brush', 'canvas', 'sketch', 'crayon', 'color', 'colour', 'watercolor', 'acrylic', 'origami', 'glue', 'scissors', 'clay']
  },
  {
    id: 'fashion',
    name: 'Fashion & Apparel',
    shortName: 'Fashion & Apparel',
    emoji: '👕',
    icon: 'Shirt',
    keywords: ['fashion', 'apparel', 'shirt', 't-shirt', 'hoodie', 'jeans', 'dress', 'jacket', 'shoes', 'sneakers', 'cap', 'wallet', 'handbag', 'clothing']
  },
  {
    id: 'lifestyle',
    name: 'Lifestyle & Wellness',
    shortName: 'Lifestyle & Wellness',
    emoji: '🌿',
    icon: 'Smile',
    keywords: ['lifestyle', 'wellness', 'fitness', 'yoga', 'bottle', 'travel', 'accessory', 'gym', 'health', 'daily']
  },
  {
    id: 'sports_toys',
    name: 'Sports, Games & Toys',
    shortName: 'Sports & Toys',
    emoji: '⚽',
    icon: 'Trophy',
    keywords: ['sport', 'sports', 'toy', 'toys', 'game', 'puzzle', 'board game', 'cricket', 'football', 'badminton', 'chess', 'car', 'doll']
  },
  {
    id: 'beauty_care',
    name: 'Beauty & Personal Care',
    shortName: 'Beauty & Care',
    emoji: '💄',
    icon: 'Sparkles',
    keywords: ['beauty', 'care', 'skin', 'hair', 'grooming', 'perfume', 'cosmetic', 'cream', 'face', 'trimmer']
  },
  {
    id: 'groceries_kitchen',
    name: 'Kitchen & Dining',
    shortName: 'Kitchen & Dining',
    emoji: '🍳',
    icon: 'Utensils',
    keywords: ['kitchen', 'dining', 'cookware', 'mug', 'cup', 'plate', 'bottle', 'lunch', 'container', 'jar', 'flask']
  }
];

export const getCategoryLabel = (categoryId?: string): string => {
  if (!categoryId) return 'General';
  const norm = categoryId.toLowerCase().trim();
  if (norm === 'stationery' || norm === 'stationary' || norm === 'stationary_set') {
    return '✏️ Stationery Set';
  }
  const found = CATEGORIES.find((c) => c.id === norm);
  if (found) return `${found.emoji} ${found.name}`;
  return categoryId;
};

/**
 * Smart Category Matcher:
 * Matches a product if its category equals `selectedCategory` OR if the customer selects
 * a related category (e.g., 'stationery_set' matches 'stationery_set', 'stationery', 'stationary', or products
 * whose title/description/category match the category keywords).
 */
export const matchesProductCategoryFilter = (
  product: Product,
  selectedCategory: string
): boolean => {
  if (!selectedCategory || selectedCategory === 'all') return true;
  const prodCat = (product.category || '').toLowerCase().trim();
  const targetCat = selectedCategory.toLowerCase().trim();

  if (prodCat === targetCat) return true;

  if (
    targetCat === 'stationery_set' &&
    (prodCat === 'stationery' || prodCat === 'stationary' || prodCat === 'stationary_set')
  ) {
    return true;
  }

  // Keyword fallback so products named e.g. "Stationery Set", "Science Experiment Kit", etc. appear when customer filters by that category
  const catConfig = CATEGORIES.find((c) => c.id === targetCat);
  if (catConfig && catConfig.keywords.length > 0) {
    const haystack = `${product.name || ''} ${product.description || ''} ${product.badge || ''} ${prodCat}`.toLowerCase();
    return catConfig.keywords.some((kw) => haystack.includes(kw.toLowerCase()));
  }

  return false;
};
