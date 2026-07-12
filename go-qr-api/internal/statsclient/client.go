// Package statsclient contains the HTTP client used by the Go gateway
// to communicate with the Node statistics API.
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

// Diagonal mirrors the diagonal information returned by Node.
type Diagonal struct {
	Q   bool `json:"Q"`
	R   bool `json:"R"`
	Any bool `json:"any"`
}

// Stats mirrors the statistics response returned by Node.
type Stats struct {
	Max      float64  `json:"max"`
	Min      float64  `json:"min"`
	Average  float64  `json:"average"`
	Sum      float64  `json:"sum"`
	Diagonal Diagonal `json:"diagonal"`
}

// Client communicates with the Node statistics API.
type Client struct {
	baseURL string
	http    *http.Client
}

// New creates a statistics service client.
func New(baseURL string) *Client {
	return &Client{
		baseURL: strings.TrimRight(baseURL, "/"),
		http: &http.Client{
			Timeout: 60 * time.Second,
		},
	}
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

// Stats sends the Q and R matrices to Node and returns their statistics.
func (c *Client) Stats(
	ctx context.Context,
	bearer string,
	q [][]float64,
	r [][]float64,
) (*Stats, error) {
	payload, err := json.Marshal(request{
		Matrices: matrices{
			Q: q,
			R: r,
		},
	})
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(
		ctx,
		http.MethodPost,
		c.baseURL+"/api/v1/stats",
		bytes.NewReader(payload),
	)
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
		return nil, fmt.Errorf(
			"stats service returned status %d",
			resp.StatusCode,
		)
	}

	var stats Stats

	if err := json.NewDecoder(resp.Body).Decode(&stats); err != nil {
		return nil, err
	}

	return &stats, nil
}
