package ru.eltar.chronicles

import java.io.File
import java.io.InputStream
import java.security.MessageDigest
import java.util.zip.ZipInputStream

/** Распаковка облачного пакета игры: сверка SHA-256 и защита от путей наружу. Не зависит от Android. */
object WebPack {
    fun sha256(f: File): String {
        val d = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { i -> val b = ByteArray(65536); while (true) { val n = i.read(b); if (n < 0) break; d.update(b, 0, n) } }
        return d.digest().joinToString("") { "%02x".format(it) }
    }
    fun install(zip: File, sha: String, dir: File) {
        require(sha256(zip).equals(sha, true)) { "контрольная сумма не совпала" }
        val tmp = File(dir.parentFile, dir.name + ".tmp"); tmp.deleteRecursively(); tmp.mkdirs()
        unzip(zip.inputStream(), tmp)
        require(File(tmp, "index.html").isFile && File(tmp, "version.json").isFile) { "пакет неполный" }
        dir.deleteRecursively()
        check(tmp.renameTo(dir)) { "не удалось сохранить пакет" }
    }
    private fun unzip(i: InputStream, to: File) {
        val root = to.canonicalPath + File.separator; var total = 0L
        ZipInputStream(i.buffered()).use { z ->
            while (true) {
                val e = z.nextEntry ?: break
                val f = File(to, e.name); require(f.canonicalPath.startsWith(root)) { "недопустимый путь в пакете" }
                if (e.isDirectory) { f.mkdirs(); continue }
                f.parentFile?.mkdirs()
                f.outputStream().use { o -> val b = ByteArray(65536); while (true) { val n = z.read(b); if (n < 0) break; total += n; require(total < 200_000_000) { "пакет слишком большой" }; o.write(b, 0, n) } }
            }
        }
    }
}
