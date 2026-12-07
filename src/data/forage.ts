export interface ForageItem {
  name: string;
  description: string;
  url: string;
  tags?: string[];
}

/**
 * Daftar website menarik untuk halaman /forage.
 * Tambahkan item baru ke array di bawah dengan format:
 *   { name: 'Nama Website', description: 'Deskripsi singkat', url: 'https://contoh.com', tags: [] }
 */
export const forageItems: ForageItem[] = [
  {
    name: 'Data Structure Visualizer',
    description: 'Interactive visualization tool for understanding how various data structures and their operations work in real time.',
    url: 'https://data-structure.siroyan.dev/',
    tags: ['algorithms', 'visualization', 'learning'],
  },
  {
    name: 'Sorting Visualizer',
    description: 'Step-by-step visual simulation for comparing the performance and execution flow of different sorting algorithms.',
    url: 'https://sorting.siroyan.dev/',
    tags: ['algorithms', 'visualization', 'learning'],
  },
  {
    name: 'Prism HLD',
    description: 'Reference and visualization platform for High-Level Design (HLD) architectures to help design large-scale systems.',
    url: 'https://www.prismhld.com/',
    tags: ['system-design', 'visualization'],
  },
  {
    name: 'ArxiVisual',
    description: 'Presents summaries of arXiv research papers through interactive visuals and diagrams to make complex topics easier to grasp.',
    url: 'https://www.arxivisual.org/',
    tags: ['research', 'visualization', 'ai'],
  },
  {
    name: 'Byte-Sized Algorithms',
    description: 'Concise, interactive guide for learning Big-O complexity analysis and fundamental algorithmic concepts.',
    url: 'https://byte-sized-algorithms.vercel.app/#/big-o/1',
    tags: ['algorithms', 'learning'],
  },
  {
    name: 'Designed to Scale',
    description: 'Visual learning resource covering distributed systems architecture and modern application scalability principles.',
    url: 'https://designed-to-scale.vercel.app/#/',
    tags: ['system-design', 'visualization', 'learning'],
  },
  {
    name: 'DevOps Daily',
    description: 'Collection of daily guides, cheat sheets, hands-on exercises, and real-world scenarios around DevOps and cloud engineering.',
    url: 'https://devops-daily.com/',
    tags: ['devops', 'learning'],
  },
  {
    name: 'Killercoda',
    description: 'Browser-based interactive lab environment for hands-on practice with Kubernetes, Docker, Linux, and DevOps scenarios.',
    url: 'https://killercoda.com/',
    tags: ['devops', 'learning'],
  },
  {
    name: 'Keploy',
    description: 'AI-powered API testing platform that automatically converts live network traffic into test cases and mock data.',
    url: 'https://keploy.io/',
    tags: ['testing', 'ai', 'tools'],
  },
  {
    name: 'mitmproxy',
    description: 'Open-source interactive HTTPS proxy for intercepting, inspecting, modifying, and replaying HTTP/HTTPS traffic.',
    url: 'https://www.mitmproxy.org/',
    tags: ['networking', 'security', 'tools'],
  },
  {
    name: 'Trivy',
    description: 'All-in-one open-source security scanner for detecting vulnerabilities (CVEs) in container images, filesystems, and IaC.',
    url: 'https://trivy.dev/',
    tags: ['security', 'devops', 'tools'],
  },
  {
    name: 'Coolify',
    description: 'Open-source, self-hostable alternative to Heroku, Netlify, and Vercel for deploying apps and databases on your own servers.',
    url: 'https://coolify.io/',
    tags: ['devops', 'tools'],
  },
  {
    name: 'Protocol Explorer',
    description: 'Visual and interactive explorer for understanding how various network protocols and data communications operate.',
    url: 'https://protocol-explorer-alpha.vercel.app/',
    tags: ['networking', 'visualization', 'learning'],
  },
  {
    name: 'AI Design Skills (Elaya Design)',
    description: 'Repository of structured skills and prompts designed to elevate UI/UX design output when collaborating with AI.',
    url: 'https://github.com/elayadesign/ai-design-skills',
    tags: ['ai', 'design'],
  },
  {
    name: 'ASCII Magic',
    description: 'Web-based tool for converting images or text into customizable ASCII character art with various styling options.',
    url: 'https://www.ascii-magic.com/',
    tags: ['ascii', 'design', 'tools'],
  },
  {
    name: 'SQL Murder Mystery (Knight Lab)',
    description: 'Interactive web-based detective game for learning and sharpening SQL query skills by solving a crime mystery.',
    url: 'https://mystery.knightlab.com/',
    tags: ['sql', 'learning'],
  },
  {
    name: 'Learn Harness Engineering (WalkingLabs)',
    description: 'Structured guide to learning harness engineering concepts for building, evaluating, and testing reliable AI systems.',
    url: 'https://walkinglabs.github.io/learn-harness-engineering/en/',
    tags: ['ai', 'testing', 'learning'],
  },
  {
    name: 'Learn Harness AI',
    description: 'Interactive learning resource focused on designing harnesses, evaluations, and orchestration workflows for AI agents.',
    url: 'https://learnharness.ai/',
    tags: ['ai', 'testing', 'learning'],
  },
  {
    name: 'Learn Arduino',
    description: 'Interactive learning platform for mastering electronics fundamentals, microcontrollers, and Arduino programming.',
    url: 'https://learn-arduino-red.vercel.app/',
    tags: ['hardware', 'learning'],
  },
  {
    name: 'Refero Design Styles',
    description: 'Curated collection of UI design style references and visual explorations from top digital products.',
    url: 'https://styles.refero.design/',
    tags: ['design', 'inspiration'],
  },
  {
    name: 'DesignMD Supply',
    description: 'Collection of ready-to-use design systems formatted in Markdown (`design.md`) so AI coding agents produce consistent UIs.',
    url: 'https://www.designmd.supply/',
    tags: ['ai', 'design', 'tools'],
  },
  {
    name: 'DesignMD.me',
    description: 'Directory and generator for `design.md` files to define design tokens, typography, and visual styles for AI tools.',
    url: 'https://designmd.me/',
    tags: ['ai', 'design', 'tools'],
  },
  {
    name: 'ThreeUI',
    description: 'Catalog gallery of ready-to-use 3D components and interactive interface elements from the ThreeUI ecosystem.',
    url: 'https://threeui.com/browse',
    tags: ['3d', 'ui-components', 'design'],
  },
  {
    name: 'Aceternity UI',
    description: 'Collection of modern UI components built with Tailwind CSS and Framer Motion featuring eye-catching animation effects.',
    url: 'https://ui.aceternity.com/',
    tags: ['ui-components', 'motion', 'design'],
  },
  {
    name: 'Design Prompts',
    description: 'Curated collection of design prompts for generating high-quality interfaces, illustrations, and visual systems via AI.',
    url: 'https://designprompts.dev/',
    tags: ['ai', 'design', 'inspiration'],
  },
  {
    name: 'Motion Sites',
    description: 'Inspiration gallery showcasing websites with top-tier micro-animations, smooth transitions, and motion design.',
    url: 'https://motionsites.ai/',
    tags: ['motion', 'design', 'inspiration'],
  },
  {
    name: 'Lenis',
    description: 'Lightweight, high-performance smooth scroll library for crafting fluid scrolling experiences on the web.',
    url: 'https://lenis.dev/',
    tags: ['motion', 'tools'],
  },
  {
    name: 'Unlumen UI',
    description: 'Modern UI component library featuring clean aesthetics and subtle interactions to speed up frontend development.',
    url: 'https://ui.unlumen.com/',
    tags: ['ui-components', 'design'],
  },
  {
    name: 'RetroUI',
    description: 'Retro and neobrutalism-styled UI component library built with React and Tailwind CSS for distinctive web interfaces.',
    url: 'https://retroui.io/',
    tags: ['ui-components', 'design'],
  },
  {
    name: 'ShaderGradient',
    description: 'Design tool for creating and exporting animated 3D shader-based gradient backgrounds for web and Figma.',
    url: 'https://shadergradient.co/',
    tags: ['3d', 'design', 'tools'],
  },
  {
    name: 'Dark Design',
    description: 'Curated inspiration gallery featuring the best dark-themed website designs from across the web.',
    url: 'https://www.dark.design/',
    tags: ['design', 'inspiration'],
  },
  {
    name: 'Minimal Gallery',
    description: 'Curated directory of minimalist websites that highlight typography, whitespace, and clean functionality.',
    url: 'https://minimal.gallery/',
    tags: ['design', 'inspiration'],
  },
  {
    name: 'Hallmark',
    description: 'Curated showcase of standout digital designs demonstrating high standards in aesthetics and user experience.',
    url: 'https://www.usehallmark.com/',
    tags: ['design', 'inspiration'],
  },
];
