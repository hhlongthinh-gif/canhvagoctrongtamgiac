/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Point {
  x: number;
  y: number;
}

export type TriangleType =
  | 'Đều'
  | 'Vuông Cân'
  | 'Cân'
  | 'Vuông'
  | 'Nhọn'
  | 'Tù'
  | 'Thường';

export interface SolvedTriangle {
  // Edge lengths
  a: number;
  b: number;
  c: number;

  // Angles in degrees
  angleA: number;
  angleB: number;
  angleC: number;

  // Vertices in coordinate space (C is at origin 0,0)
  vertices: {
    A: Point;
    B: Point;
    C: Point;
  };

  // Special points inside/outside the triangle
  centroid: Point;      // G (Trọng tâm)
  orthocenter: Point;    // H (Trực tâm)
  incenter: Point;      // I (Tâm đường tròn nội tiếp)
  circumcenter: Point;  // O (Tâm đường tròn ngoại tiếp)

  // Radii
  inradius: number;     // r
  circumradius: number; // R

  // Area and Perimeter
  area: number;
  perimeter: number;

  // Altitudes (Độ dài đường cao)
  altitudes: {
    a: number; // h_a
    b: number; // h_b
    c: number; // h_c
  };

  // Medians (Độ dài đường trung tuyến)
  medians: {
    a: number; // m_a
    b: number; // m_b
    c: number; // m_c
  };

  // Angle bisectors (Độ dài đường phân giác)
  bisectors: {
    a: number; // d_a
    b: number; // d_b
    c: number; // d_c
  };

  // Feet points of geometrical elements on the opposite sides
  feet: {
    H_a: Point; // Chân đường cao từ A
    H_b: Point; // Chân đường cao từ B
    H_c: Point; // Chân đường cao từ C

    M_a: Point; // Trung điểm của BC (đối diện A)
    M_b: Point; // Trung điểm của AC (đối diện B)
    M_c: Point; // Trung điểm của AB (đối diện C)

    D_a: Point; // Chân đường phân giác từ A
    D_b: Point; // Chân đường phân giác từ B
    D_c: Point; // Chân đường phân giác từ C
  };

  types: TriangleType[];
}

export interface TriangleInputs {
  a: string;
  b: string;
  c: string;
  A: string;
  B: string;
  C: string;
}

export interface VisualOptions {
  showAltitudes: boolean;        // Đường cao
  showMedians: boolean;          // Đường trung tuyến
  showBisectors: boolean;        // Đường phân giác
  showPerpBisectors: boolean;    // Đường trung trực
  showIncircle: boolean;         // Đường tròn nội tiếp
  showCircumcircle: boolean;     // Đường tròn ngoại tiếp
  showEulerLine: boolean;        // Đường Euler
  showLabels: boolean;           // Nhãn đỉnh A, B, C
  showValues: boolean;           // Hiển thị độ dài/góc trên hình
}
