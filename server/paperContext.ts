export const RESEARCH_PAPER_CONTEXT = `
PRIMARY ATTACHED RESEARCH PAPER REFERENCE:
Title: "AI-POWERED SECURITY OPERATIONS CENTER: INTELLIGENT CYBER THREAT DETECTION USING MACHINE LEARNING"
Author: Mr. Bhushankumar Lahanu Kshirsagar
Class: SY.MSC (Computer Application)
Institution: Sahakar Maharshi Bhausaheb Santuji Thorat Arts, Science & Commerce College, Sangamner, Tal- Sangamner, Dist- Ahilyanagar, India
Email: bhushankshirsagar950@gmail.com

CORE PAPER SUMMARY & FACTS (DO NOT FABRICATE EXPERIMENTAL NUMBERS):
1. Study Design: Descriptive, analytical, and review-based research using secondary sources (peer-reviewed papers, CICIDS2017 documentation, Scikit-learn/Python references). It does NOT conduct a new model-training experiment and does NOT claim measured accuracy or numerical benchmark rankings.
2. SOC Monitoring (Section 7.1): A Security Operations Center (SOC) ingests logs from network devices (firewalls, routers), endpoints/servers, and applications/cloud via SIEM platforms. Machine learning classifies and prioritizes network-flow events (duration, packet counts, byte counts, protocol, flow behavior). Crucial principle: "A model alert is a prioritization signal, not proof of an incident." Human SOC analyst investigation remains essential.
3. Algorithms Compared Conceptually (Section 7.2):
   - Decision Tree (Quinlan [5]): Uses a sequence of feature-based conditions. Easier to inspect rule-like structure, but overly deep trees may overfit training data.
   - Random Forest (Breiman [4]): Ensemble combining predictions from multiple decision trees. Represents complex feature relationships and reduces single-tree reliance, though it requires more computing resources.
   - Logistic Regression (Hosmer, Lemeshow, Sturdivant [6]): Statistical classification baseline estimating class membership probability; complex nonlinear relationships may need additional feature preparation.
   - Conclusion: No single algorithm is declared universally superior for every SOC environment.
4. Evaluation Measures (Section 7.3):
   - Accuracy = (TP + TN) / (TP + TN + FP + FN) — misleading when classes are imbalanced.
   - Precision = TP / (TP + FP) — proportion of flagged alerts that are truly malicious (high precision reduces wasted analyst effort).
   - Recall = TP / (TP + FN) — proportion of actual malicious traffic detected (high recall reduces missed attacks).
   - F1-score = 2 * (Precision * Recall) / (Precision + Recall) — harmonic balance of precision and recall.
   - False Positive Rate (FPR) = FP / (FP + TN) — proportion of benign traffic wrongly flagged as malicious.
5. False Positives vs False Negatives (Section 7.4):
   - False Positives (benign flagged as malicious, e.g., large file transfers or ordinary web bursts) cause unnecessary investigation, alert fatigue, and wasted SOC resources.
   - False Negatives (malicious classified as benign) result in silent missed alerts and delayed detection.
6. CICIDS2017 & Dataset Quality (Section 7.5):
   - Introduced by Sharafaldin, Lashkari, Ghorbani [1]; benchmarked by Maseer et al. [2]; data-quality/labelling troubleshooting analyzed by Engelen, Rimmer, Joosen [3].
   - Key warnings: class imbalance, duplicate records, data leakage, and differences between lab benchmark traffic and live enterprise/campus networks.
7. Campus Phishing & Student Cybersecurity Awareness Context:
   - Phishing attacks targeting college students (fake scholarship/exam fee portals, spoofed university SSO login pages, urgent password expiry emails, malicious internship attachments, QR/smishing lures) represent credential theft and initial-access vectors that feed directly into SOC telemetry (identity logs, anomalous outbound flows, endpoint alerts).
   - Combining student-level phishing awareness (verifying sender domains, inspecting URLs, enabling MFA, avoiding urgency traps) with AI-assisted SOC triage creates layered institutional defense.
`;
