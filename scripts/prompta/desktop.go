// Prompta, edición portátil. La ventana usa el perfil local del navegador instalado.
package main

import (
	_ "embed"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"
)

//go:embed index.html
var page []byte

func launch() bool {
	dir := os.Getenv("LOCALAPPDATA")
	if dir == "" {
		return false
	}
	dir = filepath.Join(dir, "Xapiensys", "Prompta")
	if os.MkdirAll(dir, 0700) != nil {
		return false
	}
	file := filepath.Join(dir, "index.html")
	if os.WriteFile(file, page, 0600) != nil {
		return false
	}
	addr := url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(file)}
	for _, app := range []string{"Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"} {
		for _, key := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
			base := os.Getenv(key)
			if !filepath.IsAbs(base) {
				continue
			}
			if exec.Command(filepath.Join(base, app), "--app="+addr.String()).Start() == nil {
				return true
			}
		}
	}
	return false
}
func main() {
	if launch() {
		return
	}
	message, _ := syscall.UTF16PtrFromString("Comprueba que tienes Edge o Chrome instalado y espacio en tu perfil de Windows.")
	title, _ := syscall.UTF16PtrFromString("Prompta")
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(message)), uintptr(unsafe.Pointer(title)), 16)
}
