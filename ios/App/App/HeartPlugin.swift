import Foundation
import Capacitor
import HealthKit
import UserNotifications

/// Batimentos do Apple Watch (ou de qualquer relógio que grave no app Saúde).
/// Só lê; nada é gravado, guardado ou enviado para fora do aparelho.
struct HeartSnapshot {
    struct Beat { let date: Date; let bpm: Double; let active: Bool }
    var beats: [Beat] = []
    var resting: Double?
    var steps: Double = 0
    var workout = false

    /// Mesma regra de heartState() em app.js. Mudou aqui, mude lá.
    var isHigh: Bool {
        let calm = beats.filter { !$0.active }
        guard let base = resting, !workout, steps <= 150, calm.count >= 2 else { return false }
        return calm.allSatisfy { $0.bpm >= max(100, base + 30) }
    }
}

final class HeartMonitor {
    static let shared = HeartMonitor()
    private let store = HKHealthStore()
    private let prefs = UserDefaults.standard
    private var observer: HKObserverQuery?
    private let bpm = HKUnit.count().unitDivided(by: .minute())
    private let heart = HKQuantityType(.heartRate)
    private let restingType = HKQuantityType(.restingHeartRate)
    private let stepType = HKQuantityType(.stepCount)

    var available: Bool { HKHealthStore.isHealthDataAvailable() }

    func authorize() async throws {
        try await store.requestAuthorization(toShare: [], read: [heart, restingType, stepType, HKObjectType.workoutType()])
    }

    func snapshot(now: Date = Date()) async throws -> HeartSnapshot {
        var s = HeartSnapshot()
        let recent = HKQuery.predicateForSamples(withStart: now.addingTimeInterval(-15 * 60), end: now)
        let beats = try await HKSampleQueryDescriptor(predicates: [.quantitySample(type: heart, predicate: recent)],
                                                      sortDescriptors: [SortDescriptor(\.startDate)], limit: 500).result(for: store)
        s.beats = beats.map {
            let m = ($0.metadata?[HKMetadataKeyHeartRateMotionContext] as? NSNumber)?.intValue
            return .init(date: $0.startDate, bpm: $0.quantity.doubleValue(for: bpm), active: m == HKHeartRateMotionContext.active.rawValue)
        }
        s.resting = try await baseline(now: now)
        s.steps = try await HKStatisticsQueryDescriptor(predicate: .quantitySample(type: stepType, predicate: recent), options: .cumulativeSum)
            .result(for: store)?.sumQuantity()?.doubleValue(for: .count()) ?? 0
        // depois do exercício o coração demora a baixar: espera 45 minutos
        let w = HKQuery.predicateForSamples(withStart: now.addingTimeInterval(-45 * 60), end: now)
        s.workout = try await !HKSampleQueryDescriptor(predicates: [.workout(w)], sortDescriptors: [], limit: 1).result(for: store).isEmpty
        return s
    }

    /// O "normal" da pessoa: mediana do repouso em 14 dias ou, sem esse dado, a parte baixa dos batimentos da semana.
    private func baseline(now: Date) async throws -> Double? {
        let two = HKQuery.predicateForSamples(withStart: now.addingTimeInterval(-14 * 86400), end: now)
        let r = try await HKSampleQueryDescriptor(predicates: [.quantitySample(type: restingType, predicate: two)], sortDescriptors: [], limit: 60)
            .result(for: store).map { $0.quantity.doubleValue(for: bpm) }.sorted()
        if r.count >= 3 { return r[r.count / 2] }
        let week = HKQuery.predicateForSamples(withStart: now.addingTimeInterval(-7 * 86400), end: now)
        let all = try await HKSampleQueryDescriptor(predicates: [.quantitySample(type: heart, predicate: week)],
                                                    sortDescriptors: [SortDescriptor(\.startDate, order: .reverse)], limit: 5000)
            .result(for: store).map { $0.quantity.doubleValue(for: bpm) }.sorted()
        return all.count >= 200 ? all[all.count / 5] : nil
    }

    // MARK: aviso em segundo plano

    func configure(on: Bool, quietFrom: Int, quietTo: Int) {
        prefs.set(on, forKey: "heart.on")
        prefs.set(quietFrom, forKey: "heart.quietFrom")
        prefs.set(quietTo, forKey: "heart.quietTo")
        if on { start() } else { stop() }
    }

    func snooze(hours: Double) { prefs.set(Date().addingTimeInterval(hours * 3600), forKey: "heart.until") }

    /// Precisa rodar ao abrir o app: é assim que o iPhone o acorda quando chegam batimentos novos.
    func start() {
        guard available, prefs.bool(forKey: "heart.on"), observer == nil else { return }
        let q = HKObserverQuery(sampleType: heart, predicate: nil) { [weak self] _, done, error in
            guard let self, error == nil else { done(); return }
            Task { await self.check(); done() }
        }
        observer = q
        store.execute(q)
        store.enableBackgroundDelivery(for: heart, frequency: .immediate) { _, _ in }
    }

    private func stop() {
        if let q = observer { store.stop(q); observer = nil }
        store.disableBackgroundDelivery(for: heart) { _, _ in }
    }

    private func quiet(_ now: Date) -> Bool {
        let c = Calendar.current.dateComponents([.hour, .minute], from: now)
        let m = (c.hour ?? 0) * 60 + (c.minute ?? 0)
        let a = prefs.integer(forKey: "heart.quietFrom"), b = prefs.integer(forKey: "heart.quietTo")
        return a <= b ? (m >= a && m < b) : (m >= a || m < b)
    }

    func check() async {
        let now = Date()
        if quiet(now) { return }
        if let until = prefs.object(forKey: "heart.until") as? Date, until > now { return }
        // com o iPhone bloqueado o app Saúde fica criptografado e a leitura falha: tenta na próxima
        guard let s = try? await snapshot(now: now), s.isHigh else { return }
        guard await UIApplication.shared.applicationState == .background else { return } // com o app aberto, o aviso aparece na própria tela
        snooze(hours: 3)
        let c = UNMutableNotificationContent()
        // discreto de propósito: pode aparecer na tela bloqueada
        c.title = "Que tal uma pausa?"
        c.body = "Um minuto respirando devagar pode fazer bem agora."
        c.userInfo = ["cap_extra": ["tab": "hoje"]]
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "998", content: c, trigger: nil))
    }
}

@objc(HeartPlugin)
public class HeartPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HeartPlugin"
    public let jsName = "Heart"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "watch", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "snooze", returnType: CAPPluginReturnPromise)
    ]
    private let monitor = HeartMonitor.shared

    @objc func available(_ call: CAPPluginCall) {
        call.resolve(["available": monitor.available, "background": true])
    }

    @objc func authorize(_ call: CAPPluginCall) {
        Task {
            do { try await monitor.authorize(); call.resolve(["asked": true]) } catch { call.reject("denied") }
        }
    }

    @objc func read(_ call: CAPPluginCall) {
        Task {
            do {
                let s = try await monitor.snapshot()
                var r: [String: Any] = ["steps": s.steps, "workout": s.workout,
                    "beats": s.beats.map { ["t": $0.date.timeIntervalSince1970 * 1000, "bpm": $0.bpm, "active": $0.active] as [String: Any] }]
                if let b = s.resting { r["resting"] = b }
                call.resolve(r)
            } catch { call.reject("unavailable") }
        }
    }

    @objc func watch(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false, a = call.getInt("quietFrom") ?? 1320, b = call.getInt("quietTo") ?? 420
        monitor.configure(on: on, quietFrom: a, quietTo: b)
        call.resolve()
    }

    @objc func snooze(_ call: CAPPluginCall) {
        monitor.snooze(hours: call.getDouble("hours") ?? 3)
        call.resolve()
    }
}

/// O controlador do Capacitor com o plugin acima registrado.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(HeartPlugin())
    }
}
