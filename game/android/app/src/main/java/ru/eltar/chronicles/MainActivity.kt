package ru.eltar.chronicles

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.wifi.WifiManager
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.InputStream
import java.util.concurrent.Executors

/** Тонкая оболочка: показывает игру из game/web и даёт ей связь по Wi-Fi, обновления и вибрацию. Правил игры здесь нет. */
class MainActivity : Activity(), LanNet.Listener {
    private lateinit var web: WebView
    private lateinit var net: LanNet
    private lateinit var upd: Updater
    private val bg = Executors.newSingleThreadExecutor()
    private var locks: List<() -> Unit> = emptyList()

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        if (Build.VERSION.SDK_INT >= 28) window.attributes = window.attributes.apply { layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES }
        upd = Updater(applicationContext) { emit(it) }
        net = LanNet(this, bindTcp = { s -> wifi()?.bindSocket(s) }, bindUdp = { s -> wifi()?.bindSocket(s) })
        web = WebView(this)
        web.setBackgroundColor(getColor(R.color.ink))
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; allowFileAccess = false; allowContentAccess = false; textZoom = 100 }
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.webViewClient = Client()
        web.addJavascriptInterface(Bridge(), "Native")
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)
        setContentView(web)
        web.loadUrl("https://$ORIGIN/index.html")
    }

    /** Если у Wi-Fi нет интернета, Android может отправить соединение через мобильную сеть — поэтому явно выбираем Wi-Fi. */
    private fun wifi(): Network? {
        val cm = getSystemService(ConnectivityManager::class.java)
        @Suppress("DEPRECATION") return cm.allNetworks.firstOrNull { cm.getNetworkCapabilities(it)?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true }
    }
    private fun lockWifi(on: Boolean) = runOnUiThread {
        locks.forEach { runCatching { it() } }; locks = emptyList()
        if (on) runCatching {
            val w = applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
            val m = w.createMulticastLock("eltar").apply { setReferenceCounted(false); acquire() }
            @Suppress("DEPRECATION") val l = w.createWifiLock(if (Build.VERSION.SDK_INT >= 29) WifiManager.WIFI_MODE_FULL_LOW_LATENCY else WifiManager.WIFI_MODE_FULL_HIGH_PERF, "eltar").apply { setReferenceCounted(false); acquire() }
            locks = listOf({ m.release() }, { l.release() })
        }
    }

    private fun emit(o: JSONObject) { val s = o.toString().replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"); runOnUiThread { if (!isDestroyed) web.evaluateJavascript("window.__native&&__native($s)", null) } }
    private fun ev(t: String) = JSONObject().put("type", t)
    override fun onFound(ip: String, port: Int, info: String) = emit(ev("found").put("ip", ip).put("port", port).put("info", info))
    override fun onOpen(id: Int) = emit(ev("open").put("id", id))
    override fun onMessage(id: Int, text: String) = emit(ev("msg").put("id", id).put("data", text))
    override fun onClosed(id: Int) = emit(ev("closed").put("id", id))
    override fun onFail(what: String) = emit(ev("fail").put("what", what))

    inner class Bridge {
        @JavascriptInterface fun host(info: String): String { lockWifi(true); return JSONObject().put("port", net.host(info)).put("ips", JSONArray(LanNet.addresses())).toString() }
        @JavascriptInterface fun addresses(): String = JSONArray(LanNet.addresses()).toString()
        @JavascriptInterface fun setInfo(info: String) { net.info = info }
        @JavascriptInterface fun scan(on: Boolean) { if (on) { lockWifi(true); net.startScan() } else net.stopScan() }
        @JavascriptInterface fun connect(ip: String, port: Int) { lockWifi(true); net.connect(ip, port) }
        @JavascriptInterface fun send(id: Int, text: String) = net.send(id, text)
        @JavascriptInterface fun close(id: Int) = net.close(id)
        @JavascriptInterface fun stop() { net.closeAll(); lockWifi(false) }
        @JavascriptInterface fun ready() = upd.ready()
        @JavascriptInterface fun versions(): String = JSONObject().put("web", upd.webVersion).put("apk", BuildConfig.VERSION_CODE).put("apkName", BuildConfig.VERSION_NAME).toString()
        @JavascriptInterface fun checkUpdate(urls: String) { bg.execute { val a = JSONArray(urls); upd.check((0 until a.length()).map { a.getString(it) }) } }
        @JavascriptInterface fun restart() = runOnUiThread { net.closeAll(); recreate() }
        @JavascriptInterface fun installApk(url: String, sha: String) { bg.execute { upd.installApk(url, sha) } }
        @JavascriptInterface fun exit() = runOnUiThread { finish() }
        @JavascriptInterface fun vibrate(ms: Int) { runCatching { @Suppress("DEPRECATION") (getSystemService(Context.VIBRATOR_SERVICE) as Vibrator).vibrate(VibrationEffect.createOneShot(ms.coerceIn(1, 200).toLong(), 90)) } }
    }

    /** Отдаёт файлы игры из облачного пакета или из APK. Наружу страница не ходит. */
    private inner class Client : WebViewClient() {
        override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse {
            val path = r.url.path.orEmpty().trimStart('/').ifEmpty { "index.html" }
            if (r.url.host != ORIGIN || path.split('/').any { it == ".." }) return reply(403, "text/plain", ByteArrayInputStream(ByteArray(0)))
            val d = upd.webDir
            val s: InputStream? = try { if (d != null) File(d, path).takeIf { it.isFile }?.inputStream() else assets.open(path) } catch (_: Exception) { null }
            return if (s == null) reply(404, "text/plain", ByteArrayInputStream(ByteArray(0))) else reply(200, mime(path), s)
        }
        private fun reply(code: Int, type: String, s: InputStream) = WebResourceResponse(type, if (type.startsWith("text") || type.contains("json") || type.contains("svg")) "utf-8" else null, code, if (code == 200) "OK" else "Error", mapOf("Cache-Control" to "no-store"), s)
        private fun mime(p: String) = when (p.substringAfterLast('.')) { "html" -> "text/html"; "js" -> "text/javascript"; "css" -> "text/css"; "json" -> "application/json"; "svg" -> "image/svg+xml"; "woff2" -> "font/woff2"; "png" -> "image/png"; "webp" -> "image/webp"; "mp3" -> "audio/mpeg"; "ogg" -> "audio/ogg"; else -> "application/octet-stream" }
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = r.url.host != ORIGIN
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { net.closeAll(); recreate(); return true }
    }

    override fun onWindowFocusChanged(f: Boolean) {
        super.onWindowFocusChanged(f)
        @Suppress("DEPRECATION") if (f) window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
    }
    // WebView намеренно не ставим на паузу: хост ведёт партию для всех, даже если на секунду свернул игру
    override fun onStop() { super.onStop(); emit(ev("hidden")) }
    override fun onStart() { super.onStart(); emit(ev("shown")) }
    @Deprecated("Deprecated in Java") override fun onBackPressed() = emit(ev("back"))
    override fun onDestroy() { net.closeAll(); lockWifi(false); bg.shutdown(); web.destroy(); super.onDestroy() }

    companion object { private const val ORIGIN = "eltar.game" }
}
