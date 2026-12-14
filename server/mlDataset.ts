export interface TrafficFeatureRecord {
  id: string;
  profileName: string;
  label: 0 | 1; // 0 = Benign, 1 = Malicious
  category: 'Benign Campus Web' | 'Large File Transfer' | 'Phishing Callback' | 'Port Scan' | 'DoS / SYN Flood';
  features: {
    flowDurationMs: number;
    totalFwdPackets: number;
    totalBwdPackets: number;
    totalBytes: number;
    packetLengthMean: number;
    synFlagCount: number;
    urlEntropyScore: number;
    senderDomainMismatch: number; // 0 or 1
  };
}

export const FEATURE_NAMES: Array<keyof TrafficFeatureRecord['features']> = [
  'flowDurationMs',
  'totalFwdPackets',
  'totalBwdPackets',
  'totalBytes',
  'packetLengthMean',
  'synFlagCount',
  'urlEntropyScore',
  'senderDomainMismatch',
];

export const FEATURE_LABELS: Record<keyof TrafficFeatureRecord['features'], string> = {
  flowDurationMs: 'Flow Duration (ms)',
  totalFwdPackets: 'Forward Packets',
  totalBwdPackets: 'Backward Packets',
  totalBytes: 'Total Bytes',
  packetLengthMean: 'Mean Packet Length (B)',
  synFlagCount: 'TCP SYN Flag Count',
  urlEntropyScore: 'URL / Domain Entropy',
  senderDomainMismatch: 'Domain Mismatch Signal',
};

// Deterministic Mulberry32 PRNG for reproducible secondary-benchmark simulation
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function generateCampusCicidsDataset(options: {
  totalSamples: number;
  maliciousRatio: number;
  includeBurstTransfers: boolean;
  seed?: number;
}): TrafficFeatureRecord[] {
  const { totalSamples, maliciousRatio, includeBurstTransfers, seed = 202604 } = options;
  const rng = createSeededRng(seed);
  const records: TrafficFeatureRecord[] = [];

  const maliciousTarget = Math.max(10, Math.round(totalSamples * maliciousRatio));
  const benignTarget = Math.max(10, totalSamples - maliciousTarget);

  for (let i = 0; i < benignTarget; i++) {
    const isLargeTransfer = includeBurstTransfers && i % 4 === 0;
    if (isLargeTransfer) {
      records.push({
        id: `rec_b_${i + 1}`,
        profileName: 'Campus LMS / ISO Academic Download',
        label: 0,
        category: 'Large File Transfer',
        features: {
          flowDurationMs: Math.round(randRange(rng, 4200, 18500)),
          totalFwdPackets: Math.round(randRange(rng, 45, 160)),
          totalBwdPackets: Math.round(randRange(rng, 90, 320)),
          totalBytes: Math.round(randRange(rng, 48000, 220000)),
          packetLengthMean: Math.round(randRange(rng, 820, 1440)),
          synFlagCount: Math.round(randRange(rng, 1, 3)),
          urlEntropyScore: Number(randRange(rng, 1.8, 3.1).toFixed(2)),
          senderDomainMismatch: 0,
        },
      });
    } else {
      records.push({
        id: `rec_b_${i + 1}`,
        profileName: 'Normal Student Portal Session',
        label: 0,
        category: 'Benign Campus Web',
        features: {
          flowDurationMs: Math.round(randRange(rng, 120, 3400)),
          totalFwdPackets: Math.round(randRange(rng, 4, 28)),
          totalBwdPackets: Math.round(randRange(rng, 4, 34)),
          totalBytes: Math.round(randRange(rng, 1200, 24000)),
          packetLengthMean: Math.round(randRange(rng, 180, 740)),
          synFlagCount: Math.round(randRange(rng, 1, 2)),
          urlEntropyScore: Number(randRange(rng, 1.5, 2.95).toFixed(2)),
          senderDomainMismatch: rng() < 0.04 ? 1 : 0, // Realistic minor benign noise
        },
      });
    }
  }

  for (let j = 0; j < maliciousTarget; j++) {
    const bucket = j % 3;
    if (bucket === 0) {
      records.push({
        id: `rec_m_${j + 1}`,
        profileName: 'Phishing Credential Harvest Callback',
        label: 1,
        category: 'Phishing Callback',
        features: {
          flowDurationMs: Math.round(randRange(rng, 320, 4800)),
          totalFwdPackets: Math.round(randRange(rng, 8, 42)),
          totalBwdPackets: Math.round(randRange(rng, 2, 14)),
          totalBytes: Math.round(randRange(rng, 2400, 19500)),
          packetLengthMean: Math.round(randRange(rng, 220, 610)),
          synFlagCount: Math.round(randRange(rng, 1, 4)),
          urlEntropyScore: Number(randRange(rng, 3.35, 4.95).toFixed(2)),
          senderDomainMismatch: rng() < 0.9 ? 1 : 0,
        },
      });
    } else if (bucket === 1) {
      records.push({
        id: `rec_m_${j + 1}`,
        profileName: 'CICIDS-Style SYN Flood / DoS Burst',
        label: 1,
        category: 'DoS / SYN Flood',
        features: {
          flowDurationMs: Math.round(randRange(rng, 80, 1400)),
          totalFwdPackets: Math.round(randRange(rng, 70, 260)),
          totalBwdPackets: Math.round(randRange(rng, 0, 8)),
          totalBytes: Math.round(randRange(rng, 4500, 38000)),
          packetLengthMean: Math.round(randRange(rng, 54, 160)),
          synFlagCount: Math.round(randRange(rng, 8, 45)),
          urlEntropyScore: Number(randRange(rng, 2.2, 3.6).toFixed(2)),
          senderDomainMismatch: 0,
        },
      });
    } else {
      records.push({
        id: `rec_m_${j + 1}`,
        profileName: 'Automated Port / Credential Probe',
        label: 1,
        category: 'Port Scan',
        features: {
          flowDurationMs: Math.round(randRange(rng, 15, 620)),
          totalFwdPackets: Math.round(randRange(rng, 25, 110)),
          totalBwdPackets: Math.round(randRange(rng, 0, 12)),
          totalBytes: Math.round(randRange(rng, 1500, 11000)),
          packetLengthMean: Math.round(randRange(rng, 48, 128)),
          synFlagCount: Math.round(randRange(rng, 5, 28)),
          urlEntropyScore: Number(randRange(rng, 2.8, 4.1).toFixed(2)),
          senderDomainMismatch: rng() < 0.45 ? 1 : 0,
        },
      });
    }
  }

  // Shuffle deterministically
  for (let i = records.length - 1; i > 0; i--) {
    const swapIdx = Math.floor(rng() * (i + 1));
    const tmp = records[i];
    records[i] = records[swapIdx];
    records[swapIdx] = tmp;
  }

  return records;
}
