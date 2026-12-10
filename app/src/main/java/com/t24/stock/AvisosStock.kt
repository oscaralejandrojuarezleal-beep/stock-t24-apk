package com.t24.stock

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * Avisos con la app cerrada (igual que el Portal, sin Firebase): cada 15 minutos le pregunta al
 * servidor si hay solicitudes de retiro nuevas del depósito y, una vez por día a la mañana,
 * cuántos vencimientos críticos hay. La app web le pasa la sesión del dispositivo y el depósito
 * con window.T24Android.avisosRegistrar(...). Si la sesión se cierra, deja de preguntar.
 */
object AvisosStock {

    private const val TRABAJO = "avisos_stock"
    private const val P_DATOS = "avisos_datos"
    private const val P_DESDE = "avisos_desde"
    private const val P_CRIT = "avisos_criticos_dia"

    /** datosJson = {"ctx":{usuario,deviceId,sessionToken},"depositos":["CAMPANA"]} */
    fun registrar(ctx: Context, datosJson: String) {
        val datos = try { JSONObject(datosJson) } catch (e: Exception) { return }
        val sesion = datos.optJSONObject("ctx") ?: return
        if (sesion.optString("sessionToken").isBlank() || sesion.optString("usuario").isBlank()) return
        val p = ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE)
        val antes = p.getString(P_DATOS, "") ?: ""
        if (antes == datos.toString() && p.getLong(P_DESDE, 0L) > 0L) { programar(ctx); return }
        val ed = p.edit().putString(P_DATOS, datos.toString())
        // Desde ahora: no se avisa lo que ya pasó antes de activar los avisos.
        if (p.getLong(P_DESDE, 0L) == 0L || sesionDe(antes) != sesion.optString("sessionToken")) {
            ed.putLong(P_DESDE, System.currentTimeMillis())
        }
        ed.apply()
        programar(ctx)
    }

    private fun sesionDe(json: String): String = try {
        JSONObject(json).optJSONObject("ctx")?.optString("sessionToken") ?: ""
    } catch (e: Exception) { "" }

    fun cerrar(ctx: Context) {
        ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE).edit()
            .remove(P_DATOS).remove(P_DESDE).apply()
        WorkManager.getInstance(ctx).cancelUniqueWork(TRABAJO)
    }

    fun programar(ctx: Context) {
        val datos = ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE).getString(P_DATOS, "") ?: ""
        if (datos.isEmpty()) return
        val pedido = PeriodicWorkRequestBuilder<AvisosStockWorker>(15, TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(TRABAJO, ExistingPeriodicWorkPolicy.KEEP, pedido)
    }

    /** Lo usa el trabajo de fondo: pregunta al servidor y muestra lo nuevo. */
    fun revisar(ctx: Context): Boolean {
        val p = ctx.getSharedPreferences(Config.PREFS, Context.MODE_PRIVATE)
        val datosTxt = p.getString(P_DATOS, "") ?: ""
        if (datosTxt.isEmpty()) return true
        val datos = JSONObject(datosTxt)
        val req = JSONObject()
            .put("ctx", datos.optJSONObject("ctx") ?: JSONObject())
            .put("depositos", datos.optJSONArray("depositos") ?: JSONArray())
            .put("desde", p.getLong(P_DESDE, System.currentTimeMillis()))
            .put("criticosDia", p.getString(P_CRIT, "") ?: "")
        val pedido = JSONObject().put("fn", "apkAvisosStock").put("args", JSONArray().put(req)).toString()
        val resp = JSONObject(Red.post(Config.API_URL, pedido))
        if (!resp.optBoolean("ok")) return false
        val r = resp.optJSONObject("r") ?: return false
        if (r.optString("status") == "SESION") { cerrar(ctx); return true }
        if (r.optString("status") != "OK") return false
        val lista = r.optJSONArray("avisos")
        if (lista != null) for (i in 0 until lista.length()) {
            val a = lista.getJSONObject(i)
            Notificaciones.mostrar(ctx, a.optString("titulo", Config.NOMBRE), a.optString("mensaje", ""), a.optString("id").hashCode())
        }
        val ed = p.edit()
        val hasta = r.optLong("hasta", 0L)
        if (hasta > 0L) ed.putLong(P_DESDE, hasta)
        val dia = r.optString("criticosDia", "")
        if (dia.isNotEmpty()) ed.putString(P_CRIT, dia)
        ed.apply()
        return true
    }
}

class AvisosStockWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result = try {
        if (AvisosStock.revisar(applicationContext)) Result.success() else Result.retry()
    } catch (e: Exception) {
        Result.retry()
    }
}
