/**
 * Curated CV data and featured application metadata mapped to @iiiikimii repositories.
 * Merged dynamically with live GitHub repository telemetry on the backend.
 */

export const FEATURED_APPS_META = {
  Prediksi_Saham: {
    featured: true,
    title: 'Multi-Sector IDX Stock Forecasting',
    category: 'AI & Deep Learning',
    accent: '#22c55e',
    tagline: 'RNN forecasting across 145 Indonesian Stock Exchange (BEI/IDX) issuers.',
    summary:
      'Deep learning forecasting pipeline built with Python, TensorFlow/Keras, and yfinance across Banking, Food & Beverage, Plantation, and Mineral sectors, paired with an interactive Vercel web dashboard.',
    liveUrl: 'https://prediksi-saham.vercel.app',
    altLiveUrl: 'https://prediksisahamkimi.vercel.app',
    highlights: ['145 IDX Issuers', 'TensorFlow / Keras RNN', 'Interactive Web Dashboard'],
    stack: ['Python', 'TensorFlow', 'Keras', 'yfinance', 'React', 'Vercel'],
    icon: 'trending-up',
  },
  RFIDxIoT: {
    featured: true,
    title: 'IoT RFID Attendance System',
    category: 'IoT & Full-Stack',
    accent: '#06b6d4',
    tagline: 'ESP32 + RFID RC522 hardware attendance synced in real time to a web dashboard.',
    summary:
      'End-to-end attendance platform connecting ESP32 microcontrollers and RFID RC522 readers with a Node.js backend, relational database, and live administrator monitoring dashboard.',
    highlights: ['ESP32 & RFID RC522', 'Real-Time Sync', 'Admin Reporting'],
    stack: ['ESP32', 'RFID RC522', 'JavaScript', 'Node.js', 'REST API'],
    icon: 'cpu',
  },
  'frontend-bot': {
    featured: true,
    title: 'Social Automation & Proof Reporter',
    category: 'Automation & Web',
    accent: '#f59e0b',
    tagline: 'Multi-account social comment automation UI with automated PDF proof reports.',
    summary:
      'Developed during PT. Selawe Labs internship: full-stack web interface managing multi-account cookie sessions, automated comment scheduling, data logs, screenshot capture, and client PDF compilation.',
    highlights: ['Multi-Account Sessions', 'Screenshot Proofing', 'PDF Report Generation'],
    stack: ['JavaScript', 'React.js', 'Node.js', 'Automation', 'PDF Reports'],
    icon: 'bot',
  },
  GameHub: {
    featured: true,
    title: 'GameHub Portal',
    category: 'Web Application',
    accent: '#a855f7',
    tagline: 'Modern browser game discovery and interactive web portal deployed on Vercel.',
    summary:
      'Responsive JavaScript web application showcasing interactive browser games with clean navigation, curated collections, and instant Vercel deployment.',
    liveUrl: 'https://game-hub-neon-five.vercel.app',
    highlights: ['Deployed on Vercel', 'Responsive UI', 'Interactive Catalog'],
    stack: ['JavaScript', 'Web UI', 'Vercel'],
    icon: 'gamepad-2',
  },
  Sistem_Kasir: {
    featured: true,
    title: 'Sistem Kasir (POS)',
    category: 'Business Software',
    accent: '#3b82f6',
    tagline: 'Point-of-sale web system for transactions, inventory, and daily sales tracking.',
    summary:
      'Full-stack cashier management application built in JavaScript to streamline checkout workflows, product stock updates, and transaction reporting.',
    highlights: ['Checkout Flow', 'Stock Management', 'Sales Records'],
    stack: ['JavaScript', 'Node.js', 'Database'],
    icon: 'receipt',
  },
  Booking_tenis: {
    featured: true,
    title: 'Tennis Court Booking System',
    category: 'Web Application',
    accent: '#10b981',
    tagline: 'Court scheduling and slot reservation web application.',
    summary:
      'JavaScript booking platform enabling players to browse available tennis court time slots, manage reservations, and avoid scheduling conflicts.',
    highlights: ['Slot Scheduling', 'Reservation Flow', 'User Dashboard'],
    stack: ['JavaScript', 'Web App'],
    icon: 'calendar-check',
  },
  Devflow: {
    featured: true,
    title: 'Devflow',
    category: 'Developer Tool',
    accent: '#6366f1',
    tagline: 'Collaborative developer workflow and task coordination application.',
    summary:
      'Built to streamline engineering task pipelines, milestone tracking, and collaborative technical documentation.',
    highlights: ['Workflow Tracking', 'Clean Interface', 'Modular JS'],
    stack: ['JavaScript', 'React', 'REST API'],
    icon: 'git-branch',
  },
  KimManage: {
    featured: true,
    title: 'KimManage',
    category: 'Project Management',
    accent: '#ec4899',
    tagline: 'Structured task and operations management suite.',
    summary:
      'Lightweight management web app designed for organizing deliverables, team responsibilities, and operational progress.',
    highlights: ['Task Organization', 'Team Coordination', 'Clean UX'],
    stack: ['JavaScript', 'Web App'],
    icon: 'kanban',
  },
  'Xray-Autoencoder': {
    featured: true,
    title: 'X-Ray Autoencoder',
    category: 'AI & Computer Vision',
    accent: '#14b8a6',
    tagline: 'Unsupervised neural autoencoder pipeline for medical X-ray image analysis.',
    summary:
      'Deep learning experiment implementing convolutional autoencoders to reconstruct and analyze X-ray imagery.',
    highlights: ['Autoencoder Architecture', 'Medical Imaging', 'Jupyter Pipeline'],
    stack: ['Python', 'TensorFlow', 'Jupyter Notebook', 'Computer Vision'],
    icon: 'scan-line',
  },
};

export const CV_PROFILE = {
  fullName: 'Kimi Sholihudin Sha Jahan Bashori',
  shortName: 'Kimi Bashori',
  handle: 'iiiikimii',
  role: 'Informatics Student · Full-Stack, IoT & AI Developer · Project Manager',
  location: 'Depok, West Java, Indonesia',
  email: 'kimibashori2006@gmail.com',
  phone: '081398354797',
  university: 'Gunadarma University',
  degree: 'S1 Informatics (7th Semester)',
  studyPeriod: '2023 - Present',
};
