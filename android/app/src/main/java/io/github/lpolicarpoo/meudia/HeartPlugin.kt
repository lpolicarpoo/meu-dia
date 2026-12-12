package io.github.lpolicarpoo.meudia

import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.Duration
import java.time.Instant
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * Batimentos gravados por relógios no Health Connect (Galaxy Watch, Pixel Watch, Fitbit e outros).
 * Só lê, e só com o app aberto; nada é guardado nem enviado para fora do aparelho.
 */
@CapacitorPlugin(name = "Heart")
class HeartPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val contract = PermissionController.createRequestPermissionResultContract()
    private val heart = HealthPermission.getReadPermission(HeartRateRecord::class)
    private val resting = HealthPermission.getReadPermission(RestingHeartRateRecord::class)
    private val steps = HealthPermission.getReadPermission(StepsRecord::class)
    private val exercise = HealthPermission.getReadPermission(ExerciseSessionRecord::class)

    private fun client() = HealthConnectClient.getOrCreate(context)
    private fun isAvailable() = HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE

    @PluginMethod
    fun available(call: PluginCall) {
        call.resolve(JSObject().put("available", isAvailable()).put("background", false))
    }

    @PluginMethod
    fun authorize(call: PluginCall) {
        if (!isAvailable()) return call.reject("unavailable")
        startActivityForResult(call, contract.createIntent(context, setOf(heart, resting, steps, exercise)), "authorized")
    }

    @ActivityCallback
    private fun authorized(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        scope.launch {
            try {
                val ok = client().permissionController.getGrantedPermissions()
                // sem passos e exercícios não dá para saber se a pessoa está parada
                if (ok.containsAll(listOf(heart, steps, exercise))) call.resolve(JSObject().put("asked", true)) else call.reject("denied")
            } catch (e: Exception) {
                call.reject("unavailable")
            }
        }
    }

    @PluginMethod
    fun read(call: PluginCall) {
        if (!isAvailable()) return call.reject("unavailable")
        scope.launch {
            try {
                val c = client()
                val ok = c.permissionController.getGrantedPermissions()
                if (!ok.containsAll(listOf(heart, steps, exercise))) return@launch call.reject("denied")
                val now = Instant.now()
                val start = now.minus(Duration.ofMinutes(15))
                val recent = TimeRangeFilter.between(start, now)
                val beats = JSArray()
                c.readRecords(ReadRecordsRequest(HeartRateRecord::class, recent)).records
                    .flatMap { it.samples }.filter { !it.time.isBefore(start) }.sortedBy { it.time }
                    .forEach { beats.put(JSObject().put("t", it.time.toEpochMilli()).put("bpm", it.beatsPerMinute).put("active", false)) }
                val walked = c.aggregate(AggregateRequest(setOf(StepsRecord.COUNT_TOTAL), recent))[StepsRecord.COUNT_TOTAL] ?: 0L
                val workout = c.readRecords(
                    ReadRecordsRequest(ExerciseSessionRecord::class, TimeRangeFilter.between(now.minus(Duration.ofMinutes(45)), now), pageSize = 1)
                ).records.isNotEmpty()
                val out = JSObject().put("beats", beats).put("steps", walked).put("workout", workout)
                baseline(c, now, ok.contains(resting))?.let { out.put("resting", it) }
                call.resolve(out)
            } catch (e: Exception) {
                call.reject("unavailable")
            }
        }
    }

    /** Mesma ideia do iPhone: mediana do repouso em 14 dias ou a parte baixa dos batimentos da semana. */
    private suspend fun baseline(c: HealthConnectClient, now: Instant, canResting: Boolean): Long? {
        if (canResting) {
            val r = c.readRecords(
                ReadRecordsRequest(RestingHeartRateRecord::class, TimeRangeFilter.between(now.minus(Duration.ofDays(14)), now))
            ).records.map { it.beatsPerMinute }.sorted()
            if (r.size >= 3) return r[r.size / 2]
        }
        val all = c.readRecords(
            ReadRecordsRequest(HeartRateRecord::class, TimeRangeFilter.between(now.minus(Duration.ofDays(7)), now), ascendingOrder = false, pageSize = 1000)
        ).records.flatMap { it.samples }.map { it.beatsPerMinute }.sorted()
        return if (all.size >= 200) all[all.size / 5] else null
    }

    // O aviso com o app fechado ainda não existe no Android.
    @PluginMethod
    fun watch(call: PluginCall) = call.resolve()

    @PluginMethod
    fun snooze(call: PluginCall) = call.resolve()

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }
}
