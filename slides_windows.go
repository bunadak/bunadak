//go:build windows

package main

// Belge → PDF dönüştürücü (Slayt Sunusu + Genel İçe Aktarma).
//
// Tarayıcı motoru Office belgelerini doğrudan işleyemez; bu yüzden dönüşüm
// Windows tarafında yapılır ve sonuç, uygulamanın kanıtlanmış yüksek
// çözünürlüklü PDF hattına verilir (belge birebir, kayıpsız görünür).
//
// Sırayla denenir:
//  1. Office COM (PowerPoint / Word / Excel kuruluysa — en yüksek sadakat)
//  2. LibreOffice / soffice (kuruluysa — Office olmayan makineler için)

import (
	"context"
	"encoding/base64"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
)

// Dönüştürücü en çok bu kadar bekletir: görünmeyen bir pencerede soru soran
// Office, kullanıcıyı sonsuza dek "hazırlanıyor" yazısıyla bırakmasın.
const convTimeout = 150 * time.Second

// hidden çalıştırır — dönüşüm sırasında konsol penceresi parlamasın.
func runHidden(env []string, name string, args ...string) error {
	ctx, cancel := context.WithTimeout(context.Background(), convTimeout)
	defer cancel()
	cmd := exec.CommandContext(ctx, name, args...)
	cmd.Env = append(os.Environ(), env...)
	cmd.WaitDelay = 5 * time.Second
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	return cmd.Run()
}

func soffice() string {
	if p, err := exec.LookPath("soffice.exe"); err == nil {
		return p
	}
	for _, base := range []string{os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)")} {
		if base == "" {
			continue
		}
		p := filepath.Join(base, "LibreOffice", "program", "soffice.exe")
		if _, err := os.Stat(p); err == nil {
			return p
		}
	}
	return ""
}

func pdfDataURL(b []byte) string {
	return "data:application/pdf;base64," + base64.StdEncoding.EncodeToString(b)
}

// powershell betiğini gizli çalıştırır. Dosya yolları betiğe YAZILMAZ, ortam
// değişkeniyle geçer: adında $, ters tırnak ya da çift tırnak olan dosyalar da açılır ve
// dosya adı hiçbir koşulda komut olarak yorumlanamaz.
func runPS(script, in, out string) {
	_ = runHidden([]string{"NOTIS_IN=" + in, "NOTIS_OUT=" + out}, "powershell", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script)
}

// officeScript belge türüne uygun COM betiğini üretir ("" = uygun COM yok).
func officeScript(ext string) string {
	switch ext {
	case ".pptx", ".ppt", ".pptm", ".odp", ".pps", ".ppsx":
		// PowerPoint tek örnek çalışır: kullanıcının açık sunusu varsa New-Object
		// O pencereye bağlanır. Quit yalnız başka sunu açık değilken çağrılır.
		return `$ErrorActionPreference='Stop'
$app = New-Object -ComObject PowerPoint.Application
$once = $app.Presentations.Count
try {
  $app.DisplayAlerts = 1
  $pres = $app.Presentations.Open($env:NOTIS_IN, -1, 0, 0)
  try { $pres.SaveAs($env:NOTIS_OUT, 32) } finally { $pres.Close() }
} finally { if ($once -eq 0 -and $app.Presentations.Count -eq 0) { $app.Quit() } }`
	case ".docx", ".doc", ".docm", ".odt", ".rtf", ".txt":
		return `$ErrorActionPreference='Stop'
$app = New-Object -ComObject Word.Application
$app.Visible = $false
$app.DisplayAlerts = 0
$app.AutomationSecurity = 3
try {
  $doc = $app.Documents.Open($env:NOTIS_IN, $false, $true)
  $doc.SaveAs([ref]$env:NOTIS_OUT, [ref]17)
  $doc.Close([ref]$false)
} finally { $app.Quit() }`
	case ".xlsx", ".xls", ".xlsm", ".ods", ".csv":
		return `$ErrorActionPreference='Stop'
$app = New-Object -ComObject Excel.Application
$app.Visible = $false
$app.DisplayAlerts = $false
$app.AutomationSecurity = 3
try {
  $wb = $app.Workbooks.Open($env:NOTIS_IN, 0, $true)
  $wb.ExportAsFixedFormat(0, $env:NOTIS_OUT)
  $wb.Close($false)
} finally { $app.Quit() }`
	}
	return ""
}

// convertToPDF, desteklenen her belgeyi PDF'e çevirip data URL döndürür.
// PDF girdileri olduğu gibi geçer.
func convertToPDF(path string) (string, error) {
	if path == "" {
		return "", errors.New("dosya yolu boş")
	}
	if _, err := os.Stat(path); err != nil {
		return "", errors.New("dosya bulunamadı")
	}
	ext := strings.ToLower(filepath.Ext(path))
	if ext == ".pdf" {
		b, err := os.ReadFile(path)
		if err != nil {
			return "", err
		}
		return pdfDataURL(b), nil
	}

	tmp, err := os.MkdirTemp("", "notis-conv-")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(tmp)
	out := filepath.Join(tmp, "belge.pdf")

	// 1) Office COM — en yüksek sadakat
	if s := officeScript(ext); s != "" {
		runPS(s, path, out)
		if b, err := os.ReadFile(out); err == nil && len(b) > 1024 {
			return pdfDataURL(b), nil
		}
	}

	// 2) LibreOffice — her türü çevirir
	if so := soffice(); so != "" {
		_ = runHidden(nil, so, "-env:UserInstallation=file:///"+filepath.ToSlash(filepath.Join(tmp, "lo")), "--headless", "--norestore", "--convert-to", "pdf", "--outdir", tmp, path)
		guess := filepath.Join(tmp, strings.TrimSuffix(filepath.Base(path), filepath.Ext(path))+".pdf")
		if b, err := os.ReadFile(guess); err == nil && len(b) > 1024 {
			return pdfDataURL(b), nil
		}
	}

	return "", errors.New("Bu dosya PDF'e çevrilemedi (" + ext + "). PowerPoint/Word/Excel ya da LibreOffice kurulu olmalı — " +
		"alternatif olarak belgeyi PDF kaydedip yükleyebilirsin.")
}

// convertSlidesToPDF geriye dönük ad — slayt akışı bunu çağırır.
func convertSlidesToPDF(path string) (string, error) { return convertToPDF(path) }
