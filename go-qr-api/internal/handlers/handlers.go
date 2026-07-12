// Package handlers wires the HTTP layer (Fiber) to the qr and statsclient packages.
package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"time"

	"github.com/gofiber/fiber/v3"

	"qrgateway/internal/auth"
	"qrgateway/internal/qr"
	"qrgateway/internal/statsclient"
)

// Login validates demo credentials and returns a signed JWT.
func Login(mgr *auth.Manager, user, pass string) fiber.Handler {
	return func(c fiber.Ctx) error {
		var body struct {
			Username string `json:"username"`
			Password string `json:"password"`
		}
		if err := json.Unmarshal(c.Body(), &body); err != nil {
			return fiber.NewError(fiber.StatusBadRequest, "invalid JSON body")
		}
		if body.Username != user || body.Password != pass {
			return fiber.NewError(fiber.StatusUnauthorized, "invalid credentials")
		}
		token, expiresAt, err := mgr.Issue(body.Username)
		if err != nil {
			return fiber.NewError(fiber.StatusInternalServerError, "could not issue token")
		}
		return c.JSON(fiber.Map{
			"token":      token,
			"token_type": "Bearer",
			"expires_in": int(time.Until(expiresAt).Seconds()),
		})
	}
}

// QR is the main endpoint: validates + factorizes the matrix, calls the Node
// stats service, and returns the combined result.
func QR(client *statsclient.Client) fiber.Handler {
	return func(c fiber.Ctx) error {
		var body struct {
			Matrix [][]float64 `json:"matrix"`
			Mode   string      `json:"mode"`
		}
		if err := json.Unmarshal(c.Body(), &body); err != nil {
			return fiber.NewError(fiber.StatusBadRequest,
				"invalid JSON body: 'matrix' must be an array of arrays of numbers")
		}

		result, err := qr.Factorize(body.Matrix, body.Mode)
		if err != nil {
			switch {
			case errors.Is(err, qr.ErrWide):
				return fiber.NewError(fiber.StatusUnprocessableEntity, err.Error())
			case errors.Is(err, qr.ErrEmpty), errors.Is(err, qr.ErrNotRectangular):
				return fiber.NewError(fiber.StatusBadRequest, err.Error())
			default:
				return fiber.NewError(fiber.StatusBadRequest, err.Error())
			}
		}

		// Forward the caller's token to the Node service.
		bearer, _ := c.Locals("token").(string)

		ctx, cancel := context.WithTimeout(context.Background(), 65*time.Second)
		defer cancel()

		stats, err := client.Stats(ctx, bearer, result.Q, result.R)
		if err != nil {
			return fiber.NewError(fiber.StatusBadGateway, "stats service error: "+err.Error())
		}

		return c.JSON(fiber.Map{
			"input": fiber.Map{"rows": result.Rows, "cols": result.Cols},
			"qr": fiber.Map{
				"mode": result.Mode,
				"Q":    result.Q,
				"R":    result.R,
			},
			"stats": stats,
		})
	}
}

// Ready verifies that the gateway and the Node dependency are available.
func Ready(client *statsclient.Client) fiber.Handler {
	return func(c fiber.Ctx) error {
		c.Set("Cache-Control", "no-store")

		ctx, cancel := context.WithTimeout(
			context.Background(),
			5*time.Second,
		)
		defer cancel()

		if err := client.Health(ctx); err != nil {
			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
				"status": "warming",
				"services": fiber.Map{
					"go":   "ready",
					"node": "warming",
				},
			})
		}

		return c.JSON(fiber.Map{
			"status": "ready",
			"services": fiber.Map{
				"go":   "ready",
				"node": "ready",
			},
		})
	}
}

// Warmup triggers the Node service and waits for it to become available.
func Warmup(client *statsclient.Client) fiber.Handler {
	return func(c fiber.Ctx) error {
		c.Set("Cache-Control", "no-store")

		ctx, cancel := context.WithTimeout(
			context.Background(),
			120*time.Second,
		)
		defer cancel()

		if err := client.WaitUntilHealthy(ctx); err != nil {
			log.Printf("node warmup failed: %v", err)

			return c.Status(
				fiber.StatusServiceUnavailable,
			).JSON(fiber.Map{
				"status":    "delayed",
				"retryable": true,
				"services": fiber.Map{
					"go":   "ready",
					"node": "starting",
				},
			})
		}

		return c.JSON(fiber.Map{
			"status": "ready",
			"services": fiber.Map{
				"go":   "ready",
				"node": "ready",
			},
		})
	}
}
