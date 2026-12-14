import type { PhishingScenario } from '../types';

export const PAPER_METADATA = {
  title: 'AI-Powered Security Operations Center: Intelligent Cyber Threat Detection Using Machine Learning',
  author: 'Mr. Bhushankumar Lahanu Kshirsagar',
  program: 'SY.MSC (Computer Application)',
  institution: 'Sahakar Maharshi Bhausaheb Santuji Thorat Arts, Science & Commerce College, Sangamner',
  location: 'Sangamner, Tal- Sangamner, Dist- Ahilyanagar, India',
  email: 'bhushankshirsagar950@gmail.com',
  pdfPath: '/assets/aistudio/research_paper_0c012993.pdf',
  keywords: [
    'Artificial Intelligence',
    'Cybersecurity',
    'Security Operations Center',
    'Machine Learning',
    'Intrusion Detection',
    'CICIDS2017',
    'Network Traffic',
    'False Positive Rate',
  ],
};

export interface SocPipelineNode {
  id: string;
  stage: string;
  title: string;
  subtitle: string;
  description: string;
  signals: string[];
  paperPrinciple: string;
}

export const SOC_PIPELINE_NODES: SocPipelineNode[] = [
  {
    id: 'sources',
    stage: '01. Telemetry Sources',
    title: 'Network, Endpoints & Cloud Apps',
    subtitle: 'Firewalls, routers, servers, and campus identity logs',
    description:
      'Modern colleges and enterprises rely on interconnected computers, networks, cloud services, and digital portals. When students or staff encounter phishing or unauthorized access, raw events originate across firewalls, endpoints, and identity services.',
    signals: ['Firewall & router flow records', 'Endpoint process & email client logs', 'Cloud SSO & LMS authentication events'],
    paperPrinciple: 'Raw event volume and speed make purely manual review impractical.',
  },
  {
    id: 'siem',
    stage: '02. Log Collection',
    title: 'SIEM / Event Normalization',
    subtitle: 'Centralized aggregation & feature extraction',
    description:
      'Security Information and Event Management (SIEM) platforms collect, normalize, and organize heterogeneous security records into structured flow and behavioral features.',
    signals: ['Connection duration & protocol type', 'Packet counts & byte volumes', 'Flow behavior & authentication context'],
    paperPrinciple: 'Feature preparation and data quality strongly shape downstream model reliability.',
  },
  {
    id: 'ml',
    stage: '03. ML Analysis',
    title: 'Supervised Classification',
    subtitle: 'Decision Tree · Random Forest · Logistic Regression',
    description:
      'Supervised models learn statistical relationships between labelled historical records (such as CICIDS2017 network-flow features) and known benign or attack classes to score new incoming records.',
    signals: ['Decision Tree rule partitions', 'Random Forest multi-tree ensemble', 'Logistic Regression baseline probability'],
    paperPrinciple: 'No single classifier is declared universally superior across all SOC environments.',
  },
  {
    id: 'priority',
    stage: '04. Alert Priority',
    title: 'Risk & Suspicious Activity Triage',
    subtitle: 'Support prioritization without blind automation',
    description:
      'Instead of flooding analysts with flat rule triggers or automatically blocking legitimate bursts (like large academic file transfers), ML outputs rank events by likelihood so analysts focus where risk is highest.',
    signals: ['Precision vs Recall balance', 'False Positive Rate control', 'Contextual anomaly score'],
    paperPrinciple: 'A model alert is a prioritization signal, not proof that an incident has occurred.',
  },
  {
    id: 'analyst',
    stage: '05. Human Oversight',
    title: 'SOC Analyst Review & Response',
    subtitle: 'Context verification, escalation, or closure',
    description:
      'Human analysts correlate prioritized alerts with endpoint logs, firewall records, and user identity context—confirming true phishing/intrusion incidents or closing benign false positives before incident response.',
    signals: ['Cross-check identity & endpoint evidence', 'Escalate verified threats', 'Close benign anomalies & feed back review'],
    paperPrinciple: 'Machine learning serves as decision support rather than a replacement for human investigation.',
  },
];

export interface ClassifierComparisonItem {
  name: string;
  reference: string;
  mechanism: string;
  socInterpretation: string;
  strength: string;
  caution: string;
}

export const CLASSIFIER_COMPARISON: ClassifierComparisonItem[] = [
  {
    name: 'Decision Tree',
    reference: 'Quinlan (1986) [5]',
    mechanism: 'Uses a sequential hierarchy of feature-based conditions to partition traffic and reach a class prediction.',
    socInterpretation: 'Its rule-like conditional structure is comparatively transparent and easier for SOC analysts to inspect.',
    strength: 'Clear human-readable decision paths for explaining why an alert was flagged.',
    caution: 'An overly deep tree can overfit historical training traffic and generalize poorly to live networks.',
  },
  {
    name: 'Random Forest',
    reference: 'Breiman (2001) [4]',
    mechanism: 'Combines predictions from an ensemble of multiple decision trees to produce a collective classification.',
    socInterpretation: 'Captures complex nonlinear feature relationships while reducing reliance on any single tree.',
    strength: 'More resilient against single-tree variance across multi-dimensional network-flow features.',
    caution: 'Requires greater computational resources and is less directly transparent than a single shallow tree.',
  },
  {
    name: 'Logistic Regression',
    reference: 'Hosmer, Lemeshow & Sturdivant (2013) [6]',
    mechanism: 'Statistical classification technique that estimates the probability of class membership from input features.',
    socInterpretation: 'Provides an interpretable, fast statistical baseline for binary malicious-vs-benign prioritization.',
    strength: 'Simple baseline benchmark for calibrating probability thresholds in alert triage.',
    caution: 'Complex nonlinear attack patterns may require careful feature engineering and preprocessing.',
  },
];

export const PAPER_OBJECTIVES = [
  'Study the role and responsibilities of a Security Operations Center (SOC) in cyber threat monitoring.',
  'Understand how artificial intelligence and machine learning support network intrusion detection.',
  'Examine the CICIDS2017 dataset as a secondary-source example of labelled network-flow data.',
  'Review the working principles of Decision Tree, Random Forest, and Logistic Regression classifiers.',
  'Analyze the importance of Accuracy, Precision, Recall, F1-score, and False Positive Rate in intrusion detection.',
  'Understand how false-positive and false-negative alerts affect SOC investigation activities.',
  'Identify dataset limitations and practical considerations for responsible ML adoption.',
];

export const PAPER_FINDINGS = [
  'A SOC must manage large volumes of security events, making alert prioritization an essential operational requirement.',
  'Machine-learning classifiers learn patterns from labelled network-flow data to help flag potentially malicious activity.',
  'Decision Tree, Random Forest, and Logistic Regression represent distinct modeling paradigms for intrusion detection.',
  'Accuracy alone is insufficient when classes are imbalanced; Precision, Recall, F1-score, and False Positive Rate give complementary insight.',
  'False positives increase analyst workload and drive alert fatigue, whereas false negatives allow malicious activity to remain undetected.',
  'Dataset quality, representativeness, duplicate records, and leakage prevention strongly determine evaluation reliability.',
  'Benchmark dataset performance (e.g., CICIDS2017) cannot automatically be treated as live organizational network performance.',
  'ML predictions are most effective as decision-support signals combined with firewall, endpoint, identity, and human investigation.',
];

export const PAPER_SUGGESTIONS = [
  'Treat machine-learning alerts as indicators for investigation rather than automatic confirmation of an incident.',
  'Report Precision, Recall, F1-score, and False Positive Rate alongside Accuracy in every intrusion-detection evaluation.',
  'Document dataset versions, label mappings, feature selection, preprocessing, and model settings for reproducibility.',
  'Strictly separate training and testing data while checking for duplicate rows and target data leakage.',
  'Validate models across different time periods and campus/enterprise environments before operational deployment.',
  'Maintain human SOC analyst oversight and correlate ML scores with endpoint, firewall, identity, and SIEM evidence.',
  'Continuously monitor shifting network behavior and phishing/attack techniques, periodically reviewing model drift.',
  'Explore multi-class attack classification, explainable AI (XAI), and controlled SIEM integration in future empirical work.',
];

export const PAPER_REFERENCES = [
  'I. Sharafaldin, A. H. Lashkari, and A. A. Ghorbani, "Toward Generating a New Intrusion Detection Dataset and Intrusion Traffic Characterization," ICISSP, pp. 108–116, 2018.',
  'Z. K. Maseer et al., "Benchmarking of Machine Learning for Anomaly Based Intrusion Detection Systems in the CICIDS2017 Dataset," IEEE Access, 2021.',
  'G. Engelen, V. Rimmer, and W. Joosen, "Troubleshooting an Intrusion Detection Dataset: The CICIDS2017 Case Study," IEEE SPW, pp. 7–12, 2021.',
  'L. Breiman, "Random Forests," Machine Learning, vol. 45, pp. 5–32, 2001.',
  'J. R. Quinlan, "Induction of Decision Trees," Machine Learning, vol. 1, pp. 81–106, 1986.',
  'D. W. Hosmer, S. Lemeshow, and R. X. Sturdivant, Applied Logistic Regression, 3rd ed., Wiley, 2013.',
  'F. Pedregosa et al., "Scikit-learn: Machine Learning in Python," JMLR, vol. 12, pp. 2825–2830, 2011.',
  'W. McKinney, "Data Structures for Statistical Computing in Python," SciPy, pp. 56–61, 2010.',
  'Canadian Institute for Cybersecurity, "Intrusion Detection Evaluation Dataset (CICIDS2017)," University of New Brunswick.',
  'Scikit-learn Developers, "Scikit-learn: Machine Learning in Python," Official Documentation.',
  'Python Software Foundation, "Python 3 Official Documentation."',
];

export const PHISHING_SCENARIOS: PhishingScenario[] = [
  {
    id: 'exam-fee-lure',
    title: 'Urgent Semester Exam Fee & Hall Ticket Suspension',
    category: 'Credential & Financial Phishing',
    senderName: 'College Examination Cell',
    senderEmail: 'exam-desk@smbst-portal-verify.com',
    replyToEmail: 'payments-urgent@mail-relay-service.net',
    subject: 'FINAL NOTICE: Exam Hall Ticket Blocked — Verify Fee Receipt Within 2 Hours',
    timestamp: 'Today, 09:14 AM',
    bodyParagraphs: [
      'Dear Student,',
      'Due to a server reconciliation error, your current semester examination fee record shows as unpaid. Your hall ticket will be automatically suspended at 12:00 PM today unless you re-validate your student portal credentials and UPI/card reference.',
      'Click the verification portal link below immediately to prevent academic debarment.',
    ],
    ctaLabel: 'Verify Hall Ticket Now',
    displayedUrl: 'https://portal.smbstcollege.edu/exam-verify',
    actualTargetUrl: 'https://smbst-portal-verify.com/auth/login?ref=urgent92',
    isPhishing: true,
    indicators: [
      {
        id: 'ind-1',
        label: 'Lookalike external domain',
        detail: 'Sender uses smbst-portal-verify.com instead of the official college domain, with an unrelated reply-to address.',
        severity: 'suspicious',
      },
      {
        id: 'ind-2',
        label: 'Artificial 2-hour deadline',
        detail: 'High-pressure fear of hall-ticket suspension discourages students from verifying with the registrar.',
        severity: 'suspicious',
      },
      {
        id: 'ind-3',
        label: 'Mismatched hyperlink destination',
        detail: 'Displayed link pretends to point to portal.smbstcollege.edu while the actual destination routes to a credential-harvesting host.',
        severity: 'suspicious',
      },
    ],
    explanation:
      'This is a classic campus credential-and-payment phishing lure. Attackers exploit exam-season anxiety using lookalike domains and mismatched anchor text.',
    socTelemetryNote:
      'SOC Signal: Outbound HTTP POST to newly registered domain + impossible-travel login attempt triggers SIEM identity correlation.',
  },
  {
    id: 'internship-pdf-lure',
    title: 'Unverified Paid Summer Internship Offer Attachment',
    category: 'Spear-Phishing & Malware Delivery',
    senderName: 'Campus Placement Coordinator',
    senderEmail: 'hr-onboarding@techcorp-careers-india.org',
    replyToEmail: 'hr-onboarding@techcorp-careers-india.org',
    subject: 'Shortlisted: Stipend ₹25,000/mo Software Intern — Sign Joining Form',
    timestamp: 'Today, 11:42 AM',
    bodyParagraphs: [
      'Congratulations! Your academic profile was shortlisted for our remote summer engineering cohort with a ₹25,000 monthly stipend.',
      'Please open the attached onboarding package and sign in with your college Microsoft/Google account to confirm your interview slot before 5:00 PM.',
    ],
    ctaLabel: 'Download Offer & Login',
    displayedUrl: 'https://docs.techcorp-careers-india.org/offer-2026',
    actualTargetUrl: 'http://198.51.100.44/redirect/sso-harvest',
    attachmentName: 'Internship_Offer_Letter.pdf.html',
    isPhishing: true,
    indicators: [
      {
        id: 'ind-4',
        label: 'Double-extension HTML smuggling attachment',
        detail: 'Internship_Offer_Letter.pdf.html masquerades as a PDF document while executing an embedded HTML login form locally.',
        severity: 'suspicious',
      },
      {
        id: 'ind-5',
        label: 'Raw IP HTTP target URL',
        detail: 'Link points to an unencrypted raw IPv4 address rather than an authenticated corporate careers domain.',
        severity: 'suspicious',
      },
    ],
    explanation:
      'Students actively seeking internships frequently fall for double-extension files (.pdf.html) and unsolicited high-stipend lures requesting campus SSO credentials.',
    socTelemetryNote:
      'SOC Signal: Endpoint detection flags browser rendering local .html credential harvester + suspicious outbound flow features (byte ratio & destination IP).',
  },
  {
    id: 'legit-lms-notice',
    title: 'Official Semester Timetable & Practical Schedule Update',
    category: 'Verified Academic Communication',
    senderName: 'Department of Computer Science',
    senderEmail: 'academics@smbstcollege.edu.in',
    replyToEmail: 'academics@smbstcollege.edu.in',
    subject: 'Updated SY.MSc Computer Application Lab Timetable — Semester IV',
    timestamp: 'Yesterday, 04:20 PM',
    bodyParagraphs: [
      'Dear SY.MSc Students,',
      'The revised practical laboratory schedule for Semester IV has been uploaded to the official institutional LMS noticeboard. No password re-entry or payment action is required.',
      'Please check the timetable directly via your bookmarked campus LMS portal or the department noticeboard.',
    ],
    ctaLabel: 'Open Campus Noticeboard',
    displayedUrl: 'https://lms.smbstcollege.edu.in/notices/sem-iv-lab',
    actualTargetUrl: 'https://lms.smbstcollege.edu.in/notices/sem-iv-lab',
    isPhishing: false,
    indicators: [
      {
        id: 'ind-6',
        label: 'Exact domain alignment',
        detail: 'Sender, reply-to, displayed URL, and actual destination all match the official institutional domain (smbstcollege.edu.in).',
        severity: 'verified',
      },
      {
        id: 'ind-7',
        label: 'No credential urgency or pressure',
        detail: 'Encourages accessing via bookmarked portal and never asks for passwords, OTPs, or urgent fees.',
        severity: 'verified',
      },
    ],
    explanation:
      'This is a legitimate academic announcement. Correctly distinguishing benign campus communications prevents false-positive alert fatigue for IT/SOC teams.',
    socTelemetryNote:
      'SOC Signal: Validated SPF/DKIM institutional mail signature — classifying this accurately protects Precision and lowers False Positive Rate.',
  },
  {
    id: 'mfa-fatigue-lure',
    title: 'Campus Email Storage Full & MFA Reset Trap',
    category: 'Account Takeover / MFA Phishing',
    senderName: 'IT Helpdesk Support',
    senderEmail: 'support-desk@campus-quota-alert.info',
    replyToEmail: 'reset-help@campus-quota-alert.info',
    subject: 'Action Required: 99.4% Mailbox Quota Reached — Deactivation Pending',
    timestamp: '2 days ago',
    bodyParagraphs: [
      'Your student mailbox has exceeded 99.4% capacity. Incoming assignment notifications and scholarship emails are currently queued.',
      'Approve the MFA prompt sent to your phone or log in below to expand your institutional mailbox to 100 GB immediately.',
    ],
    ctaLabel: 'Expand Mailbox Quota',
    displayedUrl: 'https://mail.smbstcollege.edu.in/quota-upgrade',
    actualTargetUrl: 'https://campus-quota-alert.info/oauth-consent',
    isPhishing: true,
    indicators: [
      {
        id: 'ind-8',
        label: 'Suspicious .info domain & OAuth consent path',
        detail: 'Uses an unrelated .info domain attempting to capture OAuth tokens or trick the student into approving an attacker MFA push.',
        severity: 'suspicious',
      },
      {
        id: 'ind-9',
        label: 'Unsolicited MFA approval request',
        detail: 'Attackers trigger login prompts and ask students to blindly tap "Approve" under the guise of expanding storage.',
        severity: 'suspicious',
      },
    ],
    explanation:
      'Never approve an unexpected MFA notification or grant third-party OAuth permissions from an email link. Always inspect the domain in the browser address bar.',
    socTelemetryNote:
      'SOC Signal: Multiple failed MFA pushes followed by OAuth token grant from unfamiliar ASN creates a high-priority SIEM identity alert.',
  },
];

export const STUDENT_HYGIENE_CHECKLIST = [
  {
    id: 'hyg-1',
    title: 'Inspect the full sender domain, not the display name',
    detail: 'Display names like "College Examination Cell" can be spoofed in seconds; check the domain after "@" and the Reply-To header.',
  },
  {
    id: 'hyg-2',
    title: 'Hover links and verify HTTPS destination hosts',
    detail: 'Ignore anchor text that looks like a university URL; inspect the real destination domain before clicking.',
  },
  {
    id: 'hyg-3',
    title: 'Use phishing-resistant MFA and never approve unexpected prompts',
    detail: 'If an MFA push arrives when you did not initiate a login, deny it immediately and change your password.',
  },
  {
    id: 'hyg-4',
    title: 'Treat artificial 2-hour deadlines and scholarship/fee panic as red flags',
    detail: 'Verify fee, grade, or scholarship notices by typing your bookmarked college portal URL manually.',
  },
  {
    id: 'hyg-5',
    title: 'Watch for double file extensions (.pdf.html, .docm, .exe)',
    detail: 'Legitimate offer letters and timetables do not require opening HTML scripts or enabling macros.',
  },
  {
    id: 'hyg-6',
    title: 'Report suspicious messages to Campus IT / SOC early',
    detail: 'Early student reporting gives SOC analysts real-world context to investigate true positives without alert fatigue.',
  },
];
