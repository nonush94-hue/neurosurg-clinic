// Interface strings. Content (scores, guidelines) is English for now; translations go in a separate content layer.
import { store } from './store.js';

const S = {
  en: {
    home: 'Home', scores: 'Scores', guidelines: 'Guidelines', literature: 'Literature', tools: 'Tools', more: 'More',
    search: 'Search', searchPh: 'Search scores, classifications, guidelines, PubMed…', all: 'All', saved: 'Saved',
    recent: 'Recently opened', favourites: 'Saved', nothingSaved: 'Nothing saved yet. Tap the star on any score, guideline or article.',
    scoresCount: '{n} scores and classifications', categories: 'Categories', total: 'Total', result: 'Result',
    copy: 'Copy result', copied: 'Copied', reset: 'Reset', references: 'References', notes: 'Notes', interpretation: 'Interpretation',
    draft: 'Draft · pending editorial review', reviewed: 'Reviewed', flags: 'To verify', back: 'Back',
    feed: 'My feed', pubmed: 'PubMed search', trials: 'Clinical trials', savedArticles: 'Saved articles',
    feedIntro: 'New articles matching your topics and journals, straight from PubMed.', editTopics: 'Edit topics',
    topics: 'Topics', journals: 'Journals', types: 'Article types', period: 'Period', days: 'last {n} days',
    anyJournal: 'Any journal', newSince: 'new since your last visit', loadMore: 'Load more', abstract: 'Abstract',
    noAbstract: 'No abstract available.', openPubmed: 'Open in PubMed', related: 'Similar articles', citation: 'Copy citation',
    exportRis: 'Export RIS', results: '{n} results', sort: 'Sort', relevance: 'Relevance', newest: 'Newest',
    offline: 'You are offline. PubMed needs a connection; saved articles still work.', error: 'Something went wrong: {e}',
    searchPubmedFor: 'Search PubMed for “{q}”', noResults: 'No matches in the library.', guidelinesCount: '{n} guidelines',
    region: 'Region', current: 'Current', superseded: 'Superseded', keyPoints: 'Key points (paraphrased)', officialSource: 'Official source',
    disclaimer: 'Education and reference only. Not medical advice. Clinical decisions remain the responsibility of the treating clinician. Check every value against the original source.',
    settings: 'Settings', language: 'Language', theme: 'Theme', auto: 'Auto', light: 'Light', dark: 'Dark',
    clinic: 'Neurosurg Clinic', clinicDesc: 'Bedside visits, exam, patient archive and research export.',
    predict: 'Neurosurg Predict', predictDesc: 'Predictive models for neurosurgical outcomes.',
    learn: 'Neurosurg Learn', learnDesc: 'Anatomy, approaches and learning modules.',
    validate: 'Validate', validateDesc: 'Prospectively validate any score in your own patients: record at baseline, add the outcome, watch the AUC build.',
    soon: 'Coming soon', open: 'Open', alertsTitle: 'Alerts', addAlert: 'Save this search as an alert',
    alertSaved: 'Alert saved', checkNow: 'Check now', removeAlert: 'Remove', newCount: '{n} new',
    trialsIntro: 'Find studies on ClinicalTrials.gov.', condition: 'Condition', keyword: 'Keyword', country: 'Country', status: 'Status',
    welcome: 'Your neurosurgery workspace', welcomeSub: 'Scores, classifications, guidelines and the latest literature in one place.',
    quick: 'Quick access', libStats: 'Library', clear: 'Clear', calc: 'Calculator', selectGrade: 'Select the class that applies',
    missing: 'Fill in every field to see the result', apply: 'Apply', cancel: 'Cancel', builder: 'Query builder',
    showQuery: 'Show query', yearFrom: 'From year', yearTo: 'To year', share: 'Share',
    relatedScores: 'Related scores', editorial: 'Editorial queue', editorialIntro: 'Every entry stays a draft until a named editor checks it against the original source. Flags say what to verify. Export the CSV to assign reviews and record reviewer, date, decision and notes. Use approved only after checking the source, scoring, interpretation and copyright.',
    editorialDesc: 'Drafts and flags awaiting expert review.', events: 'Congresses & courses', eventsDesc: 'Upcoming neurosurgical meetings, with abstract deadlines.',
    eventsNote: 'Dates marked ≈ are provisional. Always confirm on the organiser’s website.',
    tba: 'Date to be announced', generalTopic: 'General neurosurgery', addCalendar: 'Add to calendar',
    evidence: 'Validated where?', derivation: 'Derivation', validation: 'Validation',
    lvl_extensive: 'Extensively validated', lvl_moderate: 'Externally validated', lvl_limited: 'Limited validation', lvl_none: 'Not externally validated',
  },
  it: {
    home: 'Home', scores: 'Score', guidelines: 'Linee guida', literature: 'Letteratura', tools: 'Strumenti', more: 'Altro',
    search: 'Cerca', searchPh: 'Cerca score, classificazioni, linee guida, PubMed…', all: 'Tutti', saved: 'Salvati',
    recent: 'Aperti di recente', favourites: 'Salvati', nothingSaved: 'Ancora niente di salvato. Tocca la stella su score, linee guida o articoli.',
    scoresCount: '{n} score e classificazioni', categories: 'Categorie', total: 'Totale', result: 'Risultato',
    copy: 'Copia risultato', copied: 'Copiato', reset: 'Azzera', references: 'Bibliografia', notes: 'Note', interpretation: 'Interpretazione',
    draft: 'Bozza · in attesa di revisione editoriale', reviewed: 'Revisionato', flags: 'Da verificare', back: 'Indietro',
    feed: 'Il mio feed', pubmed: 'Ricerca PubMed', trials: 'Trial clinici', savedArticles: 'Articoli salvati',
    feedIntro: 'Nuovi articoli sui tuoi argomenti e riviste, direttamente da PubMed.', editTopics: 'Modifica argomenti',
    topics: 'Argomenti', journals: 'Riviste', types: 'Tipo di articolo', period: 'Periodo', days: 'ultimi {n} giorni',
    anyJournal: 'Qualsiasi rivista', newSince: 'nuovi dall’ultima visita', loadMore: 'Carica altri', abstract: 'Abstract',
    noAbstract: 'Abstract non disponibile.', openPubmed: 'Apri in PubMed', related: 'Articoli simili', citation: 'Copia citazione',
    exportRis: 'Esporta RIS', results: '{n} risultati', sort: 'Ordina', relevance: 'Rilevanza', newest: 'Più recenti',
    offline: 'Sei offline. PubMed richiede la connessione; gli articoli salvati restano disponibili.', error: 'Qualcosa è andato storto: {e}',
    searchPubmedFor: 'Cerca “{q}” su PubMed', noResults: 'Nessun risultato nella libreria.', guidelinesCount: '{n} linee guida',
    region: 'Area', current: 'Vigente', superseded: 'Superata', keyPoints: 'Punti chiave (parafrasati)', officialSource: 'Fonte ufficiale',
    disclaimer: 'Solo a scopo formativo e di consultazione. Non è un consiglio medico. Le decisioni cliniche restano responsabilità del medico curante. Verifica ogni valore sulla fonte originale.',
    settings: 'Impostazioni', language: 'Lingua', theme: 'Tema', auto: 'Auto', light: 'Chiaro', dark: 'Scuro',
    clinic: 'Neurosurg Clinic', clinicDesc: 'Visite al letto, esame obiettivo, archivio pazienti ed export per la ricerca.',
    predict: 'Neurosurg Predict', predictDesc: 'Modelli predittivi per gli outcome neurochirurgici.',
    learn: 'Neurosurg Learn', learnDesc: 'Anatomia, approcci e moduli di apprendimento.',
    validate: 'Validate', validateDesc: 'Valida in modo prospettico qualsiasi score nei tuoi pazienti: registra al basale, aggiungi l’outcome, osserva l’AUC.',
    soon: 'In arrivo', open: 'Apri', alertsTitle: 'Alert', addAlert: 'Salva questa ricerca come alert',
    alertSaved: 'Alert salvato', checkNow: 'Controlla ora', removeAlert: 'Rimuovi', newCount: '{n} nuovi',
    trialsIntro: 'Trova studi su ClinicalTrials.gov.', condition: 'Patologia', keyword: 'Parola chiave', country: 'Paese', status: 'Stato',
    welcome: 'Il tuo spazio di lavoro neurochirurgico', welcomeSub: 'Score, classificazioni, linee guida e la letteratura più recente in un unico posto.',
    quick: 'Accesso rapido', libStats: 'Libreria', clear: 'Cancella', calc: 'Calcolatore', selectGrade: 'Seleziona la classe corrispondente',
    missing: 'Compila tutti i campi per vedere il risultato', apply: 'Applica', cancel: 'Annulla', builder: 'Costruttore di query',
    showQuery: 'Mostra query', yearFrom: 'Dall’anno', yearTo: 'All’anno', share: 'Condividi',
    relatedScores: 'Score correlati', editorial: 'Coda editoriale', editorialIntro: 'Ogni voce resta una bozza finché un editor nominato non la verifica sulla fonte originale. Le segnalazioni indicano cosa verificare. Esporta il CSV per assegnare le revisioni e registrare revisore, data, decisione e note. Usa approved solo dopo aver verificato fonte, punteggio, interpretazione e copyright.',
    editorialDesc: 'Bozze e segnalazioni in attesa di revisione esperta.', events: 'Congressi e corsi', eventsDesc: 'Prossimi congressi neurochirurgici, con le scadenze per gli abstract.',
    eventsNote: 'Le date con ≈ sono provvisorie. Verifica sempre sul sito degli organizzatori.',
    tba: 'Data da annunciare', generalTopic: 'Neurochirurgia generale', addCalendar: 'Aggiungi al calendario',
    evidence: 'Dove è stato validato?', derivation: 'Derivazione', validation: 'Validazione',
    lvl_extensive: 'Ampiamente validato', lvl_moderate: 'Validato esternamente', lvl_limited: 'Validazione limitata', lvl_none: 'Nessuna validazione esterna',
  },
};

export function lang() {
  const l = store.get('lang', null);
  if (l) return l;
  return (navigator.language || 'en').toLowerCase().startsWith('it') ? 'it' : 'en';
}
export function t(key, vars = {}) {
  const s = (S[lang()] && S[lang()][key]) || S.en[key] || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}
