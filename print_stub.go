//go:build !windows

package main

import "errors"

func printData(name, data string) (string, error) {
	return "", errors.New("yazdırma yalnız Windows sürümünde kullanılabilir")
}

func cleanTemp() {}

func fatalBox(msg string) { println(msg) }

func revealPath(path string) error {
	return errors.New("klasör açma yalnız Windows sürümünde kullanılabilir")
}
