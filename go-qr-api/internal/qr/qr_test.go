package qr

import (
	"errors"
	"math"
	"testing"

	"gonum.org/v1/gonum/mat"
)

// QR is not sign-unique, so we test its *defining properties* rather than
// hardcoded values: A = Q*R, Q has orthonormal columns, and R is upper-triangular.

func flatten(m [][]float64) []float64 {
	out := make([]float64, 0)
	for _, row := range m {
		out = append(out, row...)
	}
	return out
}

func eye(n int) *mat.Dense {
	d := mat.NewDense(n, n, nil)
	for i := 0; i < n; i++ {
		d.Set(i, i, 1)
	}
	return d
}

func TestFactorize_ReducedReconstructsInput(t *testing.T) {
	input := [][]float64{{12, -51, 4}, {6, 167, -68}, {-4, 24, -41}}
	res, err := Factorize(input, "reduced")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	q := mat.NewDense(len(res.Q), len(res.Q[0]), flatten(res.Q))
	r := mat.NewDense(len(res.R), len(res.R[0]), flatten(res.R))
	var recon mat.Dense
	recon.Mul(q, r)
	a := mat.NewDense(3, 3, flatten(input))
	if !mat.EqualApprox(&recon, a, 1e-9) {
		t.Errorf("Q*R does not reconstruct the input matrix")
	}
}

func TestFactorize_ReducedRectangularReconstructs(t *testing.T) {
	input := [][]float64{{1, 2}, {3, 4}, {5, 6}} // 3x2 (tall)
	res, err := Factorize(input, "reduced")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(res.Q) != 3 || len(res.Q[0]) != 2 {
		t.Errorf("Q dims = %dx%d, want 3x2", len(res.Q), len(res.Q[0]))
	}
	if len(res.R) != 2 || len(res.R[0]) != 2 {
		t.Errorf("R dims = %dx%d, want 2x2", len(res.R), len(res.R[0]))
	}
	q := mat.NewDense(3, 2, flatten(res.Q))
	r := mat.NewDense(2, 2, flatten(res.R))
	var recon mat.Dense
	recon.Mul(q, r)
	if !mat.EqualApprox(&recon, mat.NewDense(3, 2, flatten(input)), 1e-9) {
		t.Errorf("Q*R does not reconstruct the tall input matrix")
	}
}

func TestFactorize_QOrthonormalColumns(t *testing.T) {
	input := [][]float64{{12, -51, 4}, {6, 167, -68}, {-4, 24, -41}}
	res, _ := Factorize(input, "reduced")
	m, n := len(res.Q), len(res.Q[0])
	q := mat.NewDense(m, n, flatten(res.Q))
	var qtq mat.Dense
	qtq.Mul(q.T(), q)
	if !mat.EqualApprox(&qtq, eye(n), 1e-9) {
		t.Errorf("Q columns are not orthonormal (Qᵀ·Q != I)")
	}
}

func TestFactorize_RUpperTriangular(t *testing.T) {
	input := [][]float64{{12, -51, 4}, {6, 167, -68}, {-4, 24, -41}}
	res, _ := Factorize(input, "reduced")
	for i := range res.R {
		for j := 0; j < i && j < len(res.R[i]); j++ {
			if math.Abs(res.R[i][j]) > 1e-9 {
				t.Errorf("R[%d][%d] = %v, expected ~0 (R must be upper-triangular)", i, j, res.R[i][j])
			}
		}
	}
}

func TestFactorize_FullModeDims(t *testing.T) {
	input := [][]float64{{1, 2}, {3, 4}, {5, 6}} // 3x2
	res, err := Factorize(input, "full")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(res.Q) != 3 || len(res.Q[0]) != 3 {
		t.Errorf("full Q dims = %dx%d, want 3x3", len(res.Q), len(res.Q[0]))
	}
	if len(res.R) != 3 || len(res.R[0]) != 2 {
		t.Errorf("full R dims = %dx%d, want 3x2", len(res.R), len(res.R[0]))
	}
}

func TestValidate_Empty(t *testing.T) {
	if _, _, err := Validate([][]float64{}); !errors.Is(err, ErrEmpty) {
		t.Errorf("empty matrix: got %v, want ErrEmpty", err)
	}
	if _, _, err := Validate([][]float64{{}}); !errors.Is(err, ErrEmpty) {
		t.Errorf("zero-column matrix: got %v, want ErrEmpty", err)
	}
}

func TestValidate_NotRectangular(t *testing.T) {
	if _, _, err := Validate([][]float64{{1, 2}, {3}}); !errors.Is(err, ErrNotRectangular) {
		t.Errorf("ragged matrix: got %v, want ErrNotRectangular", err)
	}
}

func TestValidate_Wide(t *testing.T) {
	if _, _, err := Validate([][]float64{{1, 2, 3}}); !errors.Is(err, ErrWide) {
		t.Errorf("wide 1x3 matrix: got %v, want ErrWide", err)
	}
	if _, _, err := Validate([][]float64{{1, 2, 3}, {4, 5, 6}}); !errors.Is(err, ErrWide) {
		t.Errorf("wide 2x3 matrix: got %v, want ErrWide", err)
	}
}

func TestFactorize_WideReturnsError(t *testing.T) {
	if _, err := Factorize([][]float64{{1, 2, 3}, {4, 5, 6}}, "reduced"); !errors.Is(err, ErrWide) {
		t.Errorf("Factorize on wide matrix: got %v, want ErrWide (must not panic)", err)
	}
}
