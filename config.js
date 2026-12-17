const APP_CONFIG = {
  brandName: "NEXT LEVEL COMPUTER EDUCATION",
  tagline: "Learn. Create. Grow.",
  location: "Shivrampur, Chitrakoot, Uttar Pradesh, India",
  typingPortalUrl: "https://nextleveleducation.netlify.app/",
  supabaseUrl: "",
  supabaseAnonKey: "",
  storageKey: "nlce_institute_state_v2"
};

const DEFAULT_SETTINGS = {
  brandName: "NEXT LEVEL COMPUTER EDUCATION",
  tagline: "Learn. Create. Grow.",
  heroBadge: "Shivrampur, Chitrakoot • Practical Computer Training",
  heroTitle: "Build Practical Computer & Career Skills with Confidence",
  heroSubtitle: "Structured diplomas, accounting, typing, coding, and lab practice designed for students in Shivrampur, Chitrakoot, Uttar Pradesh.",
  aboutText: "NEXT LEVEL COMPUTER EDUCATION is dedicated to practical, concept-first computer education in Shivrampur, Chitrakoot, Uttar Pradesh. We focus on hands-on lab work, bilingual clarity, and steady skill growth.",
  labInfo: "Dedicated hands-on computer workstations with guided lab sessions, typing modules, and practical project assignments.",
  phone: "",
  email: "",
  address: "Shivrampur, Chitrakoot, Uttar Pradesh, India",
  whatsappUrl: "",
  mapsUrl: "",
  msmeCertified: true,
  msmeBadgeText: "MSME Registered Enterprise",
  msmeNumberNote: "Udyam / MSME details configurable in Admin Settings",
  isoCertified: true,
  isoBadgeText: "ISO 9001 Quality Management Aligned",
  certTitle: "CERTIFICATE OF COURSE COMPLETION",
  certBodyPrefix: "This is to certify that",
  certBodyMiddle: "has successfully completed the prescribed coursework and practical assessments for",
  signatoryName: "Director / Course Coordinator",
  signatoryTitle: "NEXT LEVEL COMPUTER EDUCATION",
  socialLinks: [
    { id: "soc-yt", platform: "YouTube", label: "YouTube Channel", url: "https://youtube.com", enabled: true },
    { id: "soc-ig", platform: "Instagram", label: "Instagram Page", url: "https://instagram.com", enabled: true },
    { id: "soc-wa", platform: "WhatsApp", label: "WhatsApp Updates", url: "https://whatsapp.com", enabled: true },
    { id: "soc-fb", platform: "Facebook", label: "Facebook Page", url: "https://facebook.com", enabled: false }
  ]
};

const INITIAL_COURSES = [
  { code: "ADCA", name: "ADCA – Advanced Diploma in Computer Applications", duration: "12 Months", eligibility: "10+2 Passed", fees: 8400, status: "Active", admissionOpen: true, category: "Diploma", description: "Comprehensive 1-year diploma covering computer fundamentals, office suite, accounting basics, and web essentials.", syllabus: "Computer Fundamentals, OS, MS Office, Tally/Accounting, Internet & Web Basics", subjects: ["Fundamentals & OS", "MS Word & Excel", "PowerPoint & Access", "Accounting & Web Basics"] },
  { code: "DCA", name: "DCA – Diploma in Computer Applications", duration: "6 Months", eligibility: "10th / 12th Passed", fees: 4800, status: "Active", admissionOpen: true, category: "Diploma", description: "Foundational diploma building practical skills in operating systems, office productivity, and digital tools.", syllabus: "Computer Basics, Windows, Word Processing, Spreadsheets, Presentations", subjects: ["Computer Fundamentals", "MS Word", "MS Excel", "MS PowerPoint"] },
  { code: "MDCA", name: "MDCA – Master Diploma in Computer Applications", duration: "15 Months", eligibility: "10+2 Passed", fees: 10500, status: "Active", admissionOpen: true, category: "Diploma", description: "Extended diploma covering office automation, financial accounting, database concepts, and web design.", syllabus: "Office Suite, Accounting, DBMS Concepts, HTML/CSS Basics, Project Work", subjects: ["Office Automation", "Accounting", "Database & SQL Basics", "Web Foundations"] },
  { code: "PGDCA", name: "PGDCA – Post Graduate Diploma in Computer Applications", duration: "12 Months", eligibility: "Graduation (Any Stream)", fees: 9600, status: "Active", admissionOpen: true, category: "Diploma", description: "Post-graduate diploma designed for graduates seeking structured IT, office, and software fundamentals.", syllabus: "IT Fundamentals, Office Systems, Database Management, Programming Logic", subjects: ["IT Architecture", "Office & Data Tools", "DBMS", "Programming Concepts"] },
  { code: "MDBA", name: "MDBA – Master Diploma in Business Administration", duration: "12 Months", eligibility: "10+2 / Graduate", fees: 9000, status: "Active", admissionOpen: true, category: "Management", description: "Practical business administration diploma covering business communication, office operations, and records.", syllabus: "Principles of Management, Business Communication, Office Operations, Record Keeping", subjects: ["Management Basics", "Business Communication", "Office Operations", "Commercial Records"] },
  { code: "TALLY-GST", name: "Tally Prime with GST", duration: "3 Months", eligibility: "Basic Accounting / 10+2", fees: 3600, status: "Active", admissionOpen: true, category: "Accounting", description: "Hands-on accounting training in ledgers, vouchers, inventory, invoicing, and GST return workflows.", syllabus: "Accounting Vouchers, Inventory, GST Setup, Billing, Reports", subjects: ["Company & Ledgers", "Voucher Entry", "Inventory Control", "GST Billing & Reports"] },
  { code: "FIN-ACC", name: "Financial Accounting", duration: "3 Months", eligibility: "Open to All", fees: 3000, status: "Active", admissionOpen: true, category: "Accounting", description: "Core accounting principles including journal entries, trial balance, profit & loss, and balance sheet.", syllabus: "Accounting Concepts, Journals, Ledgers, Trial Balance, Final Accounts", subjects: ["Accounting Rules", "Journal & Ledger", "Trial Balance", "Final Accounts"] },
  { code: "BASIC-COMP", name: "Basic Computer", duration: "2 Months", eligibility: "Beginner / Open to All", fees: 2000, status: "Active", admissionOpen: true, category: "Foundation", description: "Step-by-step introduction to computers, keyboard/mouse comfort, file management, and safe internet use.", syllabus: "Hardware/Software Basics, File Explorer, Notepad/WordPad, Internet Basics", subjects: ["PC Basics", "File Management", "Basic Editors", "Safe Internet"] },
  { code: "CCC-PREP", name: "CCC Preparation", duration: "3 Months", eligibility: "Open to All", fees: 3200, status: "Active", admissionOpen: true, category: "Exam Prep", description: "Structured preparation covering digital financial tools, libre/office suite, networking, and MCQ practice.", syllabus: "Intro to Computers, Networking, LibreOffice, Digital Finance, Cyber Security", subjects: ["Digital Literacy", "Office Suite", "Networks & Email", "MCQ Mock Tests"] },
  { code: "OLEVEL-PREP", name: "O Level Preparation", duration: "12 Months", eligibility: "10+2 or ITI / Equivalent", fees: 11000, status: "Active", admissionOpen: true, category: "Exam Prep", description: "Guided preparation for foundational IT concepts, web publishing, Python basics, and IoT fundamentals.", syllabus: "IT Tools, Web Design & Publishing, Python Programming, IoT Overview", subjects: ["IT Tools", "Web Publishing", "Python Basics", "Practical Lab"] },
  { code: "ADV-EXCEL", name: "Advanced Excel", duration: "2 Months", eligibility: "Basic Excel Knowledge", fees: 2500, status: "Active", admissionOpen: true, category: "Office Tools", description: "Formulas, lookup functions, conditional formatting, pivot tables, charts, and data cleanup workflows.", syllabus: "Logical & Lookup Functions, Pivot Tables, Data Validation, Dashboards", subjects: ["Formulas & Functions", "Pivot Tables", "Charts & Formatting", "Data Analysis"] },
  { code: "TYPING-HE", name: "Hindi and English Typing", duration: "3 Months", eligibility: "Open to All", fees: 2400, status: "Active", admissionOpen: true, category: "Typing", description: "Accuracy and speed building for English as well as Hindi typing workflows with regular timed drills.", syllabus: "Home Row Drills, Accuracy & Speed, Hindi Layout Practice, Timed Tests", subjects: ["English Speed & Accuracy", "Hindi Typing Practice", "Exam Drills", "Error Reduction"] },
  { code: "WEB-DES", name: "Web Designing – HTML, CSS, JavaScript", duration: "4 Months", eligibility: "Basic Computer Knowledge", fees: 5400, status: "Active", admissionOpen: true, category: "Development", description: "Build responsive web pages using semantic HTML5, modern CSS3 layouts, and interactive JavaScript.", syllabus: "HTML5 Structure, CSS3 Flexbox/Grid, Responsive Design, DOM & JS Logic", subjects: ["HTML5", "CSS3 & Responsive UI", "JavaScript Basics", "Mini Web Projects"] },
  { code: "GRAPH-DES", name: "Graphic Designing", duration: "3 Months", eligibility: "Basic Computer Knowledge", fees: 4500, status: "Active", admissionOpen: true, category: "Creative", description: "Visual design fundamentals, typography, color harmony, posters, banners, and print-ready layouts.", syllabus: "Design Principles, Typography & Color, Layout Composition, Branding Assets", subjects: ["Design Principles", "Typography & Color", "Social & Print Creatives", "Portfolio Practice"] },
  { code: "PROG-CCP", name: "Programming Fundamentals – C, C++ and Python", duration: "4 Months", eligibility: "10+2 / Beginner Logical", fees: 5600, status: "Active", admissionOpen: true, category: "Programming", description: "Core programming logic, variables, loops, functions, arrays, and problem solving in C, C++, and Python.", syllabus: "Algorithms & Flowcharts, C Programming, C++ OOP Basics, Python Syntax", subjects: ["C Fundamentals", "C++ Basics", "Python Programming", "Problem Solving"] },
  { code: "HW-NET", name: "Computer Hardware and Networking", duration: "3 Months", eligibility: "10th / 12th Passed", fees: 4800, status: "Active", admissionOpen: true, category: "Hardware & Net", description: "PC assembly, internal components, troubleshooting, BIOS/OS setup, and LAN/Wi-Fi networking basics.", syllabus: "PC Components, Troubleshooting, OS Installation, IP/LAN/Wi-Fi Basics", subjects: ["Hardware & Assembly", "OS & Troubleshooting", "Networking Basics", "Lab Diagnostics"] },
  { code: "DEO-OA", name: "Data Entry and Office Assistant", duration: "3 Months", eligibility: "10th Passed", fees: 3200, status: "Active", admissionOpen: true, category: "Office Tools", description: "Accurate data entry, document formatting, spreadsheet maintenance, email etiquette, and office support.", syllabus: "Data Accuracy, Word & Excel Workflows, Documentation, Office Communication", subjects: ["Data Entry Speed", "Document Formatting", "Spreadsheets", "Office Etiquette"] },
  { code: "DIGI-MKT", name: "Digital Marketing Fundamentals", duration: "3 Months", eligibility: "10+2 / Open to All", fees: 4200, status: "Active", admissionOpen: true, category: "Marketing", description: "Foundations of online visibility, search basics, content planning, social media campaigns, and analytics.", syllabus: "Digital Presence, Search & Content Basics, Social Campaigns, Basic Metrics", subjects: ["Digital Foundations", "Content & Search Basics", "Social Campaigns", "Campaign Review"] }
];
