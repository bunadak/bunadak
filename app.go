package main

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// App is the Go backend exposed to the frontend via Wails bindings. The pro
// frontend calls these through window.go.main.App.* and gracefully falls back
// to browser localStorage when they are not present (e.g. running in a plain
// browser during development).
type App struct {
	ctx context.Context
	dir string
	// savePath is the last path picked in SaveDialog (see AppendFile).
	savePath string
	// picked holds the files chosen in our own dialogs: only these can be read.
	picked sync.Map
	// closing: last save finished, the window may go. closeAsked: a close is in progress.
	closing    atomic.Bool
	closeAsked atomic.Bool
}

// NotebookMeta is the lightweight index entry shown in the library.
type NotebookMeta struct {
	ID      string `json:"id"`
	Title   string `json:"title"`
	Updated int64  `json:"updated"`
	Pages   int    `json:"pages"`
	Thumb   string `json:"thumb"`
}

// notebookHeader is the subset of a serialized notebook we need to build a meta.
type notebookHeader struct {
	ID      string `json:"id"`
	Title   string `json:"title"`
	Updated int64  `json:"updated"`
	Pages   []struct {
		ID string `json:"id"`
	} `json:"pages"`
	Thumb string `json:"thumb"`
}

func NewApp() *App { return &App{} }

// startup resolves and prepares the per-user storage directory.
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	base, err := os.UserConfigDir()
	if err != nil || base == "" {
		base, _ = os.UserHomeDir()
	}
	a.dir = filepath.Join(base, "NotisPro", "notebooks")
	_ = os.MkdirAll(a.dir, 0o755)
	go cleanTemp()
}

func (a *App) path(id string) string {
	// keep ids filesystem-safe
	id = strings.Map(func(r rune) rune {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '-' || r == '_' {
			return r
		}
		return '_'
	}, id)
	return filepath.Join(a.dir, id+".json")
}

// SaveNotebook persists a serialized notebook (JSON string) to disk.
func (a *App) SaveNotebook(id string, data string) error {
	if a.dir == "" {
		return nil
	}
	return os.WriteFile(a.path(id), []byte(data), 0o644)
}

// LoadNotebook returns the raw serialized notebook JSON for an id.
func (a *App) LoadNotebook(id string) (string, error) {
	b, err := os.ReadFile(a.path(id))
	if err != nil {
		return "", err
	}
	return string(b), nil
}

// DeleteNotebook removes a notebook file.
func (a *App) DeleteNotebook(id string) error {
	return os.Remove(a.path(id))
}

// ListNotebooks scans the storage directory and returns library metadata,
// newest first.
func (a *App) ListNotebooks() ([]NotebookMeta, error) {
	out := []NotebookMeta{}
	if a.dir == "" {
		return out, nil
	}
	entries, err := os.ReadDir(a.dir)
	if err != nil {
		return out, err
	}
	for _, e := range entries {
		if e.IsDir() || !strings.HasSuffix(e.Name(), ".json") {
			continue
		}
		b, err := os.ReadFile(filepath.Join(a.dir, e.Name()))
		if err != nil {
			continue
		}
		var h notebookHeader
		if json.Unmarshal(b, &h) != nil {
			continue
		}
		out = append(out, NotebookMeta{
			ID: h.ID, Title: h.Title, Updated: h.Updated,
			Pages: len(h.Pages), Thumb: h.Thumb,
		})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Updated > out[j].Updated })
	return out, nil
}

// ExportFile opens a native save dialog and writes decoded bytes to the chosen
// path. `data` is a data: URL or bare base64 string. Returns the saved path
// (empty if the user cancelled).
func (a *App) ExportFile(defaultName string, data string) (string, error) {
	if i := strings.Index(data, ","); i >= 0 && strings.HasPrefix(data, "data:") {
		data = data[i+1:]
	}
	raw, err := base64.StdEncoding.DecodeString(data)
	if err != nil {
		return "", err
	}
	dest, err := runtime.SaveFileDialog(a.ctx, runtime.SaveDialogOptions{
		DefaultFilename: defaultName,
		Title:           "Dışa Aktar",
	})
	if err != nil || dest == "" {
		return "", err
	}
	// Yarım kalan yazma var olan dosyayı bozmasın: önce yanına, sonra yerine.
	tmp := dest + ".yaziliyor"
	if err := os.WriteFile(tmp, raw, 0o644); err != nil {
		os.Remove(tmp)
		return "", err
	}
	if err := os.Rename(tmp, dest); err != nil {
		os.Remove(tmp)
		return "", err
	}
	return dest, nil
}

// SaveDialog asks where to save a (possibly very large) file. The returned path
// is the only one AppendFile accepts, so the page cannot write anywhere else.
func (a *App) SaveDialog(defaultName string) (string, error) {
	dest, err := runtime.SaveFileDialog(a.ctx, runtime.SaveDialogOptions{
		DefaultFilename: defaultName,
		Title:           "Dışa Aktar",
	})
	if err != nil || dest == "" {
		return "", err
	}
	a.savePath = dest
	return dest, nil
}

// AppendFile writes one base64 chunk to the file picked in SaveDialog. The data
// goes to a temporary file that replaces the target only after the last chunk:
// a failed save never destroys an existing file.
func (a *App) AppendFile(path string, chunk string, first bool, last bool) error {
	if path == "" || path != a.savePath {
		return errors.New("path was not chosen in the save dialog")
	}
	raw, err := base64.StdEncoding.DecodeString(chunk)
	if err != nil {
		return err
	}
	tmp := path + ".yaziliyor"
	mode := os.O_WRONLY | os.O_CREATE | os.O_APPEND
	if first {
		mode = os.O_WRONLY | os.O_CREATE | os.O_TRUNC
	}
	f, err := os.OpenFile(tmp, mode, 0o644)
	if err != nil {
		return err
	}
	_, err = f.Write(raw)
	if cerr := f.Close(); err == nil {
		err = cerr
	}
	if err != nil {
		os.Remove(tmp)
		return err
	}
	if last {
		a.savePath = ""
		if err := os.Rename(tmp, path); err != nil {
			os.Remove(tmp) // hedef başka bir programda açık: artık dosya bırakma
			return err
		}
	}
	return nil
}

// Quit closes the application (bound fallback for the frontend exit hook).
func (a *App) Quit() {
	if a.ctx != nil {
		runtime.Quit(a.ctx)
	}
}

// ToggleFullscreen flips the window between fullscreen and normal (fallback).
// SetFullscreen puts the window into or out of fullscreen deterministically.
// ToggleFullscreen alone was not enough: presentation mode has a *desired*
// state, not a flip. When the window already happened to be fullscreen,
// entering presentation toggled it back out and the whole layout shrank.
// exitFullscreen leaves fullscreen and guarantees a sane window afterwards.
//
// WindowUnfullscreen alone restored a broken geometry: the client area kept the
// fullscreen rectangle while the frame was pushed above the top of the screen,
// so the title bar (with minimise/maximise/close) was off-screen and strips of
// desktop showed at the left and right. There was no way to get a normal window
// back without dragging it blind.
//
// Maximising right after unfullscreen makes the result deterministic: the title
// bar is where it belongs and the window still covers the screen, which is
// exactly the state the window was in before fullscreen in practice. It also
// cannot reproduce the off-screen frame, because a maximised window's geometry
// is computed by Windows from the work area, not restored from a saved rect.
func (a *App) exitFullscreen() {
	if runtime.WindowIsFullscreen(a.ctx) {
		runtime.WindowUnfullscreen(a.ctx)
	}
	if !runtime.WindowIsMaximised(a.ctx) {
		runtime.WindowMaximise(a.ctx)
	}
}

func (a *App) SetFullscreen(on bool) {
	if a.ctx == nil {
		return
	}
	if on {
		if !runtime.WindowIsFullscreen(a.ctx) {
			runtime.WindowFullscreen(a.ctx)
		}
		return
	}
	a.exitFullscreen()
}

// IsFullscreen reports the window's real fullscreen state so the frontend can
// restore exactly what it found instead of guessing.
func (a *App) IsFullscreen() bool {
	if a.ctx == nil {
		return false
	}
	return runtime.WindowIsFullscreen(a.ctx)
}

func (a *App) ToggleFullscreen() {
	if a.ctx == nil {
		return
	}
	if runtime.WindowIsFullscreen(a.ctx) {
		a.exitFullscreen()
	} else {
		runtime.WindowFullscreen(a.ctx)
	}
}

// CaptureRegion grabs a physical-pixel region of the screen and returns it as
// a PNG data URL. The web layer's solve-mode uses this to carry the framed
// portion of an embedded page/video onto the board (cross-origin iframes are
// unreadable from JS, so the capture happens natively).
func (a *App) CaptureRegion(x, y, w, h int) (string, error) {
	return captureScreenRegion(x, y, w, h)
}

// docPattern lists every document type the converter can handle.
const docPattern = "*.pptx;*.ppt;*.pptm;*.pps;*.ppsx;*.odp;*.pdf;*.docx;*.doc;*.docm;*.odt;*.rtf;*.txt;*.xlsx;*.xls;*.xlsm;*.ods;*.csv"

const imgPattern = "*.png;*.jpg;*.jpeg;*.webp;*.gif;*.bmp;*.svg"

// notisPattern covers the app's own files: a single work and a library backup.
const notisPattern = "*.notis;*.notisyedek"

// pick opens the dialog and remembers the chosen file as readable.
func (a *App) pick(ctx context.Context, o runtime.OpenDialogOptions) (string, error) {
	path, err := runtime.OpenFileDialog(ctx, o)
	if err == nil && path != "" {
		a.picked.Store(path, true)
	}
	return path, err
}

// allowed reports whether the user picked this path in one of our dialogs.
func (a *App) allowed(path string) error {
	if _, ok := a.picked.Load(path); !ok {
		return errors.New("bu dosya uygulamanın penceresinden seçilmedi")
	}
	return nil
}

// PickSlideFile opens a native file dialog for presentation files and returns
// the chosen path (empty when cancelled). The "all files" entry is included so
// nothing is ever hidden from the user by an over-strict filter.
func (a *App) PickSlideFile() (string, error) {
	return a.pick(a.ctx, runtime.OpenDialogOptions{
		Title: "Slayt Sunusu Aç",
		Filters: []runtime.FileFilter{
			{DisplayName: "Sunum ve belgeler", Pattern: docPattern},
			{DisplayName: "PowerPoint", Pattern: "*.pptx;*.ppt;*.pptm;*.pps;*.ppsx;*.odp"},
			{DisplayName: "PDF", Pattern: "*.pdf"},
			{DisplayName: "Tüm dosyalar", Pattern: "*.*"},
		},
	})
}

// PickDocFile opens a native file dialog covering every importable type
// (documents, spreadsheets, presentations, PDFs and images).
func (a *App) PickDocFile() (string, error) {
	return a.pick(a.ctx, runtime.OpenDialogOptions{
		Title: "Dosya İçe Aktar",
		Filters: []runtime.FileFilter{
			{DisplayName: "Belgeler ve görseller", Pattern: docPattern + ";" + imgPattern + ";" + notisPattern},
			{DisplayName: "Notis çalışması ve yedeği", Pattern: notisPattern},
			{DisplayName: "PDF", Pattern: "*.pdf"},
			{DisplayName: "Word", Pattern: "*.docx;*.doc;*.docm;*.odt;*.rtf;*.txt"},
			{DisplayName: "Excel", Pattern: "*.xlsx;*.xls;*.xlsm;*.ods;*.csv"},
			{DisplayName: "PowerPoint", Pattern: "*.pptx;*.ppt;*.pptm;*.pps;*.ppsx;*.odp"},
			{DisplayName: "Görseller", Pattern: imgPattern},
			{DisplayName: "Tüm dosyalar", Pattern: "*.*"},
		},
	})
}

// SlidesToPDF converts any supported document to PDF (Office COM or
// LibreOffice) and returns it as a data URL, ready for the PDF import pipeline.
func (a *App) SlidesToPDF(path string) (string, error) {
	if err := a.allowed(path); err != nil {
		return "", err
	}
	return convertToPDF(path)
}

// ReadFileAsDataURL returns a picked file as a data URL — used for images,
// which the frontend places directly without conversion.
func (a *App) ReadFileAsDataURL(path string) (string, error) {
	if err := a.allowed(path); err != nil {
		return "", err
	}
	b, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	mime := "application/octet-stream"
	switch strings.ToLower(filepath.Ext(path)) {
	case ".png":
		mime = "image/png"
	case ".jpg", ".jpeg":
		mime = "image/jpeg"
	case ".webp":
		mime = "image/webp"
	case ".gif":
		mime = "image/gif"
	case ".bmp":
		mime = "image/bmp"
	case ".pdf":
		mime = "application/pdf"
	}
	return "data:" + mime + ";base64," + base64.StdEncoding.EncodeToString(b), nil
}

// AppInfo exposes version metadata to the About screen.
func (a *App) AppInfo() map[string]string {
	return map[string]string{
		"name":    "Notis Pro",
		"version": "5.3.0",
		"channel": "pro",
	}
}

// --- PENCERE YAŞAM DÖNGÜSÜ ---------------------------------------------

// Kapanış konuşması: Go "notis:flush" der, ön yüz kaydeder ve FlushComplete ile
// yanıtlar. Soru sorması gerekirse önce FlushHold ile süreyi durdurur.
var (
	flushDone = make(chan bool, 1)
	flushHold = make(chan struct{}, 1)
)

const flushTimeout = 8 * time.Second

// FlushComplete, ön yüz son kaydı tamamlayınca çağrılır. ok=false: kullanıcı
// kapatmaktan vazgeçti, pencere açık kalır.
func (a *App) FlushComplete(ok bool) {
	select {
	case flushDone <- ok:
	default:
	}
}

// FlushHold, ön yüz kullanıcıya bir şey sorarken süre dolmasın diye çağrılır.
func (a *App) FlushHold() {
	select {
	case flushHold <- struct{}{}:
	default:
	}
}

// beforeClose, pencere kapanmadan önce ön yüze son kayıt için haber verir.
// Wails bunu pencerenin ana iş parçacığında çağırır; ön yüzün yanıtı da aynı iş
// parçacığından geçer. Burada BEKLEMEK bu yüzden yanıtı da bekletir ve pencere
// 8 saniye donardı. İlk çağrıda kapanış ertelenir, bekleme ayrı yürür.
func (a *App) beforeClose(ctx context.Context) bool {
	if a.closing.Load() {
		return false // kayıt bitti, kapanabilir
	}
	if !a.closeAsked.CompareAndSwap(false, true) {
		return true // zaten kaydediliyor
	}
	go func() {
		defer a.closeAsked.Store(false)
		for drained := false; !drained; {
			select {
			case <-flushDone:
			case <-flushHold:
			default:
				drained = true
			}
		}
		runtime.EventsEmit(ctx, "notis:flush")
		if a.waitFlush(flushTimeout) {
			a.closing.Store(true)
			runtime.Quit(ctx)
		}
	}()
	return true
}

// waitFlush, ön yüzün yanıtını bekler; yanıt hiç gelmezse kapanmaya izin verir,
// uygulama asla kilitlenmez.
func (a *App) waitFlush(limit time.Duration) bool {
	timer := time.NewTimer(limit)
	defer timer.Stop()
	expired := timer.C
	for {
		select {
		case ok := <-flushDone:
			return ok
		case <-flushHold:
			expired = nil
		case <-expired:
			return true
		}
	}
}

// onSecondInstance, uygulama zaten açıkken ikinci kez başlatılırsa var olan
// pencereyi öne getirir (ve gerekirse simge durumundan çıkarır).
func (a *App) onSecondInstance(data options.SecondInstanceData) {
	if a.ctx == nil {
		return
	}
	// Koşulsuz çağrılırsa büyütülmüş pencereyi eski boyuna indiriyor.
	if runtime.WindowIsMinimised(a.ctx) {
		runtime.WindowUnminimise(a.ctx)
	}
	runtime.Show(a.ctx)
	runtime.EventsEmit(a.ctx, "notis:second-instance", data.Args)
}

// --- YAZDIRMA & DOSYA KÖPRÜSÜ ------------------------------------------

// PrintDocument, ön yüzün ürettiği PDF'i geçici dosyaya yazıp Windows'un
// yazdırma zincirine devreder. Dönen değer yazdırılan geçici dosyanın yoludur.
func (a *App) PrintDocument(name string, dataURL string) (string, error) {
	return printData(name, dataURL)
}

// RevealFile, verilen dosyanın bulunduğu klasörü Gezgin'de açar
// ("Dışa aktarıldı → Klasörü aç" düğmesi için).
func (a *App) RevealFile(path string) error {
	return revealPath(path)
}

// StoragePath, kayıtların gerçekte nerede durduğunu döndürür — Ayarlar
// ekranındaki bilgi metni artık uydurma bir yol yerine bunu gösterir.
func (a *App) StoragePath() string {
	return webviewDataDir()
}
