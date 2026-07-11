package main

import (
	"log"

	"qrgateway/internal/config"
)

func main() {
	cfg := config.Load()
	app := newApp(cfg)

	log.Printf("go-qr-api listening on :%s (node stats: %s)", cfg.Port, cfg.NodeStatsURL)
	if err := app.Listen(":" + cfg.Port); err != nil {
		log.Fatal(err)
	}
}