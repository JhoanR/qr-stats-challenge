package config

import (
	"os"
	"strconv"
)

// Config holds all runtime configuration, sourced from environment variables.
type Config struct {
	Port          string
	JWTSecret     string
	JWTTTLSeconds int
	NodeStatsURL  string
	AuthUser      string
	AuthPass      string
}

// Load reads configuration from the environment, applying safe defaults for
// local development.
func Load() Config {
	return Config{
		Port:          getenv("PORT", "8080"),
		JWTSecret:     getenv("JWT_SECRET", "dev-secret-change-me"),
		JWTTTLSeconds: getenvInt("JWT_TTL_SECONDS", 3600),
		NodeStatsURL:  getenv("NODE_STATS_URL", "http://localhost:3000"),
		AuthUser:      getenv("AUTH_USERNAME", "demo"),
		AuthPass:      getenv("AUTH_PASSWORD", "demo"),
	}
}

func getenv(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok && v != "" {
		return v
	}
	return fallback
}

func getenvInt(key string, fallback int) int {
	if v, ok := os.LookupEnv(key); ok && v != "" {
		if n, err := strconv.Atoi(v); err == nil {
			return n
		}
	}
	return fallback
}
