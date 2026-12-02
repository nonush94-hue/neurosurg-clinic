// ClinicalTrials.gov API v2 (public, CORS-enabled). Finds recruiting studies for a condition or keyword.
const BASE = 'https://clinicaltrials.gov/api/v2/studies';

export const STATUSES = [
  { id: 'RECRUITING', label: 'Recruiting' },
  { id: 'NOT_YET_RECRUITING', label: 'Not yet recruiting' },
  { id: 'ACTIVE_NOT_RECRUITING', label: 'Active, not recruiting' },
  { id: 'COMPLETED', label: 'Completed' },
];

export async function searchTrials({ cond = '', term = '', country = '', statuses = ['RECRUITING'], pageToken = '' }) {
  const p = new URLSearchParams({ format: 'json', pageSize: '20', countTotal: 'true' });
  if (cond) p.set('query.cond', cond);
  if (term) p.set('query.term', term);
  if (country) p.set('query.locn', country);
  if (statuses.length) p.set('filter.overallStatus', statuses.join(','));
  if (pageToken) p.set('pageToken', pageToken);
  const res = await fetch(BASE + '?' + p.toString());
  if (!res.ok) throw new Error('ClinicalTrials.gov ' + res.status);
  const j = await res.json();
  return { total: j.totalCount ?? null, next: j.nextPageToken || '', studies: (j.studies || []).map(norm) };
}

function norm(s) {
  const ps = s.protocolSection || {};
  const id = ps.identificationModule || {}, st = ps.statusModule || {}, de = ps.designModule || {};
  const locs = (ps.contactsLocationsModule || {}).locations || [];
  return {
    nct: id.nctId, title: id.briefTitle || id.officialTitle || '', status: st.overallStatus || '',
    start: (st.startDateStruct || {}).date || '', phases: de.phases || [], type: de.studyType || '',
    conditions: (ps.conditionsModule || {}).conditions || [],
    sponsor: ((ps.sponsorCollaboratorsModule || {}).leadSponsor || {}).name || '',
    countries: [...new Set(locs.map((l) => l.country).filter(Boolean))],
    enrollment: ((de.enrollmentInfo || {}).count) || null,
  };
}

export const trialUrl = (nct) => 'https://clinicaltrials.gov/study/' + nct;
