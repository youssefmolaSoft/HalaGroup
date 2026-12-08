export type StatsTypeFilter = "all" | "exhibition" | "conference";

export interface StatsMeta {
  selectedYear: number;
  selectedType: StatsTypeFilter;
  resolvedLocale: string;
  availableYears: number[];
  generatedAtUtc: string;
  canViewAuditLog: boolean;
}

export interface EventKpiCounts {
  total: number;
  published: number;
  draft: number;
  archived: number;
  upcoming: number;
  ongoing: number;
  completedSelectedYear: number;
}

export interface NextUpcomingEvent {
  id: string;
  type: number;
  name: string;
  startDate: string;
  endDate: string;
  timeZoneId: string;
  daysRemaining: number;
  venueName: string;
  city: string;
  country: string;
  editUrl: string;
}

export interface EntityTotalCount {
  active: number;
  total: number;
  hasActiveFlag: boolean;
}

export interface EntityTotals {
  venues: EntityTotalCount;
  sectors: EntityTotalCount;
  visitorServices: EntityTotalCount;
  servicePages: EntityTotalCount;
  testimonials: EntityTotalCount;
  galleryImages: EntityTotalCount;
}

export interface StatsKpis {
  exhibitions: EventKpiCounts;
  conferences: EventKpiCounts;
  nextEvent: NextUpcomingEvent | null;
  entities: EntityTotals;
}

export interface MonthlyEventsPoint {
  month: number;
  exhibitionsCount: number;
  conferencesCount: number;
  totalCount: number;
}

export interface BreakdownItem {
  key: string;
  label: string;
  count: number;
  isOther: boolean;
}

export interface LocationBreakdownItem {
  city: string;
  country: string;
  label: string;
  count: number;
  isOther: boolean;
}

export interface StatusDistribution {
  upcoming: number;
  ongoing: number;
  completedSelectedYear: number;
  total: number;
}

export interface StatsCharts {
  monthlyEvents: MonthlyEventsPoint[];
  bySector: BreakdownItem[];
  byLocation: LocationBreakdownItem[];
  statusDistribution: StatusDistribution;
}

export interface AttentionItem {
  id: string;
  entityType: string;
  title: string;
  editUrl: string;
  secondaryEditUrl?: string | null;
  severity: "warning" | "error" | string;
  startDate?: string | null;
  daysUntilStart?: number | null;
  missingFields: string[];
  missingLocales: string[];
  requiredLocaleMissing: boolean;
  detailCode?: string | null;
}

export interface AttentionRuleGroup {
  ruleKey:
    | "draft_starting_soon"
    | "incomplete_event"
    | "missing_whatsapp"
    | "empty_visible_content"
    | string;
  count: number;
  items: AttentionItem[];
}

export interface NeedsAttention {
  totalCount: number;
  rules: AttentionRuleGroup[];
}

export interface RecentAuditActivity {
  id: string;
  eventType: string;
  category: "content" | "user" | "security" | string;
  actorName: string;
  targetType: string;
  targetLabel?: string | null;
  targetUrl?: string | null;
  recordExists: boolean;
  timestampUtc: string;
}

export interface AdminStatsOverview {
  meta: StatsMeta;
  kpis: StatsKpis;
  charts: StatsCharts;
  needsAttention: NeedsAttention;
  recentActivity: RecentAuditActivity[] | null;
}
