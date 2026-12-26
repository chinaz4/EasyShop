// 1245.5 -> "GH₵ 1,245.50"
export function money(amount) {
  const text = Math.abs(amount).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${amount < 0 ? '−' : ''}GH₵ ${text}`;
}

// Date -> "2026-12-28", in the shop's own time. Use it to compare days.
export function dayKey(date) {
  const d = new Date(date);
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

// Date -> "Monday 28 December"
export function longDate(date) {
  return new Date(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}
