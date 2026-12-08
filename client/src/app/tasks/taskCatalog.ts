import type { TaskType } from '@stellar/shared';

/** Visual mini-game used for a task. Several map tasks share the same server TaskType. */
export type TaskVariant = 'wires' | 'scan' | 'download' | 'fuel' | 'radar' | 'numbers' | 'simon';

const BY_TASK_ID: Record<string, TaskVariant> = {
  'cafe-download': 'download',
  'med-scan': 'scan',
  'sec-cams': 'radar',
  'reactor-fuel': 'fuel',
  'storage-fuel': 'fuel',
  'reactor-align': 'simon',
  'nav-chart': 'simon',
  'med-samples': 'numbers',
  'elec-calibrate': 'numbers',
  'storage-sort': 'numbers',
};

const BY_TYPE: Record<TaskType, TaskVariant> = {
  WIRES: 'wires',
  HOLD: 'scan',
  SEQUENCE: 'numbers',
};

export function variantFor(taskId: string, type: TaskType): TaskVariant {
  return BY_TASK_ID[taskId] ?? BY_TYPE[type];
}

export const VARIANT_HINT: Record<TaskVariant, string> = {
  wires: 'Протяните каждый провод к гнезду того же цвета и символа.',
  scan: 'Встаньте на платформу и удерживайте кнопку, пока идёт сканирование.',
  download: 'Удерживайте кнопку, пока все файлы не перелетят на сервер.',
  fuel: 'Наполните канистру до зелёной зоны и отпустите. Не перелейте!',
  radar: 'Ловите сигналы: нажимайте на точку, когда луч радара её подсветит.',
  numbers: 'Нажмите числа по порядку. Ошибка сбрасывает прогресс.',
  simon: 'Запомните, какие ячейки загорелись, и повторите. Три раунда.',
};
