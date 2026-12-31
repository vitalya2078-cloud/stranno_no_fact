package ru.eltar.chronicles

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.net.Uri
import android.os.Build
import android.provider.Settings
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/** Облачные обновления: пакет игры (карты, арт, баланс, экраны) ставится сам, новый APK — с подтверждением Android. */
class Updater(private val ctx: Context, private val emit: (JSONObject) -> Unit) {
    private val prefs = ctx.getSharedPreferences("update", Context.MODE_PRIVATE)
    private val bundled: Int = runCatching { JSONObject(ctx.assets.open("version.json").bufferedReader().readText()).getInt("v") }.getOrDefault(0)
    val webVersion: Int
    val webDir: File? // null — играем из пакета внутри APK

    init {
        var v = prefs.getInt("web", 0)
        if (prefs.getBoolean("trial", false)) { // прошлый запуск нового пакета не дошёл до меню — откатываемся
            prefs.edit().putInt("bad", v).putInt("web", 0).putBoolean("trial", false).commit(); v = 0
        }
        val d = dir(v)
        if (v > bundled && File(d, "index.html").isFile) { webVersion = v; webDir = d; if (prefs.getInt("proven", 0) != v) prefs.edit().putBoolean("trial", true).commit() }
        else { webVersion = bundled; webDir = null }
        ctx.filesDir.listFiles()?.filter { it.name.startsWith("web-") && it != webDir }?.forEach { it.deleteRecursively() }
    }
    private fun dir(v: Int) = File(ctx.filesDir, "web-$v")

    /** Игра успешно загрузилась. */
    fun ready() { if (webDir != null) prefs.edit().putBoolean("trial", false).putInt("proven", webVersion).apply() }

    private fun open(url: String): HttpURLConnection {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 8000; c.readTimeout = 20000; c.instanceFollowRedirects = true; c.useCaches = false
        if (c.responseCode != 200) { c.disconnect(); throw IllegalStateException("HTTP ${c.responseCode}") }
        return c
    }
    private fun download(url: String, f: File, what: String) {
        require(url.startsWith("https://") || BuildConfig.DEBUG) { "нужен https" }
        val c = open(url); val size = c.contentLengthLong; var got = 0L; var shown = 0L
        c.inputStream.use { i -> f.outputStream().use { o ->
            val b = ByteArray(65536)
            while (true) { val n = i.read(b); if (n < 0) break; o.write(b, 0, n); got += n
                if (got - shown > 200_000) { shown = got; emit(ev("progress").put("what", what).put("got", got).put("size", size)) } }
        } }
    }
    private fun ev(k: String) = JSONObject().put("type", "update").put("k", k)

    /** Проверить облако (в фоне). urls — список адресов манифеста, берётся самый свежий из ответивших. */
    fun check(urls: List<String>) {
        val m = urls.mapNotNull { u -> runCatching { open(u).inputStream.use { JSONObject(it.bufferedReader().readText()) } }.getOrNull() }
            .maxByOrNull { it.optJSONObject("web")?.optInt("v") ?: 0 }
        if (m == null) { emit(ev("offline")); return }
        val apk = m.optJSONObject("apk"); val web = m.optJSONObject("web")
        if (apk != null && apk.optInt("code") > BuildConfig.VERSION_CODE) emit(ev("apk").put("apk", apk).put("notes", m.optString("notes")))
        if (web != null && web.optInt("v") > webVersion && web.optInt("v") != prefs.getInt("bad", 0) && web.optInt("minApk") <= BuildConfig.VERSION_CODE) {
            val v = web.getInt("v")
            try {
                if (prefs.getInt("web", 0) != v || !File(dir(v), "index.html").isFile) {
                    val z = File(ctx.cacheDir, "web.zip"); download(web.getString("url"), z, "web")
                    WebPack.install(z, web.getString("sha256"), dir(v)); z.delete()
                    prefs.edit().putInt("web", v).commit()
                }
                emit(ev("web").put("v", v).put("notes", m.optString("notes")))
            } catch (e: Exception) { emit(ev("error").put("text", e.message ?: "ошибка загрузки")) }
        } else if (apk == null || apk.optInt("code") <= BuildConfig.VERSION_CODE) emit(ev("latest"))
    }

    /** Скачать и предложить установить новый APK. Подпись сверяет сам Android. */
    fun installApk(url: String, sha: String) {
        try {
            if (!ctx.packageManager.canRequestPackageInstalls()) {
                emit(ev("allow"))
                ctx.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return
            }
            val f = File(ctx.cacheDir, "app.apk"); download(url, f, "apk")
            require(WebPack.sha256(f).equals(sha, true)) { "контрольная сумма не совпала" }
            val pi = ctx.packageManager.packageInstaller
            val id = pi.createSession(PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL))
            pi.openSession(id).use { s ->
                s.openWrite("app", 0, f.length()).use { o -> f.inputStream().use { it.copyTo(o) }; s.fsync(o) }
                val action = ctx.packageName + ".INSTALL"
                val rec = object : BroadcastReceiver() {
                    override fun onReceive(c: Context, i: Intent) {
                        when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
                            PackageInstaller.STATUS_PENDING_USER_ACTION -> { @Suppress("DEPRECATION") val n = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT); if (n != null) ctx.startActivity(n.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
                            PackageInstaller.STATUS_SUCCESS -> runCatching { ctx.unregisterReceiver(this) }
                            else -> { emit(ev("error").put("text", "Установка не завершена")); runCatching { ctx.unregisterReceiver(this) } }
                        }
                    }
                }
                if (Build.VERSION.SDK_INT >= 33) ctx.registerReceiver(rec, IntentFilter(action), Context.RECEIVER_NOT_EXPORTED) else @Suppress("UnspecifiedRegisterReceiverFlag") ctx.registerReceiver(rec, IntentFilter(action))
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
                s.commit(PendingIntent.getBroadcast(ctx, id, Intent(action).setPackage(ctx.packageName), flags).intentSender)
            }
        } catch (e: Exception) { emit(ev("error").put("text", e.message ?: "ошибка установки")) }
    }
}
