export type Category = 'Chaussures' | 'Sacs & Accessoires';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: Category;
  subcategory: string;
  price: number;
  oldPrice: number | null;
  currency: 'XOF';
  rating: number;
  reviews: number;
  stock: number;
  colors: string[];
  sizes: string[];
  occasion: string[];
  material: string;
  description: string;
  images: string[];
  isNew: boolean;
  isTrending: boolean;
  isFeatured: boolean;
  active?: boolean;
}

export const products: Product[] = [
  {
    "id": "prd-001",
    "slug": "escarpin-l-gance-nude",
    "name": "Escarpin Élégance Nude",
    "category": "Chaussures",
    "subcategory": "Escarpins",
    "price": 12000,
    "oldPrice": 17000,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 5,
    "stock": 3,
    "colors": [
      "Nude",
      "Beige"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Quotidien",
      "Soirée"
    ],
    "material": "Cuir synthétique",
    "description": "Escarpin Élégance Nude — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.30 AM.jpeg"
    ],
    "isNew": true,
    "isTrending": true,
    "isFeatured": true
  },
  {
    "id": "prd-002",
    "slug": "sandale-royale-dor-e",
    "name": "Sandale Royale Dorée",
    "category": "Chaussures",
    "subcategory": "Sandales",
    "price": 14500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 8,
    "stock": 5,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Travail",
      "Cérémonie"
    ],
    "material": "Daim",
    "description": "Sandale Royale Dorée — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM (1).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-003",
    "slug": "talons-cristal-noir",
    "name": "Talons Cristal Noir",
    "category": "Chaussures",
    "subcategory": "Talons",
    "price": 17000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 11,
    "stock": 7,
    "colors": [
      "Doré",
      "Champagne"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Soirée",
      "Week-end"
    ],
    "material": "Simili cuir",
    "description": "Talons Cristal Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM (2).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-004",
    "slug": "baskets-chic-blanche",
    "name": "Baskets Chic Blanche",
    "category": "Chaussures",
    "subcategory": "Baskets",
    "price": 19500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 14,
    "stock": 9,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Cérémonie",
      "Quotidien"
    ],
    "material": "Tissu premium",
    "description": "Baskets Chic Blanche — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM (3).jpeg"
    ],
    "isNew": true,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-005",
    "slug": "mocassin-velours-beige",
    "name": "Mocassin Velours Beige",
    "category": "Chaussures",
    "subcategory": "Mocassins",
    "price": 22000,
    "oldPrice": 27000,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 17,
    "stock": 11,
    "colors": [
      "Rose",
      "Rose poudré"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Week-end",
      "Travail"
    ],
    "material": "Cuir synthétique",
    "description": "Mocassin Velours Beige — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM (4).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-006",
    "slug": "sandale-plage-rose",
    "name": "Sandale Plage Rose",
    "category": "Chaussures",
    "subcategory": "Escarpins",
    "price": 24500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 20,
    "stock": 13,
    "colors": [
      "Rouge",
      "Bordeaux"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Quotidien",
      "Soirée"
    ],
    "material": "Daim",
    "description": "Sandale Plage Rose — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.31 AM.jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": true
  },
  {
    "id": "prd-007",
    "slug": "escarpin-soir-e-rouge",
    "name": "Escarpin Soirée Rouge",
    "category": "Chaussures",
    "subcategory": "Sandales",
    "price": 27000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 23,
    "stock": 15,
    "colors": [
      "Taupe",
      "Camel"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Travail",
      "Cérémonie"
    ],
    "material": "Simili cuir",
    "description": "Escarpin Soirée Rouge — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM (1).jpeg"
    ],
    "isNew": true,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-008",
    "slug": "talons-perle-champagne",
    "name": "Talons Perle Champagne",
    "category": "Chaussures",
    "subcategory": "Talons",
    "price": 12000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 26,
    "stock": 17,
    "colors": [
      "Argent"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Soirée",
      "Week-end"
    ],
    "material": "Tissu premium",
    "description": "Talons Perle Champagne — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM (2).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-009",
    "slug": "baskets-urban-luxe",
    "name": "Baskets Urban Luxe",
    "category": "Chaussures",
    "subcategory": "Baskets",
    "price": 14500,
    "oldPrice": 19500,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 29,
    "stock": 19,
    "colors": [
      "Nude",
      "Beige"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Cérémonie",
      "Quotidien"
    ],
    "material": "Cuir synthétique",
    "description": "Baskets Urban Luxe — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-010",
    "slug": "mocassin-classique-noir",
    "name": "Mocassin Classique Noir",
    "category": "Chaussures",
    "subcategory": "Mocassins",
    "price": 17000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 32,
    "stock": 3,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Week-end",
      "Travail"
    ],
    "material": "Daim",
    "description": "Mocassin Classique Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-011",
    "slug": "sandale-diamant-argent",
    "name": "Sandale Diamant Argent",
    "category": "Chaussures",
    "subcategory": "Escarpins",
    "price": 19500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 35,
    "stock": 5,
    "colors": [
      "Doré",
      "Champagne"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Quotidien",
      "Soirée"
    ],
    "material": "Simili cuir",
    "description": "Sandale Diamant Argent — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.32 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": true
  },
  {
    "id": "prd-012",
    "slug": "escarpin-bureau-beige",
    "name": "Escarpin Bureau Beige",
    "category": "Chaussures",
    "subcategory": "Sandales",
    "price": 22000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 38,
    "stock": 7,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Travail",
      "Cérémonie"
    ],
    "material": "Tissu premium",
    "description": "Escarpin Bureau Beige — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-013",
    "slug": "talons-velours-bordeaux",
    "name": "Talons Velours Bordeaux",
    "category": "Chaussures",
    "subcategory": "Talons",
    "price": 24500,
    "oldPrice": 29500,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 41,
    "stock": 9,
    "colors": [
      "Rose",
      "Rose poudré"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Soirée",
      "Week-end"
    ],
    "material": "Cuir synthétique",
    "description": "Talons Velours Bordeaux — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-014",
    "slug": "baskets-comfort-rose",
    "name": "Baskets Comfort Rose",
    "category": "Chaussures",
    "subcategory": "Baskets",
    "price": 27000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 44,
    "stock": 11,
    "colors": [
      "Rouge",
      "Bordeaux"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Cérémonie",
      "Quotidien"
    ],
    "material": "Daim",
    "description": "Baskets Comfort Rose — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-015",
    "slug": "sandale-toile-dor-e",
    "name": "Sandale Étoile Dorée",
    "category": "Chaussures",
    "subcategory": "Mocassins",
    "price": 12000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 47,
    "stock": 13,
    "colors": [
      "Taupe",
      "Camel"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Week-end",
      "Travail"
    ],
    "material": "Simili cuir",
    "description": "Sandale Étoile Dorée — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-016",
    "slug": "mocassin-soft-taupe",
    "name": "Mocassin Soft Taupe",
    "category": "Chaussures",
    "subcategory": "Escarpins",
    "price": 14500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 50,
    "stock": 15,
    "colors": [
      "Argent"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Quotidien",
      "Soirée"
    ],
    "material": "Tissu premium",
    "description": "Mocassin Soft Taupe — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM (5).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": true
  },
  {
    "id": "prd-017",
    "slug": "escarpin-satin-noir",
    "name": "Escarpin Satin Noir",
    "category": "Chaussures",
    "subcategory": "Sandales",
    "price": 17000,
    "oldPrice": 22000,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 6,
    "stock": 17,
    "colors": [
      "Nude",
      "Beige"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Travail",
      "Cérémonie"
    ],
    "material": "Cuir synthétique",
    "description": "Escarpin Satin Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.33 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-018",
    "slug": "talons-glamour-nude",
    "name": "Talons Glamour Nude",
    "category": "Chaussures",
    "subcategory": "Talons",
    "price": 19500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 9,
    "stock": 19,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Soirée",
      "Week-end"
    ],
    "material": "Daim",
    "description": "Talons Glamour Nude — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-019",
    "slug": "baskets-mode-cr-me",
    "name": "Baskets Mode Crème",
    "category": "Chaussures",
    "subcategory": "Baskets",
    "price": 22000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 12,
    "stock": 3,
    "colors": [
      "Doré",
      "Champagne"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Cérémonie",
      "Quotidien"
    ],
    "material": "Simili cuir",
    "description": "Baskets Mode Crème — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-020",
    "slug": "sandale-f-te-champagne",
    "name": "Sandale Fête Champagne",
    "category": "Chaussures",
    "subcategory": "Mocassins",
    "price": 24500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 15,
    "stock": 5,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Week-end",
      "Travail"
    ],
    "material": "Tissu premium",
    "description": "Sandale Fête Champagne — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-021",
    "slug": "mocassin-l-gant-camel",
    "name": "Mocassin Élégant Camel",
    "category": "Chaussures",
    "subcategory": "Escarpins",
    "price": 27000,
    "oldPrice": 32000,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 18,
    "stock": 7,
    "colors": [
      "Rose",
      "Rose poudré"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Quotidien",
      "Soirée"
    ],
    "material": "Cuir synthétique",
    "description": "Mocassin Élégant Camel — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": true
  },
  {
    "id": "prd-022",
    "slug": "escarpin-pointu-rouge",
    "name": "Escarpin Pointu Rouge",
    "category": "Chaussures",
    "subcategory": "Sandales",
    "price": 12000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 21,
    "stock": 9,
    "colors": [
      "Rouge",
      "Bordeaux"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Travail",
      "Cérémonie"
    ],
    "material": "Daim",
    "description": "Escarpin Pointu Rouge — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.34 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-023",
    "slug": "talons-carr-s-beige",
    "name": "Talons Carrés Beige",
    "category": "Chaussures",
    "subcategory": "Talons",
    "price": 14500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 24,
    "stock": 11,
    "colors": [
      "Taupe",
      "Camel"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Soirée",
      "Week-end"
    ],
    "material": "Simili cuir",
    "description": "Talons Carrés Beige — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-024",
    "slug": "baskets-street-rose",
    "name": "Baskets Street Rose",
    "category": "Chaussures",
    "subcategory": "Baskets",
    "price": 17000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 27,
    "stock": 13,
    "colors": [
      "Argent"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Cérémonie",
      "Quotidien"
    ],
    "material": "Tissu premium",
    "description": "Baskets Street Rose — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-025",
    "slug": "sandale-chic-noir",
    "name": "Sandale Chic Noir",
    "category": "Chaussures",
    "subcategory": "Mocassins",
    "price": 19500,
    "oldPrice": 24500,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 30,
    "stock": 15,
    "colors": [
      "Nude",
      "Beige"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Week-end",
      "Travail"
    ],
    "material": "Cuir synthétique",
    "description": "Sandale Chic Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-026",
    "slug": "escarpin-prestige-dor",
    "name": "Escarpin Prestige Doré",
    "category": "Chaussures",
    "subcategory": "Escarpins",
    "price": 22000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 33,
    "stock": 17,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Quotidien",
      "Soirée"
    ],
    "material": "Daim",
    "description": "Escarpin Prestige Doré — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": true
  },
  {
    "id": "prd-027",
    "slug": "talons-fins-bordeaux",
    "name": "Talons Fins Bordeaux",
    "category": "Chaussures",
    "subcategory": "Sandales",
    "price": 24500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 36,
    "stock": 19,
    "colors": [
      "Doré",
      "Champagne"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Travail",
      "Cérémonie"
    ],
    "material": "Simili cuir",
    "description": "Talons Fins Bordeaux — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM (5).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-028",
    "slug": "mocassin-doux-blanc",
    "name": "Mocassin Doux Blanc",
    "category": "Chaussures",
    "subcategory": "Talons",
    "price": 27000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 39,
    "stock": 3,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Soirée",
      "Week-end"
    ],
    "material": "Tissu premium",
    "description": "Mocassin Doux Blanc — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.35 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-029",
    "slug": "sandale-luxe-nude",
    "name": "Sandale Luxe Nude",
    "category": "Chaussures",
    "subcategory": "Baskets",
    "price": 12000,
    "oldPrice": 17000,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 42,
    "stock": 5,
    "colors": [
      "Rose",
      "Rose poudré"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Cérémonie",
      "Quotidien"
    ],
    "material": "Cuir synthétique",
    "description": "Sandale Luxe Nude — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-030",
    "slug": "escarpin-moderne-taupe",
    "name": "Escarpin Moderne Taupe",
    "category": "Chaussures",
    "subcategory": "Mocassins",
    "price": 14500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 45,
    "stock": 7,
    "colors": [
      "Rouge",
      "Bordeaux"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Week-end",
      "Travail"
    ],
    "material": "Daim",
    "description": "Escarpin Moderne Taupe — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-031",
    "slug": "talons-soir-e-argent",
    "name": "Talons Soirée Argent",
    "category": "Chaussures",
    "subcategory": "Escarpins",
    "price": 17000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 48,
    "stock": 9,
    "colors": [
      "Taupe",
      "Camel"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Quotidien",
      "Soirée"
    ],
    "material": "Simili cuir",
    "description": "Talons Soirée Argent — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": true
  },
  {
    "id": "prd-032",
    "slug": "baskets-trend-beige",
    "name": "Baskets Trend Beige",
    "category": "Chaussures",
    "subcategory": "Sandales",
    "price": 19500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 51,
    "stock": 11,
    "colors": [
      "Argent"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Travail",
      "Cérémonie"
    ],
    "material": "Tissu premium",
    "description": "Baskets Trend Beige — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-033",
    "slug": "sandale-haute-rose",
    "name": "Sandale Haute Rose",
    "category": "Chaussures",
    "subcategory": "Talons",
    "price": 22000,
    "oldPrice": 27000,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 7,
    "stock": 13,
    "colors": [
      "Nude",
      "Beige"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Soirée",
      "Week-end"
    ],
    "material": "Cuir synthétique",
    "description": "Sandale Haute Rose — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.36 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-034",
    "slug": "escarpin-classique-noir",
    "name": "Escarpin Classique Noir",
    "category": "Chaussures",
    "subcategory": "Baskets",
    "price": 24500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 10,
    "stock": 15,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "36",
      "37",
      "38",
      "39",
      "40",
      "41"
    ],
    "occasion": [
      "Cérémonie",
      "Quotidien"
    ],
    "material": "Daim",
    "description": "Escarpin Classique Noir — un modèle raffiné pensé pour la femme moderne. Confort, élégance et style à prix doux, idéal pour sublimer vos tenues au quotidien comme en occasion spéciale.",
    "images": [
      "/products/chaussures/WhatsApp Image 2026-11-29 at 10.11.37 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-035",
    "slug": "sac-main-signature-beige-35",
    "name": "Sac à Main Signature Beige",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 10000,
    "oldPrice": 14000,
    "currency": "XOF",
    "rating": 4.1,
    "reviews": 4,
    "stock": 2,
    "colors": [
      "Beige",
      "Nude"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Simili cuir",
    "description": "Sac à Main Signature Beige — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.11.59 AM (1).jpeg"
    ],
    "isNew": true,
    "isTrending": true,
    "isFeatured": true
  },
  {
    "id": "prd-036",
    "slug": "sac-bandouli-re-rose-poudr-36",
    "name": "Sac Bandoulière Rose Poudré",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 12500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 6,
    "stock": 5,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Cuir vegan",
    "description": "Sac Bandoulière Rose Poudré — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.11.59 AM.jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-037",
    "slug": "cabas-l-gant-noir-37",
    "name": "Cabas Élégant Noir",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 15000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 8,
    "stock": 8,
    "colors": [
      "Rose poudré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Tissu texturé",
    "description": "Cabas Élégant Noir — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.00 AM (1).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-038",
    "slug": "mini-sac-soir-e-dor-38",
    "name": "Mini Sac Soirée Doré",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 17500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 10,
    "stock": 11,
    "colors": [
      "Doré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Synthétique premium",
    "description": "Mini Sac Soirée Doré — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.00 AM (2).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-039",
    "slug": "sac-paule-velours-bordeaux-39",
    "name": "Sac Épaule Velours Bordeaux",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 20000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 12,
    "stock": 14,
    "colors": [
      "Bordeaux"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Simili cuir",
    "description": "Sac Épaule Velours Bordeaux — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.00 AM.jpeg"
    ],
    "isNew": true,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-040",
    "slug": "sac-dos-chic-nude-40",
    "name": "Sac à Dos Chic Nude",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 22500,
    "oldPrice": 26500,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 14,
    "stock": 17,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Cuir vegan",
    "description": "Sac à Dos Chic Nude — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.01 AM (1).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-041",
    "slug": "sac-cabas-luxe-champagne-41",
    "name": "Sac Cabas Luxe Champagne",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 25000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 16,
    "stock": 4,
    "colors": [
      "Camel",
      "Taupe"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Tissu texturé",
    "description": "Sac Cabas Luxe Champagne — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.01 AM (2).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": true
  },
  {
    "id": "prd-042",
    "slug": "pochette-soir-e-argent-42",
    "name": "Pochette Soirée Argent",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 10000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 18,
    "stock": 7,
    "colors": [
      "Champagne"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Synthétique premium",
    "description": "Pochette Soirée Argent — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.01 AM.jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-043",
    "slug": "sac-bandouli-re-classique-camel-43",
    "name": "Sac Bandoulière Classique Camel",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 12500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 20,
    "stock": 10,
    "colors": [
      "Beige",
      "Nude"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Simili cuir",
    "description": "Sac Bandoulière Classique Camel — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.02 AM.jpeg"
    ],
    "isNew": true,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-044",
    "slug": "sac-main-perle-blanc-44",
    "name": "Sac à Main Perle Blanc",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 15000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.1,
    "reviews": 22,
    "stock": 13,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Cuir vegan",
    "description": "Sac à Main Perle Blanc — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.03 AM (1).jpeg"
    ],
    "isNew": true,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-045",
    "slug": "mini-sac-tendance-rose-45",
    "name": "Mini Sac Tendance Rose",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 17500,
    "oldPrice": 21500,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 24,
    "stock": 16,
    "colors": [
      "Rose poudré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Tissu texturé",
    "description": "Mini Sac Tendance Rose — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.03 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-046",
    "slug": "sac-paule-premium-noir-46",
    "name": "Sac Épaule Premium Noir",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 20000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 26,
    "stock": 3,
    "colors": [
      "Doré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Synthétique premium",
    "description": "Sac Épaule Premium Noir — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.03 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-047",
    "slug": "cabas-mode-beige-47",
    "name": "Cabas Mode Beige",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 22500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 28,
    "stock": 6,
    "colors": [
      "Bordeaux"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Simili cuir",
    "description": "Cabas Mode Beige — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": true
  },
  {
    "id": "prd-048",
    "slug": "sac-bandouli-re-or-48",
    "name": "Sac Bandoulière Or",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 25000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 30,
    "stock": 9,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Cuir vegan",
    "description": "Sac Bandoulière Or — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-049",
    "slug": "pochette-glamour-bordeaux-49",
    "name": "Pochette Glamour Bordeaux",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 10000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 32,
    "stock": 12,
    "colors": [
      "Camel",
      "Taupe"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Tissu texturé",
    "description": "Pochette Glamour Bordeaux — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-050",
    "slug": "sac-main-structur-taupe-50",
    "name": "Sac à Main Structuré Taupe",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 12500,
    "oldPrice": 16500,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 34,
    "stock": 15,
    "colors": [
      "Champagne"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Synthétique premium",
    "description": "Sac à Main Structuré Taupe — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-051",
    "slug": "sac-paule-soft-nude-51",
    "name": "Sac Épaule Soft Nude",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 15000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 36,
    "stock": 2,
    "colors": [
      "Beige",
      "Nude"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Simili cuir",
    "description": "Sac Épaule Soft Nude — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.04 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-052",
    "slug": "mini-sac-luxe-noir-52",
    "name": "Mini Sac Luxe Noir",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 17500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 38,
    "stock": 5,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Cuir vegan",
    "description": "Mini Sac Luxe Noir — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-053",
    "slug": "cabas-shopping-cr-me-53",
    "name": "Cabas Shopping Crème",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 20000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.1,
    "reviews": 40,
    "stock": 8,
    "colors": [
      "Rose poudré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Tissu texturé",
    "description": "Cabas Shopping Crème — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": true
  },
  {
    "id": "prd-054",
    "slug": "sac-bandouli-re-l-gance-rose-54",
    "name": "Sac Bandoulière Élégance Rose",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 22500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 42,
    "stock": 11,
    "colors": [
      "Doré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Synthétique premium",
    "description": "Sac Bandoulière Élégance Rose — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-055",
    "slug": "pochette-cristal-dor-55",
    "name": "Pochette Cristal Doré",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 25000,
    "oldPrice": 29000,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 5,
    "stock": 14,
    "colors": [
      "Bordeaux"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Simili cuir",
    "description": "Pochette Cristal Doré — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-056",
    "slug": "sac-main-city-beige-56",
    "name": "Sac à Main City Beige",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 10000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 7,
    "stock": 17,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Cuir vegan",
    "description": "Sac à Main City Beige — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.05 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-057",
    "slug": "sac-paule-chic-champagne-57",
    "name": "Sac Épaule Chic Champagne",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 12500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 9,
    "stock": 4,
    "colors": [
      "Camel",
      "Taupe"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Tissu texturé",
    "description": "Sac Épaule Chic Champagne — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-058",
    "slug": "mini-sac-urban-camel-58",
    "name": "Mini Sac Urban Camel",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 15000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 11,
    "stock": 7,
    "colors": [
      "Champagne"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Synthétique premium",
    "description": "Mini Sac Urban Camel — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-059",
    "slug": "sac-cabas-premium-noir-59",
    "name": "Sac Cabas Premium Noir",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 17500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 13,
    "stock": 10,
    "colors": [
      "Beige",
      "Nude"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Simili cuir",
    "description": "Sac Cabas Premium Noir — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": true
  },
  {
    "id": "prd-060",
    "slug": "sac-bandouli-re-finesse-nude-60",
    "name": "Sac Bandoulière Finesse Nude",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 20000,
    "oldPrice": 24000,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 15,
    "stock": 13,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Cuir vegan",
    "description": "Sac Bandoulière Finesse Nude — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-061",
    "slug": "pochette-prestige-argent-61",
    "name": "Pochette Prestige Argent",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 22500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 17,
    "stock": 16,
    "colors": [
      "Rose poudré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Tissu texturé",
    "description": "Pochette Prestige Argent — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.06 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-062",
    "slug": "sac-main-romance-rose-62",
    "name": "Sac à Main Romance Rose",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 25000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.1,
    "reviews": 19,
    "stock": 3,
    "colors": [
      "Doré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Synthétique premium",
    "description": "Sac à Main Romance Rose — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-063",
    "slug": "sac-paule-moderne-taupe-63",
    "name": "Sac Épaule Moderne Taupe",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 10000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 21,
    "stock": 6,
    "colors": [
      "Bordeaux"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Simili cuir",
    "description": "Sac Épaule Moderne Taupe — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-064",
    "slug": "mini-sac-soir-e-bordeaux-64",
    "name": "Mini Sac Soirée Bordeaux",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 12500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 23,
    "stock": 9,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Cuir vegan",
    "description": "Mini Sac Soirée Bordeaux — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-065",
    "slug": "cabas-raffin-blanc-65",
    "name": "Cabas Raffiné Blanc",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 15000,
    "oldPrice": 19000,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 25,
    "stock": 12,
    "colors": [
      "Camel",
      "Taupe"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Tissu texturé",
    "description": "Cabas Raffiné Blanc — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": true
  },
  {
    "id": "prd-066",
    "slug": "sac-bandouli-re-daily-beige-66",
    "name": "Sac Bandoulière Daily Beige",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 17500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 27,
    "stock": 15,
    "colors": [
      "Champagne"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Synthétique premium",
    "description": "Sac Bandoulière Daily Beige — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM (5).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-067",
    "slug": "pochette-l-gante-noir-67",
    "name": "Pochette Élégante Noir",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 20000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 29,
    "stock": 2,
    "colors": [
      "Beige",
      "Nude"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Simili cuir",
    "description": "Pochette Élégante Noir — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.07 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-068",
    "slug": "sac-main-aura-dor-68",
    "name": "Sac à Main Aura Doré",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 22500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 31,
    "stock": 5,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Cuir vegan",
    "description": "Sac à Main Aura Doré — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-069",
    "slug": "sac-paule-confort-rose-69",
    "name": "Sac Épaule Confort Rose",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 25000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 33,
    "stock": 8,
    "colors": [
      "Rose poudré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Tissu texturé",
    "description": "Sac Épaule Confort Rose — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-070",
    "slug": "mini-sac-charme-champagne-70",
    "name": "Mini Sac Charme Champagne",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 10000,
    "oldPrice": 14000,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 35,
    "stock": 11,
    "colors": [
      "Doré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Synthétique premium",
    "description": "Mini Sac Charme Champagne — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-071",
    "slug": "cabas-signature-camel-71",
    "name": "Cabas Signature Camel",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 12500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.1,
    "reviews": 37,
    "stock": 14,
    "colors": [
      "Bordeaux"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Simili cuir",
    "description": "Cabas Signature Camel — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": true
  },
  {
    "id": "prd-072",
    "slug": "sac-bandouli-re-trend-nude-72",
    "name": "Sac Bandoulière Trend Nude",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 15000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 39,
    "stock": 17,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Cuir vegan",
    "description": "Sac Bandoulière Trend Nude — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.08 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-073",
    "slug": "pochette-lux-beige-73",
    "name": "Pochette Lux Beige",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 17500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 41,
    "stock": 4,
    "colors": [
      "Camel",
      "Taupe"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Tissu texturé",
    "description": "Pochette Lux Beige — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-074",
    "slug": "sac-main-velvet-bordeaux-74",
    "name": "Sac à Main Velvet Bordeaux",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 20000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 4,
    "stock": 7,
    "colors": [
      "Champagne"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Synthétique premium",
    "description": "Sac à Main Velvet Bordeaux — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-075",
    "slug": "sac-paule-icon-noir-75",
    "name": "Sac Épaule Icon Noir",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 22500,
    "oldPrice": 26500,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 6,
    "stock": 10,
    "colors": [
      "Beige",
      "Nude"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Simili cuir",
    "description": "Sac Épaule Icon Noir — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-076",
    "slug": "mini-sac-bijou-argent-76",
    "name": "Mini Sac Bijou Argent",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 25000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 8,
    "stock": 13,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Cuir vegan",
    "description": "Mini Sac Bijou Argent — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-077",
    "slug": "cabas-douceur-rose-77",
    "name": "Cabas Douceur Rose",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 10000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 10,
    "stock": 16,
    "colors": [
      "Rose poudré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Tissu texturé",
    "description": "Cabas Douceur Rose — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.09 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": true
  },
  {
    "id": "prd-078",
    "slug": "sac-bandouli-re-star-taupe-78",
    "name": "Sac Bandoulière Star Taupe",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 12500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 12,
    "stock": 3,
    "colors": [
      "Doré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Synthétique premium",
    "description": "Sac Bandoulière Star Taupe — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-079",
    "slug": "pochette-nude-chic-79",
    "name": "Pochette Nude Chic",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 15000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 14,
    "stock": 6,
    "colors": [
      "Bordeaux"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Simili cuir",
    "description": "Pochette Nude Chic — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-080",
    "slug": "sac-main-majest-cr-me-80",
    "name": "Sac à Main Majesté Crème",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 17500,
    "oldPrice": 21500,
    "currency": "XOF",
    "rating": 4.1,
    "reviews": 16,
    "stock": 9,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Cuir vegan",
    "description": "Sac à Main Majesté Crème — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-081",
    "slug": "sac-paule-glow-dor-81",
    "name": "Sac Épaule Glow Doré",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 20000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.2,
    "reviews": 18,
    "stock": 12,
    "colors": [
      "Camel",
      "Taupe"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Tissu texturé",
    "description": "Sac Épaule Glow Doré — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-082",
    "slug": "mini-sac-pearl-blanc-82",
    "name": "Mini Sac Pearl Blanc",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 22500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.3,
    "reviews": 20,
    "stock": 15,
    "colors": [
      "Champagne"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Synthétique premium",
    "description": "Mini Sac Pearl Blanc — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.10 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-083",
    "slug": "cabas-urban-beige-83",
    "name": "Cabas Urban Beige",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 25000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.4,
    "reviews": 22,
    "stock": 2,
    "colors": [
      "Beige",
      "Nude"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Simili cuir",
    "description": "Cabas Urban Beige — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (1).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": true
  },
  {
    "id": "prd-084",
    "slug": "sac-bandouli-re-bloom-rose-84",
    "name": "Sac Bandoulière Bloom Rose",
    "category": "Sacs & Accessoires",
    "subcategory": "Mini sacs",
    "price": 10000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.5,
    "reviews": 24,
    "stock": 5,
    "colors": [
      "Noir"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Week-end",
      "Quotidien"
    ],
    "material": "Cuir vegan",
    "description": "Sac Bandoulière Bloom Rose — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (2).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-085",
    "slug": "pochette-classique-noir-85",
    "name": "Pochette Classique Noir",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs à main",
    "price": 12500,
    "oldPrice": 16500,
    "currency": "XOF",
    "rating": 4.6,
    "reviews": 26,
    "stock": 8,
    "colors": [
      "Rose poudré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Quotidien",
      "Travail"
    ],
    "material": "Tissu texturé",
    "description": "Pochette Classique Noir — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (3).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-086",
    "slug": "sac-main-lise-champagne-86",
    "name": "Sac à Main Élise Champagne",
    "category": "Sacs & Accessoires",
    "subcategory": "Sacs bandoulière",
    "price": 15000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.7,
    "reviews": 28,
    "stock": 11,
    "colors": [
      "Doré"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Travail",
      "Soirée"
    ],
    "material": "Synthétique premium",
    "description": "Sac à Main Élise Champagne — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (4).jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  },
  {
    "id": "prd-087",
    "slug": "sac-paule-nova-camel-87",
    "name": "Sac Épaule Nova Camel",
    "category": "Sacs & Accessoires",
    "subcategory": "Cabas",
    "price": 17500,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.8,
    "reviews": 30,
    "stock": 14,
    "colors": [
      "Bordeaux"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Soirée",
      "Cérémonie"
    ],
    "material": "Simili cuir",
    "description": "Sac Épaule Nova Camel — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM (5).jpeg"
    ],
    "isNew": false,
    "isTrending": true,
    "isFeatured": false
  },
  {
    "id": "prd-088",
    "slug": "mini-sac-diva-bordeaux-88",
    "name": "Mini Sac Diva Bordeaux",
    "category": "Sacs & Accessoires",
    "subcategory": "Pochettes",
    "price": 20000,
    "oldPrice": null,
    "currency": "XOF",
    "rating": 4.9,
    "reviews": 32,
    "stock": 17,
    "colors": [
      "Blanc",
      "Crème"
    ],
    "sizes": [
      "Unique"
    ],
    "occasion": [
      "Cérémonie",
      "Week-end"
    ],
    "material": "Cuir vegan",
    "description": "Mini Sac Diva Bordeaux — l'accessoire idéal pour compléter votre look avec élégance. Design soigné, finition premium et excellent rapport qualité-prix.",
    "images": [
      "/products/sacs-accessoires/WhatsApp Image 2026-11-29 at 10.12.11 AM.jpeg"
    ],
    "isNew": false,
    "isTrending": false,
    "isFeatured": false
  }
];

export const categories = ['Chaussures', 'Sacs & Accessoires'] as const;
export const allSubcategories = Array.from(new Set(products.map(p => p.subcategory)));
export const allColors = Array.from(new Set(products.flatMap(p => p.colors)));
export const allSizes = Array.from(new Set(products.flatMap(p => p.sizes)));
export const allOccasions = Array.from(new Set(products.flatMap(p => p.occasion)));
export function getProductBySlug(slug: string) { return products.find(p => p.slug === slug); }
export function getProductsByCategory(category: Category) { return products.filter(p => p.category === category); }
export function formatPrice(price: number) { return new Intl.NumberFormat('fr-FR').format(price) + ' FCFA'; }
