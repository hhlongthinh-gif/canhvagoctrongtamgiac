/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Point, SolvedTriangle, TriangleType, TriangleInputs } from '../types';

// Helper: Convert degrees to radians
export const degToRad = (deg: number): number => (deg * Math.PI) / 180;

// Helper: Convert radians to degrees
export const radToDeg = (rad: number): number => (rad * 180) / Math.PI;

/**
 * Checks if 3 side lengths form a valid triangle
 */
export function isValidSides(a: number, b: number, c: number): boolean {
  return a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a;
}

/**
 * Solve a triangle given three sides (SSS)
 */
export function solveSSS(a: number, b: number, c: number): SolvedTriangle | null {
  if (!isValidSides(a, b, c)) return null;

  // Law of cosines: cos(A) = (b^2 + c^2 - a^2) / 2bc
  const cosA = (b * b + c * c - a * a) / (2 * b * c);
  const cosB = (a * a + c * c - b * b) / (2 * a * c);
  
  // Guard values for floating point inaccuracies
  const angleA = radToDeg(Math.acos(Math.max(-1, Math.min(1, cosA))));
  const angleB = radToDeg(Math.acos(Math.max(-1, Math.min(1, cosB))));
  const angleC = 180 - angleA - angleB;

  return buildTriangle(a, b, c, angleA, angleB, angleC);
}

/**
 * Solve a triangle given two sides and the angle between them (SAS)
 *   side1: b
 *   side2: a (adjacent to C)
 *   angleBetween: C (angle at C)
 */
export function solveSAS(a: number, b: number, angleC: number): SolvedTriangle | null {
  if (a <= 0 || b <= 0 || angleC <= 0 || angleC >= 180) return null;

  const radC = degToRad(angleC);
  // Law of cosines: c^2 = a^2 + b^2 - 2ab cos(C)
  const c2 = a * a + b * b - 2 * a * b * Math.cos(radC);
  if (c2 <= 0) return null;
  const c = Math.sqrt(c2);

  return solveSSS(a, b, c);
}

/**
 * Solve a triangle given one side and the two adjacent angles (ASA)
 *   angleA, sideC, angleB
 */
export function solveASA(angleA: number, c: number, angleB: number): SolvedTriangle | null {
  if (c <= 0 || angleA <= 0 || angleB <= 0 || angleA + angleB >= 180) return null;

  const angleC = 180 - angleA - angleB;
  const radA = degToRad(angleA);
  const radB = degToRad(angleB);
  const radC = degToRad(angleC);

  // Law of sines: a / sin(A) = c / sin(C) => a = c * sin(A) / sin(C)
  const a = (c * Math.sin(radA)) / Math.sin(radC);
  const b = (c * Math.sin(radB)) / Math.sin(radC);

  return buildTriangle(a, b, c, angleA, angleB, angleC);
}

/**
 * Solve a triangle given two angles and a non-included side (AAS)
 *   e.g. angleA, angleB, sideA (opposite to angleA)
 */
export function solveAAS(angleA: number, angleB: number, a: number): SolvedTriangle | null {
  if (a <= 0 || angleA <= 0 || angleB <= 0 || angleA + angleB >= 180) return null;

  const angleC = 180 - angleA - angleB;
  const radA = degToRad(angleA);
  const radB = degToRad(angleB);
  const radC = degToRad(angleC);

  // Law of sines: b = a * sin(B) / sin(A); c = a * sin(C) / sin(A)
  const b = (a * Math.sin(radB)) / Math.sin(radA);
  const c = (a * Math.sin(radC)) / Math.sin(radA);

  return buildTriangle(a, b, c, angleA, angleB, angleC);
}

/**
 * Solve a triangle given two sides and an angle not between them (SSA) - Ambiguous case!
 *   Known: sideA (a), sideB (b), angleA (A) (opposite to sideA)
 *   Returns a list of 0, 1, or 2 potential triangles.
 */
export function solveSSA(a: number, b: number, angleA: number): SolvedTriangle[] {
  if (a <= 0 || b <= 0 || angleA <= 0 || angleA >= 180) return [];

  const radA = degToRad(angleA);
  // Law of sines: sin(B) / b = sin(A) / a => sin(B) = b * sin(A) / a
  const sinB = (b * Math.sin(radA)) / a;

  // 1. If sin(B) > 1, no solution is possible
  if (sinB > 1.00001) return [];

  // Guard against slight floating point overflow
  const checkedSinB = Math.min(1, sinB);
  const radB1 = Math.asin(checkedSinB);
  const angleB1 = radToDeg(radB1);

  const solutions: SolvedTriangle[] = [];

  // Solution 1: Acute angle B
  const angleC1 = 180 - angleA - angleB1;
  if (angleC1 > 0 && angleC1 < 180) {
    const radC1 = degToRad(angleC1);
    const c1 = (a * Math.sin(radC1)) / Math.sin(radA);
    const tri1 = buildTriangle(a, b, c1, angleA, angleB1, angleC1);
    if (tri1) solutions.push(tri1);
  }

  // Solution 2: Obtuse angle B (only exists if sinB < 1 and angle B2 can fit)
  const angleB2 = 180 - angleB1;
  // B2 is only a distinct solution if it differs from B1 and matches SSA requirements
  if (Math.abs(angleB2 - angleB1) > 0.001) {
    const angleC2 = 180 - angleA - angleB2;
    if (angleC2 > 0 && angleC2 < 180) {
      const radC2 = degToRad(angleC2);
      const c2 = (a * Math.sin(radC2)) / Math.sin(radA);
      const tri2 = buildTriangle(a, b, c2, angleA, angleB2, angleC2);
      if (tri2) solutions.push(tri2);
    }
  }

  return solutions;
}

/**
 * Builds the geometric details of a solved triangle
 * Vertices coordinates placements:
 *   - C is placed at (0, 0)
 *   - B is placed at (a, 0)
 *   - A is placed at (b * cos(C), b * sin(C))
 */
export function buildTriangle(
  a: number,
  b: number,
  c: number,
  angleA: number,
  angleB: number,
  angleC: number
): SolvedTriangle | null {
  if (isNaN(a) || isNaN(b) || isNaN(c) || isNaN(angleA) || isNaN(angleB) || isNaN(angleC)) {
    return null;
  }

  const radC = degToRad(angleC);

  // 1. Coordinates of Vertices
  const C: Point = { x: 0, y: 0 };
  const B: Point = { x: a, y: 0 };
  const A: Point = { x: b * Math.cos(radC), y: b * Math.sin(radC) };

  // 2. Perimeter and Area
  const perimeter = a + b + c;
  const s = perimeter / 2; // Semi-perimeter
  const areaSq = s * (s - a) * (s - b) * (s - c);
  const area = areaSq > 0 ? Math.sqrt(areaSq) : 0.5 * a * b * Math.sin(radC);

  if (area <= 0.0001) return null;

  // 3. Altitudes Length (Độ dài đường cao)
  const h_a = (2 * area) / a;
  const h_b = (2 * area) / b;
  const h_c = (2 * area) / c;

  // 4. Medians Length (Độ dài đường trung tuyến)
  const m_a = Math.sqrt((2 * b * b + 2 * c * c - a * a) / 4);
  const m_b = Math.sqrt((2 * a * a + 2 * c * c - b * b) / 4);
  const m_c = Math.sqrt((2 * a * a + 2 * b * b - c * c) / 4);

  // 5. Angle Bisectors Length (Độ dài đường phân giác)
  const d_a = (2 * Math.sqrt(b * c * s * (s - a))) / (b + c);
  const d_b = (2 * Math.sqrt(a * c * s * (s - b))) / (a + c);
  const d_c = (2 * Math.sqrt(a * b * s * (s - c))) / (a + b);

  // 6. Special Points Coordinates (Orthocenter, Centroid, Incenter, Circumcenter)
  // Centroid G (Trọng tâm) - Average of coordinates
  const centroid: Point = {
    x: (A.x + B.x + C.x) / 3,
    y: (A.y + B.y + C.y) / 3,
  };

  // Incenter I (Tâm đường tròn nội tiếp)
  const incenter: Point = {
    x: (a * A.x + b * B.x + c * C.x) / perimeter,
    y: (a * A.y + b * B.y + c * C.y) / perimeter,
  };

  // Inradius r (Bán kính đường tròn nội tiếp)
  const inradius = area / s;

  // Circumcenter O (Tâm đường tròn ngoại tiếp)
  // Calculated using the intersection of perpendicular bisector of BC (x = a / 2)
  // and the perpendicular bisector of AC.
  const circumcenter: Point = {
    x: a / 2,
    y: (b * b - a * A.x) / (2 * A.y),
  };

  // Circumradius R (Bán kính ngoại tiếp)
  const circumradius = (a * b * c) / (4 * area);

  // Orthocenter H (Trực tâm)
  // Using Euler's line relationship: H = 3G - 2O
  const orthocenter: Point = {
    x: 3 * centroid.x - 2 * circumcenter.x,
    y: 3 * centroid.y - 2 * circumcenter.y,
  };

  // 7. Feet point of geometrical elements on the opposite sides
  // Midpoints (Trung điểm - Medians feet)
  const M_a: Point = { x: a / 2, y: 0 };
  const M_b: Point = { x: A.x / 2, y: A.y / 2 };
  const M_c: Point = { x: (A.x + B.x) / 2, y: A.y / 2 };

  // Altitude feet (Chân đường cao)
  const H_a: Point = { x: A.x, y: 0 };
  const H_b: Point = {
    x: a * Math.cos(radC) * Math.cos(radC),
    y: a * Math.cos(radC) * Math.sin(radC),
  };
  
  // Foot of C on AB: line AB from B(a,0) to A(Ax, Ay)
  const abX = A.x - a;
  const abY = A.y;
  const abLen2 = abX * abX + abY * abY;
  const t_height = abLen2 > 0 ? (a * -abX) / abLen2 : 0; // t coefficient
  const H_c: Point = {
    x: a + t_height * abX,
    y: t_height * abY,
  };

  // Angle bisector feet (Chân đường phân giác)
  // Divides BC in ratio b : c
  const D_a: Point = {
    x: (a * b) / (b + c),
    y: 0,
  };

  // Divides AC in ratio a : c
  const D_b: Point = {
    x: (a * A.x) / (a + c),
    y: (a * A.y) / (a + c),
  };

  // Divides AB in ratio a : b
  const D_c: Point = {
    x: (b * B.x + a * A.x) / (a + b),
    y: (b * B.y + a * A.y) / (a + b),
  };

  // 8. Classify Triangle Type
  const types: TriangleType[] = [];
  const eps = 0.05; // tolerant margin for float

  // Equilateral (Đều)
  const isEquilateral =
    Math.abs(a - b) < eps && Math.abs(b - c) < eps && Math.abs(a - c) < eps;

  if (isEquilateral) {
    types.push('Đều');
  } else {
    // Isosceles (Cân)
    const isIsosceles =
      Math.abs(a - b) < eps || Math.abs(b - c) < eps || Math.abs(a - c) < eps;

    // Right-angled (Vuông)
    const isRight =
      Math.abs(angleA - 90) < eps ||
      Math.abs(angleB - 90) < eps ||
      Math.abs(angleC - 90) < eps;

    if (isIsosceles && isRight) {
      types.push('Vuông Cân');
    } else {
      if (isIsosceles) types.push('Cân');
      if (isRight) types.push('Vuông');
    }
  }

  // Acute (Nhọn) or Obtuse (Tù) if not right
  const hasRightAngle =
    Math.abs(angleA - 90) < eps ||
    Math.abs(angleB - 90) < eps ||
    Math.abs(angleC - 90) < eps;

  const hasObtuseAngle = angleA > 90 + eps || angleB > 90 + eps || angleC > 90 + eps;

  if (!hasRightAngle && !isEquilateral && !types.includes('Vuông Cân')) {
    if (hasObtuseAngle) {
      types.push('Tù');
    } else {
      types.push('Nhọn');
    }
  }

  if (types.length === 0) {
    types.push('Thường');
  }

  return {
    a,
    b,
    c,
    angleA,
    angleB,
    angleC,
    vertices: { A, B, C },
    centroid,
    orthocenter,
    incenter,
    circumcenter,
    inradius,
    circumradius,
    area,
    perimeter,
    altitudes: { a: h_a, b: h_b, c: h_c },
    medians: { a: m_a, b: m_b, c: m_c },
    bisectors: { a: d_a, b: d_b, c: d_c },
    feet: { H_a, H_b, H_c, M_a, M_b, M_c, D_a, D_b, D_c },
    types,
  };
}

/**
 * Universal solver for user inputs.
 * It takes any 6 fields (some may be empty/null/NaN).
 * If exactly 3 independent values (containing at least 1 side) are given, it solves.
 * If 3 angles are given, it defaults side a = 10 to draw a representative.
 */
export function solveFromInputs(inputs: Partial<Record<keyof TriangleInputs, number>>): {
  triangles: SolvedTriangle[];
  error: string | null;
  warning: string | null;
} {
  // Extract values
  const { a, b, c, A, B, C } = inputs;

  const hasA = a !== undefined && !isNaN(a) && a > 0;
  const hasB = b !== undefined && !isNaN(b) && b > 0;
  const hasC = c !== undefined && !isNaN(c) && c > 0;

  const hasAngA = A !== undefined && !isNaN(A) && A > 0 && A < 180;
  const hasAngB = B !== undefined && !isNaN(B) && B > 0 && B < 180;
  const hasAngC = C !== undefined && !isNaN(C) && C > 0 && C < 180;

  const numSides = (hasA ? 1 : 0) + (hasB ? 1 : 0) + (hasC ? 1 : 0);
  const numAngles = (hasAngA ? 1 : 0) + (hasAngB ? 1 : 0) + (hasAngC ? 1 : 0);
  const totalInputs = numSides + numAngles;

  if (totalInputs < 3) {
    // Check if we can infer 3rd angle when 2 angles are given
    if (numAngles === 2 && numSides === 0) {
      const sum = (hasAngA ? A! : 0) + (hasAngB ? B! : 0) + (hasAngC ? C! : 0);
      if (sum >= 180) {
        return { triangles: [], error: 'Tổng 2 góc đã vượt quá hoặc bằng 180°!', warning: null };
      }
      const missingAngle = 180 - sum;
      return solveFromInputs({ ...inputs, c: 10, A: hasAngA ? A : missingAngle, B: hasAngB ? B : missingAngle, C: hasAngC ? C : missingAngle });
    }
    return {
      triangles: [],
      error: 'Vui lòng cung cấp ít nhất 3 giá trị độc lập (trong đó có ít nhất một cạnh) để bắt đầu giải tam giác.',
      warning: null,
    };
  }

  // Case 1: 3 Angles but no sides
  if (numAngles >= 2 && numSides === 0) {
    const angA = hasAngA ? A! : 180 - (B! + (hasAngC ? C! : 0));
    const angB = hasAngB ? B! : 180 - (A! + (hasAngC ? C! : 0));
    const angC = hasAngC ? C! : 180 - (A! + B!);

    if (Math.abs(angA + angB + angC - 180) > 0.1) {
      return { triangles: [], error: 'Tổng ba góc của tam giác phải bằng 180°!', warning: null };
    }
    const tri = solveASA(angA, 10, angB);
    return {
      triangles: tri ? [tri] : [],
      error: tri ? null : 'Không thể giải tam giác đồng dạng với các góc này.',
      warning: 'Vì bạn chỉ nhập các góc, một tam giác mẫu đồng dạng có cạnh a = 10 đã được dựng lên.',
    };
  }

  // Case 2: 3 Sides (SSS)
  if (numSides === 3) {
    const tri = solveSSS(a!, b!, c!);
    if (!tri) {
      return {
        triangles: [],
        error: 'Vi phạm bất đẳng thức tam giác: Tổng hai cạnh bất kỳ phải luôn lớn hơn cạnh còn lại (a + b > c).',
        warning: null,
      };
    }
    return { triangles: [tri], error: null, warning: null };
  }

  // Case 3: 2 Sides & 1 Angle
  if (numSides === 2 && numAngles === 1) {
    // Identify which sides and angle are known
    const angleValue = hasAngA ? A! : hasAngB ? B! : C!;
    
    // Check if SAS or SSA
    // SAS combinations: (a, b, C), (b, c, A), (a, c, B)
    if (hasA && hasB && hasAngC) {
      const tri = solveSAS(a!, b!, C!);
      return { triangles: tri ? [tri] : [], error: tri ? null : 'Thông số không hợp lệ để tạo tam giác.', warning: null };
    }
    if (hasB && hasC && hasAngA) {
      // Re-map to b, c, A: we want to find a
      // In solveSAS(side1, side2, angleC), here side1=c, side2=b, C=A.
      // The result should have 'a' as the opposite of A, 'b' opposite of B, 'c' opposite of C.
      // Let's write a wrapper inside solveSAS, wait buildTriangle keeps vertices relative.
      // So let's solve mathematically!
      const radA = degToRad(A!);
      const a_calc2 = b! * b! + c! * c! - 2 * b! * c! * Math.cos(radA);
      if (a_calc2 <= 0) return { triangles: [], error: 'Góc không hợp lệ.', warning: null };
      const a_calc = Math.sqrt(a_calc2);
      const tri = solveSSS(a_calc, b!, c!);
      return { triangles: tri ? [tri] : [], error: tri ? null : 'Không thể tạo tam giác.', warning: null };
    }
    if (hasA && hasC && hasAngB) {
      const radB = degToRad(B!);
      const b_calc2 = a! * a! + c! * c! - 2 * a! * c! * Math.cos(radB);
      if (b_calc2 <= 0) return { triangles: [], error: 'Góc không hợp lệ.', warning: null };
      const b_calc = Math.sqrt(b_calc2);
      const tri = solveSSS(a!, b_calc, c!);
      return { triangles: tri ? [tri] : [], error: tri ? null : 'Không thể tạo tam giác.', warning: null };
    }

    // SSA combinations (2 sides and non-included angle)
    // SSA: (a, b, A) or (a, b, B) or (b, c, B) or (b, c, C) or (a, c, A) or (a, c, C)
    if (hasA && hasB && hasAngA) {
      // sideA = a, sideB = b, angleA = A
      const tris = solveSSA(a!, b!, A!);
      if (tris.length === 0) {
        return { triangles: [], error: 'Cạnh hoặc góc không hợp lệ: Không tồn tại tam giác thỏa mãn dữ kiện (Ví dụ: cạnh đối diện góc quá ngắn so với hình chiếu).', warning: null };
      }
      return {
        triangles: tris,
        error: null,
        warning: tris.length > 1 ? 'Dữ kiện nhập vào thuộc trường hợp lưỡng nghĩa (SSA): Có 2 tam giác khác nhau cùng thỏa mãn điều kiện này!' : null,
      };
    }
    if (hasA && hasB && hasAngB) {
      // SSA where sideA = b, sideB = a, angleA = B (Swapping sides/angles to fit solveSSA)
      const tris = solveSSA(b!, a!, B!);
      if (tris.length === 0) {
        return { triangles: [], error: 'Không tồn tại tam giác thỏa mãn dữ kiện SSA này.', warning: null };
      }
      return {
        triangles: tris,
        error: null,
        warning: tris.length > 1 ? 'Trường hợp lưỡng nghĩa (SSA): Có 2 tam giác thỏa mãn!' : null,
      };
    }
    if (hasB && hasC && hasAngB) {
      // solveSSA with sideA = b, sideB = c, angleA = B
      const tris = solveSSA(b!, c!, B!);
      if (tris.length === 0) {
        return { triangles: [], error: 'Không tồn tại tam giác thỏa mãn dữ kiện SSA này.', warning: null };
      }
      return {
        triangles: tris,
        error: null,
        warning: tris.length > 1 ? 'Trường hợp lưỡng nghĩa (SSA): Có 2 tam giác thỏa mãn!' : null,
      };
    }
    if (hasB && hasC && hasAngC) {
      // solveSSA with sideA = c, sideB = b, angleA = C
      const tris = solveSSA(c!, b!, C!);
      if (tris.length === 0) {
        return { triangles: [], error: 'Không tồn tại tam giác thỏa mãn.', warning: null };
      }
      return {
        triangles: tris,
        error: null,
        warning: tris.length > 1 ? 'Trường hợp lưỡng nghĩa (SSA): Có 2 tam giác thỏa mãn!' : null,
      };
    }
    if (hasA && hasC && hasAngA) {
      // solveSSA with sideA = a, sideB = c, angleA = A
      const tris = solveSSA(a!, c!, A!);
      if (tris.length === 0) {
        return { triangles: [], error: 'Không tồn tại tam giác thỏa mãn.', warning: null };
      }
      return {
        triangles: tris,
        error: null,
        warning: tris.length > 1 ? 'Trường hợp lưỡng nghĩa (SSA): Có 2 tam giác thỏa mãn!' : null,
      };
    }
    if (hasA && hasC && hasAngC) {
      // solveSSA with sideA = c, sideB = a, angleA = C
      const tris = solveSSA(c!, a!, C!);
      if (tris.length === 0) {
        return { triangles: [], error: 'Không tồn tại tam giác thỏa mãn.', warning: null };
      }
      return {
        triangles: tris,
        error: null,
        warning: tris.length > 1 ? 'Trường hợp lưỡng nghĩa (SSA): Có 2 tam giác thỏa mãn!' : null,
      };
    }
  }

  // Case 4: 1 Side & 2 Angles (ASA or AAS)
  if (numSides === 1 && numAngles === 2) {
    // Sum of 2 known angles
    const sumAngles = (hasAngA ? A! : 0) + (hasAngB ? B! : 0) + (hasAngC ? C! : 0);
    if (sumAngles >= 180) {
      return { triangles: [], error: 'Tổng hai góc đã lớn hơn hoặc bằng 180°!', warning: null };
    }

    const angA = hasAngA ? A! : 180 - (B! + (hasAngC ? C! : 0));
    const angB = hasAngB ? B! : 180 - (A! + (hasAngC ? C! : 0));
    const angC = hasAngC ? C! : 180 - (A! + B!);

    // Use Law of Sines to find all sides if we know 3 angles and 1 side.
    const radA = degToRad(angA);
    const radB = degToRad(angB);
    const radC = degToRad(angC);

    let finalSideA = 0;
    let finalSideB = 0;
    let finalSideC = 0;

    if (hasA) {
      finalSideA = a!;
      finalSideB = (a! * Math.sin(radB)) / Math.sin(radA);
      finalSideC = (a! * Math.sin(radC)) / Math.sin(radA);
    } else if (hasB) {
      finalSideB = b!;
      finalSideA = (b! * Math.sin(radA)) / Math.sin(radB);
      finalSideC = (b! * Math.sin(radC)) / Math.sin(radB);
    } else {
      finalSideC = c!;
      finalSideA = (c! * Math.sin(radA)) / Math.sin(radC);
      finalSideB = (c! * Math.sin(radB)) / Math.sin(radC);
    }

    const tri = buildTriangle(finalSideA, finalSideB, finalSideC, angA, angB, angC);
    return { triangles: tri ? [tri] : [], error: tri ? null : 'Không thể tạo tam giác với thông số đã nhập.', warning: null };
  }

  // Case 5: Standard combinations but user entered too many (e.g. 4 or more fields)
  // Let's filter to 3 independent properties (preferring sides first)
  if (totalInputs > 3) {
    // Prioritize sides
    const subInputs: Partial<Record<keyof TriangleInputs, number>> = {};
    if (numSides >= 3) {
      // Just solve SSS
      return solveFromInputs({ a, b, c });
    }
    if (numSides === 2) {
      // Combine 2 sides and 1 angle
      const preferredAngle = hasAngC ? 'C' : hasAngA ? 'A' : 'B';
      const angle = inputs[preferredAngle as keyof TriangleInputs];
      const side1Key = hasA ? 'a' : 'b';
      const side2Key = hasB ? 'b' : 'c';
      return solveFromInputs({
        [side1Key]: inputs[side1Key as keyof TriangleInputs],
        [side2Key]: inputs[side2Key as keyof TriangleInputs],
        [preferredAngle]: angle,
      });
    }
    if (numSides === 1) {
      // Combine 1 side and 2 angles
      const sideKey = hasA ? 'a' : hasB ? 'b' : 'c';
      const ang1Key = hasAngA ? 'A' : 'B';
      const ang2Key = hasAngC ? 'C' : (hasAngA && hasAngB) ? 'B' : 'C'; // pick 2 angles
      return solveFromInputs({
        [sideKey]: inputs[sideKey as keyof TriangleInputs],
        [ang1Key]: inputs[ang1Key as keyof TriangleInputs],
        [ang2Key]: inputs[ang2Key as keyof TriangleInputs],
      });
    }
  }

  return {
    triangles: [],
    error: 'Dữ liệu nhập vào chưa đủ hoặc không hợp lệ để giải tam giác.',
    warning: null,
  };
}
