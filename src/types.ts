export type TabId = 'studio' | 'candidates' | 'messages' | 'activity' | 'tasks' | 'pulse';

export type PlatformKey = 'reddit' | 'facebook' | 'indeed' | 'linkedin' | 'local';

export type ChannelType = 'SMS' | 'Facebook' | 'Indeed' | 'Reddit' | 'Email' | 'LinkedIn';

export interface TargetGroup {
  id: string;
  name: string;
  platform: PlatformKey;
  url: string;
  members: string;
  locality: string;
  distanceFromTrumbull: string;
  matchScore: number;
  postingRule: string;
  recommendedWindow: string;
  selected: boolean;
  verifiedReal: boolean;
}

export interface AlgorithmSignal {
  label: string;
  detail: string;
}

export interface PlatformDraft {
  platform: PlatformKey;
  platformLabel: string;
  badgeColor: string;
  headline: string;
  body: string;
  hashtagsOrTags: string[];
  algorithmScore: number;
  algorithmWhy: string;
  signals: AlgorithmSignal[];
  bestTime: string;
  estimatedReach: string;
  groups: TargetGroup[];
  status: 'ready' | 'scheduled' | 'published';
}

export interface ScreeningQuestion {
  id: string;
  question: string;
  required: boolean;
  weight: string;
}

export interface JobPreset {
  id: string;
  title: string;
  department: 'HVAC' | 'Plumbing' | 'Apprenticeship';
  payRange: string;
  licenseRequired: string;
  location: string;
  linkedInRawText: string;
  screeningQuestions: ScreeningQuestion[];
}

export interface ParsedJobSummary {
  title: string;
  payRange: string;
  licenses: string[];
  location: string;
  workType: string;
  keyPerks: string[];
  urgency: string;
  screeningQuestions: ScreeningQuestion[];
}

export interface CandidateScoreFactor {
  label: string;
  score: number;
  detail: string;
}

export interface Candidate {
  id: string;
  name: string;
  initials: string;
  roleApplied: string;
  jobId: string;
  town: string;
  commuteMinutes: number;
  yearsExp: number;
  licenseBadge: string;
  epaCertified: boolean;
  sourcePlatform: ChannelType;
  sourceGroup: string;
  matchScore: number;
  predictedRetention: string;
  callbackRisk: 'Very Low' | 'Low' | 'Moderate';
  stage: 'Top Match' | 'Phone Screen' | 'Ride-Along' | 'Offer Ready';
  whyTopRanked: string;
  historicalSignals: string[];
  equipmentMastery: string[];
  scoreBreakdown: CandidateScoreFactor[];
  screeningQA: { question: string; answer: string; passed: boolean }[];
  phone: string;
  email: string;
  lastActive: string;
  availability: string;
}

export interface ChatMessage {
  id: string;
  sender: 'candidate' | 'matt' | 'ai-auto';
  channel: ChannelType;
  text: string;
  timestamp: string;
}

export interface ConversationThread {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateInitials: string;
  candidateTown: string;
  matchScore: number;
  jobId: string;
  jobTitle: string;
  primaryChannel: ChannelType;
  sourceGroup: string;
  unreadCount: number;
  lastMessagePreview: string;
  lastTimestamp: string;
  screeningQA: { question: string; answer: string; verified: boolean }[];
  messages: ChatMessage[];
  suggestedReplies: string[];
}

export interface PostComment {
  id: string;
  author: string;
  handle: string;
  timestamp: string;
  text: string;
  sentiment: 'high-intent' | 'question' | 'referral';
  replied: boolean;
  replyText?: string;
}

export interface ActivityPost {
  id: string;
  jobId: string;
  jobTitle: string;
  platform: PlatformKey;
  platformLabel: string;
  groupName: string;
  groupUrl: string;
  postedAt: string;
  status: 'Live' | 'Trending' | 'Refresh Ready';
  engagementRating: number;
  views: number;
  interactions: number;
  commentsCount: number;
  applicantsCount: number;
  qualifiedCount: number;
  snippet: string;
  comments: PostComment[];
}

export type TaskCategory = 'sms-inbound' | 'message-inbound' | 'call' | 'email';

export interface TodoTask {
  id: string;
  title: string;
  category: TaskCategory;
  channelLabel: string;
  candidateName: string;
  candidateTown: string;
  matchScore: number;
  jobTitle: string;
  contactInfo: string;
  contextNote: string;
  receivedAgo: string;
  dueLabel: string;
  priority: 'Urgent' | 'Today' | 'This Week';
  assignee: 'Matt Villegas' | 'Sarah (Office)';
  completed: boolean;
}

export interface LightBulbGuide {
  tabId: TabId;
  screenName: string;
  headline: string;
  summary: string;
  responsibilities: { title: string; description: string }[];
  bottleneckTip: string;
  quickActionLabel: string;
}
