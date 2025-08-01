#!/usr/bin/env node

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

console.log('🔍 执行发布前检查...\n');

// 检查必要文件
const requiredFiles = [
  'package.json',
  'README.md',
  'LICENSE',
  'dist/index.js',
  'dist/index.d.ts'
];

let allFilesExist = true;
for (const file of requiredFiles) {
  if (existsSync(file)) {
    console.log(`✅ ${file} 存在`);
  } else {
    console.log(`❌ ${file} 缺失`);
    allFilesExist = false;
  }
}

// 检查package.json配置
try {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  
  console.log('\n📦 Package.json 检查:');
  console.log(`✅ 名称: ${pkg.name}`);
  console.log(`✅ 版本: ${pkg.version}`);
  console.log(`✅ 描述: ${pkg.description}`);
  console.log(`✅ 主入口: ${pkg.main}`);
  console.log(`✅ 二进制文件: ${pkg.bin['logo-mcp']}`);
  console.log(`✅ 仓库: ${pkg.repository.url}`);
  
  // 检查关键字
  if (pkg.keywords && pkg.keywords.length > 0) {
    console.log(`✅ 关键字: ${pkg.keywords.join(', ')}`);
  } else {
    console.log('⚠️  建议添加关键字以提高可发现性');
  }
  
} catch (error) {
  console.log('❌ package.json 解析失败:', error.message);
  allFilesExist = false;
}

// 检查构建输出
if (existsSync('dist')) {
  console.log('\n🏗️  构建输出检查:');
  const distFiles = ['index.js', 'logo-extractor.js', 'image-processor.js', 'vector-converter.js'];
  for (const file of distFiles) {
    const fullPath = join('dist', file);
    if (existsSync(fullPath)) {
      console.log(`✅ ${fullPath} 存在`);
    } else {
      console.log(`❌ ${fullPath} 缺失`);
      allFilesExist = false;
    }
  }
}

console.log('\n' + '='.repeat(50));
if (allFilesExist) {
  console.log('🎉 所有检查通过！准备发布到NPM');
  console.log('\n运行以下命令发布:');
  console.log('npm publish');
} else {
  console.log('❌ 发现问题，请修复后再发布');
  process.exit(1);
}