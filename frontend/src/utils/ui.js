import {
  Bot,
  CalendarCheck,
  Coins,
  Cpu,
  FileText,
  FolderGit2,
  Gamepad2,
  GitBranch,
  Globe,
  HardDrive,
  Kanban,
  Receipt,
  ScanLine,
  TrendingUp,
} from 'lucide-react';
import { CV_DATA } from '../data/portfolioData.js';

export const APP_ICONS = {
  'trending-up': TrendingUp,
  'file-text': FileText,
  'hard-drive': HardDrive,
  coins: Coins,
  globe: Globe,
  cpu: Cpu,
  bot: Bot,
  'gamepad-2': Gamepad2,
  receipt: Receipt,
  'calendar-check': CalendarCheck,
  'git-branch': GitBranch,
  kanban: Kanban,
  'scan-line': ScanLine,
  'folder-git-2': FolderGit2,
};

export function getAppIcon(name) {
  return APP_ICONS[name] || FolderGit2;
}

export function getAppGroup(category = '') {
  if (/AI|Vision|Learning/i.test(category)) return 'AI & FinTech';
  if (/Rust/i.test(category)) return 'Rust & Web';
  if (/IoT|Automation/i.test(category)) return 'IoT & Automation';
  return 'Rust & Web';
}

/** Ordered list of profile photo candidates (custom photo -> GitHub API avatar -> GitHub CDN). */
export function getAvatarSources(profile) {
  const base = import.meta.env.BASE_URL || '/';
  const user = profile?.login || CV_DATA.githubUsername;
  return [
    CV_DATA.photoUrl
      ? /^https?:\/\//.test(CV_DATA.photoUrl)
        ? CV_DATA.photoUrl
        : `${base}${CV_DATA.photoUrl.replace(/^\//, '')}`
      : null,
    profile?.avatarUrl,
    `https://avatars.githubusercontent.com/${user}?size=460`,
    `https://github.com/${user}.png?size=460`,
  ];
}

export function getInitials(name = '') {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'KB'
  );
}

export function assetUrl(file) {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${String(file).replace(/^\//, '')}`;
}
