/**
 * Parser of PLACSP ATOM pages with CODICE `ContractFolderStatus` entries (SOURCES.md §4).
 *
 * `parseFeedPage(xml, feed)` returns the page links, the tombstones and one ScrapedRecord per
 * entry. It never invents values: an absent element is null / []. An entry that cannot be
 * read is reported in `entry_errors` instead of being dropped silently.
 */
import type {
  Amount,
  AwardingCriterionInfo,
  BudgetAmounts,
  CodeValue,
  DocKind,
  DocRef,
  FeedId,
  GuaranteeInfo,
  LotInfo,
  NoticeInfo,
  ParsedPage,
  PartyIdentifier,
  PartyInfo,
  ProjectInfo,
  ScrapedRecord,
  TenderResultInfo,
  Tombstone,
  TypedDescription,
} from '../types.ts';
import { at, attr, child, children, parseXmlCanonical, textAt, textOf, texts, type XNode } from './xml.ts';

const CFS = 'cac-place-ext:ContractFolderStatus';
const AMOUNT_RE = /^-?\d+(\.\d+)?$/;

/** Amount node → literal + parsed value (null when the literal is not a plain decimal). */
export function amountOf(node: XNode | undefined): Amount | null {
  const raw = textOf(node);
  if (raw === null) return null;
  const value = AMOUNT_RE.test(raw) ? Number(raw) : null;
  return { raw, value: value !== null && Number.isFinite(value) ? value : null, currency: attr(node, 'currencyID') };
}

function budgetOf(project: XNode | undefined): BudgetAmounts {
  const b = at(project, 'cac:BudgetAmount');
  return {
    tax_exclusive: amountOf(child(b, 'cbc:TaxExclusiveAmount')),
    total: amountOf(child(b, 'cbc:TotalAmount')),
    estimated: amountOf(child(b, 'cbc:EstimatedOverallContractAmount')),
  };
}

function cpvOf(project: XNode | undefined): string[] {
  const codes = children(project, 'cac:RequiredCommodityClassification')
    .map((c) => textAt(c, 'cbc:ItemClassificationCode'))
    .filter((c): c is string => c !== null);
  return [...new Set(codes)];
}

function nutsOf(project: XNode | undefined): CodeValue | null {
  const loc = at(project, 'cac:RealizedLocation');
  if (loc === undefined) return null;
  const code = textAt(loc, 'cbc:CountrySubentityCode');
  const name = textAt(loc, 'cbc:CountrySubentity');
  return code === null && name === null ? null : { code, name };
}

function partyOf(cfs: XNode | undefined): PartyInfo {
  const lcp = at(cfs, 'cac-place-ext:LocatedContractingParty');
  const party = at(lcp, 'cac:Party');
  const identifiers: PartyIdentifier[] = children(party, 'cac:PartyIdentification')
    .map((pi) => {
      const idNode = child(pi, 'cbc:ID');
      const value = textOf(idNode);
      return value === null ? null : { scheme: attr(idNode, 'schemeName'), value };
    })
    .filter((x): x is PartyIdentifier => x !== null);
  const byScheme = (scheme: string): string | null => identifiers.find((i) => i.scheme === scheme)?.value ?? null;
  const parents: string[] = [];
  let parent = at(lcp, 'cac-place-ext:ParentLocatedParty');
  for (let depth = 0; parent !== undefined && depth < 20; depth++) {
    const name = textAt(parent, 'cac:PartyName', 'cbc:Name');
    if (name !== null) parents.push(name);
    parent = at(parent, 'cac-place-ext:ParentLocatedParty');
  }
  const address = at(party, 'cac:PostalAddress');
  return {
    name: textAt(party, 'cac:PartyName', 'cbc:Name'),
    identifiers,
    nif: byScheme('NIF'),
    dir3: byScheme('DIR3'),
    platform_id: byScheme('ID_PLATAFORMA'),
    type_code: textAt(lcp, 'cbc:ContractingPartyTypeCode'),
    profile_url: textAt(lcp, 'cbc:BuyerProfileURIID'),
    city: textAt(address, 'cbc:CityName'),
    postal_code: textAt(address, 'cbc:PostalZone'),
    address_lines: children(address, 'cac:AddressLine').flatMap((l) => texts(l, 'cbc:Line')),
    parents,
    agent: textAt(party, 'cac:AgentParty', 'cac:PartyName', 'cbc:Name'),
  };
}

function projectOf(cfs: XNode | undefined): ProjectInfo {
  const pp = at(cfs, 'cac:ProcurementProject');
  const durationNode = at(pp, 'cac:PlannedPeriod', 'cbc:DurationMeasure');
  const durationValue = textOf(durationNode);
  const mix = textAt(pp, 'cbc:MixContractIndicator')?.trim().toLowerCase() ?? null;
  return {
    name: textAt(pp, 'cbc:Name'),
    type_code: textAt(pp, 'cbc:TypeCode'),
    subtype_code: textAt(pp, 'cbc:SubTypeCode'),
    mix_contract: mix === 'true' ? true : mix === 'false' ? false : null,
    budget: budgetOf(pp),
    cpv: cpvOf(pp),
    nuts: nutsOf(pp),
    duration: durationValue === null ? null : { value: durationValue, unit: attr(durationNode, 'unitCode') },
    start_date: textAt(pp, 'cac:PlannedPeriod', 'cbc:StartDate'),
    end_date: textAt(pp, 'cac:PlannedPeriod', 'cbc:EndDate'),
    extension: textAt(pp, 'cac:ContractExtension', 'cac:OptionValidityPeriod', 'cbc:Description'),
  };
}

function lotsOf(cfs: XNode | undefined): LotInfo[] {
  return children(cfs, 'cac:ProcurementProjectLot').map((lot, i) => {
    const pp = at(lot, 'cac:ProcurementProject');
    return {
      id: textAt(lot, 'cbc:ID') ?? `#${i + 1}`,
      name: textAt(pp, 'cbc:Name'),
      budget: budgetOf(pp),
      cpv: cpvOf(pp),
      nuts: nutsOf(pp),
    };
  });
}

function criteriaOf(terms: XNode | undefined, lotId: string | null): AwardingCriterionInfo[] {
  return children(at(terms, 'cac:AwardingTerms'), 'cac:AwardingCriteria').map((c) => {
    const weightRaw = textAt(c, 'cbc:WeightNumeric');
    const weight = weightRaw !== null && AMOUNT_RE.test(weightRaw) ? Number(weightRaw) : null;
    return {
      lot_id: lotId,
      type_code: textAt(c, 'cbc:AwardingCriteriaTypeCode'),
      subtype_code: textAt(c, 'cbc:AwardingCriteriaSubTypeCode'),
      description: textAt(c, 'cbc:Description'),
      weight_raw: weightRaw,
      weight,
      note: textAt(c, 'cbc:Note'),
    };
  });
}

function typedDescriptions(parent: XNode | undefined, name: string, codeName: string): TypedDescription[] {
  return children(parent, name).map((n) => ({ type_code: textAt(n, codeName), description: textAt(n, 'cbc:Description') }));
}

function docRef(node: XNode, kind: DocKind, noticeType: string | null = null): DocRef {
  const ext = at(node, 'cac:Attachment', 'cac:ExternalReference');
  const typeNode = child(node, 'cbc:DocumentTypeCode');
  return {
    kind,
    id: textAt(node, 'cbc:ID'),
    uri: textAt(ext, 'cbc:URI'),
    hash: textAt(ext, 'cbc:DocumentHash'),
    file_name: textAt(ext, 'cbc:FileName'),
    type_code: textOf(typeNode),
    type_name: attr(typeNode, 'name'),
    notice_type: noticeType,
  };
}

function documentsOf(cfs: XNode | undefined): DocRef[] {
  const docs: DocRef[] = [];
  for (const d of children(cfs, 'cac:LegalDocumentReference')) docs.push(docRef(d, 'legal'));
  for (const d of children(cfs, 'cac:TechnicalDocumentReference')) docs.push(docRef(d, 'technical'));
  for (const d of children(cfs, 'cac:AdditionalDocumentReference')) docs.push(docRef(d, 'additional'));
  for (const g of children(cfs, 'cac-place-ext:GeneralDocument')) {
    for (const d of children(g, 'cac-place-ext:GeneralDocumentDocumentReference')) docs.push(docRef(d, 'general'));
  }
  for (const v of children(cfs, 'cac-place-ext:ValidNoticeInfo')) {
    const type = textAt(v, 'cbc-place-ext:NoticeTypeCode');
    for (const s of children(v, 'cac-place-ext:AdditionalPublicationStatus')) {
      for (const r of children(s, 'cac-place-ext:AdditionalPublicationDocumentReference')) {
        const ref = docRef(r, 'notice', type);
        if (ref.uri !== null) docs.push(ref);
      }
    }
  }
  return docs;
}

function noticesOf(cfs: XNode | undefined): NoticeInfo[] {
  return children(cfs, 'cac-place-ext:ValidNoticeInfo').map((v) => ({
    type_code: textAt(v, 'cbc-place-ext:NoticeTypeCode'),
    medias: children(v, 'cac-place-ext:AdditionalPublicationStatus').map((s) => ({
      name: textAt(s, 'cbc-place-ext:PublicationMediaName'),
      issue_dates: children(s, 'cac-place-ext:AdditionalPublicationDocumentReference')
        .map((r) => textAt(r, 'cbc:IssueDate'))
        .filter((d): d is string => d !== null),
    })),
  }));
}

function resultsOf(cfs: XNode | undefined): TenderResultInfo[] {
  return children(cfs, 'cac:TenderResult').map((r) => {
    const awarded = at(r, 'cac:AwardedTenderedProject');
    return {
      result_code: textAt(r, 'cbc:ResultCode'),
      award_date: textAt(r, 'cbc:AwardDate'),
      winner: textAt(r, 'cac:WinningParty', 'cac:PartyName', 'cbc:Name'),
      amount_tax_exclusive: amountOf(at(awarded, 'cac:LegalMonetaryTotal', 'cbc:TaxExclusiveAmount')),
      received_tenders: textAt(r, 'cbc:ReceivedTenderQuantity'),
      lot_ids: texts(awarded, 'cbc:ProcurementProjectLotID'),
    };
  });
}

function guaranteesOf(terms: XNode | undefined): GuaranteeInfo[] {
  return children(terms, 'cac:RequiredFinancialGuarantee').map((g) => ({
    type_code: textAt(g, 'cbc:GuaranteeTypeCode'),
    amount_rate: textAt(g, 'cbc:AmountRate'),
    liability_amount: amountOf(child(g, 'cbc:LiabilityAmount')),
  }));
}

function booleanOf(value: string | null): boolean | null {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return null;
}

/** Final number of an Atom id such as …/licitacionesPerfilContratante/21025097. */
export function entryNumber(entryId: string): string | null {
  const m = /(\d+)\/?$/.exec(entryId);
  return m?.[1] ?? null;
}

function firstLinkHref(node: XNode): string | null {
  const links = children(node, 'link');
  const preferred = links.find((l) => attr(l, 'rel') === null || attr(l, 'rel') === 'alternate') ?? links[0];
  return attr(preferred, 'href');
}

/** Builds the ScrapedRecord of one <entry>. Throws if the entry lacks id/updated. */
export function recordFromEntry(entry: XNode, feed: FeedId): ScrapedRecord {
  const entryId = textAt(entry, 'id');
  if (entryId === null) throw new Error('Entrada sin <id>');
  const entryNum = entryNumber(entryId);
  if (entryNum === null) throw new Error(`No se puede leer el número de la entrada: ${entryId}`);
  const updated = textAt(entry, 'updated');
  if (updated === null) throw new Error(`Entrada sin <updated>: ${entryId}`);
  const cfs = child(entry, CFS);
  const process = at(cfs, 'cac:TenderingProcess');
  const terms = at(cfs, 'cac:TenderingTerms');
  const deadline = at(process, 'cac:TenderSubmissionDeadlinePeriod');
  const qualification = at(terms, 'cac:TendererQualificationRequest');
  const lots = lotsOf(cfs);
  const lotCriteria = children(cfs, 'cac:ProcurementProjectLot').flatMap((lot, i) =>
    criteriaOf(at(lot, 'cac:TenderingTerms'), lots[i]?.id ?? null),
  );
  const fundingNode = child(terms, 'cbc:FundingProgramCode');
  const funding = textOf(fundingNode);
  const ted = children(cfs, 'cbc:UUID').find((u) => attr(u, 'schemeName') === 'TED');
  return {
    feed,
    entry_id: entryId,
    entry_num: entryNum,
    updated,
    link: firstLinkHref(entry),
    title: textAt(entry, 'title'),
    summary: textAt(entry, 'summary'),
    folder_id: textAt(cfs, 'cbc:ContractFolderID'),
    status_code: textAt(cfs, 'cbc-place-ext:ContractFolderStatusCode'),
    ted_uuid: textOf(ted),
    party: partyOf(cfs),
    project: projectOf(cfs),
    lots,
    process: {
      procedure_code: textAt(process, 'cbc:ProcedureCode'),
      urgency_code: textAt(process, 'cbc:UrgencyCode'),
      submission_method_code: textAt(process, 'cbc:SubmissionMethodCode'),
      part_presentation_code: textAt(process, 'cbc:PartPresentationCode'),
      over_threshold: booleanOf(textAt(process, 'cbc:OverThresholdIndicator')),
      deadline_date: textAt(deadline, 'cbc:EndDate'),
      deadline_time: textAt(deadline, 'cbc:EndTime'),
    },
    terms: {
      submission_endpoint: textAt(terms, 'cac:TenderRecipientParty', 'cbc:EndpointID'),
      criteria: [...criteriaOf(terms, null), ...lotCriteria],
      guarantees: guaranteesOf(terms),
      financial_criteria: typedDescriptions(qualification, 'cac:FinancialEvaluationCriteria', 'cbc:EvaluationCriteriaTypeCode'),
      technical_criteria: typedDescriptions(qualification, 'cac:TechnicalEvaluationCriteria', 'cbc:EvaluationCriteriaTypeCode'),
      specific_requirements: typedDescriptions(qualification, 'cac:SpecificTendererRequirement', 'cbc:RequirementTypeCode'),
      required_classifications: children(qualification, 'cac:RequiredBusinessClassificationScheme').flatMap((s) =>
        children(s, 'cac:ClassificationCategory')
          .map((c) => textAt(c, 'cbc:CodeValue'))
          .filter((v): v is string => v !== null),
      ),
      funding_program: funding === null ? null : { code: funding, name: attr(fundingNode, 'name') },
      language: textAt(terms, 'cac:Language', 'cbc:ID'),
    },
    documents: documentsOf(cfs),
    notices: noticesOf(cfs),
    results: resultsOf(cfs),
  };
}

/** Parses one ATOM page of a PLACSP feed. */
export function parseFeedPage(xml: string, feed: FeedId): ParsedPage {
  const doc = parseXmlCanonical(xml);
  const root = child(doc, 'feed');
  if (root === undefined) throw new Error('El documento no es un feed ATOM (falta <feed>)');
  const links = children(root, 'link');
  const linkOf = (rel: string): string | null => attr(links.find((l) => attr(l, 'rel') === rel), 'href');
  const entries: ScrapedRecord[] = [];
  const entryErrors: ParsedPage['entry_errors'] = [];
  for (const entry of children(root, 'entry')) {
    try {
      entries.push(recordFromEntry(entry, feed));
    } catch (err) {
      entryErrors.push({ entry_id: textAt(entry, 'id'), message: (err as Error).message });
    }
  }
  const tombstones: Tombstone[] = children(root, 'at:deleted-entry')
    .map((t) => {
      const ref = attr(t, 'ref');
      const when = attr(t, 'when');
      return ref === null || when === null ? null : { ref, when, comment: attr(child(t, 'at:comment'), 'type') };
    })
    .filter((t): t is Tombstone => t !== null);
  return {
    feed_atom_id: textAt(root, 'id'),
    self: linkOf('self'),
    next: linkOf('next'),
    updated: textAt(root, 'updated'),
    entries,
    tombstones,
    entry_errors: entryErrors,
  };
}
