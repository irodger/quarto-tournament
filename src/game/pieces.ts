export const PIECES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const
export type PieceId = (typeof PIECES)[number]

export const PROPERTIES = [
  { name: 'Цвет', values: ['Красный', 'Зелёный'] },
  { name: 'Высота', values: ['Высокая', 'Низкая'] },
  { name: 'Форма', values: ['Круглая', 'Квадратная'] },
  { name: 'Отверстие', values: ['С отверстием', 'Без отверстия'] },
] as const

export function describePiece(piece: PieceId) {
  return PROPERTIES.map(({ values }, bit) => values[(piece >> bit) & 1]).join(', ')
}
