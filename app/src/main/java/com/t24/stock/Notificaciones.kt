package com.t24.stock

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/** Notificaciones generadas por el propio celular (sin Firebase ni servidores externos). */
object Notificaciones {

    private const val CANAL = "novedades"
    private const val CANAL_VIAJES = "viajes"
    const val EXTRA_AVISO = "t24_aviso"

    fun crearCanal(ctx: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val canal = NotificationChannel(CANAL, "Avisos", NotificationManager.IMPORTANCE_DEFAULT)
            canal.description = "Capacitaciones, devocionales, cumpleaños y actualizaciones"
            val viajes = NotificationChannel(CANAL_VIAJES, "Viajes para preparar", NotificationManager.IMPORTANCE_HIGH)
            viajes.description = "Cargas asignadas, preparadas y camiones cargados"
            viajes.enableVibration(true)
            viajes.vibrationPattern = longArrayOf(0, 400, 150, 400)
            ctx.getSystemService(NotificationManager::class.java)?.let {
                it.createNotificationChannel(canal)
                it.createNotificationChannel(viajes)
            }
        }
    }

    fun permitido(ctx: Context): Boolean =
        Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED

    fun mostrar(ctx: Context, titulo: String, texto: String, id: Int = 1001, aviso: String? = null) {
        if (!permitido(ctx)) return
        crearCanal(ctx)
        val abrir = Intent(ctx, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        if (aviso != null) abrir.putExtra(EXTRA_AVISO, aviso)
        val alTocar = PendingIntent.getActivity(
            ctx, id, abrir, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val cartel = NotificationCompat.Builder(ctx, if (aviso != null) CANAL_VIAJES else CANAL)
            .setPriority(if (aviso != null) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_DEFAULT)
            .setDefaults(if (aviso != null) NotificationCompat.DEFAULT_ALL else 0)
            .setSmallIcon(R.drawable.ic_notificacion)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setStyle(NotificationCompat.BigTextStyle().bigText(texto))
            .setAutoCancel(true)
            .setContentIntent(alTocar)
            .build()
        try {
            NotificationManagerCompat.from(ctx).notify(id, cartel)
        } catch (e: SecurityException) {
            // Permiso retirado por la persona: no se muestra y listo.
        }
    }
}
