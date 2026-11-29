/**
 * Initial publication date and rectifications (SOURCES.md §12.2, SPEC §6):
 *
 *   CN      = ValidNoticeInfo with NoticeTypeCode == "DOC_CN" and an IssueDate
 *   perfil  = CN media whose PublicationMediaName (lower case) contains "perfil"
 *   initial = min(IssueDate of perfil); if there is none, min(IssueDate of CN) with
 *             source "otro_medio"
 *
 * A record is "initial on D" when initial == D, and "rectification on D" when some DOC_CN
 * IssueDate equals D and initial < D. IssueDate is a calendar date without time or zone
 * (Spanish local date). The Atom <updated> is NEVER used as publication date.
 */
import type { ScrapedRecord } from '../types.ts';

export const CN_NOTICE = 'DOC_CN';
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}/;

export interface PublicationInfo {
  /** True when the record has at least one dated DOC_CN (a published tender call). */
  has_cn: boolean;
  /** Sorted unique DOC_CN dates in "perfil del contratante" media. */
  cn_dates_profile: string[];
  /** Sorted unique DOC_CN dates in any medium. */
  cn_dates_any: string[];
  initial_profile: string | null;
  initial_any: string | null;
  /** Initial publication date used for selection (profile first, any medium as fallback). */
  initial: string | null;
  initial_source: 'perfil' | 'otro_medio' | null;
  /** initial_profile and initial_any exist and differ (DOUE/boletín vs perfil ambiguity). */
  profile_differs: boolean;
  /** DOC_CN dates after the initial one (rectifications / republications). */
  rectification_dates: string[];
  /** Media names whose DOC_CN dates were read, for traceability. */
  media: string[];
}

/** IssueDate may carry an offset (2026-11-24+01:00): keep the calendar date only. */
function calendarDate(value: string): string | null {
  const m = ISO_DATE_RE.exec(value.trim());
  return m ? m[0] : null;
}

function sortedUnique(values: Iterable<string>): string[] {
  return [...new Set(values)].sort();
}

export function publicationInfo(record: Pick<ScrapedRecord, 'notices'>): PublicationInfo {
  const profile: string[] = [];
  const any: string[] = [];
  const media = new Set<string>();
  for (const notice of record.notices) {
    if (notice.type_code !== CN_NOTICE) continue;
    for (const m of notice.medias) {
      const dates = m.issue_dates.map(calendarDate).filter((d): d is string => d !== null);
      if (dates.length === 0) continue;
      if (m.name !== null) media.add(m.name);
      any.push(...dates);
      if ((m.name ?? '').toLowerCase().includes('perfil')) profile.push(...dates);
    }
  }
  const cnProfile = sortedUnique(profile);
  const cnAny = sortedUnique(any);
  const initialProfile = cnProfile[0] ?? null;
  const initialAny = cnAny[0] ?? null;
  const initial = initialProfile ?? initialAny;
  return {
    has_cn: cnAny.length > 0,
    cn_dates_profile: cnProfile,
    cn_dates_any: cnAny,
    initial_profile: initialProfile,
    initial_any: initialAny,
    initial,
    initial_source: initialProfile !== null ? 'perfil' : initialAny !== null ? 'otro_medio' : null,
    profile_differs: initialProfile !== null && initialAny !== null && initialProfile !== initialAny,
    rectification_dates: initial === null ? [] : cnAny.filter((d) => d > initial),
    media: [...media].sort(),
  };
}

export type DayRelation = 'initial' | 'rectification' | null;

/** How the record relates to the analysed date D (null: no DOC_CN dated D). */
export function relationToDate(info: PublicationInfo, date: string): DayRelation {
  if (info.initial === date) return 'initial';
  if (info.initial !== null && info.initial < date && info.cn_dates_any.includes(date)) return 'rectification';
  return null;
}
