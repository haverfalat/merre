import {
  withDangerousMod,
  withEntitlementsPlist,
  withXcodeProject,
  type ConfigPlugin,
} from 'expo/config-plugins';
import * as fs from 'node:fs';
import * as path from 'node:path';

const TARGET_NAME = 'ExpoWidgetsTarget';

const NATIVE_LIVE_ACTIVITY_SWIFT = `import ActivityKit
import SwiftUI
import WidgetKit

// Matches ExpoWidgets.LiveActivityAttributes so ActivityKit IPC from the main app
// and APNs push-to-start payloads decode directly without App Group UserDefaults or JS.
struct LiveActivityAttributes: ActivityAttributes {
  var url: String?

  public struct ContentState: Codable, Hashable {
    var name: String
    var props: String?
  }

  init(url: String? = nil) {
    self.url = url
  }
}

private struct RideStopRow: Decodable, Hashable {
  let name: String
  let time: String
  let delay: String

  enum CodingKeys: String, CodingKey {
    case name, time, delay
  }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: CodingKeys.self)
    name = (try? container.decode(String.self, forKey: .name)) ?? ""
    time = (try? container.decode(String.self, forKey: .time)) ?? ""
    delay = (try? container.decode(String.self, forKey: .delay)) ?? ""
  }
}

private struct RideDisplay: Decodable {
  let route: String
  let destination: String
  let color: String
  let ink: String
  let symbol: String
  let status: String
  let nextTime: String
  let rows: [RideStopRow]

  enum CodingKeys: String, CodingKey {
    case route, destination, color, ink, symbol, status, nextTime, rows
  }

  init(
    route: String,
    destination: String,
    color: String,
    ink: String,
    symbol: String,
    status: String,
    nextTime: String,
    rows: [RideStopRow]
  ) {
    self.route = route
    self.destination = destination
    self.color = color
    self.ink = ink
    self.symbol = symbol
    self.status = status
    self.nextTime = nextTime
    self.rows = rows
  }

  init(from decoder: Decoder) throws {
    let container = try decoder.container(keyedBy: CodingKeys.self)
    let rawRoute = (try? container.decode(String.self, forKey: .route)) ?? ""
    let rawColor = (try? container.decode(String.self, forKey: .color)) ?? ""
    let rawInk = (try? container.decode(String.self, forKey: .ink)) ?? ""
    let rawSymbol = (try? container.decode(String.self, forKey: .symbol)) ?? ""

    route = rawRoute.isEmpty ? "Merre" : rawRoute
    destination = (try? container.decode(String.self, forKey: .destination)) ?? ""
    color = rawColor.isEmpty ? "#009EE3" : rawColor
    ink = rawInk.isEmpty ? "#FFFFFF" : rawInk
    symbol = rawSymbol.isEmpty ? "bus.fill" : rawSymbol
    status = (try? container.decode(String.self, forKey: .status)) ?? ""
    nextTime = (try? container.decode(String.self, forKey: .nextTime)) ?? ""
    rows = (try? container.decode([RideStopRow].self, forKey: .rows)) ?? []
  }

  static let fallback = RideDisplay(
    route: "Merre",
    destination: "",
    color: "#009EE3",
    ink: "#FFFFFF",
    symbol: "bus.fill",
    status: "",
    nextTime: "",
    rows: []
  )

  static func parse(_ json: String?) -> RideDisplay {
    guard let json, let data = json.data(using: .utf8),
          let decoded = try? JSONDecoder().decode(RideDisplay.self, from: data) else {
      return .fallback
    }
    return decoded
  }
}

private let merreBg = Color(red: 0.07, green: 0.08, blue: 0.11)
private let merreInk = Color(red: 0.94, green: 0.95, blue: 0.97)
private let merreMute = Color(red: 0.62, green: 0.65, blue: 0.71)
private let merreFaint = Color(red: 0.48, green: 0.51, blue: 0.58)

private func colorFromHex(_ hex: String, fallback: Color) -> Color {
  var cleaned = hex.trimmingCharacters(in: .whitespacesAndNewlines)
  if cleaned.hasPrefix("#") {
    cleaned.removeFirst()
  }
  if cleaned.count == 3 {
    cleaned = cleaned.map { "\\($0)\\($0)" }.joined()
  }
  guard cleaned.count == 6, let value = UInt64(cleaned, radix: 16) else {
    return fallback
  }
  let r = Double((value >> 16) & 0xFF) / 255.0
  let g = Double((value >> 8) & 0xFF) / 255.0
  let b = Double(value & 0xFF) / 255.0
  return Color(red: r, green: g, blue: b)
}

private struct RouteBadgeView: View {
  let symbol: String
  let background: Color
  let ink: Color
  let size: CGFloat

  var body: some View {
    ZStack {
      Circle()
        .fill(background)
      Image(systemName: symbol)
        .font(.system(size: size * 0.54, weight: .semibold))
        .foregroundStyle(ink)
    }
    .frame(width: size, height: size)
  }
}

private struct StopRowsView: View {
  let rows: [RideStopRow]
  let accent: Color

  var body: some View {
    VStack(alignment: .leading, spacing: 5) {
      ForEach(Array(rows.prefix(4).enumerated()), id: \\.offset) { index, row in
        HStack(spacing: 6) {
          Image(systemName: index == 0 ? "circle.inset.filled" : "circle")
            .font(.system(size: 8, weight: .semibold))
            .foregroundStyle(accent)
          Text(row.name)
            .font(.subheadline)
            .foregroundStyle(index == 0 ? merreInk : merreMute)
            .lineLimit(1)
          Spacer(minLength: 6)
          if !row.delay.isEmpty {
            Text(row.delay)
              .font(.caption.monospacedDigit())
              .foregroundStyle(merreFaint)
              .lineLimit(1)
          }
          if !row.time.isEmpty {
            Text(row.time)
              .font(.subheadline.monospacedDigit().weight(.semibold))
              .foregroundStyle(index == 0 ? merreInk : merreMute)
              .lineLimit(1)
          }
        }
      }
    }
  }
}

private struct LockScreenRideView: View {
  let display: RideDisplay

  private var accent: Color {
    colorFromHex(display.color, fallback: Color(red: 0.0, green: 0.62, blue: 0.89))
  }

  private var badgeInk: Color {
    colorFromHex(display.ink, fallback: .white)
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      HStack(alignment: .center, spacing: 8) {
        RouteBadgeView(symbol: display.symbol, background: accent, ink: badgeInk, size: 26)
        Text(display.route)
          .font(.headline.weight(.bold))
          .foregroundStyle(merreInk)
          .lineLimit(1)
        if !display.destination.isEmpty {
          Image(systemName: "arrow.right")
            .font(.caption2.weight(.semibold))
            .foregroundStyle(merreFaint)
          Text(display.destination)
            .font(.headline.weight(.semibold))
            .foregroundStyle(merreInk)
            .lineLimit(1)
        }
        Spacer(minLength: 6)
        if !display.status.isEmpty {
          Text(display.status)
            .font(.caption.monospacedDigit().weight(.medium))
            .foregroundStyle(merreMute)
            .lineLimit(1)
        }
      }

      if !display.rows.isEmpty {
        StopRowsView(rows: display.rows, accent: accent)
      }
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 14)
  }
}

struct TransitRideLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: LiveActivityAttributes.self) { context in
      let display = RideDisplay.parse(context.state.props)
      let accent = colorFromHex(display.color, fallback: Color(red: 0.0, green: 0.62, blue: 0.89))
      let banner = LockScreenRideView(display: display)
        .activityBackgroundTint(merreBg)
        .activitySystemActionForegroundColor(accent)
      if let url = context.attributes.url.flatMap(URL.init(string:)) {
        banner.widgetURL(url)
      } else {
        banner
      }
    } dynamicIsland: { context in
      let display = RideDisplay.parse(context.state.props)
      let accent = colorFromHex(display.color, fallback: Color(red: 0.0, green: 0.62, blue: 0.89))
      let badgeInk = colorFromHex(display.ink, fallback: .white)
      let island = DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          HStack(spacing: 6) {
            RouteBadgeView(symbol: display.symbol, background: accent, ink: badgeInk, size: 22)
            Text(display.route)
              .font(.headline.weight(.bold))
              .foregroundStyle(merreInk)
              .lineLimit(1)
          }
          .padding(.leading, 4)
        }
        DynamicIslandExpandedRegion(.trailing) {
          if !display.status.isEmpty {
            Text(display.status)
              .font(.caption.monospacedDigit().weight(.medium))
              .foregroundStyle(merreMute)
              .lineLimit(1)
              .padding(.trailing, 4)
          }
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(alignment: .leading, spacing: 6) {
            if !display.destination.isEmpty {
              HStack(spacing: 4) {
                Image(systemName: "arrow.right")
                  .font(.caption2.weight(.semibold))
                  .foregroundStyle(merreFaint)
                Text(display.destination)
                  .font(.subheadline.weight(.semibold))
                  .foregroundStyle(merreInk)
                  .lineLimit(1)
              }
            }
            if !display.rows.isEmpty {
              StopRowsView(rows: display.rows, accent: accent)
            }
          }
          .padding(.horizontal, 4)
          .padding(.bottom, 4)
        }
      } compactLeading: {
        HStack(spacing: 4) {
          RouteBadgeView(symbol: display.symbol, background: accent, ink: badgeInk, size: 18)
          Text(display.route)
            .font(.caption2.weight(.bold))
            .foregroundStyle(merreInk)
            .lineLimit(1)
        }
      } compactTrailing: {
        Text(display.nextTime.isEmpty ? display.status : display.nextTime)
          .font(.caption2.monospacedDigit().weight(.semibold))
          .foregroundStyle(accent)
          .lineLimit(1)
      } minimal: {
        RouteBadgeView(symbol: display.symbol, background: accent, ink: badgeInk, size: 20)
      }
      if let url = context.attributes.url.flatMap(URL.init(string:)) {
        return island.widgetURL(url)
      }
      return island
    }
  }
}

@main
struct MerreLiveActivityBundle: WidgetBundle {
  var body: some Widget {
    TransitRideLiveActivity()
  }
}
`;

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
  // 1. Replace generated widget extension Swift/Info.plist/entitlements and detach it from CocoaPods.
  config = withDangerousMod(config, [
    'ios',
    async (modConfig) => {
      const iosRoot = modConfig.modRequest.platformProjectRoot;
      const targetDir = path.join(iosRoot, TARGET_NAME);
      if (fs.existsSync(targetDir)) {
        fs.writeFileSync(path.join(targetDir, 'index.swift'), NATIVE_LIVE_ACTIVITY_SWIFT, 'utf8');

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
