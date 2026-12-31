package ru.eltar.chronicles

import org.junit.Assert.*
import org.junit.Test
import java.io.File
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class LanNetTest {
    private class Log : LanNet.Listener {
        val q = LinkedBlockingQueue<List<Any>>()
        override fun onFound(ip: String, port: Int, info: String) { q.add(listOf("found", ip, port, info)) }
        override fun onOpen(id: Int) { q.add(listOf("open", id)) }
        override fun onMessage(id: Int, text: String) { q.add(listOf("msg", id, text)) }
        override fun onClosed(id: Int) { q.add(listOf("closed", id)) }
        override fun onFail(what: String) { q.add(listOf("fail", what)) }
        fun next(k: String): List<Any> { while (true) { val e = q.poll(8, TimeUnit.SECONDS) ?: throw AssertionError("нет события $k"); if (e[0] == k) return e } }
    }

    @Test fun messagesBothWaysAndClose() {
        val h = Log(); val c = Log(); val host = LanNet(h, 48611); val cl = LanNet(c, 48611)
        val port = host.host("{}")
        cl.connect("127.0.0.1", port)
        val hid = h.next("open")[1] as Int; val cid = c.next("open")[1] as Int
        val big = "Летопись ❄ ".repeat(20000)
        cl.send(cid, "привет"); assertEquals("привет", h.next("msg")[2])
        host.send(hid, big); assertEquals(big, c.next("msg")[2])
        repeat(200) { host.send(hid, "n$it") }; repeat(200) { assertEquals("n$it", c.next("msg")[2]) }
        host.send(hid, "пока"); host.close(hid) // последнее сообщение должно дойти до закрытия
        assertEquals("пока", c.next("msg")[2]); c.next("closed"); h.next("closed")
        host.closeAll()
    }

    @Test fun idleConnectionSurvives() {
        val h = Log(); val c = Log(); val host = LanNet(h, 48621); val cl = LanNet(c, 48621)
        cl.connect("127.0.0.1", host.host("{}"))
        val hid = h.next("open")[1] as Int; c.next("open")
        Thread.sleep(13500) // дольше таймаута чтения: держится на «я на связи»
        host.send(hid, "жив"); assertEquals("жив", c.next("msg")[2]); host.closeAll()
    }

    @Test fun discovery() {
        val h = Log(); val c = Log(); val host = LanNet(h, 48631); val cl = LanNet(c, 48631)
        val port = host.host("{\"name\":\"Стол\"}")
        cl.startScan(); val f = c.next("found")
        assertEquals(port, f[2]); assertEquals("{\"name\":\"Стол\"}", f[3])
        cl.closeAll(); host.closeAll()
    }

    @Test fun connectFailureReported() { val c = Log(); LanNet(c, 48641).connect("127.0.0.1", 9); assertEquals("connect", c.next("fail")[1]) }

    @Test fun webPackChecksHashAndPaths() {
        val t = File.createTempFile("pack", "").apply { delete(); mkdirs() }
        fun zip(vararg n: String) = File(t, "z${n.size}${n[0].length}.zip").apply { ZipOutputStream(outputStream()).use { z -> n.forEach { z.putNextEntry(ZipEntry(it)); z.write("x".toByteArray()); z.closeEntry() } } }
        val ok = zip("index.html", "version.json", "js/a.js"); val d = File(t, "web-2")
        WebPack.install(ok, WebPack.sha256(ok), d); assertTrue(File(d, "js/a.js").isFile)
        assertThrows(IllegalArgumentException::class.java) { WebPack.install(ok, "00", File(t, "web-3")) }
        val bad = zip("../evil", "index.html", "version.json", "q"); assertThrows(IllegalArgumentException::class.java) { WebPack.install(bad, WebPack.sha256(bad), File(t, "web-4")) }
        assertFalse(File(t, "evil").exists()); t.deleteRecursively()
    }
}
