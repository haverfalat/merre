import ActivityKit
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
  let etaMin: Int?
  let isTerminus: Bool

  enum CodingKeys: String, CodingKey {
    case name, time, delay, etaMin, isTerminus
  }

  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    name = (try? c.decode(String.self, forKey: .name)) ?? ""
    time = (try? c.decode(String.self, forKey: .time)) ?? ""
    delay = (try? c.decode(String.self, forKey: .delay)) ?? ""
    etaMin = try? c.decode(Int.self, forKey: .etaMin)
    isTerminus = (try? c.decode(Bool.self, forKey: .isTerminus)) ?? false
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
  let nextEtaMin: Int?
  let etaTime: String
  let delayMinutes: Int?
  let progress: Double
  let remainingStops: Int
  let totalStops: Int
  let hiddenStops: Int
  let vehicleLabel: String
  let lang: String
  let rows: [RideStopRow]

  enum CodingKeys: String, CodingKey {
    case route, destination, color, ink, symbol, status, nextTime, nextEtaMin
    case etaTime, delayMinutes, progress, remainingStops, totalStops, hiddenStops
    case vehicleLabel, lang, rows
  }

  init(
    route: String,
    destination: String,
    color: String,
    ink: String,
    symbol: String,
    status: String,
    nextTime: String,
    nextEtaMin: Int?,
    etaTime: String,
    delayMinutes: Int?,
    progress: Double,
    remainingStops: Int,
    totalStops: Int,
    hiddenStops: Int,
    vehicleLabel: String,
    lang: String,
    rows: [RideStopRow]
  ) {
    self.route = route
    self.destination = destination
    self.color = color
    self.ink = ink
    self.symbol = symbol
    self.status = status
    self.nextTime = nextTime
    self.nextEtaMin = nextEtaMin
    self.etaTime = etaTime
    self.delayMinutes = delayMinutes
    self.progress = progress
    self.remainingStops = remainingStops
    self.totalStops = totalStops
    self.hiddenStops = hiddenStops
    self.vehicleLabel = vehicleLabel
    self.lang = lang
    self.rows = rows
  }

  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    let rawRoute = (try? c.decode(String.self, forKey: .route)) ?? ""
    let rawColor = (try? c.decode(String.self, forKey: .color)) ?? ""
    let rawInk = (try? c.decode(String.self, forKey: .ink)) ?? ""
    let rawSymbol = (try? c.decode(String.self, forKey: .symbol)) ?? ""
    let decodedRows = (try? c.decode([RideStopRow].self, forKey: .rows)) ?? []

    route = rawRoute.isEmpty ? "Merre" : rawRoute
    destination = (try? c.decode(String.self, forKey: .destination)) ?? ""
    color = rawColor.isEmpty ? "#009EE3" : rawColor
    ink = rawInk.isEmpty ? "#FFFFFF" : rawInk
    symbol = rawSymbol.isEmpty ? "bus.fill" : rawSymbol
    status = (try? c.decode(String.self, forKey: .status)) ?? ""
    nextTime = (try? c.decode(String.self, forKey: .nextTime)) ?? ""
    nextEtaMin = try? c.decode(Int.self, forKey: .nextEtaMin)
    etaTime = (try? c.decode(String.self, forKey: .etaTime)) ?? (decodedRows.last?.time ?? "")
    delayMinutes = try? c.decode(Int.self, forKey: .delayMinutes)
    let rawProgress = (try? c.decode(Double.self, forKey: .progress)) ?? 0.25
    progress = min(1.0, max(0.0, rawProgress))
    remainingStops = (try? c.decode(Int.self, forKey: .remainingStops)) ?? decodedRows.count
    totalStops = (try? c.decode(Int.self, forKey: .totalStops)) ?? max(decodedRows.count, 1)
    hiddenStops = max(0, (try? c.decode(Int.self, forKey: .hiddenStops)) ?? 0)
    vehicleLabel = (try? c.decode(String.self, forKey: .vehicleLabel)) ?? ""
    lang = (try? c.decode(String.self, forKey: .lang)) ?? "hu"
    rows = decodedRows
  }

  var isHu: Bool { lang != "en" }

  static let fallback = RideDisplay(
    route: "Merre",
    destination: "",
    color: "#009EE3",
    ink: "#FFFFFF",
    symbol: "bus.fill",
    status: "",
    nextTime: "",
    nextEtaMin: nil,
    etaTime: "",
    delayMinutes: nil,
    progress: 0.25,
    remainingStops: 0,
    totalStops: 1,
    hiddenStops: 0,
    vehicleLabel: "",
    lang: "hu",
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

private let merreBg = Color(red: 0.06, green: 0.07, blue: 0.10)
private let merreTrack = Color.white.opacity(0.16)
private let merrePillBg = Color.white.opacity(0.09)
private let merreInk = Color(red: 0.95, green: 0.96, blue: 0.98)
private let merreMute = Color(red: 0.64, green: 0.67, blue: 0.73)
private let merreFaint = Color(red: 0.48, green: 0.52, blue: 0.59)
private let merreGreen = Color(red: 0.22, green: 0.82, blue: 0.52)
private let merreAmber = Color(red: 0.98, green: 0.72, blue: 0.22)
private let merreRed = Color(red: 0.96, green: 0.36, blue: 0.36)

private func colorFromHex(_ hex: String, fallback: Color) -> Color {
  var cleaned = hex.trimmingCharacters(in: .whitespacesAndNewlines)
  if cleaned.hasPrefix("#") {
    cleaned.removeFirst()
  }
  if cleaned.count == 3 {
    cleaned = cleaned.map { "\($0)\($0)" }.joined()
  }
  guard cleaned.count == 6, let value = UInt64(cleaned, radix: 16) else {
    return fallback
  }
  let r = Double((value >> 16) & 0xFF) / 255.0
  let g = Double((value >> 8) & 0xFF) / 255.0
  let b = Double(value & 0xFF) / 255.0
  return Color(red: r, green: g, blue: b)
}

private func delayTint(minutes: Int?, fallback: Color) -> Color {
  guard let minutes else { return fallback }
  if minutes >= 5 { return merreRed }
  if minutes > 0 { return merreAmber }
  return merreGreen
}

private func formatEtaMin(_ minutes: Int?, isHu: Bool) -> String? {
  guard let minutes else { return nil }
  if minutes <= 0 { return isHu ? "most" : "now" }
  return isHu ? "\(minutes)p" : "\(minutes)m"
}

private func stopsRemainingLabel(_ count: Int, isHu: Bool) -> String {
  if isHu {
    return "\(count) megálló"
  }
  return count == 1 ? "1 stop" : "\(count) stops"
}

private struct RoutePillView: View {
  let symbol: String
  let route: String
  let background: Color
  let ink: Color
  let compact: Bool

  var body: some View {
    HStack(spacing: compact ? 3 : 4) {
      Image(systemName: symbol)
        .font(.system(size: compact ? 10 : 11, weight: .bold))
      Text(route)
        .font(.system(size: compact ? 11 : 13, weight: .bold))
        .lineLimit(1)
    }
    .foregroundStyle(ink)
    .padding(.horizontal, compact ? 6 : 8)
    .padding(.vertical, compact ? 3 : 4)
    .background(background, in: Capsule())
  }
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

// Google Maps-style horizontal route-colored progress bar moving left -> right
// with upcoming stop markers and a vehicle indicator along the track.
private struct RouteProgressBarView: View {
  let progress: Double
  let accent: Color
  let ink: Color
  let symbol: String
  let upcomingDots: Int

  var body: some View {
    GeometryReader { geo in
      let width = max(geo.size.width, 1)
      let clamped = min(0.96, max(0.05, progress))
      let markerSize: CGFloat = 18
      let travelWidth = max(width - markerSize, 1)
      let markerX = markerSize / 2 + travelWidth * clamped
      let trackHeight: CGFloat = 5
      let dotCount = min(max(upcomingDots, 1), 4)

      ZStack(alignment: .leading) {
        // Remaining track
        Capsule()
          .fill(merreTrack)
          .frame(height: trackHeight)

        // Completed route-colored track (left -> right)
        Capsule()
          .fill(accent)
          .frame(width: max(markerX, trackHeight), height: trackHeight)

        // Upcoming stop dots along the remaining segment
        if dotCount > 1 {
          let remainingStart = min(markerX + 12, width - 6)
          let remainingSpan = max(width - 6 - remainingStart, 0)
          ForEach(1..<dotCount, id: \.self) { idx in
            let fraction = Double(idx) / Double(dotCount - 1)
            let dotX = remainingStart + remainingSpan * fraction
            let isLast = idx == dotCount - 1
            Circle()
              .fill(isLast ? merreInk : accent.opacity(0.85))
              .frame(width: isLast ? 6 : 4.5, height: isLast ? 6 : 4.5)
              .position(x: dotX, y: geo.size.height / 2)
          }
        } else {
          Circle()
            .fill(merreInk)
            .frame(width: 6, height: 6)
            .position(x: width - 4, y: geo.size.height / 2)
        }

        // Moving vehicle marker
        ZStack {
          Circle()
            .fill(merreBg)
            .frame(width: markerSize + 3, height: markerSize + 3)
          Circle()
            .fill(accent)
            .frame(width: markerSize, height: markerSize)
          Image(systemName: symbol)
            .font(.system(size: 9.5, weight: .bold))
            .foregroundStyle(ink)
        }
        .position(x: markerX, y: geo.size.height / 2)
      }
    }
    .frame(height: 20)
  }
}

private struct StopRowsView: View {
  let rows: [RideStopRow]
  let hiddenStops: Int
  let accent: Color
  let isHu: Bool
  let compact: Bool

  var body: some View {
    VStack(alignment: .leading, spacing: compact ? 3.5 : 4.5) {
      ForEach(Array(rows.prefix(4).enumerated()), id: \.offset) { index, row in
        let isNext = index == 0
        let isTerminusRow = row.isTerminus && index > 0

        if isTerminusRow && hiddenStops > 0 {
          HStack(spacing: 6) {
            Image(systemName: "ellipsis")
              .font(.system(size: 8, weight: .bold))
              .foregroundStyle(merreFaint)
              .frame(width: 11)
            Text(isHu ? "+\(hiddenStops) további megálló" : "+\(hiddenStops) more stops")
              .font(.system(size: 10.5, weight: .medium))
              .foregroundStyle(merreFaint)
            Spacer(minLength: 4)
          }
          .padding(.vertical, 0.5)
        }

        HStack(alignment: .center, spacing: 6) {
          Image(
            systemName: isNext
              ? "circle.inset.filled"
              : (isTerminusRow ? "flag.checkered" : "circle.fill")
          )
          .font(.system(size: isNext ? 9.5 : (isTerminusRow ? 9 : 6), weight: .semibold))
          .foregroundStyle(isNext ? accent : (isTerminusRow ? merreInk : accent.opacity(0.65)))
          .frame(width: 11)

          Text(row.name)
            .font(.system(size: compact ? 12 : 13, weight: isNext ? .semibold : .regular))
            .foregroundStyle(isNext ? merreInk : (isTerminusRow ? merreInk.opacity(0.88) : merreMute))
            .lineLimit(1)

          Spacer(minLength: 4)

          if !row.delay.isEmpty {
            Text(row.delay)
              .font(.system(size: 10.5, weight: .semibold).monospacedDigit())
              .foregroundStyle(row.delay.hasPrefix("-") ? merreGreen : merreAmber)
              .lineLimit(1)
          }

          if let etaText = formatEtaMin(row.etaMin, isHu: isHu) {
            Text(etaText)
              .font(.system(size: compact ? 11 : 11.5, weight: isNext ? .semibold : .medium).monospacedDigit())
              .foregroundStyle(isNext ? accent : merreFaint)
              .lineLimit(1)
          }

          if !row.time.isEmpty {
            Text(row.time)
              .font(.system(size: compact ? 12 : 13, weight: isNext ? .bold : .medium).monospacedDigit())
              .foregroundStyle(isNext ? merreInk : merreMute)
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

  private var statusColor: Color {
    delayTint(minutes: display.delayMinutes, fallback: merreMute)
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      // Top header: route pill -> destination + color-coded delay pill
      HStack(alignment: .center, spacing: 7) {
        RoutePillView(
          symbol: display.symbol,
          route: display.route,
          background: accent,
          ink: badgeInk,
          compact: false
        )

        if !display.destination.isEmpty {
          Image(systemName: "arrow.right")
            .font(.system(size: 10, weight: .bold))
            .foregroundStyle(merreFaint)
          Text(display.destination)
            .font(.system(size: 14.5, weight: .semibold))
            .foregroundStyle(merreInk)
            .lineLimit(1)
        }

        Spacer(minLength: 4)

        if !display.status.isEmpty {
          Text(display.status)
            .font(.system(size: 11, weight: .semibold).monospacedDigit())
            .foregroundStyle(statusColor)
            .padding(.horizontal, 7)
            .padding(.vertical, 2.5)
            .background(statusColor.opacity(0.14), in: Capsule())
            .lineLimit(1)
        }
      }

      // Secondary telemetry strip: remaining stops, vehicle/platform tag, terminus ETA
      HStack(alignment: .center, spacing: 6) {
        if display.remainingStops > 0 {
          Text(
            display.isHu
              ? "\(display.remainingStops) megálló hátra"
              : "\(stopsRemainingLabel(display.remainingStops, isHu: false)) left"
          )
          .font(.system(size: 11, weight: .medium).monospacedDigit())
          .foregroundStyle(merreMute)
        }

        if !display.vehicleLabel.isEmpty {
          Text("·")
            .foregroundStyle(merreFaint)
          Text(display.vehicleLabel)
            .font(.system(size: 10.5, weight: .semibold))
            .foregroundStyle(merreInk.opacity(0.85))
            .padding(.horizontal, 5.5)
            .padding(.vertical, 1.5)
            .background(merrePillBg, in: RoundedRectangle(cornerRadius: 4))
            .lineLimit(1)
        }

        Spacer(minLength: 4)

        if !display.etaTime.isEmpty {
          Text(display.isHu ? "Érk. \(display.etaTime)" : "ETA \(display.etaTime)")
            .font(.system(size: 11, weight: .semibold).monospacedDigit())
            .foregroundStyle(merreMute)
            .lineLimit(1)
        }
      }

      // Google Maps-style route-colored progress bar (left -> right)
      RouteProgressBarView(
        progress: display.progress,
        accent: accent,
        ink: badgeInk,
        symbol: display.symbol,
        upcomingDots: display.remainingStops
      )

      // Multi-stop upcoming timeline
      if !display.rows.isEmpty {
        StopRowsView(
          rows: display.rows,
          hiddenStops: display.hiddenStops,
          accent: accent,
          isHu: display.isHu,
          compact: false
        )
      }
    }
    .padding(.horizontal, 15)
    .padding(.vertical, 12)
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
      let statusColor = delayTint(minutes: display.delayMinutes, fallback: accent)
      let compactRightText: String = {
        if let eta = formatEtaMin(display.nextEtaMin, isHu: display.isHu) {
          return eta
        }
        return display.nextTime.isEmpty ? display.status : display.nextTime
      }()

      let island = DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          HStack(spacing: 5) {
            RoutePillView(
              symbol: display.symbol,
              route: display.route,
              background: accent,
              ink: badgeInk,
              compact: true
            )
            if display.remainingStops > 0 {
              Text(stopsRemainingLabel(display.remainingStops, isHu: display.isHu))
                .font(.caption2.monospacedDigit())
                .foregroundStyle(merreMute)
                .lineLimit(1)
            }
          }
          .padding(.leading, 4)
        }
        DynamicIslandExpandedRegion(.trailing) {
          HStack(spacing: 5) {
            if !display.status.isEmpty {
              Text(display.status)
                .font(.caption2.monospacedDigit().weight(.semibold))
                .foregroundStyle(statusColor)
                .lineLimit(1)
            }
            if !display.etaTime.isEmpty {
              Text(display.etaTime)
                .font(.caption2.monospacedDigit().weight(.medium))
                .foregroundStyle(merreMute)
                .lineLimit(1)
            }
          }
          .padding(.trailing, 4)
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 4) {
              if !display.destination.isEmpty {
                Image(systemName: "arrow.right")
                  .font(.system(size: 9.5, weight: .bold))
                  .foregroundStyle(merreFaint)
                Text(display.destination)
                  .font(.caption.weight(.semibold))
                  .foregroundStyle(merreInk)
                  .lineLimit(1)
              }
              Spacer(minLength: 4)
              if !display.vehicleLabel.isEmpty {
                Text(display.vehicleLabel)
                  .font(.system(size: 10, weight: .medium))
                  .foregroundStyle(merreMute)
                  .lineLimit(1)
              }
            }

            RouteProgressBarView(
              progress: display.progress,
              accent: accent,
              ink: badgeInk,
              symbol: display.symbol,
              upcomingDots: display.remainingStops
            )

            if !display.rows.isEmpty {
              StopRowsView(
                rows: display.rows,
                hiddenStops: display.hiddenStops,
                accent: accent,
                isHu: display.isHu,
                compact: true
              )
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
        HStack(spacing: 3) {
          if let eta = formatEtaMin(display.nextEtaMin, isHu: display.isHu), !display.nextTime.isEmpty {
            Text(eta)
              .font(.caption2.monospacedDigit().weight(.bold))
              .foregroundStyle(statusColor)
              .lineLimit(1)
            Text(display.nextTime)
              .font(.caption2.monospacedDigit().weight(.medium))
              .foregroundStyle(merreMute)
              .lineLimit(1)
          } else {
            Text(compactRightText)
              .font(.caption2.monospacedDigit().weight(.semibold))
              .foregroundStyle(statusColor)
              .lineLimit(1)
          }
        }
      } minimal: {
        // Ultra-compact view when another Live Activity (e.g. Music) shares the Dynamic Island.
        ZStack {
          Circle()
            .stroke(accent.opacity(0.28), lineWidth: 2)
          Circle()
            .trim(from: 0, to: max(0.12, display.progress))
            .stroke(accent, style: StrokeStyle(lineWidth: 2, lineCap: .round))
            .rotationEffect(.degrees(-90))
          Image(systemName: display.symbol)
            .font(.system(size: 9.5, weight: .bold))
            .foregroundStyle(accent)
        }
        .frame(width: 21, height: 21)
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
