const fs = require('fs');
const path = require('path');

// Rename the nasosy folder to pumps
const nasosyPath = path.join(__dirname, 'public', 'images', 'products', 'nasosy');
const pumpsPath = path.join(__dirname, 'public', 'images', 'products', 'pumps');

try {
  if (fs.existsSync(nasosyPath)) {
    fs.renameSync(nasosyPath, pumpsPath);
    console.log('✓ Renamed: nasosy → pumps');
  } else {
    console.log('! Folder nasosy not found');
  }
} catch (err) {
  console.error('✗ Error renaming nasosy:', err.message);
}

// Now update all pump product files to use 'pumps' instead of 'nasosy'
const productsDir = path.join(__dirname, 'lib', 'products', 'pumps');

function findAndFixPumpFiles(dir) {
  let fixed = 0;
  try {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const file of files) {
      const fullPath = path.join(dir, file.name);
      if (file.isDirectory()) {
        const productFile = path.join(fullPath, 'product.ts');
        if (fs.existsSync(productFile)) {
          let content = fs.readFileSync(productFile, 'utf-8');
          const original = content;
          
          // Replace nasosy with pumps in image paths
          content = content.replace(/\/images\/products\/nasosy\//g, '/images/products/pumps/');
          
          if (content !== original) {
            fs.writeFileSync(productFile, content, 'utf-8');
            fixed++;
            console.log(`✓ Fixed: ${file.name}`);
          }
        }
      }
    }
  } catch (err) {
    console.error(`Error processing pump files:`, err.message);
  }
  
  return fixed;
}

console.log('\n🔧 Fixing pump product files...');
const fixedPumps = findAndFixPumpFiles(productsDir);
console.log(`✓ Fixed pump files: ${fixedPumps}`);

// Now fix washer product files - they reference 'washers' but should reference 'pressure-washers'
const washersDir = path.join(__dirname, 'lib', 'products', 'pressure-washers');

function findAndFixWasherFiles(dir) {
  let fixed = 0;
  try {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const file of files) {
      const fullPath = path.join(dir, file.name);
      if (file.isDirectory()) {
        const productFile = path.join(fullPath, 'product.ts');
        if (fs.existsSync(productFile)) {
          let content = fs.readFileSync(productFile, 'utf-8');
          const original = content;
          
          // Replace washers with pressure-washers in image paths
          content = content.replace(/\/images\/products\/washers\//g, '/images/products/pressure-washers/');
          
          if (content !== original) {
            fs.writeFileSync(productFile, content, 'utf-8');
            fixed++;
            console.log(`✓ Fixed: ${file.name}`);
          }
        }
      }
    }
  } catch (err) {
    console.error(`Error processing washer files:`, err.message);
  }
  
  return fixed;
}

console.log('\n🔧 Fixing washer product files...');
const fixedWashers = findAndFixWasherFiles(washersDir);
console.log(`✓ Fixed washer files: ${fixedWashers}`);

console.log('\n' + '='.repeat(60));
console.log('📊 COMPLETE');
console.log('='.repeat(60));
console.log(`✓ Folder renamed: nasosy → pumps`);
console.log(`✓ Pump product files updated: ${fixedPumps}`);
console.log(`✓ Washer product files updated: ${fixedWashers}`);
