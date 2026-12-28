package main

import (
	"embed"
	"os"
	"path/filepath"
	"strings"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
)

// The entire pro frontend (index.html + ink.js + app.js + app.css) is embedded
// directly into the binary, exactly like the original Notis packaged its webview
// assets. No Node build step is required — the frontend is dependency-free.
//
//go:embed all:frontend/dist
var assets embed.FS

//go:embed build/windows/icon.ico
var icon []byte

// webviewDataDir, kütüphanenin durduğu WebView2 klasörünü verir.
//
// Boş bırakılınca go-webview2 klasörü EXE'NİN ADINDAN türetir
// (%APPDATA%\<exe adı>): dosya "Notis Pro (1).exe" olarak indirilirse uygulama
// boş kütüphaneyle açılır. Yol artık bir kez seçilir ve hatırlanır. Var olan
// klasör aynen kullanılır, hiçbir veri taşınmaz.
func webviewDataDir() string {
	base := os.Getenv("AppData")
	if base == "" {
		return ""
	}
	exe := ""
	if p, err := os.Executable(); err == nil {
		exe = filepath.Base(p)
	}
	return pickDataDir(base, exe)
}

func pickDataDir(base, exe string) string {
	const fixed = "Notis Pro.exe"
	isDir := func(name string) bool {
		if name == "" || name != filepath.Base(name) {
			return false
		}
		st, err := os.Stat(filepath.Join(base, name))
		return err == nil && st.IsDir()
	}
	note := filepath.Join(base, "NotisPro", "veri-klasoru.txt")
	if b, err := os.ReadFile(note); err == nil {
		if name := strings.TrimSpace(string(b)); isDir(name) {
			return filepath.Join(base, name)
		}
	}
	name := fixed
	if isDir(exe) { // bu exe daha önce çalışmış: kütüphanesi orada
		name = exe
	}
	if err := os.MkdirAll(filepath.Dir(note), 0o755); err == nil {
		_ = os.WriteFile(note, []byte(name), 0o644)
	}
	return filepath.Join(base, name)
}

func main() {
	app := NewApp()

	err := wails.Run(&options.App{
		Title:    "Notis Pro",
		Width:    1440,
		Height:   900,
		MinWidth: 1024,
		// 1366x768 ekran + Windows %125 ölçek = 1092x614 CSS piksel.
		// Eski 640 alt sınırı bu çok yaygın laptop yapılandırmasında pencerenin
		// ekrana sığmamasına, alt kısmın görev çubuğunun altında kalmasına yol
		// açıyordu.
		MinHeight:        520,
		WindowStartState: options.Maximised,
		AssetServer:      &assetserver.Options{Assets: assets},
		BackgroundColour: &options.RGBA{R: 15, G: 18, B: 22, A: 1},
		OnStartup:        app.startup,
		// KAPANIŞTA KAYIT GARANTİSİ
		// Kayıt yalnız JS'teki beforeunload/pagehide'a bağlıydı; WebView2 native
		// pencere kapanışında bunların çalışacağı garanti değil ve saveNow()
		// asenkron olduğu için tamamlanmadan süreç ölebiliyordu. Son birkaç
		// dakikalık çalışma sessizce gidiyordu. Artık ön yüze "flush" olayı
		// gönderilip tamamlandı yanıtı beklenir (en çok 8 sn).
		OnBeforeClose: app.beforeClose,
		// TEK ÖRNEK KİLİDİ
		// Kilit yoktu: kullanıcı ikonu iki kez tıklarsa iki pencere açılıyor ve
		// ikisi de aynı IndexedDB'ye 1.2 saniyede bir yazıyordu. Son kapatılan,
		// diğerinin çalışmasını eziyordu — sessiz veri kaybının en sinsi türü.
		SingleInstanceLock: &options.SingleInstanceLock{
			UniqueId:               "notis-pro-single-instance",
			OnSecondInstanceLaunch: app.onSecondInstance,
		},
		Bind: []interface{}{app},
		Windows: &windows.Options{
			WebviewIsTransparent:              false,
			WindowIsTranslucent:               false,
			DisableWindowIcon:                 false,
			WebviewUserDataPath:               webviewDataDir(),
			WebviewBrowserPath:                "",
			DisableFramelessWindowDecorations: false,
			Messages: &windows.Messages{
				InstallationRequired: "Notis Pro için Microsoft WebView2 gerekiyor. İndirip kurmak için Tamam'a bas. Kurulum arka planda sürer, lütfen bekle.",
				UpdateRequired:       "Microsoft WebView2 güncellenmeli. İndirip kurmak için Tamam'a bas. Kurulum arka planda sürer, lütfen bekle.",
				MissingRequirements:  "Eksik bileşen",
				Webview2NotInstalled: "WebView2 kurulu değil",
				Error:                "Hata",
				FailedToInstall:      "Kurulum tamamlanamadı. Lütfen yeniden dene.",
				DownloadPage:         "Notis Pro için Microsoft WebView2 gerekiyor. İndirme sayfasını açmak için Tamam'a bas. En düşük sürüm: ",
				PressOKToInstall:     "Kurmak için Tamam'a bas.",
				ContactAdmin:         "Notis Pro için Microsoft WebView2 gerekiyor. Lütfen sistem yöneticine başvur.",
				InvalidFixedWebview2: "Belirtilen WebView2 geçerli değil. Sürümünü ve yolunu denetle.",
				WebView2ProcessCrash: "Görüntü bileşeni (WebView2) beklenmedik biçimde kapandı. Notis Pro'yu yeniden başlat.",
			},
		},
	})
	if err != nil {
		fatalBox("Notis Pro başlatılamadı.\n\n" + err.Error())
	}
}
