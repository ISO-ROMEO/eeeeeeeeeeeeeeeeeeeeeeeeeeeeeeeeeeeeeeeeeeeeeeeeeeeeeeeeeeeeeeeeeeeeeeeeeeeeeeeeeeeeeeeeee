import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Bundles local spoken Azkar MP3s and 29s Adhan alert clips into `ios/App/App/`
 * so iOS local notifications play real Adhan/Azkar audio instead of the default chime.
 * (Apple hard-caps local notification sound duration at 30 seconds.)
 */
function hasFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function addBackgroundAudioToInfoPlist(plistPath, appVersion = '2.0.0') {
  if (!fs.existsSync(plistPath)) return;
  let plist = fs.readFileSync(plistPath, 'utf8');
  let changed = false;

  if (!plist.includes('<string>audio</string>')) {
    if (plist.includes('<key>UIBackgroundModes</key>')) {
      plist = plist.replace(
        /(<key>UIBackgroundModes<\/key>\s*<array>)/,
        '$1\n\t\t<string>audio</string>'
      );
    } else {
      plist = plist.replace(
        /<\/dict>\s*<\/plist>\s*$/,
        '\t<key>UIBackgroundModes</key>\n\t<array>\n\t\t<string>audio</string>\n\t</array>\n</dict>\n</plist>\n'
      );
    }
    changed = true;
  }

  if (!plist.includes('<key>NSLocationWhenInUseUsageDescription</key>')) {
    plist = plist.replace(
      /<\/dict>\s*<\/plist>\s*$/,
      '\t<key>NSLocationWhenInUseUsageDescription</key>\n\t<string>يحتاج التطبيق إلى موقعك الجغرافي لحساب مواقيت الصلاة واتجاه القبلة بدقة في مدينتك.</string>\n</dict>\n</plist>\n'
    );
    changed = true;
  }

  if (!plist.includes('<key>ITSAppUsesNonExemptEncryption</key>')) {
    plist = plist.replace(
      /<\/dict>\s*<\/plist>\s*$/,
      '\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n</dict>\n</plist>\n'
    );
    changed = true;
  }

  if (!plist.includes('<key>UIViewControllerBasedStatusBarAppearance</key>')) {
    plist = plist.replace(
      /<\/dict>\s*<\/plist>\s*$/,
      '\t<key>UIViewControllerBasedStatusBarAppearance</key>\n\t<true/>\n</dict>\n</plist>\n'
    );
    changed = true;
  } else {
    const next = plist.replace(
      /(<key>UIViewControllerBasedStatusBarAppearance<\/key>\s*)<false\/>/,
      '$1<true/>'
    );
    if (next !== plist) {
      plist = next;
      changed = true;
    }
  }

  if (plist.includes('<key>CFBundleShortVersionString</key>')) {
    const next = plist.replace(
      /(<key>CFBundleShortVersionString<\/key>\s*<string>)[^<]*(<\/string>)/,
      `$1${appVersion}$2`
    );
    if (next !== plist) {
      plist = next;
      changed = true;
    }
  }

  const explicitBuild = String(process.env.IOS_BUILD_NUMBER || '').replace(/[^\d]/g, '');
  const runNum = Number(process.env.GITHUB_RUN_NUMBER);
  const buildNumber =
    explicitBuild ||
    (Number.isInteger(runNum) && runNum > 0 ? String(2000 + runNum) : '2000');
  if (plist.includes('<key>CFBundleVersion</key>')) {
    const next = plist.replace(
      /(<key>CFBundleVersion<\/key>\s*<string>)[^<]*(<\/string>)/,
      `$1${buildNumber}$2`
    );
    if (next !== plist) {
      plist = next;
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(plistPath, plist, 'utf8');
  }
}

function main() {
  const root = process.cwd();
  const iosAppDir = path.join(root, 'ios/App/App');
  if (!fs.existsSync(iosAppDir)) {
    throw new Error(`Missing ${iosAppDir}. Run "npx cap add ios" first.`);
  }

  const azkarSrcDir = path.join(root, 'public/audio/azkar');
  const adhanSrcDir = path.join(root, 'public/audio/adhan');
  const copied = [];

  if (fs.existsSync(azkarSrcDir)) {
    for (const file of fs.readdirSync(azkarSrcDir)) {
      if (!file.endsWith('.mp3')) continue;
      fs.copyFileSync(path.join(azkarSrcDir, file), path.join(iosAppDir, file));
      copied.push(file);
    }
  }

  const ffmpegOk = hasFfmpeg();
  const skipped = [];
  if (fs.existsSync(adhanSrcDir)) {
    for (const file of fs.readdirSync(adhanSrcDir)) {
      if (!file.endsWith('.mp3')) continue;
      const src = path.join(adhanSrcDir, file);
      const outName = file.replace(/\.mp3$/i, '_ios.caf');
      const dst = path.join(iosAppDir, outName);
      if (ffmpegOk) {
        try {
          execFileSync(
            'ffmpeg',
            ['-y', '-v', 'error', '-i', src, '-t', '29', '-af', 'afade=t=out:st=26:d=3', '-ac', '1', '-ar', '22050', '-c:a', 'pcm_s16le', dst],
            { stdio: 'inherit' }
          );
          if (fs.existsSync(dst) && fs.statSync(dst).size > 0) {
            copied.push(outName);
          } else {
            skipped.push(file);
          }
        } catch (err) {
          console.warn(`::warning::Skipping iOS CAF conversion for ${file}: ${err?.message || err}`);
          if (fs.existsSync(dst)) {
            try {
              fs.unlinkSync(dst);
            } catch (unlinkErr) {
              console.warn(`::warning::Could not remove incomplete file ${dst}: ${unlinkErr?.message || unlinkErr}`);
            }
          }
          skipped.push(file);
        }
      }
    }
  }

  const pkgPath = path.join(root, 'package.json');
  const appVersion = fs.existsSync(pkgPath)
    ? (JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || '2.0.0')
    : '2.0.0';
  addBackgroundAudioToInfoPlist(path.join(iosAppDir, 'Info.plist'), appVersion);

  // Register copied audio files into Xcode Copy Bundle Resources phase (classic pbxproj only)
  const pbxPath = path.join(root, 'ios/App/App.xcodeproj/project.pbxproj');
  let pbxMode = 'skipped';
  if (fs.existsSync(pbxPath) && copied.length > 0) {
    const pbxOriginal = fs.readFileSync(pbxPath, 'utf8');
    if (pbxOriginal.includes('PBXFileSystemSynchronizedRootGroup')) {
      // Xcode 16+ / modern Capacitor template automatically bundles files placed in ios/App/App/.
      // Manually inserting PBXBuildFile/PBXResourcesBuildPhase entries causes duplicate-resource errors.
      pbxMode = 'synchronized-root-group';
    } else {
      const appGroupRe = /([A-F0-9]{24} \/\* App \*\/ = \{\s*isa = PBXGroup;[\s\S]*?children = \()/;
      const resourcesPhaseRe = /([A-F0-9]{24} \/\* Resources \*\/ = \{\s*isa = PBXResourcesBuildPhase;[\s\S]*?files = \()/;
      const hasBuildSection = pbxOriginal.includes('/* Begin PBXBuildFile section */');
      const hasFileRefSection = pbxOriginal.includes('/* Begin PBXFileReference section */');

      if (hasBuildSection && hasFileRefSection && appGroupRe.test(pbxOriginal) && resourcesPhaseRe.test(pbxOriginal)) {
        let pbx = pbxOriginal;
        let idx = 1;
        const buildFiles = [];
        const fileRefs = [];
        const groupChildren = [];
        const resourceEntries = [];

        for (const file of copied) {
          if (pbx.includes(`/* ${file} */`) || pbx.includes(`path = ${file};`) || pbx.includes(`path = "${file}";`)) {
            continue;
          }
          const hex = idx.toString(16).padStart(4, '0').toUpperCase();
          idx++;
          const refId = `F1A00001000000000000${hex}`;
          const buildId = `F1B00001000000000000${hex}`;
          const fileType = file.endsWith('.caf') ? 'audio.caf' : 'audio.mp3';
          buildFiles.push(`\t\t${buildId} /* ${file} in Resources */ = {isa = PBXBuildFile; fileRef = ${refId} /* ${file} */; };`);
          fileRefs.push(`\t\t${refId} /* ${file} */ = {isa = PBXFileReference; lastKnownFileType = ${fileType}; path = ${file}; sourceTree = "<group>"; };`);
          groupChildren.push(`\t\t\t\t${refId} /* ${file} */,`);
          resourceEntries.push(`\t\t\t\t${buildId} /* ${file} in Resources */,`);
        }

        if (buildFiles.length > 0) {
          pbx = pbx.replace('/* Begin PBXBuildFile section */', `/* Begin PBXBuildFile section */\n${buildFiles.join('\n')}`);
          pbx = pbx.replace('/* Begin PBXFileReference section */', `/* Begin PBXFileReference section */\n${fileRefs.join('\n')}`);
          pbx = pbx.replace(appGroupRe, `$1\n${groupChildren.join('\n')}`);
          pbx = pbx.replace(resourcesPhaseRe, `$1\n${resourceEntries.join('\n')}`);
          fs.writeFileSync(pbxPath, pbx, 'utf8');
          pbxMode = 'classic-injected';
        } else {
          pbxMode = 'classic-already-present';
        }
      } else {
        console.warn('::warning::Skipping manual project.pbxproj audio injection (unrecognized Xcode project structure).');
        pbxMode = 'unrecognized-template';
      }
    }
  }

  console.log(JSON.stringify({ ok: true, ffmpegOk, pbxMode, iosAudioFiles: copied.length, skipped: skipped.length, files: copied }));
}

main();
