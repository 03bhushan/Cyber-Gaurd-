import type { UserRole } from './store.ts';

export interface PublicDomainRecord {
  id: string;
  title: string;
  authority: string;
  category:
    | 'Phishing & Campus Defense'
    | 'SOC Operations & SIEM'
    | 'Machine Learning & CICIDS2017'
    | 'Threat Frameworks'
    | 'Access Control & Governance';
  url: string;
  summary: string;
  keyControls: string[];
  keywords: string[];
}

export const PUBLIC_DOMAIN_DATABASE: PublicDomainRecord[] = [
  {
    id: 'pub_cisa_phishing',
    title: 'CISA — Recognize and Report Phishing',
    authority: 'Cybersecurity and Infrastructure Security Agency (CISA)',
    category: 'Phishing & Campus Defense',
    url: 'https://www.cisa.gov/secure-our-world/recognize-and-report-phishing',
    summary:
      'Public guidance on identifying phishing lures: urgent or threatening deadlines, mismatched sender/reply-to domains, lookalike URLs, unexpected attachments, and requests for credentials or fee payments.',
    keyControls: [
      'Inspect actual destination URLs before clicking links in university or scholarship emails.',
      'Verify sender domain authenticity rather than display names.',
      'Report suspicious messages immediately to campus IT/SOC teams.',
    ],
    keywords: [
      'phishing',
      'student',
      'college',
      'campus',
      'email',
      'url',
      'link',
      'domain',
      'spoof',
      'credential',
      'cisa',
      'exam',
      'fee',
      'scholarship',
    ],
  },
  {
    id: 'pub_cisa_mfa',
    title: 'CISA — Implementing Phishing-Resistant MFA',
    authority: 'CISA',
    category: 'Phishing & Campus Defense',
    url: 'https://www.cisa.gov/resources-tools/resources/phishing-resistant-mfa',
    summary:
      'Explains why legacy SMS or push-notification MFA can be bypassed via adversary-in-the-middle (AiTM) proxies and MFA fatigue, recommending FIDO2/WebAuthn cryptographic authentication.',
    keyControls: [
      'Adopt FIDO2/WebAuthn passkeys or hardware tokens for Admin, SOC Analyst, and Faculty accounts.',
      'Enable number matching or disable unlimited MFA push retries to prevent MFA fatigue.',
      'Monitor identity provider logs for impossible travel or anomalous SSO sessions.',
    ],
    keywords: [
      'mfa',
      'sso',
      'authentication',
      'login',
      'fatigue',
      'aitm',
      'fido2',
      'password',
      'cisa',
      'student',
      'portal',
      'admin',
    ],
  },
  {
    id: 'pub_certin_hygiene',
    title: 'CERT-In — Cyber Security Guidelines & Advisories',
    authority: 'Indian Computer Emergency Response Team (CERT-In)',
    category: 'Phishing & Campus Defense',
    url: 'https://www.cert-in.org.in/',
    summary:
      'National public advisories covering campus credential-harvesting portals, fake internship/scholarship scams, QR code payment fraud, smishing, and mandatory institutional incident reporting.',
    keyControls: [
      'Educate students never to enter institutional SSO credentials on unverified third-party domains.',
      'Establish a rapid incident escalation path between college portals and SOC responders.',
      'Maintain DNS/SPF/DKIM/DMARC records on academic domains to block email spoofing.',
    ],
    keywords: [
      'cert-in',
      'cert',
      'india',
      'college',
      'campus',
      'student',
      'internship',
      'scholarship',
      'dmarc',
      'spf',
      'dkim',
      'smishing',
      'advisory',
      'private domain',
    ],
  },
  {
    id: 'pub_csk_india',
    title: 'Cyber Swachhta Kendra — Botnet & Malware Hygiene Center',
    authority: 'Ministry of Electronics & IT / CERT-In',
    category: 'Phishing & Campus Defense',
    url: 'https://www.csk.gov.in/',
    summary:
      'Public-domain national initiative providing free botnet detection, browser security guidance, and endpoint hygiene tools for students, faculty, and academic networks.',
    keyControls: [
      'Screen student and faculty endpoints connecting to campus Wi-Fi for botnet infections.',
      'Keep browsers, PDF readers, and OS security patches current.',
    ],
    keywords: [
      'malware',
      'botnet',
      'endpoint',
      'hygiene',
      'campus',
      'wifi',
      'student',
      'faculty',
      'india',
      'csk',
    ],
  },
  {
    id: 'pub_nist_800_61',
    title: 'NIST SP 800-61 — Computer Security Incident Handling Guide',
    authority: 'National Institute of Standards and Technology (NIST)',
    category: 'SOC Operations & SIEM',
    url: 'https://csrc.nist.gov/publications/detail/sp/800-61/rev-2/final',
    summary:
      'Standard SOC lifecycle covering Preparation, Detection and Analysis, Containment/Eradication/Recovery, and Post-Incident Activity. Emphasizes correlating automated alerts with human context.',
    keyControls: [
      'Treat ML alerts as triage prioritization signals requiring SIEM, firewall, and endpoint correlation.',
      'Document incident disposition (True Positive vs False Positive) to refine detection thresholds.',
      'Separate routine high-volume benign bursts from confirmed intrusion indicators.',
    ],
    keywords: [
      'nist',
      'soc',
      'incident',
      'triage',
      'siem',
      'response',
      'escalate',
      'containment',
      'analyst',
      'alert',
      'firewall',
      'endpoint',
      'logs',
    ],
  },
  {
    id: 'pub_nist_csf',
    title: 'NIST Cybersecurity Framework (CSF) 2.0',
    authority: 'NIST',
    category: 'Access Control & Governance',
    url: 'https://www.nist.gov/cyberframework',
    summary:
      'Provides six core functions—Govern, Identify, Protect, Detect, Respond, and Recover—for managing organizational cyber risk across academic and enterprise environments.',
    keyControls: [
      'Govern: Define clear RBAC roles (Admin, SOC Analyst, Faculty) and audit policies.',
      'Detect: Continuously monitor network flows and identity events for anomalous behavior.',
      'Respond: Maintain clear escalation playbooks for high-severity alerts.',
    ],
    keywords: [
      'nist',
      'csf',
      'govern',
      'governance',
      'rbac',
      'admin',
      'policy',
      'risk',
      'detect',
      'respond',
      'framework',
    ],
  },
  {
    id: 'pub_mitre_t1566',
    title: 'MITRE ATT&CK T1566 — Phishing & T1078 Valid Accounts',
    authority: 'MITRE Corporation',
    category: 'Threat Frameworks',
    url: 'https://attack.mitre.org/techniques/T1566/',
    summary:
      'Catalogs adversary initial-access techniques including Spearphishing Attachment (T1566.001), Spearphishing Link (T1566.002), and Spearphishing via Service (T1566.003), which frequently lead to Valid Accounts (T1078) abuse.',
    keyControls: [
      'Monitor outbound callbacks to newly registered or high-entropy domains.',
      'Correlate email click events with subsequent SSO authentication anomalies.',
      'Limit privilege scope so compromised student/user accounts cannot access Admin consoles.',
    ],
    keywords: [
      'mitre',
      'attack',
      't1566',
      't1078',
      'spearphishing',
      'initial access',
      'valid accounts',
      'credential',
      'entropy',
      'callback',
      'threat',
    ],
  },
  {
    id: 'pub_owasp_a01',
    title: 'OWASP Top 10 A01 — Broken Access Control & Role Enforcement',
    authority: 'OWASP Foundation',
    category: 'Access Control & Governance',
    url: 'https://owasp.org/Top10/A01_2021-Broken_Access_Control/',
    summary:
      'Defines server-side authorization, least privilege, and deny-by-default access control requirements so users cannot bypass role boundaries across Admin, Analyst, and Faculty tiers.',
    keyControls: [
      'Enforce role-based permissions strictly on server API routes, not only in frontend UI.',
      'Validate cryptographic session tokens and role claims on every privileged action.',
      'Isolate administrative user directories and SOC triage mutations from unauthorized roles.',
    ],
    keywords: [
      'owasp',
      'rbac',
      'role',
      'admin',
      'access control',
      'authorization',
      'authentication',
      'permission',
      'security',
      'token',
      'faculty',
    ],
  },
  {
    id: 'pub_cicids2017',
    title: 'CICIDS2017 Intrusion Detection Evaluation Dataset',
    authority: 'Canadian Institute for Cybersecurity (UNB)',
    category: 'Machine Learning & CICIDS2017',
    url: 'https://www.unb.ca/cic/datasets/ids-2017.html',
    summary:
      'Publicly available labelled network-flow benchmark dataset containing benign traffic alongside DoS, DDoS, Brute Force, PortScan, Botnet, Web Attack, and Infiltration flows extracted via CICFlowMeter.',
    keyControls: [
      'Evaluate models on representative flow features: duration, forward/backward packet counts, byte counts, packet length mean, and TCP SYN flags.',
      'Never rely on lab benchmark performance alone as proof of live campus network performance.',
    ],
    keywords: [
      'cicids2017',
      'cicids',
      'dataset',
      'benchmark',
      'flow',
      'packet',
      'syn',
      'dos',
      'ddos',
      'network',
      'traffic',
      'unb',
      'sharafaldin',
    ],
  },
  {
    id: 'pub_engelen_cicids',
    title: 'Troubleshooting an Intrusion Detection Dataset (CICIDS2017 Case Study)',
    authority: 'Engelen, Rimmer & Joosen — IEEE SPW 2021',
    category: 'Machine Learning & CICIDS2017',
    url: 'https://ieeexplore.ieee.org/document/9506253',
    summary:
      'Documents data-quality challenges in CICIDS2017 including duplicate flows, class imbalance, feature artifacts, and the critical need to prevent data leakage during preprocessing and train/test splitting.',
    keyControls: [
      'Fit scalers and feature selectors strictly on the training split—never on the full dataset.',
      'Deduplicate records and validate models across distinct time periods or environments.',
      'Inspect class imbalance effects before trusting headline accuracy.',
    ],
    keywords: [
      'leakage',
      'data leakage',
      'imbalance',
      'class imbalance',
      'engelen',
      'cicids2017',
      'duplicate',
      'preprocessing',
      'generalization',
      'split',
      'train',
      'test',
    ],
  },
  {
    id: 'pub_sklearn_models',
    title: 'Scikit-learn — Decision Trees, Random Forests & Logistic Regression',
    authority: 'Scikit-learn Open Documentation',
    category: 'Machine Learning & CICIDS2017',
    url: 'https://scikit-learn.org/stable/supervised_learning.html',
    summary:
      'Reference documentation for supervised classifiers: Decision Trees (inspectable Gini/entropy splits, prone to overfitting if too deep), Random Forests (bagged tree ensembles reducing variance), and Logistic Regression (linear probability baseline).',
    keyControls: [
      'Use Decision Trees when human-inspectable IF/THEN rules are needed for SOC audits.',
      'Use Random Forests for nonlinear flow boundaries while monitoring compute cost.',
      'Use Logistic Regression with scaled features as an interpretable probability baseline.',
    ],
    keywords: [
      'decision tree',
      'random forest',
      'logistic regression',
      'scikit',
      'sklearn',
      'classifier',
      'model',
      'machine learning',
      'ml',
      'algorithm',
      'overfit',
      'ensemble',
      'gini',
    ],
  },
  {
    id: 'pub_sklearn_metrics',
    title: 'Scikit-learn — Classification Metrics & Alert Fatigue Trade-offs',
    authority: 'Scikit-learn Open Documentation',
    category: 'Machine Learning & CICIDS2017',
    url: 'https://scikit-learn.org/stable/modules/model_evaluation.html',
    summary:
      'Defines Accuracy, Precision, Recall, F1-Score, Confusion Matrix (TP, TN, FP, FN), and False Positive Rate. Explains why Accuracy misleads under class imbalance and how threshold tuning trades FPR against Recall.',
    keyControls: [
      'Report Precision, Recall, F1-Score, and False Positive Rate alongside Accuracy.',
      'Lower False Positive Rate (FP / (FP + TN)) to prevent SOC analyst alert fatigue.',
      'Monitor False Negatives (FN) closely because missed attacks remain undetected.',
    ],
    keywords: [
      'accuracy',
      'precision',
      'recall',
      'f1',
      'f1-score',
      'false positive',
      'false negative',
      'fpr',
      'confusion matrix',
      'threshold',
      'alert fatigue',
      'metric',
      'scorecard',
    ],
  },
  {
    id: 'pub_educause_campus',
    title: 'EDUCAUSE — Higher Education Cybersecurity & Phishing Defense',
    authority: 'EDUCAUSE Higher Education IT Association',
    category: 'Phishing & Campus Defense',
    url: 'https://www.educause.edu/focus-areas-and-initiatives/policy-and-security/cybersecurity-program',
    summary:
      'Higher-education cybersecurity practices addressing student phishing vulnerability, academic research data protection, LMS bandwidth bursts (false-positive triggers), and faculty-led awareness curricula.',
    keyControls: [
      'Run simulated phishing labs for college students focusing on fee, exam, and LMS lures.',
      'Tune SOC thresholds so legitimate large academic LMS downloads do not trigger false alarms.',
      'Collaborate across Faculty, SOC Analysts, and Campus IT Admins for rapid threat sharing.',
    ],
    keywords: [
      'educause',
      'university',
      'higher education',
      'faculty',
      'student',
      'curriculum',
      'lms',
      'burst',
      'download',
      'campus',
      'college',
      'teaching',
      'awareness',
    ],
  },
];

export function retrievePublicDomainRecords(
  query: string,
  userRole?: UserRole | null,
  limit = 5,
): PublicDomainRecord[] {
  const normalized = query.toLowerCase();
  const tokens = normalized
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const scored = PUBLIC_DOMAIN_DATABASE.map((record) => {
    let score = 0;

    for (const kw of record.keywords) {
      if (normalized.includes(kw)) {
        score += kw.includes(' ') ? 5 : 3;
      }
      for (const tok of tokens) {
        if (kw === tok) score += 2;
        else if (kw.includes(tok) || tok.includes(kw)) score += 1;
      }
    }

    const haystack = `${record.title} ${record.summary} ${record.category}`.toLowerCase();
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 1;
    }

    // Gentle role relevance boost
    if (userRole === 'Admin' && record.category === 'Access Control & Governance') score += 2;
    if (userRole === 'SOC Analyst' && record.category === 'SOC Operations & SIEM') score += 2;
    if (userRole === 'Faculty' && record.category === 'Machine Learning & CICIDS2017') score += 2;

    return { record, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const matched = scored.filter((item) => item.score > 0).slice(0, limit).map((item) => item.record);

  if (matched.length >= 3) {
    return matched;
  }

  // Ensure rich default public-domain grounding even for broad/greeting queries
  const fallbackIds = ['pub_cisa_phishing', 'pub_nist_800_61', 'pub_cicids2017', 'pub_sklearn_metrics'];
  const existingIds = new Set(matched.map((r) => r.id));
  for (const id of fallbackIds) {
    if (matched.length >= limit) break;
    if (!existingIds.has(id)) {
      const rec = PUBLIC_DOMAIN_DATABASE.find((r) => r.id === id);
      if (rec) matched.push(rec);
    }
  }
  return matched;
}

export function formatPublicDomainContext(records: PublicDomainRecord[]): string {
  const blocks = records.map(
    (rec, idx) =>
      `[PD-${idx + 1}] ${rec.title} (${rec.authority})
Category: ${rec.category}
Reference URL: ${rec.url}
Summary: ${rec.summary}
Key Controls: ${rec.keyControls.join(' ')}`,
  );
  return `RETRIEVED PUBLIC-DOMAIN CYBERSECURITY DATABASE RECORDS (${records.length} authoritative matches):
${blocks.join('\n\n')}`;
}
