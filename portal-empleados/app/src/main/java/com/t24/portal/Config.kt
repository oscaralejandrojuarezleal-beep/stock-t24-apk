package com.t24.portal

/** Configuración de la APK del Portal de Empleados T24. */
object Config {
    /** Pantalla del Portal. Desde el 23/12/2026 sale de GitHub; los datos siguen en el proyecto de Stock. */
    const val URL_PORTAL = "https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/portal/"
    const val HOST_PORTAL = "oscaralejandrojuarezleal-beep.github.io"

    /**
     * Servidor: avisos al celular, y la pantalla si GitHub no contesta. Desde el 30/11/2026 el Portal vive dentro del proyecto de Stock:
     * es la misma implementación de Stock con "?app=portal" (ya no el proyecto separado del Portal).
     * Ojo: ya trae "?", así que cualquier parámetro extra se agrega con "&".
     */
    const val URL_SERVIDOR = "https://script.google.com/macros/s/AKfycbwqzbbx6GfSuEy-WbwyNfVb--T3Gnru87hpetct_S53qsCtn7QcMngn4mNoip8e4nS-/exec?app=portal"

    /** Repositorio donde GitHub compila y publica esta APK. */
    const val GITHUB_REPO = "oscaralejandrojuarezleal-beep/stock-t24-apk"

    /** Etiqueta fija de la publicación del Portal (no se mezcla con la de Stock). */
    const val TAG = "portal"

    /** Archivo publicado. */
    const val ARCHIVO_APK = "Portal-T24.apk"

    const val PREFS = "portal_t24"
}
