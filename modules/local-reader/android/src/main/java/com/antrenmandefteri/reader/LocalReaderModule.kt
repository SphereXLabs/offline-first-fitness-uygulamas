package com.antrenmandefteri.reader

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import androidx.exifinterface.media.ExifInterface
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.io.MemoryUsageSetting
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.pdmodel.encryption.InvalidPasswordException
import com.tom_roush.pdfbox.text.PDFTextStripper
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.nio.FloatBuffer
import kotlin.math.max

private const val MAX_SIDE = 2400
private const val MAX_PAGES = 12
/** Bellek taşırarak uygulamayı kapattırabilecek dosyalar baştan reddedilir. */
private const val MAX_FILE = 60L * 1024 * 1024
private const val MAX_PIXELS = 250_000_000L
private const val VISION = 224

class ReadError(code: String, message: String) : CodedException(code, message, null)

/**
 * Belge ve yemek fotoğrafı okuma. Tamamı cihazda çalışır: ağ çağrısı yoktur,
 * dosyalar yalnızca okunur ve hiçbir yere kopyalanmaz.
 */
class LocalReaderModule : Module() {
  private val context: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val recognizer by lazy { TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS) }
  private var session: OrtSession? = null

  override fun definition() = ModuleDefinition {
    Name("LocalReader")

    /** Fotoğraftaki satırlar ve konumları (0–1 arası oran). */
    AsyncFunction("recognizeText") { uri: String -> listOf(ocr(loadBitmap(uri))) }

    /** Metin katmanı varsa onu, yoksa (taranmış PDF) sayfa görüntüsünden okunan satırları döner. */
    AsyncFunction("readPdf") { uri: String -> readPdf(pathOf(uri)) }

    /** Yemek fotoğrafının ve köşe kırpımlarının özellik vektörleri. Etiketle eşleme JS tarafında yapılır. */
    AsyncFunction("embedFood") { uri: String -> embed(loadBitmap(uri)) }

    OnDestroy {
      session?.close()
      session = null
    }
  }

  /** Yalnızca seçicinin uygulamanın geçici klasörüne kopyaladığı dosyalar okunur; veritabanı gibi başka dosyalar okutulamaz. */
  private fun pathOf(uri: String): File {
    val file = File(Uri.parse(uri).path ?: throw ReadError("ERR_FILE", "Dosya açılamadı")).canonicalFile
    if (!file.path.startsWith(context.cacheDir.canonicalPath + File.separator) || file.length() > MAX_FILE) throw ReadError("ERR_FILE", "Dosya açılamadı")
    return file
  }

  private fun loadBitmap(uri: String): Bitmap {
    val path = pathOf(uri).path
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(path, bounds)
    if (bounds.outWidth <= 0 || bounds.outWidth.toLong() * bounds.outHeight > MAX_PIXELS) throw ReadError("ERR_IMAGE", "Görüntü açılamadı")
    var sample = 1
    while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= MAX_SIDE) sample *= 2
    val raw = BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample })
      ?: throw ReadError("ERR_IMAGE", "Görüntü açılamadı")
    val m = Matrix()
    when (ExifInterface(path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
      ExifInterface.ORIENTATION_ROTATE_90 -> m.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> m.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> m.postRotate(270f)
    }
    val scale = MAX_SIDE.toFloat() / max(raw.width, raw.height)
    if (scale < 1f) m.postScale(scale, scale)
    return if (m.isIdentity) raw else Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, m, true)
  }

  private fun recognize(bitmap: Bitmap) =
    Tasks.await(recognizer.process(InputImage.fromBitmap(bitmap, 0))).textBlocks.flatMap { it.lines }

  private fun ocr(original: Bitmap): Map<String, Any> {
    var bitmap = original
    var found = recognize(bitmap)
    // Yan veya ters çekilmiş sayfa: yazının yönüne göre çevirip yeniden oku
    val angles = found.filter { it.text.length > 3 }.map { it.angle }.sorted()
    val quarter = if (angles.isEmpty()) 0 else Math.round(angles[angles.size / 2] / 90f)
    if (quarter != 0) {
      bitmap = Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, Matrix().apply { postRotate(-90f * quarter) }, true)
      found = recognize(bitmap)
    }
    val w = bitmap.width.toDouble()
    val h = bitmap.height.toDouble()
    val lines = found.flatMap { line ->
      // Geniş boşluk = tablo sütunu; ML Kit bazen iki sütunu tek satır sayar
      val cells = mutableListOf<MutableList<Text.Element>>()
      for (e in line.elements) {
        val box = e.boundingBox ?: continue
        val last = cells.lastOrNull()?.last()?.boundingBox
        if (last == null || box.left - last.right > 1.3 * minOf(box.height(), last.height())) cells.add(mutableListOf(e)) else cells.last().add(e)
      }
      val slope = Math.tan(Math.toRadians(line.angle.toDouble())) * w / h
      cells.map { c ->
        val b = c.mapNotNull { it.boundingBox }.reduce { a, x -> android.graphics.Rect(a).apply { union(x) } }
        mapOf("text" to c.joinToString(" ") { it.text }, "x" to b.left / w, "y" to b.top / h, "w" to b.width() / w, "h" to b.height() / h, "slope" to slope)
      }
    }
    return mapOf("lines" to lines)
  }

  private fun readPdf(file: File): List<Map<String, Any>> {
    PDFBoxResourceLoader.init(context)
    val texts = try {
      PDDocument.load(file, MemoryUsageSetting.setupMixed(32L * 1024 * 1024).setTempDir(context.cacheDir)).use { doc ->
        (1..minOf(doc.numberOfPages, MAX_PAGES)).map { n ->
          PDFTextStripper().apply { sortByPosition = true; startPage = n; endPage = n }.getText(doc)
        }
      }
    } catch (e: InvalidPasswordException) {
      throw ReadError("ERR_PASSWORD", "PDF parolalı")
    } catch (e: Exception) {
      emptyList() // bozuk metin katmanı: görüntüden okumayı dene
    } catch (e: StackOverflowError) {
      emptyList() // iç içe geçmiş zararlı nesneler
    } catch (e: OutOfMemoryError) {
      throw ReadError("ERR_FILE", "PDF çok büyük")
    }
    if (texts.sumOf { t -> t.count { it.isLetterOrDigit() } } > 40) return texts.map { mapOf("text" to it) }
    val fd = try {
      ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
    } catch (e: Exception) {
      throw ReadError("ERR_FILE", "Dosya açılamadı")
    }
    try {
      PdfRenderer(fd).use { pdf ->
        return (0 until minOf(pdf.pageCount, MAX_PAGES)).map { i ->
          pdf.openPage(i).use { page ->
            val scale = 2000f / max(page.width, page.height)
            val bitmap = Bitmap.createBitmap(max(1, (page.width * scale).toInt()), max(1, (page.height * scale).toInt()), Bitmap.Config.ARGB_8888)
            bitmap.eraseColor(Color.WHITE)
            if (bitmap.width < 32 || bitmap.height < 32) return@use mapOf("lines" to emptyList<Any>()) // yazı tanıma en az 32 piksel ister
            page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
            ocr(bitmap).also { bitmap.recycle() }
          }
        }
      }
    } catch (e: SecurityException) {
      throw ReadError("ERR_PASSWORD", "PDF parolalı")
    } catch (e: java.io.IOException) {
      throw ReadError("ERR_FILE", "PDF açılamadı")
    }
  }

  @Synchronized
  private fun visionSession(): OrtSession = session ?: run {
    // Model bir kez önbelleğe çıkarılır: ORT dosyadan açınca belleğe ikinci kopya alınmaz.
    val file = File(context.noBackupFilesDir, "food-vision-1.onnx")
    if (!file.exists()) {
      val tmp = File(file.path + ".tmp")
      context.assets.open("food-vision.onnx").use { input -> tmp.outputStream().use { input.copyTo(it) } }
      tmp.renameTo(file)
    }
    val env = OrtEnvironment.getEnvironment()
    env.setTelemetry(false)
    env.createSession(file.path, OrtSession.SessionOptions().apply { setIntraOpNumThreads(4) })
  }.also { session = it }

  private fun embed(bitmap: Bitmap): List<List<Float>> {
    val w = bitmap.width
    val h = bitmap.height
    val cw = (w * 0.6).toInt()
    val ch = (h * 0.6).toInt()
    val crops = listOf(0 to 0, w - cw to 0, 0 to h - ch, w - cw to h - ch).map { (x, y) -> Bitmap.createBitmap(bitmap, x, y, cw, ch) }
    return (listOf(bitmap) + crops).map { vector(it) }
  }

  private fun vector(source: Bitmap): List<Float> {
    val small = shrink(source)
    val px = IntArray(VISION * VISION)
    small.getPixels(px, 0, VISION, 0, 0, VISION, VISION)
    val n = px.size
    val input = FloatBuffer.allocate(3 * n)
    for (i in 0 until n) {
      input.put(i, Color.red(px[i]) / 127.5f - 1f)
      input.put(n + i, Color.green(px[i]) / 127.5f - 1f)
      input.put(2 * n + i, Color.blue(px[i]) / 127.5f - 1f)
    }
    val env = OrtEnvironment.getEnvironment()
    OnnxTensor.createTensor(env, input, longArrayOf(1, 3, VISION.toLong(), VISION.toLong())).use { tensor ->
      visionSession().run(mapOf("pixel_values" to tensor), setOf("pooler_output")).use { result ->
        @Suppress("UNCHECKED_CAST")
        return (result[0].value as Array<FloatArray>)[0].toList()
      }
    }
  }

  /** Yarıya indirerek küçültür; tek adımda küçültme ince ayrıntıyı kırpıp doğruluğu düşürür. */
  private fun shrink(source: Bitmap): Bitmap {
    var b = source
    while (b.width >= VISION * 2 && b.height >= VISION * 2) b = Bitmap.createScaledBitmap(b, b.width / 2, b.height / 2, true)
    return Bitmap.createScaledBitmap(b, VISION, VISION, true)
  }
}
