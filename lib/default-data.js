/**
 * Complete A-Z Default Portfolio Schema & Seed Data for Khaled Bin A. Rob
 * Every field here is editable from the /admin panel.
 */

export function createDefaultPortfolioData() {
    return {
        meta: {
            siteTitle: 'Khaled Bin A. Rob — NOC Engineer, SQA & Full-Stack Developer',
            metaDescription: 'Khaled Bin A. Rob — NOC Professional with 3.5+ years of network operations experience, Software Tester at BornoSoft, BSc SWE (Cyber Security Major) student at DIU, Full-Stack Developer & Aspiring Penetration Tester.',
            logoPrimary: 'KHALED',
            logoAccent: '.ROB',
            defaultTheme: 'blue', // 16 curated palettes
            allowViewerThemeSwitch: false,
            backgroundMode: 'topology', // 10 visual engines
            backgroundIntensity: 'balanced', // 'subtle' | 'balanced' | 'intense'
            allowViewerModeSwitch: false,
            cursorTheme: 'aura', // 6 cursor styles
            enableTextDecrypt: true,
            showTelemetryHud: true,
            enable3dCards: true,
            enableSoundFx: false,
            soundPack: 'obsidian-glass', // 'obsidian-glass' | 'cyber-ops' | 'mech-tactile' | 'synth-neon' | 'stealth-sonar' | 'matrix-modem' | 'zen-chime'
            soundVolume: 'balanced', // 'subtle' | 'balanced' | 'crisp'
            soundOnHover: true,
            soundOnTyping: true,
            footerCopyright: 'Khaled Bin A. Rob. All rights reserved.',
            footerStatusText: 'ONLINE'
        },
        sections: {
            showStats: true,
            showTerminal: true,
            showPortraitBadges: true,
            showAbout: true,
            showCapabilities: true,
            showSkills: true,
            showLanguages: true,
            showCertifications: true,
            showProjects: true,
            showContact: true
        },
        media: {
            avatarUrl: 'profile.jpg',
            cvUrl: 'My%20CV.pdf',
            cvDownloadName: 'Khaled_Bin_A_Rob_CV.pdf',
            avatarUpdatedAt: null,
            cvUpdatedAt: null
        },
        hero: {
            statusText: 'ONLINE // OPEN TO OPPORTUNITIES',
            greeting: "Hi, I'm",
            namePlain: 'Khaled',
            nameGradient: 'Bin A. Rob',
            terminalHost: 'khaled@midnight-ops:~',
            terminalBootLine1: 'Profile loaded: Khaled Bin A. Rob (Dhaka, BD)',
            terminalBootLine2: 'Active role: Software Tester @ BornoSoft | 3.5+ yrs NOC',
            roles: [
                'NOC Operations Engineer',
                'Software Tester (SQA) @ BornoSoft',
                'Full-Stack MERN Developer',
                'Aspiring Penetration Tester',
                'Aspiring DevOps Engineer'
            ],
            description: 'Network engineer with 3.5+ years in NOC operations, real-time monitoring, and incident response. Currently working as a Software Tester at BornoSoft while pursuing a B.Sc. in SWE (Cyber Security Major) at DIU — bridging infrastructure reliability, software quality, full-stack development, and ethical hacking.',
            locationTag: 'DHAKA, BD',
            badgeTopTitle: '3.5+ Years',
            badgeTopSub: 'NOC Operations',
            badgeTopIcon: 'fas fa-shield-halved',
            badgeBottomTitle: 'SQA Tester',
            badgeBottomSub: '@ BornoSoft',
            badgeBottomIcon: 'fas fa-bug-slash',
            stats: [
                { value: 3.5, suffix: '+', decimals: 1, label: 'Years in NOC & Ops' },
                { value: 2, suffix: '', decimals: 0, label: 'Industry Roles' },
                { value: 3, suffix: '+', decimals: 0, label: 'Featured Projects' },
                { value: 5, suffix: '', decimals: 0, label: 'Languages Spoken' }
            ]
        },
        about: {
            eyebrow: '01 // SYSTEM_INFO',
            titlePlain: 'About &',
            titleGradient: 'Journey',
            subtitle: 'Combining real-world network operations experience with software quality engineering, software engineering fundamentals, and a security-first mindset.',
            headline: 'Engineering resilient systems from network layer to user experience.',
            bioParagraph1: 'I am a dedicated technologist with over 3.5 years of hands-on experience maintaining ISP network stability, responding to incidents, and troubleshooting complex infrastructure issues. Currently working as a Software Tester at BornoSoft while pursuing my B.Sc. in Software Engineering (Cyber Security Major) at Daffodil International University.',
            bioParagraph2: 'Beyond operations and quality assurance, I build full-stack web applications and desktop utilities, with a deep passion for Ethical Hacking, DevOps automation, and Artificial Intelligence.',
            metaRows: [
                { icon: 'fas fa-map-marker-alt', label: 'Location', value: 'Ashulia, Savar, Dhaka (1349)' },
                { icon: 'fas fa-briefcase', label: 'Current Role', value: 'Software Tester @ BornoSoft' },
                { icon: 'fas fa-graduation-cap', label: 'Education', value: 'B.Sc. Software Eng. (Cyber Security) @ DIU' },
                { icon: 'fas fa-crosshairs', label: 'Focus Areas', value: 'Pentesting, DevOps, AI & SQA' }
            ],
            timeline: [
                {
                    id: 'exp-bornosoft',
                    type: 'work',
                    badge: 'Experience',
                    date: 'Feb 2026 — Present',
                    title: 'Software Tester',
                    org: 'BornoSoft',
                    orgUrl: 'https://bornosoftnr.com/',
                    location: 'Savar, Dhaka',
                    description: 'Executing structured functional & regression testing, identifying edge-case defects, and partnering with developers to ensure high-quality releases.',
                    marker: 'active'
                },
                {
                    id: 'edu-diu',
                    type: 'education',
                    badge: 'Education',
                    date: 'Jun 2023 — Present',
                    title: 'B.Sc. in Software Engineering (Cyber Security Major)',
                    org: 'Daffodil International University',
                    orgUrl: 'https://www.daffodilvarsity.edu.bd/',
                    location: 'CGPA: 3.20',
                    description: 'Majoring in Cyber Security alongside algorithms, operating systems, computer networks, machine learning, deep learning, and software engineering.',
                    marker: 'secondary'
                },
                {
                    id: 'exp-explore',
                    type: 'work',
                    badge: 'Experience',
                    date: 'Dec 2019 — Jun 2023',
                    title: 'Network Operator (NOC)',
                    org: 'Explore Online ISP',
                    orgUrl: 'https://www.exploreonlinebd.net/',
                    location: 'Mohammadpur, Dhaka',
                    description: '3.5+ years managing live ISP network monitoring, proactive incident response, routing & connectivity troubleshooting, and customer escalation support.',
                    marker: 'default'
                },
                {
                    id: 'edu-hdc',
                    type: 'education',
                    badge: 'Education',
                    date: 'May 2018 — Jun 2020',
                    title: 'Higher Secondary Certificate (HSC — Science)',
                    org: 'Haziganj Degree College',
                    orgUrl: 'https://www.hajigonjdc.edu.bd/',
                    location: 'GPA: 3.92',
                    description: 'Built a strong analytical foundation in mathematics, physics, and information technology.',
                    marker: 'default'
                }
            ]
        },
        capabilities: {
            eyebrow: '02 // CORE_CAPABILITIES',
            titlePlain: 'What I',
            titleGradient: 'Bring',
            subtitle: 'A multidisciplinary skill set uniting reliable infrastructure operations, rigorous quality testing, and modern software development.',
            items: [
                {
                    id: 'cap-noc',
                    icon: 'fas fa-network-wired',
                    accent: 'primary',
                    title: 'NOC & Network Operations',
                    description: 'Proactive network monitoring, fault isolation, bandwidth & uptime optimization, and rapid incident response honed over 3.5+ years in ISP operations.',
                    bullets: [
                        '24/7 Monitoring & Incident Triage',
                        'Troubleshooting & Root Cause Analysis',
                        'Infrastructure Stability & Support'
                    ]
                },
                {
                    id: 'cap-sqa',
                    icon: 'fas fa-vial-circle-check',
                    accent: 'secondary',
                    title: 'Software Quality Assurance',
                    description: 'Systematic software validation, exploratory bug hunting, regression verification, and detailed defect reporting to ship dependable applications.',
                    bullets: [
                        'Test Case Design & Execution',
                        'Functional & UI/UX Verification',
                        'Bug Tracking & Quality Sign-Off'
                    ]
                },
                {
                    id: 'cap-dev',
                    icon: 'fas fa-layer-group',
                    accent: 'mid',
                    title: 'Full-Stack Development',
                    description: 'Building responsive web platforms with the MERN stack and high-efficiency desktop utilities in C with clean APIs and structured data models.',
                    bullets: [
                        'MERN Stack & RESTful APIs',
                        'Authentication & QR Workflows',
                        'C Systems & File I/O Applications'
                    ]
                },
                {
                    id: 'cap-sec',
                    icon: 'fas fa-user-shield',
                    accent: 'emerald',
                    title: 'Security & Hardening',
                    description: 'Aspiring penetration tester focused on identifying vulnerabilities early, hardening Linux environments, and integrating security into DevOps workflows.',
                    bullets: [
                        'Ethical Hacking & Security Mindset',
                        'OS & Network Hardening',
                        'DevOps & AI Security Exploration'
                    ]
                }
            ]
        },
        skills: {
            eyebrow: '04 // SKILL_MATRIX',
            titlePlain: 'Technical',
            titleGradient: 'Arsenal',
            subtitle: 'Core domains, security & AI specializations, spoken languages, and academic competition milestones.',
            coreStack: [
                'Winbox & OLT Config',
                'Cisco Packet Tracer',
                'Billing Server',
                'Wireshark',
                'Burp Suite',
                'Nmap & Nikto',
                'SQLmap',
                'Metasploit',
                'Autopsy',
                'OWASP Top 10',
                'PyTorch & Pandas',
                'Computer Vision',
                'Deep Learning',
                'MERN & REST API',
                'C Programming',
                'SQA Testing'
            ],
            specializations: [
                {
                    icon: 'fas fa-terminal',
                    title: 'Ethical Hacking & Pentesting',
                    description: 'Security assessment, network defense, vulnerability analysis, and hardened Linux workflows.'
                },
                {
                    icon: 'fas fa-brain',
                    title: 'Artificial Intelligence & ML',
                    description: 'Machine learning foundations, intelligent automation, and data-driven problem solving.'
                },
                {
                    icon: 'fas fa-gears',
                    title: 'DevOps & Reliability',
                    description: 'Bridging NOC operational discipline with modern deployment, monitoring, and automation.'
                }
            ],
            languages: [
                { name: 'Bangla', nativeScript: 'বাংলা', langCode: 'bn', cefr: 'C2', percent: 100, tier: 'Native', tierStyle: 'native' },
                { name: 'English', nativeScript: 'Global Tech', langCode: 'en', cefr: 'C1', percent: 85, tier: 'Professional', tierStyle: 'pro' },
                { name: 'Arabic', nativeScript: 'العربية', langCode: 'ar', cefr: 'B2', percent: 70, tier: 'Working', tierStyle: 'working' },
                { name: 'Hindi', nativeScript: 'हिन्दी', langCode: 'hi', cefr: 'B1', percent: 65, tier: 'Conversational', tierStyle: 'conv' },
                { name: 'Urdu', nativeScript: 'اردو', langCode: 'ur', cefr: 'B1', percent: 60, tier: 'Conversational', tierStyle: 'conv' }
            ],
            certifications: [
                {
                    icon: 'fas fa-certificate',
                    accent: 'primary',
                    title: 'Cybersecurity & Ethical Hacking',
                    org: 'Certification • Ostad',
                    description: 'Hands-on training covering vulnerability assessment, OWASP Top 10, network security, and ethical penetration testing.'
                },
                {
                    icon: 'fas fa-bug',
                    accent: 'emerald',
                    title: 'Intro to Hacking & Bug Bounty',
                    org: 'Certification • Ostad',
                    description: 'Practical reconnaissance, web exploitation fundamentals, Burp Suite workflows, and responsible vulnerability reporting.'
                },
                {
                    icon: 'fas fa-trophy',
                    accent: 'warm',
                    title: 'Idea Poster Presentation',
                    org: 'Award • Data Science Club, DIU',
                    description: 'Presented data-driven innovation and problem-solving architecture at Daffodil International University.'
                },
                {
                    icon: 'fas fa-robot',
                    accent: 'secondary',
                    title: 'Robo Soccer Competition',
                    org: 'Award • BUET Robotics Club',
                    description: 'Competed in robotics engineering, hardware control, and real-time arena strategy at BUET.'
                }
            ]
        },
        projects: {
            eyebrow: '03 // PROJECT_REPOSITORY',
            titlePlain: 'Featured',
            titleGradient: 'Projects',
            items: [
                {
                    id: 'barter',
                    title: 'BARTER',
                    subtitle: 'Skill Exchange Platform',
                    modalSubtitle: 'Decentralized Peer-to-Peer Skill Exchange Platform',
                    category: 'fullstack',
                    badge: 'Full Stack',
                    banner: 'primary',
                    icon: 'fas fa-exchange-alt',
                    imageUrl: '',
                    summary: 'A decentralized peer-to-peer skill-sharing platform built on the MERN stack, enabling people to trade skills directly without currency intermediaries.',
                    description: 'BARTER empowers individuals to exchange expertise directly without monetary barriers. Users list skills they offer, discover skills they want to learn, and match seamlessly through a structured peer-to-peer workflow.',
                    highlights: [
                        'Full MERN architecture with modular REST API endpoints and schema validation',
                        'Peer-to-peer skill discovery, user profile matching, and exchange request flows',
                        'Responsive React interface designed for smooth onboarding and session tracking',
                        'Zero-currency barter model built to promote community learning and collaboration'
                    ],
                    tech: ['MongoDB', 'Express', 'React', 'Node.js', 'REST API'],
                    url: 'https://barter-nvob4yher-rob2305341207-gifs-projects.vercel.app/',
                    ctaLabel: 'Live Demo'
                },
                {
                    id: 'shopper',
                    title: 'SHOPPER',
                    subtitle: 'Retail Billing Software',
                    modalSubtitle: 'Lightweight Retail Billing & Accounting Software',
                    category: 'systems',
                    badge: 'Systems / C',
                    banner: 'secondary',
                    icon: 'fas fa-calculator',
                    imageUrl: '',
                    summary: 'Lightweight, ultra-fast desktop accounting and invoicing solution engineered for retail environments using pure C and persistent file I/O.',
                    description: 'SHOPPER is a fast, low-overhead desktop billing and inventory utility written in pure C for retail shopkeepers who need reliable point-of-sale accounting even on minimal hardware.',
                    highlights: [
                        'Engineered in pure C with deterministic memory handling and instant CLI execution',
                        'Persistent binary/text File I/O storage for product catalogs, invoices, and sales records',
                        'Automated bill generation, item lookup, totals, and daily transaction summaries',
                        'Zero external runtime dependencies — runs smoothly on lightweight desktop systems'
                    ],
                    tech: ['C Language', 'Desktop CLI', 'File I/O', 'Data Structures'],
                    url: 'https://github.com/rob2305341207',
                    ctaLabel: 'GitHub'
                },
                {
                    id: 'onudaan',
                    title: 'ONUDAAN',
                    subtitle: 'Beneficiary Verification',
                    modalSubtitle: 'QR-Based Beneficiary Verification & Story Tracking',
                    category: 'fullstack',
                    badge: 'Full Stack',
                    banner: 'mid',
                    icon: 'fas fa-qrcode',
                    imageUrl: '',
                    summary: 'QR-based beneficiary management platform designed for transparent identity verification, fraud prevention, and community story tracking.',
                    description: 'ONUDAAN brings transparency and accountability to charitable aid distribution by combining secure authentication, unique QR identity verification, and verified beneficiary story tracking.',
                    highlights: [
                        'Unique QR code generation & scanning workflow to verify beneficiary identities quickly',
                        'Role-based authentication to safeguard sensitive beneficiary records and distribution logs',
                        'Full-stack MERN backend ensuring transparent tracking from onboarding to aid delivery',
                        'Designed to prevent duplicate claims and strengthen donor trust through verified stories'
                    ],
                    tech: ['MERN Stack', 'QR Verification', 'Auth', 'Security'],
                    url: 'https://github.com/rob2305341207',
                    ctaLabel: 'GitHub'
                }
            ]
        },
        contact: {
            eyebrow: '05 // ESTABLISH_CONNECTION',
            titlePlain: "Let's",
            titleGradient: 'Connect',
            subtitle: 'Open for NOC & DevOps roles, SQA opportunities, full-stack collaboration, and cybersecurity projects.',
            heading: 'Initiate Communication',
            intro: 'Prefer a direct conversation? Reach out via email, phone, or send a direct message using the form. Every message is delivered straight to my inbox.',
            location: 'Ashulia, Savar, Dhaka (1349)',
            locationMapUrl: 'https://www.google.com/maps/place/Ashulia/@23.8975069,90.3104232,14.3z/data=!4m6!3m5!1s0x3755c25a71cf5873:0xd64e6f32619e3132!8m2!3d23.8977614!4d90.3307129!16s%2Fg%2F11bxdt4l_v',
            phone: '+880 1608-253426',
            email: 'khaledbinarob@gmail.com',
            socials: [
                { name: 'GitHub', icon: 'fab fa-github', url: 'https://github.com/rob2305341207' },
                { name: 'LinkedIn', icon: 'fab fa-linkedin-in', url: 'https://www.linkedin.com/in/khaled-bin-a-rob-2178a1277/' },
                { name: 'X (Twitter)', icon: 'fab fa-x-twitter', url: 'https://x.com/EurovanN8531' },
                { name: 'Facebook', icon: 'fab fa-facebook-f', url: 'https://www.facebook.com/fahim.muntasir.597481/' }
            ]
        }
    };
}
