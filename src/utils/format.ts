import { SeatCategory } from '@/types';

export function formatCurrency(amount: number): string {
  return `${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(amount)} UZS`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function formatDateLabel(isoDate: string): string {
  const today = new Date();
  const target = new Date(isoDate + 'T00:00:00');
  const todayStr = today.toISOString().slice(0, 10);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  if (isoDate === todayStr) return 'Today';
  if (isoDate === tomorrowStr) return 'Tomorrow';

  return target.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatSeatCategory(category: SeatCategory): string {
  switch (category) {
    case 'standard':
      return 'Standard';
    case 'gold':
      return 'Gold';
    case 'premium':
      return 'Premium';
    case 'vip':
      return 'VIP';
  }
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}
