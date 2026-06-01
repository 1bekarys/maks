const fs = require('fs');
const path = require('path');

// Configuration
const productsDir = path.join(__dirname, 'lib', 'products');
const imagesDir = path.join(__dirname, 'public', 'images', 'products');

let stats = {
  processed: 0,
  updated: 0,
  errors: [],
};

/**
 * Find all product.ts files recursively
 */
function findProductFiles(dir) {
  let results = [];
  try {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const file of files) {
      const fullPath = path.join(dir, file.name);
      if (file.isDirectory()) {
        // Recurse into subdirectories
        results = results.concat(findProductFiles(fullPath));
      } else if (file.name === 'product.ts') {
        results.push(fullPath);
      }
    }
  } catch (err) {
    console.error(`Error reading directory ${dir}:`, err.message);
  }
  return results;
}

/**
 * Get the available images in a directory and return an object mapping
 * "main" and "gallery-X" to actual filenames with extensions
 */
function getAvailableImages(imagePath) {
  const result = {
    main: null,
    gallery: {},
  };

  try {
    if (!fs.existsSync(imagePath)) {
      return result;
    }

    const files = fs.readdirSync(imagePath);

    for (const file of files) {
      const nameLower = file.toLowerCase();
      if (nameLower.startsWith('main.')) {
        result.main = file;
      } else if (nameLower.startsWith('gallery-')) {
        // Extract gallery number (e.g., "gallery-1")
        const match = nameLower.match(/gallery-(\d+)\./);
        if (match) {
          const galleryNum = match[1];
          result.gallery[galleryNum] = file;
        }
      }
    }
  } catch (err) {
    console.error(`Error reading image directory ${imagePath}:`, err.message);
  }

  return result;
}

/**
 * Extract category and product slug from a product.ts path
 */
function extractMetadata(filePath) {
  const parts = filePath.split(path.sep);
  
  // Find the index of 'products' in the path
  const productsIndex = parts.findIndex(p => p === 'products');
  if (productsIndex === -1 || productsIndex + 2 >= parts.length) {
    return null;
  }

  const category = parts[productsIndex + 1];
  const productSlug = parts[productsIndex + 2];
  
  return { category, productSlug };
}

/**
 * Parse the product.ts file and extract the category field
 */
function parseProductFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // Use a regex to find the category field
    const categoryMatch = content.match(/category:\s*["']([^"']+)["']/);
    if (!categoryMatch) {
      throw new Error('No category field found in product object');
    }
    
    const categoryFromObject = categoryMatch[1];
    return categoryFromObject;
  } catch (err) {
    throw new Error(`Failed to parse ${filePath}: ${err.message}`);
  }
}

/**
 * Generate updated product.ts content with correct image paths
 */
function generateUpdatedContent(content, category, productSlug, imageMap) {
  // Get the main image filename or fallback to main.jpeg
  const mainImageFile = imageMap.main || 'main.jpeg';
  const mainImagePath = `/images/products/${category}/${productSlug}/${mainImageFile}`;

  // Build the images array
  const imagesArray = [mainImagePath];
  
  // Add gallery images in order
  const galleryNumbers = Object.keys(imageMap.gallery)
    .map(num => parseInt(num, 10))
    .sort((a, b) => a - b);
  
  for (const galleryNum of galleryNumbers) {
    const galleryFile = imageMap.gallery[galleryNum];
    const galleryPath = `/images/products/${category}/${productSlug}/${galleryFile}`;
    imagesArray.push(galleryPath);
  }

  // Replace the image field
  let updated = content.replace(
    /image:\s*["'][^"']*["']/,
    `image: "${mainImagePath}"`
  );

  // Replace the images array (multiline)
  // This regex is more forgiving for array formatting
  updated = updated.replace(
    /images:\s*\[\s*[^\]]*\s*\]/s,
    `images: [${imagesArray.map(img => `"${img}"`).join(', ')}]`
  );

  return updated;
}

/**
 * Process a single product.ts file
 */
function processProductFile(filePath) {
  try {
    stats.processed++;

    // Extract metadata from file path
    const metadata = extractMetadata(filePath);
    if (!metadata) {
      stats.errors.push(`${filePath}: Could not extract category/slug from path`);
      return;
    }

    const { category: folderCategory, productSlug } = metadata;

    // Parse the product object to get the category field
    let categoryFromObject;
    try {
      categoryFromObject = parseProductFile(filePath);
    } catch (err) {
      stats.errors.push(`${filePath}: ${err.message}`);
      return;
    }

    // Use the category from the object (it should match the folder structure)
    const category = categoryFromObject;

    // Get available images from disk
    const imagePath = path.join(imagesDir, category, productSlug);
    const imageMap = getAvailableImages(imagePath);

    // Read current content
    const currentContent = fs.readFileSync(filePath, 'utf-8');

    // Generate updated content
    const updatedContent = generateUpdatedContent(currentContent, category, productSlug, imageMap);

    // Check if content actually changed
    if (currentContent === updatedContent) {
      return; // No changes needed
    }

    // Write updated content
    fs.writeFileSync(filePath, updatedContent, 'utf-8');
    stats.updated++;

    console.log(`✓ Updated: ${filePath}`);
    console.log(`  Category: ${category}, Slug: ${productSlug}`);
    console.log(`  Images: main="${imageMap.main || 'main.jpeg'}", galleries: ${Object.keys(imageMap.gallery).length}`);
  } catch (err) {
    stats.errors.push(`${filePath}: ${err.message}`);
    console.error(`✗ Error processing ${filePath}:`, err.message);
  }
}

/**
 * Main execution
 */
function main() {
  console.log('🔍 Finding all product.ts files...\n');
  
  const productFiles = findProductFiles(productsDir);
  console.log(`Found ${productFiles.length} product.ts files\n`);

  console.log('🔧 Processing files...\n');
  
  for (const filePath of productFiles) {
    processProductFile(filePath);
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 SUMMARY');
  console.log('='.repeat(60));
  console.log(`✓ Processed: ${stats.processed} files`);
  console.log(`✓ Updated: ${stats.updated} files`);
  
  if (stats.errors.length > 0) {
    console.log(`✗ Errors: ${stats.errors.length}`);
    console.log('\nErrors:');
    stats.errors.forEach(err => console.log(`  - ${err}`));
  } else {
    console.log('✓ No errors!');
  }
}

main();
