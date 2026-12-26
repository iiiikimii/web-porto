const LANGUAGE_COLORS = {
  Rust: '#dea584',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572A5',
  'Jupyter Notebook': '#DA5B0B',
  Java: '#b07219',
  Vue: '#41b883',
  Dart: '#00B4AB',
  Assembly: '#6E4C13',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Go: '#00ADD8',
  PHP: '#4F5D95',
  PowerShell: '#012456',
};

export function getLanguageColor(language) {
  return LANGUAGE_COLORS[language] || '#8b949e';
}

export function formatRelativeTime(iso) {
  if (!iso) return '—';
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (Number.isNaN(diffSec)) return '—';
  if (diffSec < 15) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatClockTime(iso) {
  if (!iso) return 'Not synced';
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
