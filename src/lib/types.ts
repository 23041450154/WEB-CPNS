export type BankKind = "TWK" | "TIU" | "TKP" | "SKB";
export type ExamKind = "SKD" | "SKB";
export type Mode = "tryout" | "drill";

export const FEATURES = {
  skd_tryout: "Tryout SKD",
  skb_tryout: "Tryout SKB",
  skd_drill: "Drilling SKD",
  skb_drill: "Drilling SKB",
  pembahasan: "Pembahasan setelah tryout",
} as const;
export type Feature = keyof typeof FEATURES;
export const FEATURE_KEYS = Object.keys(FEATURES) as Feature[];

export type Option = { text: string; image: string | null; points?: number };

export type SectionConfig = {
  code: BankKind;
  name: string;
  bankId: number;
  count: number;
  passing: number | null;
  correct: number;
  wrong: number;
  /** Hanya untuk drilling yang dibatasi pada satu sub-bagian. */
  topic?: string | null;
};

export type SectionResult = {
  code: BankKind;
  name: string;
  count: number;
  answered: number;
  correct: number;
  score: number;
  max: number;
  passing: number | null;
  passed: boolean | null;
};

export type ExamResult = {
  sections: SectionResult[];
  total: number;
  max: number;
  passed: boolean | null;
  endedBy: "user" | "time";
};

export type SkdSectionSettings = {
  count: number;
  passing: number;
  correct: number;
  wrong: number;
};

export type ExamSettings = {
  skd: {
    durationMinutes: number;
    twk: SkdSectionSettings;
    tiu: SkdSectionSettings;
    tkp: { count: number; passing: number };
  };
  skb: {
    durationMinutes: number;
    minCount: number;
    maxCount: number;
    passing: number | null;
    correct: number;
    wrong: number;
  };
};

export type Tier = { id: number; name: string; features: Feature[] };

export type Me = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "user";
  tierName: string;
  expiresOn: string | null;
  features: Feature[];
};

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "user";
  tierId: number;
  expiresOn: string | null;
  isActive: boolean;
  features: Feature[] | null;
  skbAccess: number[] | null;
};

export type Bank = {
  id: number;
  kind: BankKind;
  name: string;
  description: string;
  total: number;
};

export type Question = {
  id: number;
  bankId: number;
  topic: string;
  text: string;
  image: string | null;
  options: Option[];
  answer: number | null;
  explanation: string;
};

export type ExamItem = {
  no: number;
  section: BankKind;
  text: string;
  image: string | null;
  options: { text: string; image: string | null }[];
  choice: number | null;
  doubt: boolean;
};

export type AttemptSummary = {
  id: string;
  mode: Mode;
  kind: ExamKind;
  title: string;
  startedAt: number;
  finishedAt: number | null;
  result: ExamResult | null;
};

export type RunningExam = AttemptSummary & {
  remainingMs: number;
  sections: { code: BankKind; name: string; count: number }[];
  items: ExamItem[];
};

export type ReviewItem = {
  no: number;
  section: BankKind;
  topic: string;
  text: string;
  image: string | null;
  options: Option[];
  answer: number | null;
  explanation: string;
  choice: number | null;
  doubt: boolean;
  points: number;
};

export type DrillState = {
  id: string;
  title: string;
  kind: BankKind;
  finished: boolean;
  answered: number;
  correct: number;
  seen: number;
  total: number;
  restarted: boolean;
  item: {
    no: number;
    topic: string;
    text: string;
    image: string | null;
    options: Option[];
    choice: number | null;
    /** Hanya terisi setelah peserta menjawab. */
    answer: number | null;
    explanation: string | null;
    points: number | null;
  };
};

export type TopicCount = { bankId: number; kind: BankKind; topic: string; total: number };

export type PublicInfo = Pick<ExamSettings, "skd">;

export type HomeData = {
  settings: ExamSettings;
  skd: { ready: boolean; missing: string[] };
  skdBanks: Bank[];
  skbBanks: (Bank & { ready: boolean })[];
  active: AttemptSummary | null;
  recent: AttemptSummary[];
};
