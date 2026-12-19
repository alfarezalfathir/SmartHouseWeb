export type InsightTone = 'emerald' | 'amber' | 'red' | 'sky';

export interface SensorThreshold {
  value: number;
  label: string;
  direction: 'above' | 'below';
}

export interface SensorCondition {
  label: string;
  hint: string;
  tone: InsightTone;
  threshold?: SensorThreshold;
}

export interface TrendSummary {
  direction: 'up' | 'down' | 'flat';
  delta: number;
  label: string;
}

export function getInsightToneClasses(tone: InsightTone): {
  badge: string;
  dot: string;
  text: string;
} {
  switch (tone) {
    case 'red':
      return {
        badge:
          'border-red-200 bg-red-50 text-red-700 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300',
        dot: 'bg-red-500',
        text: 'text-red-600 dark:text-red-400',
      };
    case 'amber':
      return {
        badge:
          'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300',
        dot: 'bg-amber-500',
        text: 'text-amber-700 dark:text-amber-300',
      };
    case 'sky':
      return {
        badge:
          'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-300',
        dot: 'bg-sky-500',
        text: 'text-sky-700 dark:text-sky-300',
      };
    default:
      return {
        badge:
          'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300',
        dot: 'bg-emerald-500',
        text: 'text-emerald-700 dark:text-emerald-300',
      };
  }
}

export function getSensorCondition(
  parameterName: string,
  value: number
): SensorCondition {
  const key = parameterName.trim().toLowerCase();

  if (key.includes('gas') || key.includes('ppm') || key.includes('asap')) {
    if (value > 230) {
      return {
        label: 'Bahaya!',
        hint: 'Kadar gas melewati batas aman 230 ppm. Periksa ventilasi dan sumber gas.',
        tone: 'red',
        threshold: { value: 230, label: 'Batas bahaya 230 ppm', direction: 'above' },
      };
    }
    if (value >= 180) {
      return {
        label: 'Waspada',
        hint: 'Kadar gas mendekati batas aman 230 ppm.',
        tone: 'amber',
        threshold: { value: 230, label: 'Batas bahaya 230 ppm', direction: 'above' },
      };
    }
    return {
      label: 'Udara Aman',
      hint: 'Kualitas udara normal di bawah ambang 230 ppm.',
      tone: 'emerald',
      threshold: { value: 230, label: 'Batas bahaya 230 ppm', direction: 'above' },
    };
  }

  if (key.includes('lembap') || key.includes('humid')) {
    if (value > 75) {
      return {
        label: 'Lembap Tinggi',
        hint: 'Di atas 75% — jemuran otomatis masuk saat Mode Otomatis aktif.',
        tone: 'amber',
        threshold: { value: 75, label: 'Batas jemuran 75%', direction: 'above' },
      };
    }
    if (value < 35) {
      return {
        label: 'Udara Kering',
        hint: 'Kelembapan rendah, cocok untuk menjemur pakaian.',
        tone: 'sky',
        threshold: { value: 75, label: 'Batas jemuran 75%', direction: 'above' },
      };
    }
    return {
      label: 'Normal',
      hint: 'Kelembapan udara nyaman dan aman di bawah 75%.',
      tone: 'emerald',
      threshold: { value: 75, label: 'Batas jemuran 75%', direction: 'above' },
    };
  }

  if (key.includes('suhu') || key.includes('temp')) {
    if (value > 33) {
      return {
        label: 'Panas',
        hint: 'Suhu cukup tinggi, pastikan sirkulasi udara lancar.',
        tone: 'red',
        threshold: { value: 33, label: 'Batas panas 33°C', direction: 'above' },
      };
    }
    if (value > 30) {
      return {
        label: 'Hangat',
        hint: 'Sedikit hangat di atas rentang ideal 20–30°C.',
        tone: 'amber',
        threshold: { value: 33, label: 'Batas panas 33°C', direction: 'above' },
      };
    }
    if (value < 20) {
      return {
        label: 'Sejuk',
        hint: 'Suhu lingkungan di bawah 20°C.',
        tone: 'sky',
        threshold: { value: 33, label: 'Batas panas 33°C', direction: 'above' },
      };
    }
    return {
      label: 'Nyaman',
      hint: 'Suhu ideal berada di rentang 20–30°C.',
      tone: 'emerald',
      threshold: { value: 33, label: 'Batas panas 33°C', direction: 'above' },
    };
  }

  if (key.includes('baterai') || key.includes('battery')) {
    if (value < 30) {
      return {
        label: 'Kritis',
        hint: 'Baterai rendah di bawah 30%. Periksa pengisian panel surya.',
        tone: 'red',
        threshold: { value: 30, label: 'Batas rendah 30%', direction: 'below' },
      };
    }
    if (value < 60) {
      return {
        label: 'Perlu Pengisian',
        hint: 'Baterai sedang, pantau pengisian daya.',
        tone: 'amber',
        threshold: { value: 30, label: 'Batas rendah 30%', direction: 'below' },
      };
    }
    return {
      label: 'Daya Cukup',
      hint: 'Kapasitas baterai sehat untuk operasional rumah.',
      tone: 'emerald',
      threshold: { value: 30, label: 'Batas rendah 30%', direction: 'below' },
    };
  }

  if (key.includes('tegangan') || key.includes('volt') || key.includes('panel') || key.includes('solar')) {
    if (value <= 0) {
      return {
        label: 'Tidak Mengisi',
        hint: 'Tidak ada tegangan/daya terdeteksi dari panel surya.',
        tone: 'amber',
      };
    }
    return {
      label: 'Aktif',
      hint: 'Sistem energi surya terbaca stabil.',
      tone: 'emerald',
    };
  }

  return {
    label: 'Terpantau',
    hint: 'Pembacaan sensor tercatat normal.',
    tone: 'emerald',
  };
}

export function getTrendSummary(values: number[]): TrendSummary {
  const clean = values.filter((v) => !Number.isNaN(v));
  if (clean.length < 2) {
    return { direction: 'flat', delta: 0, label: 'Stabil' };
  }

  const latest = clean[clean.length - 1];
  const earlierSlice = clean.slice(0, Math.max(1, clean.length - 3));
  const baseline =
    earlierSlice.reduce((sum, n) => sum + n, 0) / earlierSlice.length;
  const delta = latest - baseline;
  const epsilon = Math.max(0.1, Math.abs(baseline) * 0.01);

  if (Math.abs(delta) < epsilon) {
    return { direction: 'flat', delta: 0, label: 'Stabil' };
  }

  const formattedDelta = Number.isInteger(delta)
    ? String(Math.abs(delta))
    : Math.abs(delta).toFixed(1).replace(/\.0$/, '');

  if (delta > 0) {
    return { direction: 'up', delta, label: `Naik +${formattedDelta}` };
  }

  return { direction: 'down', delta, label: `Turun -${formattedDelta}` };
}

