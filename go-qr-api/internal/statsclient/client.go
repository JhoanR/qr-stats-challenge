// Package statsclient is the HTTP client the Go gateway uses to call the Node
// statistics service. It forwards the caller's bearer token downstream.
package statsclient

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

type matrices struct {
	Q [][]float64 `json:"Q"`
	R [][]float64 `json:"R"`
}

type request struct {
	Matrices matrices `json:"matrices"`
}

// Diagonal mirrors the Node response.
type Diagonal struct {
	Q   bool `json:"Q"`
	R   bool `json:"R"`
	Any bool `json:"any"`
}

// Health verifies whether the Node statistics service is available.
func (c *Client) Health(ctx context.Context) error {
	req, err := http.NewRequestWithContext(
		ctx,
		http.MethodGet,
		c.baseURL+"/health",
		nil,
	)
	if err != nil {
		return err
	}

	resp, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf(
			"stats service health returned status %d",
			resp.StatusCode,
		)
	}

	return nil
}

// Stats mirrors the Node statistics response.
type Stats struct {
	Max      float64  `json:"max"`
	Min      float64  `json:"min"`
	Average  float64  `json:"average"`
	Sum      float64  `json:"sum"`
	Diagonal Diagonal `json:"diagonal"`
}

type Client struct {
	baseURL string
	http    *http.Client
}

func New(baseURL string) *Client {
	return &Client{
		baseURL: strings.TrimRight(baseURL, "/"),
		http:    &http.Client{Timeout: 60 * time.Second},
	}
}

// Stats posts Q and R to the Node service and decodes the statistics response.
func (c *Client) Stats(ctx context.Context, bearer string, q, r [][]float64) (*Stats, error) {
	payload, err := json.Marshal(request{Matrices: matrices{Q: q, R: r}})
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/api/v1/stats", bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	if bearer != "" {
		req.Header.Set("Authorization", "Bearer "+bearer)
	}

	resp, err := c.http.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("stats service returned status %d", resp.StatusCode)
	}

	var stats Stats
	if err := json.NewDecoder(resp.Body).Decode(&stats); err != nil {
		return nil, err
	}
	return &stats, nil
}
