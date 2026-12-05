package com.example

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color as ComposeColor
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import com.example.ui.theme.MyApplicationTheme
import java.util.Locale

class MainActivity : ComponentActivity(), TextToSpeech.OnInitListener {

  private var tts: TextToSpeech? = null
  private var ttsReady: Boolean = false
  private var activeWebView: WebView? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()

    try {
      tts = TextToSpeech(this, this)
    } catch (_: Throwable) {
      ttsReady = false
    }

    setContent {
      MyApplicationTheme {
        Box(
          modifier = Modifier
            .fillMaxSize()
            .background(ComposeColor(0xFF0B0718))
            .windowInsetsPadding(WindowInsets.safeDrawing)
        ) {
          SlimeWebGameView(
            modifier = Modifier
              .fillMaxSize()
              .testTag("slime_webview")
          )
        }
      }
    }
  }

  override fun onInit(status: Int) {
    if (status == TextToSpeech.SUCCESS) {
      try {
        val result = tts?.setLanguage(Locale("tr", "TR"))
        ttsReady = result != TextToSpeech.LANG_MISSING_DATA && result != TextToSpeech.LANG_NOT_SUPPORTED
        tts?.setPitch(1.14f)
        tts?.setSpeechRate(1.05f)
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
          override fun onStart(utteranceId: String?) {
            notifyJsTtsEvent("start", utteranceId ?: "")
          }

          override fun onDone(utteranceId: String?) {
            notifyJsTtsEvent("done", utteranceId ?: "")
          }

          @Deprecated("Deprecated in Java")
          override fun onError(utteranceId: String?) {
            notifyJsTtsEvent("error", utteranceId ?: "")
          }

          override fun onError(utteranceId: String?, errorCode: Int) {
            notifyJsTtsEvent("error", utteranceId ?: "")
          }
        })
      } catch (_: Throwable) {
        ttsReady = false
      }
    }
  }

  private fun notifyJsTtsEvent(event: String, utteranceId: String) {
    val webView = activeWebView ?: return
    val safeId = utteranceId.replace("'", "")
    webView.post {
      webView.evaluateJavascript(
        "window.__onAndroidTtsEvent && window.__onAndroidTtsEvent('$event', '$safeId');",
        null
      )
    }
  }

  override fun onDestroy() {
    try {
      tts?.stop()
      tts?.shutdown()
    } catch (_: Throwable) {
    }
    super.onDestroy()
  }

  private inner class AndroidTtsBridge {
    @JavascriptInterface
    fun isAvailable(): Boolean = ttsReady

    @JavascriptInterface
    fun speak(text: String, utteranceId: String, pitch: Float, rate: Float): Boolean {
      if (!ttsReady || text.isBlank()) return false
      runOnUiThread {
        try {
          tts?.setPitch(pitch.coerceIn(0.6f, 1.8f))
          tts?.setSpeechRate(rate.coerceIn(0.6f, 1.8f))
          tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId)
        } catch (_: Throwable) {
        }
      }
      return true
    }

    @JavascriptInterface
    fun stop() {
      runOnUiThread {
        try {
          tts?.stop()
        } catch (_: Throwable) {
        }
      }
    }
  }

  @SuppressLint("SetJavaScriptEnabled")
  @Composable
  private fun SlimeWebGameView(modifier: Modifier = Modifier) {
    var webViewError by remember { mutableStateOf<String?>(null) }

    DisposableEffect(Unit) {
      onDispose {
        try {
          activeWebView?.destroy()
        } catch (_: Throwable) {
        }
        activeWebView = null
      }
    }

    if (webViewError != null) {
      Column(
        modifier = modifier.padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
      ) {
        Text(
          text = "WebView yüklenemedi: $webViewError",
          color = ComposeColor.White,
          fontSize = 15.sp
        )
      }
      return
    }

    AndroidView(
      modifier = modifier,
      factory = { context ->
        try {
          WebView(context).apply {
            layoutParams = ViewGroup.LayoutParams(
              ViewGroup.LayoutParams.MATCH_PARENT,
              ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#110B24"))
            settings.apply {
              javaScriptEnabled = true
              domStorageEnabled = true
              allowFileAccess = true
              allowContentAccess = true
              mediaPlaybackRequiresUserGesture = false
              mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
              useWideViewPort = true
              loadWithOverviewMode = true
            }
            webViewClient = WebViewClient()
            webChromeClient = WebChromeClient()
            addJavascriptInterface(AndroidTtsBridge(), "AndroidTTS")
            loadUrl("file:///android_asset/index.html")
            activeWebView = this
          }
        } catch (t: Throwable) {
          webViewError = t.message ?: "Bilinmeyen WebView hatası"
          android.view.View(context)
        }
      }
    )
  }
}
