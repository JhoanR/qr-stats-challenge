package main

import (
	"errors"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/gofiber/fiber/v3/middleware/recover"

	"qrgateway/internal/auth"
	"qrgateway/internal/config"
	"qrgateway/internal/handlers"
	"qrgateway/internal/statsclient"
)

// newApp builds the Fiber app with all routes and middleware wired up.
// main() and the integration tests share this so they exercise the same setup.
func newApp(cfg config.Config) *fiber.App {
	app := fiber.New(fiber.Config{
		ErrorHandler: func(c fiber.Ctx, err error) error {
			code := fiber.StatusInternalServerError
			var fe *fiber.Error
			if errors.As(err, &fe) {
				code = fe.Code
			}
			return c.Status(code).JSON(fiber.Map{"error": err.Error()})
		},
	})

	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New()) // the browser frontend calls this gateway directly

	authMgr := auth.NewManager(cfg.JWTSecret, time.Duration(cfg.JWTTTLSeconds)*time.Second)
	statsCli := statsclient.New(cfg.NodeStatsURL)

	app.Get("/health", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok", "service": "go-qr-api"})
	})

	app.Get("/ready", handlers.Ready(statsCli))
	app.Post("/warmup", handlers.Warmup(statsCli))

	api := app.Group("/api/v1")
	api.Post("/auth/login", handlers.Login(authMgr, cfg.AuthUser, cfg.AuthPass))
	api.Post("/qr", authMgr.Middleware(), handlers.QR(statsCli))

	return app
}
