package main

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gofiber/fiber/v3"

	"qrgateway/internal/config"
)

// mockStatsServer stands in for the Node service. It checks that the bearer
// token was forwarded and returns canned statistics.
func mockStatsServer() *httptest.Server {
	return httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/health" {
			w.Header().Set("Content-Type", "application/json")
			io.WriteString(
				w,
				`{"status":"ok","service":"node-stats-api"}`,
			)
			return
		}
		if r.URL.Path != "/api/v1/stats" {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		if r.Header.Get("Authorization") == "" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		io.WriteString(w, `{"max":9,"min":0,"average":2.1,"sum":17,"diagonal":{"Q":false,"R":false,"any":false}}`)
	}))
}

func testConfig(nodeURL string) config.Config {
	return config.Config{
		Port:          "0",
		JWTSecret:     "test-secret",
		JWTTTLSeconds: 3600,
		NodeStatsURL:  nodeURL,
		AuthUser:      "demo",
		AuthPass:      "demo",
	}
}

func do(t *testing.T, app *fiber.App, method, path, token, body string) *http.Response {
	t.Helper()
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	resp, err := app.Test(req)
	if err != nil {
		t.Fatalf("app.Test error: %v", err)
	}
	return resp
}

func TestIntegration_FullFlow(t *testing.T) {
	node := mockStatsServer()
	defer node.Close()

	app := newApp(testConfig(node.URL))

	// login returns a token
	resp := do(t, app, http.MethodPost, "/api/v1/auth/login", "", `{"username":"demo","password":"demo"}`)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("login status = %d, want 200", resp.StatusCode)
	}
	var lr struct {
		Token string `json:"token"`
	}
	json.NewDecoder(resp.Body).Decode(&lr)
	if lr.Token == "" {
		t.Fatal("login returned an empty token")
	}

	// /qr with a valid token returns qr + stats
	resp = do(t, app, http.MethodPost, "/api/v1/qr", lr.Token,
		`{"matrix":[[12,-51,4],[6,167,-68],[-4,24,-41]]}`)
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("qr status = %d, want 200", resp.StatusCode)
	}
	var out map[string]any
	json.NewDecoder(resp.Body).Decode(&out)
	if out["qr"] == nil || out["stats"] == nil {
		t.Fatalf("response missing qr or stats: %v", out)
	}
}

func TestIntegration_MissingToken(t *testing.T) {
	node := mockStatsServer()
	defer node.Close()
	app := newApp(testConfig(node.URL))

	resp := do(t, app, http.MethodPost, "/api/v1/qr", "", `{"matrix":[[1,2],[3,4]]}`)
	if resp.StatusCode != http.StatusUnauthorized {
		t.Errorf("no-token status = %d, want 401", resp.StatusCode)
	}
}

func TestIntegration_WideMatrix(t *testing.T) {
	node := mockStatsServer()
	defer node.Close()
	app := newApp(testConfig(node.URL))

	resp := do(t, app, http.MethodPost, "/api/v1/auth/login", "", `{"username":"demo","password":"demo"}`)
	var lr struct {
		Token string `json:"token"`
	}
	json.NewDecoder(resp.Body).Decode(&lr)

	resp = do(t, app, http.MethodPost, "/api/v1/qr", lr.Token, `{"matrix":[[1,2,3],[4,5,6]]}`)
	if resp.StatusCode != http.StatusUnprocessableEntity {
		t.Errorf("wide-matrix status = %d, want 422", resp.StatusCode)
	}
}

func TestIntegration_Ready(t *testing.T) {
	node := mockStatsServer()
	defer node.Close()

	app := newApp(testConfig(node.URL))

	resp := do(
		t,
		app,
		http.MethodGet,
		"/ready",
		"",
		"",
	)

	if resp.StatusCode != http.StatusOK {
		t.Fatalf(
			"ready status = %d, want 200",
			resp.StatusCode,
		)
	}
}

func TestIntegration_Warmup(t *testing.T) {
	node := mockStatsServer()
	defer node.Close()

	app := newApp(testConfig(node.URL))

	resp := do(
		t,
		app,
		http.MethodPost,
		"/warmup",
		"",
		"",
	)

	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		t.Fatalf(
			"warmup status = %d, want 200",
			resp.StatusCode,
		)
	}

	var body struct {
		Status string `json:"status"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
		t.Fatalf("decode warmup response: %v", err)
	}

	if body.Status != "ready" {
		t.Fatalf(
			"warmup status body = %q, want ready",
			body.Status,
		)
	}
}
