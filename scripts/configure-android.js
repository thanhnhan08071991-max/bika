/**
 * Tự động cấu hình dự án Android sau `npx cap add android`:
 * - Đồng bộ admob.config.json (hoặc biến môi trường GitHub Secrets) vào www/admob-config.js và AndroidManifest.xml
 * - Khóa màn hình dọc (portrait) và bật hardwareAccelerated trong AndroidManifest.xml
 * - Cấu hình versionCode / versionName và signingConfigs.release cho file AAB tải lên CH Play
 * - Chép bộ icon Candle Quest (standard + adaptive foreground) vào res/mipmap-*
 * - Đặt màu nền adaptive icon (#0c1424), windowBackground (#0b0e14) tránh chớp trắng
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const admobCfgPath = path.join(root, 'admob.config.json');
const admobCfg = fs.existsSync(admobCfgPath)
  ? JSON.parse(fs.readFileSync(admobCfgPath, 'utf8'))
  : {
      testMode: true,
      androidAppId: 'ca-app-pub-3940256099942544~3347511713',
      bannerId: 'ca-app-pub-3940256099942544/6300978111',
      interstitialId: 'ca-app-pub-3940256099942544/1033173712',
      rewardedId: 'ca-app-pub-3940256099942544/5224354917',
      interstitialEvery: 5,
      minTradesBeforeInterstitial: 3
    };

// Cho phép ghi đè bằng biến môi trường (GitHub Secrets khi build Release)
const finalAdmob = {
  testMode: process.env.ADMOB_TEST_MODE != null ? process.env.ADMOB_TEST_MODE === 'true' : !!admobCfg.testMode,
  androidAppId: process.env.ADMOB_APP_ID || admobCfg.androidAppId,
  bannerId: process.env.ADMOB_BANNER_ID || admobCfg.bannerId,
  interstitialId: process.env.ADMOB_INTERSTITIAL_ID || admobCfg.interstitialId,
  rewardedId: process.env.ADMOB_REWARDED_ID || admobCfg.rewardedId,
  interstitialEvery: admobCfg.interstitialEvery || 5,
  minTradesBeforeInterstitial: admobCfg.minTradesBeforeInterstitial || 3
};

// Luôn đồng bộ www/admob-config.js trước khi cap sync
fs.writeFileSync(
  path.join(root, 'www', 'admob-config.js'),
  `/* Auto-synced by scripts/configure-android.js */\nwindow.CQ_ADMOB = ${JSON.stringify(finalAdmob, null, 2)};\n`,
  'utf8'
);
console.log(`[configure-android] Đã đồng bộ www/admob-config.js (testMode=${finalAdmob.testMode})`);

const androidDir = path.join(root, 'android');
if (!fs.existsSync(androidDir)) {
  console.log('[configure-android] Thư mục android/ chưa tồn tại. Bỏ qua bước native.');
  process.exit(0);
}

const androidRes = path.join(androidDir, 'app', 'src', 'main', 'res');
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
const gradlePath = path.join(androidDir, 'app', 'build.gradle');
const iconsSrc = path.join(root, 'assets', 'icons');

// 1. AndroidManifest.xml: portrait + hardwareAccelerated + AdMob APPLICATION_ID
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android:screenOrientation=')) {
    manifest = manifest.replace(
      /(<activity[\s\S]*?android:name="[^"]*MainActivity")/,
      '$1\n            android:screenOrientation="portrait"\n            android:hardwareAccelerated="true"'
    );
  }
  const metaTag = `        <meta-data\n            android:name="com.google.android.gms.ads.APPLICATION_ID"\n            android:value="${finalAdmob.androidAppId}" />`;
  if (manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
    manifest = manifest.replace(
      /<meta-data[\s\S]*?com\.google\.android\.gms\.ads\.APPLICATION_ID[\s\S]*?\/>/,
      metaTag.trim()
    );
  } else {
    manifest = manifest.replace('</application>', `${metaTag}\n    </application>`);
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('[configure-android] Đã cấu hình AndroidManifest.xml (portrait + hardwareAccelerated + AdMob App ID)');
}

// 2. android/app/build.gradle: versionCode, versionName & signingConfigs.release
if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  const vParts = (pkg.version || '2.6.0').split('.').map(n => parseInt(n, 10) || 0);
  const autoCode = vParts[0] * 10000 + vParts[1] * 100 + vParts[2];
  const versionCode = parseInt(process.env.BUILD_VERSION_CODE || '', 10) || autoCode;
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${pkg.version}"`);

  if (!gradle.includes('signingConfigs {')) {
    const signingBlock = `
    signingConfigs {
        release {
            if (System.getenv("RELEASE_STORE_FILE")) {
                storeFile file(System.getenv("RELEASE_STORE_FILE"))
                storePassword System.getenv("RELEASE_STORE_PASSWORD")
                keyAlias System.getenv("RELEASE_KEY_ALIAS")
                keyPassword System.getenv("RELEASE_KEY_PASSWORD")
            }
        }
    }
    buildTypes {`;
    gradle = gradle.replace('buildTypes {', signingBlock);
    gradle = gradle.replace(
      /(release\s*\{)/,
      '$1\n            if (System.getenv("RELEASE_STORE_FILE")) { signingConfig signingConfigs.release }'
    );
  }
  fs.writeFileSync(gradlePath, gradle, 'utf8');
  console.log(`[configure-android] Đã cập nhật build.gradle (versionCode=${versionCode}, versionName=${pkg.version}, release signing ready)`);
}

// 3. Chép icon Candle Quest vào tất cả thư mục mipmap-*
const densities = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
for (const d of densities) {
  const targetDir = path.join(androidRes, `mipmap-${d}`);
  if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
  const stdSrc = path.join(iconsSrc, `ic_launcher-${d}.png`);
  const fgSrc = path.join(iconsSrc, `ic_launcher_foreground-${d}.png`);
  if (fs.existsSync(stdSrc)) {
    fs.copyFileSync(stdSrc, path.join(targetDir, 'ic_launcher.png'));
    fs.copyFileSync(stdSrc, path.join(targetDir, 'ic_launcher_round.png'));
  }
  if (fs.existsSync(fgSrc)) {
    fs.copyFileSync(fgSrc, path.join(targetDir, 'ic_launcher_foreground.png'));
  }
}
console.log('[configure-android] Đã cài đặt bộ icon Candle Quest (mdpi -> xxxhdpi)');

// 4. Màu nền adaptive icon (#0c1424) & windowBackground tối (#0b0e14)
fs.mkdirSync(path.join(androidRes, 'values'), { recursive: true });
fs.writeFileSync(
  path.join(androidRes, 'values', 'ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0c1424</color>\n</resources>\n`,
  'utf8'
);

const stylesPath = path.join(androidRes, 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:statusBarColor')) {
    styles = styles.replace(
      /(<style name="AppTheme\.NoActionBar"[\s\S]*?>)/,
      '$1\n        <item name="android:windowBackground">#0b0e14</item>\n        <item name="android:statusBarColor">#0b0e14</item>\n        <item name="android:navigationBarColor">#0b0e14</item>'
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
  }
}
console.log('[configure-android] Hoàn tất cấu hình Android v2.6!');
