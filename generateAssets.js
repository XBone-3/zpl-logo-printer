const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Create directories if they don't exist
const dirs = [
  'android/app/src/main/res/mipmap-mdpi',
  'android/app/src/main/res/mipmap-hdpi',
  'android/app/src/main/res/mipmap-xhdpi',
  'android/app/src/main/res/mipmap-xxhdpi',
  'android/app/src/main/res/mipmap-xxxhdpi',
  'ios/zplLogoPrinter/Images.xcassets/AppIcon.appiconset',
  'ios/zplLogoPrinter/Images.xcassets/SplashScreen.imageset'
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// SVG template for creating icons with gradient
const createIconSVG = (size) => `
<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" fill="url(#grad)"/>
  <text x="${size/2}" y="${size/2 + 8}" font-size="${size/3}" font-weight="bold" fill="white" text-anchor="middle" font-family="Arial">ZPL</text>
</svg>
`;

// SVG template for splash screen
const createSplashSVG = (width, height) => `
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="splashGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#splashGrad)"/>
  <text x="${width/2}" y="${height/2 - 40}" font-size="80" font-weight="bold" fill="white" text-anchor="middle" font-family="Arial">ZPL Logo Printer</text>
  <text x="${width/2}" y="${height/2 + 30}" font-size="24" fill="white" text-anchor="middle" font-family="Arial" opacity="0.8">React Native App</text>
</svg>
`;

// Android icon sizes
const androidSizes = [
  { size: 48, dir: 'android/app/src/main/res/mipmap-mdpi', files: ['ic_launcher.png', 'ic_launcher_round.png'] },
  { size: 72, dir: 'android/app/src/main/res/mipmap-hdpi', files: ['ic_launcher.png', 'ic_launcher_round.png'] },
  { size: 96, dir: 'android/app/src/main/res/mipmap-xhdpi', files: ['ic_launcher.png', 'ic_launcher_round.png'] },
  { size: 144, dir: 'android/app/src/main/res/mipmap-xxhdpi', files: ['ic_launcher.png', 'ic_launcher_round.png'] },
  { size: 192, dir: 'android/app/src/main/res/mipmap-xxxhdpi', files: ['ic_launcher.png', 'ic_launcher_round.png'] }
];

// iOS icon sizes
const iosSizes = [
  { size: 120, name: 'Icon-60@2x.png' },
  { size: 180, name: 'Icon-60@3x.png' },
  { size: 152, name: 'Icon-76@2x.png' },
  { size: 167, name: 'Icon-83.5@2x.png' },
  { size: 120, name: 'Icon-App-120x120@1x.png' },
  { size: 120, name: 'Icon-App-120x120@2x.png' },
  { size: 120, name: 'Icon-App-120x120@3x.png' },
  { size: 152, name: 'Icon-App-152x152@1x.png' },
  { size: 152, name: 'Icon-App-152x152@2x.png' },
  { size: 152, name: 'Icon-App-152x152@3x.png' },
  { size: 167, name: 'Icon-App-167x167@1x.png' },
  { size: 167, name: 'Icon-App-167x167@2x.png' },
  { size: 180, name: 'Icon-App-180x180@1x.png' }
];

// Splash screen sizes
const splashSizes = [
  { width: 1125, height: 2436, androidName: 'splash_1125x2436_3x.png', iosName: 'splash-1125x2436@3x.png' },
  { width: 750, height: 1624, androidName: 'splash_750x1624_2x.png', iosName: 'splash-750x1624@2x.png' },
  { width: 1080, height: 1920, androidName: 'splash_1080x1920.png', iosName: 'splash_1080x1920.png' }
];

async function generateAssets() {
  console.log('Generating Android icons...');
  for (const { size, dir, files } of androidSizes) {
    const svg = createIconSVG(size);
    for (const file of files) {
      const filePath = path.join(dir, file);
      await sharp(Buffer.from(svg))
        .png()
        .toFile(filePath);
      console.log(`✓ Generated ${filePath}`);
    }
  }

  console.log('\nGenerating iOS icons...');
  for (const { size, name } of iosSizes) {
    const svg = createIconSVG(size);
    const filePath = path.join('ios/zplLogoPrinter/Images.xcassets/AppIcon.appiconset', name);
    await sharp(Buffer.from(svg))
      .png()
      .toFile(filePath);
    console.log(`✓ Generated ${filePath}`);
  }

  console.log('\nGenerating splash screens...');
  for (const { width, height, androidName, iosName } of splashSizes) {
    const svg = createSplashSVG(width, height);
    const androidPath = path.join('android/app/src/main/res/drawable', androidName);
    fs.mkdirSync(path.dirname(androidPath), { recursive: true });
    await sharp(Buffer.from(svg))
      .png()
      .toFile(androidPath);
    console.log(`✓ Generated ${androidPath}`);
    
    // Also copy to iOS splash screens
    const iosPath = path.join('ios/zplLogoPrinter/Images.xcassets/SplashScreen.imageset', iosName);
    await sharp(Buffer.from(svg))
      .png()
      .toFile(iosPath);
    console.log(`✓ Generated ${iosPath}`);
  }

  // Create Contents.json for iOS icons
  const iconContents = {
    images: iosSizes.map(({ size, name }) => ({
      filename: name,
      idiom: 'universal',
      scale: '1x',
      size: `${size}x${size}`
    })),
    info: {
      author: 'xcode',
      version: 1
    }
  };

  fs.writeFileSync(
    'ios/zplLogoPrinter/Images.xcassets/AppIcon.appiconset/Contents.json',
    JSON.stringify(iconContents, null, 2)
  );
  console.log('✓ Created iOS AppIcon Contents.json');

  // Create Contents.json for iOS splash screens
  const splashContents = {
    images: [
      {
        filename: 'splash-1125x2436@3x.png',
        idiom: 'universal',
        scale: '3x'
      }
    ],
    info: {
      author: 'xcode',
      version: 1
    }
  };

  fs.writeFileSync(
    'ios/zplLogoPrinter/Images.xcassets/SplashScreen.imageset/Contents.json',
    JSON.stringify(splashContents, null, 2)
  );
  console.log('✓ Created iOS SplashScreen Contents.json');

  console.log('\n✅ All assets generated successfully!');
}

generateAssets().catch(err => {
  console.error('Error generating assets:', err);
  process.exit(1);
});
