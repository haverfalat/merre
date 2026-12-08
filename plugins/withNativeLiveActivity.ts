import {
  withDangerousMod,
  withEntitlementsPlist,
  withXcodeProject,
  type ConfigPlugin,
} from 'expo/config-plugins';
import * as fs from 'node:fs';
import * as path from 'node:path';

const TARGET_NAME = 'ExpoWidgetsTarget';
const SWIFT_SOURCE_PATH = path.resolve(__dirname, 'ios', 'TransitRideLiveActivity.swift');

const EXTENSION_INFO_PLIST = (marketingVersion: string, bundleVersion: string) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>NSExtension</key>
\t<dict>
\t\t<key>NSExtensionPointIdentifier</key>
\t\t<string>com.apple.widgetkit-extension</string>
\t</dict>
\t<key>CFBundleShortVersionString</key>
\t<string>${marketingVersion}</string>
\t<key>CFBundleVersion</key>
\t<string>${bundleVersion}</string>
</dict>
</plist>
`;

function stripExpoWidgetsTargetFromPodfile(podfile: string): string {
  // Remove the expo-widgets autolinking require + ExpoWidgetsTarget pod target block.
  let updated = podfile.replace(
    /\n?require File\.join\(File\.dirname\(`node --print "require\.resolve\('expo-widgets\/package\.json'\)"`\), "scripts\/autolinking"\)\ntarget "ExpoWidgetsTarget" do[\s\S]*?\nend\n?/m,
    '\n',
  );
  // Remove the expo_widgets_post_install(installer) hook since ExpoWidgetsTarget no longer uses CocoaPods.
  updated = updated.replace(/^[ \t]*expo_widgets_post_install\(installer\)\n/gm, '');
  return updated;
}

const withNativeLiveActivity: ConfigPlugin = (config) => {
  // 1. Copy standalone SwiftUI Live Activity source into ExpoWidgetsTarget and detach it from CocoaPods.
  config = withDangerousMod(config, [
    'ios',
    async (modConfig) => {
      const iosRoot = modConfig.modRequest.platformProjectRoot;
      const targetDir = path.join(iosRoot, TARGET_NAME);
      if (fs.existsSync(targetDir)) {
        fs.copyFileSync(SWIFT_SOURCE_PATH, path.join(targetDir, 'index.swift'));

        const marketingVersion = modConfig.version ?? '1.0.0';
        const bundleVersion = modConfig.ios?.buildNumber ?? '1';
        fs.writeFileSync(
          path.join(targetDir, 'Info.plist'),
          EXTENSION_INFO_PLIST(marketingVersion, bundleVersion),
          'utf8',
        );

        const entitlementsPath = path.join(targetDir, `${TARGET_NAME}.entitlements`);
        if (fs.existsSync(entitlementsPath)) {
          fs.unlinkSync(entitlementsPath);
        }
      }

      const podfilePath = path.join(iosRoot, 'Podfile');
      if (fs.existsSync(podfilePath)) {
        const current = fs.readFileSync(podfilePath, 'utf8');
        const next = stripExpoWidgetsTargetFromPodfile(current);
        if (next !== current) {
          fs.writeFileSync(podfilePath, next, 'utf8');
        }
      }

      return modConfig;
    },
  ]);

  // 2. Clean up ExpoWidgetsTarget build settings to match a standalone SwiftUI widget extension.
  config = withXcodeProject(config, (modConfig) => {
    const project = modConfig.modResults;
    const nativeTargets = project.pbxNativeTargetSection();
    const configLists = project.pbxXCConfigurationList();
    const buildConfigs = project.pbxXCBuildConfigurationSection();

    for (const rawTarget of Object.values(nativeTargets)) {
      if (typeof rawTarget !== 'object' || rawTarget === null) continue;
      const target = rawTarget as { name?: string; buildConfigurationList?: string };
      if (target.name !== TARGET_NAME && target.name !== `"${TARGET_NAME}"`) {
        continue;
      }

      const listKey = target.buildConfigurationList;
      if (!listKey) continue;
      const list = configLists[listKey];
      if (!list?.buildConfigurations) continue;

      for (const entry of list.buildConfigurations) {
        const cfg = buildConfigs[entry.value];
        if (!cfg?.buildSettings) continue;
        delete cfg.buildSettings.CODE_SIGN_ENTITLEMENTS;
        cfg.buildSettings.SKIP_INSTALL = 'YES';
        cfg.buildSettings.LD_RUNPATH_SEARCH_PATHS =
          '"$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks"';
        if (cfg.name === 'Release') {
          cfg.buildSettings.SWIFT_OPTIMIZATION_LEVEL = '"-O"';
        }
      }
    }

    return modConfig;
  });

  // 3. Remove App Group entitlement from main app (unused now and breaks unsigned IPA re-signing).
  config = withEntitlementsPlist(config, (modConfig) => {
    delete modConfig.modResults['com.apple.security.application-groups'];
    if (modConfig.ios?.entitlements) {
      delete modConfig.ios.entitlements['com.apple.security.application-groups'];
    }
    return modConfig;
  });

  return config;
};

export default withNativeLiveActivity;
