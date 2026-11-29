/**
 * Intermediate types of the extractor (Phase 2). A `ScrapedRecord` is a faithful,
 * lossless-enough projection of one ATOM/CODICE entry: every value is kept as the literal
 * string of the XML (amounts also parsed), so later stages can quote it as provenance.
 * Nothing here is inferred: absent elements are null / empty arrays.
 */

/** PLACSP syndication feeds handled by the extractor (SOURCES.md §3). */
export type FeedId = '643' | '1044' | '1143';

/** Amount as written in the XML plus its parsed value (null if not a finite number). */
export interface Amount {
  raw: string;
  value: number | null;
  currency: string | null;
}

export interface CodeValue {
  code: string | null;
  name: string | null;
}

export interface PartyIdentifier {
  scheme: string | null;
  value: string;
}

export interface PartyInfo {
  name: string | null;
  identifiers: PartyIdentifier[];
  nif: string | null;
  dir3: string | null;
  platform_id: string | null;
  /** ContractingPartyTypeCode (type of contracting authority). */
  type_code: string | null;
  profile_url: string | null;
  city: string | null;
  postal_code: string | null;
  address_lines: string[];
  /** ParentLocatedParty names, nearest first (e.g. Ayuntamientos > Huesca > Aragón > …). */
  parents: string[];
  /** AgentParty name (feed 1044: regional platform publishing on behalf of the body). */
  agent: string | null;
}

export interface BudgetAmounts {
  /** TaxExclusiveAmount: base budget without VAT (the selection filter uses it). */
  tax_exclusive: Amount | null;
  /** TotalAmount: base budget with VAT. */
  total: Amount | null;
  /** EstimatedOverallContractAmount: estimated value of the contract. */
  estimated: Amount | null;
}

export interface ProjectInfo {
  name: string | null;
  type_code: string | null;
  subtype_code: string | null;
  /** cbc:MixContractIndicator ("true" → mixed contract: TypeCode is only its main type). Null if absent. */
  mix_contract: boolean | null;
  budget: BudgetAmounts;
  cpv: string[];
  nuts: CodeValue | null;
  duration: { value: string; unit: string | null } | null;
  start_date: string | null;
  end_date: string | null;
  /** ContractExtension/OptionValidityPeriod/Description (free text). */
  extension: string | null;
}

export interface LotInfo {
  id: string;
  name: string | null;
  budget: BudgetAmounts;
  cpv: string[];
  nuts: CodeValue | null;
}

export interface AwardingCriterionInfo {
  /** Lot the criterion belongs to (null = whole contract). */
  lot_id: string | null;
  type_code: string | null;
  subtype_code: string | null;
  description: string | null;
  weight_raw: string | null;
  weight: number | null;
  note: string | null;
}

export interface TypedDescription {
  type_code: string | null;
  description: string | null;
}

export interface GuaranteeInfo {
  type_code: string | null;
  amount_rate: string | null;
  liability_amount: Amount | null;
}

export type DocKind = 'legal' | 'technical' | 'additional' | 'general' | 'notice';

/** Any document reference found in the entry (pliegos, annexes, notices...). */
export interface DocRef {
  kind: DocKind;
  /** cbc:ID (file name for Legal/Technical/Additional references, an identifier for general documents). */
  id: string | null;
  /** URI exactly as delivered by the XML parser (never re-encoded; SOURCES.md §12.5). */
  uri: string | null;
  /** cbc:DocumentHash = base64(SHA-1(file)) when present. */
  hash: string | null;
  file_name: string | null;
  type_code: string | null;
  type_name: string | null;
  /** For kind = notice: NoticeTypeCode of the ValidNoticeInfo the document belongs to. */
  notice_type: string | null;
}

export interface NoticeMedia {
  name: string | null;
  issue_dates: string[];
}

export interface NoticeInfo {
  type_code: string | null;
  medias: NoticeMedia[];
}

export interface TenderResultInfo {
  result_code: string | null;
  award_date: string | null;
  winner: string | null;
  amount_tax_exclusive: Amount | null;
  received_tenders: string | null;
  lot_ids: string[];
}

export interface ScrapedRecord {
  feed: FeedId;
  /** Atom <id> (full URL). */
  entry_id: string;
  /** Final number of the Atom <id>: unique across the three feeds (SOURCES.md §4). */
  entry_num: string;
  /** Atom <updated> of THIS version (last modification, never the publication date). */
  updated: string;
  link: string | null;
  title: string | null;
  summary: string | null;
  folder_id: string | null;
  status_code: string | null;
  ted_uuid: string | null;
  party: PartyInfo;
  project: ProjectInfo;
  lots: LotInfo[];
  process: {
    procedure_code: string | null;
    urgency_code: string | null;
    submission_method_code: string | null;
    part_presentation_code: string | null;
    over_threshold: boolean | null;
    deadline_date: string | null;
    deadline_time: string | null;
  };
  terms: {
    /** TenderRecipientParty/EndpointID (where offers are submitted). */
    submission_endpoint: string | null;
    criteria: AwardingCriterionInfo[];
    guarantees: GuaranteeInfo[];
    financial_criteria: TypedDescription[];
    technical_criteria: TypedDescription[];
    specific_requirements: TypedDescription[];
    required_classifications: string[];
    funding_program: CodeValue | null;
    language: string | null;
  };
  documents: DocRef[];
  notices: NoticeInfo[];
  results: TenderResultInfo[];
}

export interface Tombstone {
  ref: string;
  when: string;
  comment: string | null;
}

/** One parsed ATOM page. */
export interface ParsedPage {
  feed_atom_id: string | null;
  self: string | null;
  next: string | null;
  updated: string | null;
  entries: ScrapedRecord[];
  tombstones: Tombstone[];
  /** Entries that could not be read (kept for the error log; never silently dropped). */
  entry_errors: { entry_id: string | null; message: string }[];
}
