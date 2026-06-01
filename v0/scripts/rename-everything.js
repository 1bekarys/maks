const fs = require("fs");
const path = require("path");

// Подключаем карту
const rawRenameMap = require("../rename-map.js");

const renameMap = {};
for (const [key, value] of Object.entries(rawRenameMap)) {
  renameMap[key.trim().toLowerCase()] = value.trim();
}

if (Object.keys(renameMap).length === 0) {
  console.error("\n❌ ОШИБКА: Карта переименований пуста!");
  process.exit(1);
}

const PROJECT_ROOT = path.join(__dirname, "..");
const PRODUCTS_DIR = path.join(PROJECT_ROOT, "lib", "products");
const IMAGES_DIR = path.join(PROJECT_ROOT, "public", "images", "products");

const CODE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);

const report = { folders: [], files: [], images: [] };

function walk(dir, callback) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir);
  for (const entry of entries) {
    const fullPath = path.join(dir, entry);
    if (fs.statSync(fullPath).isDirectory()) {
      walk(fullPath, callback);
      callback(fullPath);
    } else {
      callback(fullPath);
    }
  }
}

function renameFolders(rootDir) {
  if (!fs.existsSync(rootDir)) return;

  walk(rootDir, (targetPath) => {
    if (!fs.existsSync(targetPath)) return;
    const stat = fs.statSync(targetPath);
    if (!stat.isDirectory()) return;

    const folderName = path.basename(targetPath);
    const folderNameLower = folderName.toLowerCase();

    if (renameMap[folderNameLower]) {
      const newName = renameMap[folderNameLower];
      const newPath = path.join(path.dirname(targetPath), newName);

      if (fs.existsSync(newPath)) return;

      fs.renameSync(targetPath, newPath);
      report.folders.push({ old: folderName, new: newName });
      console.log(`  ⚡ DIR RENAME: ${folderName} -> ${newName}`);
    }
  });
}

function updateSourceFiles() {
  // ИСПРАВЛЕНИЕ: Сортируем ключи по длине (от самых длинных к коротким),
  // чтобы избежать конфликтов подстрок (например, "имя-4-sht" обработается раньше, чем "имя")
  const sortedRules = Object.entries(rawRenameMap).sort((a, b) => b[0].trim().length - a[0].trim().length);

  walk(PROJECT_ROOT, (targetPath) => {
    if (!fs.existsSync(targetPath)) return;
    if (targetPath.includes("node_modules") || targetPath.includes(".next") || targetPath.includes(".git")) return;

    const stat = fs.statSync(targetPath);
    if (stat.isFile()) {
      const ext = path.extname(targetPath);
      if (!CODE_EXTENSIONS.has(ext)) return;

      let content = fs.readFileSync(targetPath, "utf8");
      let changed = false;

      for (const [oldSlug, newSlug] of sortedRules) {
        const trimmedOld = oldSlug.trim();
        if (content.includes(trimmedOld)) {
          content = content.split(trimmedOld).join(newSlug.trim());
          changed = true;
        }
      }

      if (changed) {
        fs.writeFileSync(targetPath, content, "utf8");
        report.files.push(targetPath);
        console.log(`  📝 UPDATED CODE IN: ${path.relative(PROJECT_ROOT, targetPath)}`);
      }
    }
  });
}

console.log(`\nЗагружено правил из rename-map.js: ${Object.keys(renameMap).length}`);

console.log("\n--- ШАГ 1: Переименование папок продуктов ---");
renameFolders(PRODUCTS_DIR);

console.log("\n--- ШАГ 2: Переименование папок картинок ---");
renameFolders(IMAGES_DIR);

console.log("\n--- ШАГ 3: Обновление импортов в коде (Безопасный режим) ---");
updateSourceFiles();

console.log("\n================================");
console.log(`✅ Папок переименовано: ${report.folders.length}`);
console.log(`✅ Файлов кода обновлено: ${report.files.length}`);
console.log("================================\n");