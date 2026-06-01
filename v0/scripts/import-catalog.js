#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// ============================================================================
// IMPORT CONFIGURATION
// ============================================================================

const IMPORT_DIR = path.join(__dirname, '../../extracted_excel_content');
const PRODUCTS_DIR = path.join(__dirname, '../lib/products');
const PUBLIC_DIR = path.join(__dirname, '../public/images');
const CATEGORIES_FILE = path.join(__dirname, '../lib/categories.ts');

// Category name to slug mapping
const CATEGORY_MAPPING = {
  'быстроразъёмные соединения': 'bystrorazyomnye-soedineniya',
  'катушки для шланга': 'katushki-dlya-shlangov',
  'мойки': 'moyki-vysokogo-davleniya',
  'мойки датчики давления': 'moyki-datchikovdavleniya',
  'мойки клапаны': 'moyki-klapany',
  'мойки манометры': 'moyki-manometry',
  'мойки редуктор': 'moyki-reduktor',
  'мойки ремкомплекты': 'moyki-remkomplekty',
  'насадки, форсунки': 'nasadki-forsunki',
  'насосы': 'nasosy',
  'переходники и соединения': 'perekhodniki-i-soedineniya',
  'пистолеты для мойки': 'pistolety-dlya-moyki',
  'прочие аксессуары': 'prochie-aksessuary',
  'шланги высокого давления': 'shlangi-vysokogo-davleniya',
};

// ============================================================================
// UTILITIES
// ============================================================================

function slugify(text) {
  // First, replace Russian characters with Latin equivalents
  const rusToLat = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh', 'з': 'z',
    'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r',
    'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'Yo', 'Ж': 'Zh', 'З': 'Z',
    'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R',
    'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'H', 'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Sch',
    'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'Yu', 'Я': 'Ya'
  };
  
  let result = '';
  for (const char of text) {
    result += rusToLat[char] || char;
  }
  
  return result
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function createDirectoryIfNotExists(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function clearDirectory(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  createDirectoryIfNotExists(dir);
}

function parseTxtFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const data = {};

  // First, extract price with a more robust pattern
  const priceMatch = content.match(/price:\s*(\d+)/);
  if (priceMatch) {
    data.price = parseInt(priceMatch[1]);
  }

  // Extract description
  const descMatch = content.match(/description:\s*"([^"]*(?:\n[^"]*)*)"/);
  if (descMatch) {
    data.description = descMatch[1].trim();
  } else {
    // Try single line
    const singleLineMatch = content.match(/description:\s*([^\n]*)/);
    if (singleLineMatch) {
      data.description = singleLineMatch[1].trim();
    }
  }

  return data;
}

function extractPrice(data) {
  if (data.price) {
    return data.price;
  }
  return null;
}

function getImageFiles(dir) {
  const files = fs.readdirSync(dir);
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  return files
    .filter(f => imageExtensions.includes(path.extname(f).toLowerCase()))
    .sort();
}

function copyImage(source, dest) {
  createDirectoryIfNotExists(path.dirname(dest));
  fs.copyFileSync(source, dest);
}

// ============================================================================
// SCAN IMPORT DIRECTORY
// ============================================================================

function scanImportDirectory() {
  const result = {
    categories: {},
    stats: {
      totalProducts: 0,
      totalCategories: 0,
      errors: [],
    },
  };

  const categories = fs.readdirSync(IMPORT_DIR);

  for (const category of categories) {
    const categoryPath = path.join(IMPORT_DIR, category);
    if (!fs.statSync(categoryPath).isDirectory()) continue;

    const categorySlug = CATEGORY_MAPPING[category.toLowerCase()];
    if (!categorySlug) {
      result.stats.errors.push(`Unknown category: ${category}`);
      continue;
    }

    result.categories[categorySlug] = {
      name: category,
      slug: categorySlug,
      products: [],
    };

    const products = fs.readdirSync(categoryPath);

    for (const product of products) {
      const productPath = path.join(categoryPath, product);
      if (!fs.statSync(productPath).isDirectory()) continue;

      try {
        const files = fs.readdirSync(productPath);
        const txtFile = files.find(f => f.endsWith('.txt'));
        const imageFiles = getImageFiles(productPath);

        if (!txtFile) {
          result.stats.errors.push(`No TXT file in ${categorySlug}/${product}`);
          continue;
        }

        if (imageFiles.length === 0) {
          result.stats.errors.push(`No images in ${categorySlug}/${product}`);
          continue;
        }

        const txtPath = path.join(productPath, txtFile);
        const data = parseTxtFile(txtPath);
        const price = extractPrice(data);
        const productSlug = slugify(product);

        result.categories[categorySlug].products.push({
          name: product,
          slug: productSlug,
          path: productPath,
          data,
          price,
          imageFiles,
          description: data.description || '',
        });

        result.stats.totalProducts++;
      } catch (error) {
        result.stats.errors.push(
          `Error processing ${categorySlug}/${product}: ${error.message}`
        );
      }
    }

    result.stats.totalCategories++;
  }

  return result;
}

// ============================================================================
// GENERATE PRODUCT FILES
// ============================================================================

function generateProductFile(productId, product, categorySlug, images, localProductIndex) {
  // For simplicity, we'll import images directly from the public folder using relative URLs
  // instead of ES6 imports, which avoids issues with Cyrillic filenames
  
  const imageUrls = images
    .map(img => `/images/products/${categorySlug}/${product.slug}/${img}`)
    .join('", "');

  // Use JSON.stringify to properly escape all special characters including newlines
  const escapedName = JSON.stringify(product.name);
  const escapedDescription = JSON.stringify(product.description);

  // Use the local product index for the export name (0, 1, 2... per category)
  const exportName = `product${localProductIndex}`;

  const code = `
import { Product } from "../../../types"

export const ${exportName}: Product = {
  id: ${productId},
  name: ${escapedName},
  price: ${product.price || null},
  image: "/images/products/${categorySlug}/${product.slug}/${images[0]}",
  images: ["${imageUrls}"],
  inStock: true,
  category: "${categorySlug}",
  description: ${escapedDescription},
  characteristics: {},
}
`;

  return code;
}

function generateCategoryIndexFile(products) {
  if (products.length === 0) {
    return `
import { Product } from "../../types"

export const products: Product[] = []
`;
  }

  const imports = products
    .map((p, idx) => `import { product${idx} } from "./${p.slug}/product"`)
    .join('\n');

  const exports = products.map((_, idx) => `product${idx}`).join(',\n  ');

  const code = `
import { Product } from "../../types"

${imports}

export const products: Product[] = [
  ${exports},
]
`;

  return code;
}

// ============================================================================
// MAIN IMPORT PROCESS
// ============================================================================

async function importCatalog() {
  console.log('🚀 Starting catalog import...\n');

  // Step 1: Scan import directory
  console.log('📂 Scanning import directory...');
  const importData = scanImportDirectory();

  console.log(
    `✅ Found ${importData.stats.totalProducts} products in ${importData.stats.totalCategories} categories\n`
  );

  if (importData.stats.errors.length > 0) {
    console.log('⚠️  Errors found:');
    importData.stats.errors.forEach(err => console.log(`  - ${err}`));
    console.log();
  }

  // Step 2: Clear existing products
  console.log('🧹 Clearing existing products...');
  Object.keys(CATEGORY_MAPPING).forEach(cat => {
    const categorySlug = CATEGORY_MAPPING[cat];
    const categoryDir = path.join(PRODUCTS_DIR, categorySlug);
    if (fs.existsSync(categoryDir)) {
      fs.rmSync(categoryDir, { recursive: true, force: true });
    }
  });
  console.log('✅ Cleared existing products\n');

  // Step 3: Generate product files and copy images
  console.log('📝 Generating product files...');
  let productId = 1;
  const categoryProductCounts = {};

  for (const categorySlug in importData.categories) {
    const category = importData.categories[categorySlug];
    const categoryDir = path.join(PRODUCTS_DIR, categorySlug);
    createDirectoryIfNotExists(categoryDir);

    const categoryProducts = [];
    let localProductIndex = 0;

    for (const product of category.products) {
      const productDir = path.join(categoryDir, product.slug);
      createDirectoryIfNotExists(productDir);

      // Copy images
      const imageDestDir = path.join(PUBLIC_DIR, 'products', categorySlug, product.slug);
      createDirectoryIfNotExists(imageDestDir);

      for (const image of product.imageFiles) {
        const source = path.join(product.path, image);
        const dest = path.join(imageDestDir, image);
        copyImage(source, dest);
      }

      // Generate product.ts file
      const productCode = generateProductFile(productId, product, categorySlug, product.imageFiles, localProductIndex);
      fs.writeFileSync(path.join(productDir, 'product.ts'), productCode);

      categoryProducts.push({ ...product, id: productId });
      productId++;
      localProductIndex++;
    }

    // Generate index.ts for category
    const indexCode = generateCategoryIndexFile(categoryProducts);
    fs.writeFileSync(path.join(categoryDir, 'index.ts'), indexCode);

    categoryProductCounts[categorySlug] = categoryProducts.length;
    console.log(`  ✅ ${categorySlug}: ${categoryProducts.length} products`);
  }

  console.log('✅ Generated product files\n');

  // Step 4: Generate main products index
  console.log('📑 Updating main products index...');
  const imports = Object.keys(CATEGORY_MAPPING).map(cat => {
    const slug = CATEGORY_MAPPING[cat];
    const varName = slug.replace(/-/g, '_');
    return `import { products as ${varName} } from "./${slug}"`;
  });

  const exports = Object.keys(CATEGORY_MAPPING).map(cat => {
    const slug = CATEGORY_MAPPING[cat];
    const varName = slug.replace(/-/g, '_');
    return `  ...${varName},`;
  });

  const mainIndexCode = `
import { Product } from "../types"

${imports.join('\n')}

export const allProducts: Product[] = [
${exports.join('\n')}
]

export function getProductCountByCategory(categorySlug: string): number {
  return allProducts.filter((p) => p.category === categorySlug).length
}
`;

  fs.writeFileSync(path.join(PRODUCTS_DIR, 'index.ts'), mainIndexCode);
  console.log('✅ Updated main products index\n');

  // Step 5: Generate report
  console.log('📊 IMPORT REPORT');
  console.log('=====================================');
  console.log(`✅ Total Products Imported: ${productId - 1}`);
  console.log(`✅ Total Categories Created: ${importData.stats.totalCategories}`);
  console.log(`⚠️  Total Errors: ${importData.stats.errors.length}`);
  console.log('');
  console.log('Categories:');
  Object.entries(categoryProductCounts).forEach(([slug, count]) => {
    console.log(`  - ${slug}: ${count} products`);
  });

  if (importData.stats.errors.length > 0) {
    console.log('');
    console.log('Errors:');
    importData.stats.errors.forEach(err => console.log(`  - ${err}`));
  }

  console.log('=====================================');
  console.log('✅ Import completed successfully!\n');
}

// Run import
importCatalog().catch(err => {
  console.error('❌ Import failed:', err);
  process.exit(1);
});
