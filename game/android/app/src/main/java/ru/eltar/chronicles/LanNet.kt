package ru.eltar.chronicles

import java.io.BufferedInputStream
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.net.SocketTimeoutException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread

/**
 * Связь в одной сети без сервера и интернета. Сообщения — строки UTF-8 с переводом строки, по TCP.
 * Стол находят по UDP: гость рассылает запрос, хост отвечает лично ему; ещё хост сам объявляет стол раз в секунду.
 * Класс не зависит от Android, поэтому проверяется обычными тестами на настоящих сокетах.
 */
class LanNet(
    private val cb: Listener,
    private val udpPort: Int = 47611,
    private val bindTcp: (Socket) -> Unit = {},
    private val bindUdp: (DatagramSocket) -> Unit = {},
) {
    interface Listener {
        fun onFound(ip: String, port: Int, info: String)
        fun onOpen(id: Int)
        fun onMessage(id: Int, text: String)
        fun onClosed(id: Int)
        fun onFail(what: String)
    }

    private inner class Conn(val id: Int, val s: Socket) {
        val out = LinkedBlockingQueue<String>(2000)
        @Volatile var dead = false
        fun close() { if (!dead) { dead = true; runCatching { s.close() }; if (conns.remove(id) != null) cb.onClosed(id) } }
        fun start() {
            s.tcpNoDelay = true
            s.soTimeout = READ_TIMEOUT
            conns[id] = this
            cb.onOpen(id)
            thread(name = "lan-w$id", isDaemon = true) {
                try {
                    val o = s.getOutputStream()
                    while (!dead) { // пустая строка — «я на связи», чтобы быстро замечать обрыв
                        val first = out.poll(PING, TimeUnit.MILLISECONDS)
                        if (first == CLOSE) break
                        o.write(((first ?: "") + "\n").toByteArray()); o.flush()
                    }
                } catch (_: Exception) {}
                close()
            }
            thread(name = "lan-r$id", isDaemon = true) {
                try {
                    val i = BufferedInputStream(s.getInputStream())
                    while (!dead) { val l = readLine(i) ?: break; if (l.isNotEmpty()) cb.onMessage(id, l) }
                } catch (_: Exception) {}
                close()
            }
        }
    }

    private val conns = ConcurrentHashMap<Int, Conn>()
    private val ids = AtomicInteger(1)
    @Volatile private var server: ServerSocket? = null
    @Volatile private var hostUdp: DatagramSocket? = null
    @Volatile private var scanUdp: DatagramSocket? = null
    @Volatile var info: String = "{}"

    /** Открыть стол; возвращает порт. */
    @Synchronized fun host(info: String): Int {
        stopHost()
        this.info = info
        val srv = ServerSocket()
        srv.reuseAddress = true
        try { srv.bind(InetSocketAddress(TCP_PORT)) } catch (_: Exception) { runCatching { srv.close() }; return hostOn(ServerSocket(0)) }
        return hostOn(srv)
    }

    private fun hostOn(srv: ServerSocket): Int {
        server = srv
        thread(name = "lan-accept", isDaemon = true) {
            while (!srv.isClosed) {
                val s = try { srv.accept() } catch (_: Exception) { break }
                if (conns.size >= MAX_CONNS) { runCatching { s.close() }; continue }
                try { Conn(ids.getAndIncrement(), s).start() } catch (_: Exception) { runCatching { s.close() } }
            }
        }
        try {
            val u = DatagramSocket(null).apply { reuseAddress = true; broadcast = true; bind(InetSocketAddress(udpPort)) }
            hostUdp = u
            thread(name = "lan-answer", isDaemon = true) {
                val b = ByteArray(256)
                while (!u.isClosed) {
                    try {
                        val p = DatagramPacket(b, b.size); u.receive(p)
                        if (String(p.data, 0, p.length) == ASK) { val m = beacon(srv.localPort); u.send(DatagramPacket(m, m.size, p.address, p.port)) }
                    } catch (_: Exception) { if (u.isClosed) break }
                }
            }
            thread(name = "lan-beacon", isDaemon = true) {
                while (!u.isClosed) {
                    val m = beacon(srv.localPort)
                    for (a in broadcasts()) runCatching { u.send(DatagramPacket(m, m.size, a, udpPort + 1)) }
                    try { Thread.sleep(1000) } catch (_: InterruptedException) { break }
                }
            }
        } catch (e: Exception) { cb.onFail("beacon") } // стол всё равно доступен по адресу вручную
        return srv.localPort
    }

    private fun beacon(port: Int) = "$HELLO$port\n$info".toByteArray()

    @Synchronized fun stopHost() {
        runCatching { hostUdp?.close() }; hostUdp = null
        runCatching { server?.close() }; server = null
        conns.values.toList().forEach { it.close() }
    }

    @Synchronized fun startScan() {
        stopScan()
        val u = try { DatagramSocket(null).apply { reuseAddress = true; broadcast = true; bind(InetSocketAddress(udpPort + 1)) } } catch (_: Exception) {
            try { DatagramSocket().apply { broadcast = true } } catch (_: Exception) { cb.onFail("scan"); return } }
        runCatching { bindUdp(u) }
        scanUdp = u
        thread(name = "lan-scan", isDaemon = true) {
            val b = ByteArray(2048)
            while (!u.isClosed) {
                try {
                    val p = DatagramPacket(b, b.size); u.receive(p)
                    val t = String(p.data, 0, p.length)
                    if (!t.startsWith(HELLO)) continue
                    val nl = t.indexOf('\n'); if (nl < 0) continue
                    val port = t.substring(HELLO.length, nl).toIntOrNull() ?: continue
                    if (port in 1..65535) cb.onFound(p.address.hostAddress ?: continue, port, t.substring(nl + 1))
                } catch (_: Exception) { if (u.isClosed) break }
            }
        }
        thread(name = "lan-ask", isDaemon = true) {
            val m = ASK.toByteArray()
            while (!u.isClosed) {
                for (a in broadcasts()) runCatching { u.send(DatagramPacket(m, m.size, a, udpPort)) }
                try { Thread.sleep(1200) } catch (_: InterruptedException) { break }
            }
        }
    }

    @Synchronized fun stopScan() { runCatching { scanUdp?.close() }; scanUdp = null }

    /** Подключиться к столу. Результат придёт в onOpen или onFail("connect"). */
    fun connect(ip: String, port: Int) {
        thread(name = "lan-connect", isDaemon = true) {
            var s: Socket? = null
            try {
                s = Socket(); runCatching { bindTcp(s) }
                s.connect(InetSocketAddress(InetAddress.getByName(ip), if (port > 0) port else TCP_PORT), 5000)
                Conn(ids.getAndIncrement(), s).start()
            } catch (_: Exception) { runCatching { s?.close() }; cb.onFail("connect") }
        }
    }

    fun send(id: Int, text: String) { val c = conns[id] ?: return; if (!c.out.offer(text.replace("\n", " "))) c.close() }
    /** Закрыть после отправки всего, что уже в очереди. */
    fun close(id: Int) { val c = conns[id] ?: return; if (!c.out.offer(CLOSE)) c.close() }
    fun closeAll() { stopScan(); stopHost() }

    companion object {
        const val TCP_PORT = 47610
        private const val HELLO = "ELTAR1:"
        private const val ASK = "ELTAR1?"
        private const val CLOSE = "\u0000close"
        private const val PING = 3000L
        private const val READ_TIMEOUT = 12000
        private const val MAX_CONNS = 12
        private const val MAX_LINE = 1024 * 1024

        private fun readLine(i: InputStream): String? {
            val b = ByteArrayOutputStream()
            while (true) {
                val c = i.read(); if (c < 0) return null
                if (c == '\n'.code) return b.toString("UTF-8")
                b.write(c); if (b.size() > MAX_LINE) throw IllegalStateException("слишком длинное сообщение")
            }
        }
        private fun ipv4() = runCatching { NetworkInterface.getNetworkInterfaces().toList() }.getOrDefault(emptyList())
            .filter { runCatching { it.isUp && !it.isLoopback }.getOrDefault(false) }.flatMap { n -> n.interfaceAddresses.map { n.name to it } }.filter { it.second.address is Inet4Address }
        fun broadcasts(): List<InetAddress> = (ipv4().mapNotNull { it.second.broadcast } + InetAddress.getByName("255.255.255.255")).distinct()
        /** Адреса телефона в локальной сети; Wi-Fi и точка доступа — первыми, мобильная сеть не нужна. */
        fun addresses(): List<String> = ipv4().filter { (n, a) -> a.address.isSiteLocalAddress && !n.startsWith("rmnet") && !n.startsWith("tun") && !n.startsWith("ccmni") }
            .sortedBy { (n, _) -> if (n.startsWith("wlan") || n.startsWith("ap") || n.startsWith("swlan")) 0 else 1 }.mapNotNull { it.second.address.hostAddress }
    }
}
