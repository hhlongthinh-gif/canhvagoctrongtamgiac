/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TriangleInputs } from '../types';

export interface TrianglePreset {
  name: string;
  description: string;
  inputs: TriangleInputs;
}

export const TRIANGLE_PRESETS: TrianglePreset[] = [
  {
    name: 'Tam giác Đều',
    description: 'Ba cạnh bằng nhau (10 cm), cả ba góc đều bằng 60°.',
    inputs: { a: '10', b: '10', c: '10', A: '', B: '', C: '' },
  },
  {
    name: 'Tam giác Vuông 3-4-5',
    description: 'Tỷ lệ vàng Pitago kinh điển của người Ai Cập cổ đại.',
    inputs: { a: '3', b: '4', c: '5', A: '', B: '', C: '' },
  },
  {
    name: 'Tam giác Vuông Cân',
    description: 'Một góc vuông 90° và hai góc nhọn bằng nhau 45°.',
    inputs: { a: '10', b: '', c: '', A: '90', B: '45', C: '45' },
  },
  {
    name: 'Tam giác Cân nhọn',
    description: 'Có cạnh a = 10, hai cạnh bên b = c = 12.',
    inputs: { a: '10', b: '12', c: '12', A: '', B: '', C: '' },
  },
  {
    name: 'Tam giác Tù',
    description: 'Có góc A tù lớn hơn 90°, cụ thể là 120°.',
    inputs: { a: '', b: '8', c: '10', A: '120', B: '', C: '' },
  },
  {
    name: 'Tam giác Nửa Đều',
    description: 'Tam giác vuông đặc biệt với góc nhọn 30° và 60°.',
    inputs: { a: '10', b: '', c: '', A: '', B: '30', C: '60' },
  },
];
