// Package qr performs input validation and QR factorization of rectangular
// matrices using gonum. It is intentionally free of any HTTP/framework code so
// it can be unit-tested in isolation.
package qr

import (
	"errors"

	"gonum.org/v1/gonum/mat"
)

// Validation errors, mapped to HTTP status codes by the handler layer:
//   - ErrEmpty, ErrNotRectangular  -> 400 Bad Request
//   - ErrWide                      -> 422 Unprocessable Entity
var (
	ErrEmpty          = errors.New("matrix is empty")
	ErrNotRectangular = errors.New("matrix is not rectangular: all rows must have the same length")
	// gonum's mat.QR requires rows >= cols and panics on wide matrices,
	// so we validate and reject m < n instead of letting it blow up.
	ErrWide = errors.New("wide matrices (rows < cols) are not supported by this QR implementation")
)

// Result is the outcome of a successful factorization.
type Result struct {
	Rows int
	Cols int
	Mode string      // "reduced" (default) or "full"
	Q    [][]float64 // reduced: m x n ; full: m x m
	R    [][]float64 // reduced: n x n ; full: m x n
}

// Validate checks the shape of the raw matrix without factorizing it.
// Returns the dimensions and, if invalid, the corresponding sentinel error.
func Validate(input [][]float64) (rows, cols int, err error) {
	rows = len(input)
	if rows == 0 {
		return 0, 0, ErrEmpty
	}
	cols = len(input[0])
	if cols == 0 {
		return 0, 0, ErrEmpty
	}
	for _, row := range input {
		if len(row) != cols {
			return 0, 0, ErrNotRectangular
		}
	}
	if rows < cols {
		return rows, cols, ErrWide
	}
	return rows, cols, nil
}

// Factorize validates the input and returns its QR factorization.
// mode is "full" or "reduced" (any other value, including "", defaults to reduced).
//
// For an m x n matrix with m >= n:
//   - reduced (thin): Q is m x n with orthonormal columns, R is n x n upper-triangular.
//     This matches numpy.linalg.qr(mode="reduced").
//   - full:           Q is m x m orthogonal, R is m x n upper-trapezoidal.
func Factorize(input [][]float64, mode string) (*Result, error) {
	rows, cols, err := Validate(input)
	if err != nil {
		return nil, err
	}

	// Flatten row-major for gonum.
	flat := make([]float64, 0, rows*cols)
	for _, row := range input {
		flat = append(flat, row...)
	}
	a := mat.NewDense(rows, cols, flat)

	// Safe here: Validate already guaranteed rows >= cols, so Factorize won't panic.
	var qr mat.QR
	qr.Factorize(a)

	var qFull, rFull mat.Dense
	qr.QTo(&qFull) // m x m
	qr.RTo(&rFull) // m x n

	var qOut, rOut mat.Matrix
	if mode == "full" {
		qOut, rOut = &qFull, &rFull
	} else {
		// reduced/thin: first n columns of Q, first n rows of R.
		qOut = qFull.Slice(0, rows, 0, cols)
		rOut = rFull.Slice(0, cols, 0, cols)
	}

	return &Result{
		Rows: rows,
		Cols: cols,
		Mode: normalizeMode(mode),
		Q:    toSlice(qOut),
		R:    toSlice(rOut),
	}, nil
}

func normalizeMode(mode string) string {
	if mode == "full" {
		return "full"
	}
	return "reduced"
}

// toSlice materializes any gonum matrix (including slice views) into [][]float64.
func toSlice(m mat.Matrix) [][]float64 {
	r, c := m.Dims()
	out := make([][]float64, r)
	for i := 0; i < r; i++ {
		out[i] = make([]float64, c)
		for j := 0; j < c; j++ {
			out[i][j] = m.At(i, j)
		}
	}
	return out
}
