/* Neurosurg Clinic – promemoria per patologia: cosa chiedere, cosa esaminare, figure.
   ask: domande dell'anamnesi recente · exam: [voce, scheda dell'esame] · fig: figure da mostrare
   hl: righe dell'esame da evidenziare (nc.<nervo>, f.<muscolo>, r.<riflesso>) */
window.NXG=(function(){
var P={
sella:{t:'Lesione sellare',
 ask:['Calo del visus o restringimento del campo visivo (urta oggetti di lato?)','Diplopia, ptosi','Cefalea: sede, da quanto, esordio improvviso (apoplessia)',
  'Donna: ciclo, amenorrea, galattorrea, infertilità · Uomo: calo della libido, disfunzione erettile',
  'Acromegalia: anelli e scarpe stretti, tratti del viso cambiati, sudorazione, apnee notturne',
  'Cushing: aumento di peso centrale, smagliature rosso-violacee, ipertensione, diabete, fragilità cutanea',
  'Ipopituitarismo: astenia, freddo, ipotensione, nausea','Poliuria e polidipsia (diabete insipido)','Terapie ormonali in corso (cabergolina, sostitutive)'],
 exam:[['Campo visivo per confronto: quadranti temporali, target rosso','nc'],['Visus per occhio','nc'],['Motilità oculare III–IV–VI (seno cavernoso)','nc'],
  ['Sensibilità V1–V2','nc'],['Segni endocrini: habitus acromegalico o cushingoide','con']],
 fig:['campo'],hl:['nc.2','nc.oc','nc.p','nc.5']},
cranio:{t:'Lesione cerebrale',
 ask:['Cefalea: mattutina, peggiora da sdraiato, con tosse o sforzo, vomito a getto','Crisi epilettiche: tipo, frequenza, ultima crisi, farmaci',
  'Deficit di forza o sensibilità, impaccio di un arto','Disturbi del linguaggio (parola, comprensione)','Cambiamenti di comportamento, memoria, attenzione (chiedi ai familiari)',
  'Disturbi visivi','Equilibrio e marcia','Metastasi: tumore primitivo, stadiazione, ultima terapia oncologica, performance status'],
 exam:[['GCS, orientamento e linguaggio','cos'],['Pupille e fundus (papilledema)','nc'],['Campo visivo per confronto (difetti omonimi)','nc'],
  ['Mingazzini I e II, slivellamento','mot'],['Forza segmentaria e ROT, Babinski','rif'],['Neglect ed estinzione','cos'],['Coordinazione e marcia (fossa cranica posteriore)','sens'],['KPS','seg']],
 fig:['campo','lobi'],hl:['nc.2','nc.p','nc.7']},
vasc:{t:'Patologia vascolare',
 ask:['Cefalea improvvisa "la peggiore della vita": ora esatta di insorgenza','Perdita di coscienza, crisi epilettiche','Nausea, vomito, rigidità nucale, fotofobia',
  'Diplopia, ptosi (III nervo)','Familiarità per aneurismi o ESA, rene policistico','Fumo, ipertensione, cocaina','Antitrombotici in corso'],
 exam:[['GCS e scala Hunt-Hess / WFNS','cos'],['III nervo: ptosi, midriasi, occhio in basso e in fuori','nc'],['Segni meningei','seg'],['Deficit focali','mot']],
 fig:['occhio'],hl:['nc.p','nc.oc']},
trauma:{t:'Trauma ed ematomi',
 ask:['Dinamica del trauma, ora','Perdita di coscienza, amnesia, intervallo lucido','Anticoagulanti e antiaggreganti: farmaco, ultima dose',
  'Cadute recenti, alcol','Cefalea ingravescente, vomito, sonnolenza','Ematoma cronico: confusione o impaccio nelle settimane precedenti'],
 exam:[['GCS con E, V, M separati','cos'],['Pupille: diametro e reattività','nc'],['Emiparesi, Mingazzini','mot'],
  ['Segni di frattura della base: occhi da procione, segno di Battle, oto/rinoliquorrea','con']],
 fig:['gcs'],hl:['nc.p']},
idro:{t:'Idrocefalo',
 ask:['Marcia: difficoltà ad avviarsi, passi piccoli, cadute','Memoria e attenzione, rallentamento','Urgenza o incontinenza urinaria',
  'Da quanto e in che ordine sono comparsi','Portatore di derivazione: tipo di valvola, regolazione, ultimo controllo',
  'Malfunzionamento: cefalea, vomito, sonnolenza, disturbi visivi'],
 exam:[['Marcia: test dei 10 m e Timed Up and Go','sens'],['Coordinazione, Romberg','sens'],['Pupille, fundus, sguardo verso l\'alto (Parinaud)','nc'],['Valutazione cognitiva (MMSE)','cos']],
 fig:['marce'],hl:['nc.oc','nc.2']},
lomb:{t:'Rachide lombare',
 ask:['Dolore: lombare o radicolare, sede di irradiazione (fino al piede?)','Peggiora con tosse e starnuti, seduto o in piedi',
  'Claudicatio: dopo quanti metri, migliora flettendosi o sedendosi','Formicolii e debolezza (inciampa, piede cadente)',
  'Bandiere rosse: anestesia a sella, ritenzione o incontinenza, deficit bilaterali','Febbre, calo ponderale, neoplasia, trauma, osteoporosi',
  'Terapie fatte: FANS, cortisone, fisioterapia, infiltrazioni','Lavoro e attività fisica'],
 exam:[['Forza: psoas, quadricipite, tibiale anteriore, estensore dell\'alluce, tricipite surale','mot'],['ROT rotuleo (L4) e achilleo (S1)','rif'],
  ['Lasègue e Wassermann con gradi','seg'],['Sensibilità per dermatomero e sella','sens'],['Punte (S1) e talloni (L4–L5)','sens'],['Sfinteri, tono anale se sospetta cauda','seg']],
 fig:['lomb','gamba'],hl:['f.ilio','f.quad','f.ta','f.ehl','f.gast','r.rot','r.ach']},
cerv:{t:'Rachide cervicale',
 ask:['Goffaggine delle mani: abbottonarsi, scrivere, oggetti che cadono','Instabilità della marcia, cadute','Formicolii alle mani, segno di Lhermitte',
  'Dolore cervicale o brachiale, irradiazione','Urgenza minzionale','Da quanto e come progredisce (mJOA)'],
 exam:[['Hoffmann, Babinski, clono','rif'],['ROT arti superiori: bicipitale, stiloradiale (invertito?), tricipitale','rif'],
  ['Finger escape e grip and release','mot'],['Forza C5–T1','mot'],['Marcia in tandem, Romberg','sens'],['Livello sensitivo','sens']],
 fig:['cerv','mano'],hl:['f.delt','f.bic','f.est','f.tric','f.fl','f.int','r.bic','r.sr','r.tric']},
spina:{t:'Frattura o tumore spinale',
 ask:['Dinamica (trauma) o dolore notturno, a riposo (tumore)','Deficit di forza o sensibilità, da quando','Sfinteri','Neoplasia nota, calo ponderale','Osteoporosi, terapia steroidea'],
 exam:[['Livello sensitivo e sensibilità sellare','sens'],['Forza per miotomo, ASIA','mot'],['ROT e segni piramidali','rif'],['Tono anale e contrazione volontaria','seg']],
 fig:['livelli'],hl:[]},
dbs:{t:'Disturbo del movimento (DBS)',
 ask:['Anni di malattia, sintomo d\'esordio e lato','Risposta alla levodopa, fluttuazioni (ON/OFF), discinesie','Tremore, freezing, cadute',
  'Memoria, allucinazioni, depressione, impulsività','Terapia: dosi e orari (LEDD)','Aspettative del paziente'],
 exam:[['Tremore a riposo, posturale, d\'azione','mot'],['Rigidità e bradicinesia (finger tapping)','mot'],['Marcia, pull test','sens'],['Esame in OFF e in ON se disponibile','cat']],
 fig:['marce'],hl:[]},
epi:{t:'Epilessia',
 ask:['Semiologia delle crisi: aura, cosa vedono i testimoni, durata, stato post-critico','Frequenza, ultima crisi, crisi in sonno',
  'Farmaci provati e dosi (farmacoresistenza)','Età d\'esordio, convulsioni febbrili, traumi, meningiti','Memoria, linguaggio, umore','Lavoro, guida, impatto sulla vita'],
 exam:[['Linguaggio e memoria','cos'],['Campo visivo (lobo temporale, radiazioni ottiche)','nc'],['Deficit focali','mot']],
 fig:['campo','lobi'],hl:['nc.2']},
trig:{t:'Nevralgia trigeminale',
 ask:['Dolore: branca (V1, V2, V3), lato','Tipo: scossa, pochi secondi, intervalli liberi','Trigger: parlare, masticare, toccare il viso, vento',
  'Dolore di fondo continuo','Risposta a carbamazepina / oxcarbazepina, effetti collaterali','Sclerosi multipla, interventi precedenti'],
 exam:[['Sensibilità del viso per branca','nc'],['Riflesso corneale','nc'],['Masseteri','nc'],['Altri nervi cranici','nc']],
 fig:['viso'],hl:['nc.5','nc.7']},
pump:{t:'Pompa intratecale',
 ask:['Indicazione: spasticità o dolore','Farmaco e dose, ultimo riempimento, data allarme','Efficacia, effetti collaterali','Segni di sottodosaggio o sovradosaggio'],
 exam:[['Spasticità (Ashworth) e forza','mot'],['Tasca della pompa e ferita','seg']],fig:[],hl:[]},
gen:{t:'Generale',ask:['Perché è qui oggi e chi lo invia','Sintomi: inizio, andamento, cosa li peggiora o migliora','Terapie fatte'],
 exam:[['Esame neurologico completo','cos']],fig:[],hl:[]}
};
var MAP={ipo:'sella',gli:'cranio',men:'cranio',met:'cranio',onc:'cranio',cc:'cranio',bio:'cranio',cav:'cranio',aneu:'vasc',mav:'vasc',
 hsdc:'trauma',tce:'trauma',nph:'idro',dve:'idro',ern:'lomb',sten:'lomb',spl:'lomb',mcs:'cerv',frat:'spina',spt:'spina',
 dbs:'dbs',vns:'epi',epi:'epi',seeg:'epi',trig:'trig',pump:'pump',altro:'gen'};

/* ---------- figure ---------- */
function eye(cx,cy,r,shade){return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" class="fv"/>'+(shade||'').replace(/C/g,cx).replace(/Y/g,cy)}
function half(side,r){ // side: l/r = metà sinistra/destra del campo
  return '<path class="fx" d="M C Y m0 -'+r+' a'+r+' '+r+' 0 0 '+(side==='l'?0:1)+' 0 '+(2*r)+'z"/>'}
function quad(q,r){ // ul ur ll lr
  var dx=q[1]==='l'?-r:r,dy=q[0]==='u'?-r:r,sw=(q==='ur'||q==='ll')?1:0;
  return '<path class="fx" d="M C Y l0 '+dy+' a'+r+' '+r+' 0 0 '+sw+' '+dx+' '+(-dy)+'z"/>'}
function vf(title,where,l,r){var R=24;
  return '<figure class="vf"><svg viewBox="0 0 130 64" role="img" aria-label="'+title+'">'+eye(34,32,R,l)+eye(96,32,R,r)+
   '<text x="34" y="62" class="ft">OS</text><text x="96" y="62" class="ft">OD</text></svg><figcaption><b>'+title+'</b>'+where+'</figcaption></figure>'}
var R=24,FULL='<circle cx="C" cy="Y" r="'+R+'" class="fx"/>';
var FIG={
campo:{t:'Difetti del campo visivo (come li vede il paziente; area scura = non vista)',h:'<div class="figrow">'+
 vf('Normale','','','')+
 vf('Cecità monoculare','<br>nervo ottico',FULL,'')+
 vf('Emianopsia bitemporale','<br>chiasma (adenoma ipofisario)',half('l',R),half('r',R))+
 vf('Emianopsia omonima destra','<br>tratto ottico o radiazioni sinistre',half('r',R),half('r',R))+
 vf('Quadrantanopsia superiore destra','<br>radiazioni temporali sinistre (Meyer)',quad('ur',R),quad('ur',R))+
 vf('Quadrantanopsia inferiore destra','<br>radiazioni parietali sinistre',quad('lr',R),quad('lr',R))+'</div>'},
occhio:{t:'Paralisi del III nervo e sindrome di Horner (occhio destro)',h:'<div class="figrow">'+
 eyes('Normale',0,0,0,0)+eyes('III nervo destro<br>ptosi, midriasi, occhio in basso e in fuori',1,1,1,0)+eyes('Horner destro<br>ptosi lieve, miosi',0,0,0.4,1)+'</div>'+
 '<p class="desc">Midriasi areattiva con ptosi = compressione del III (aneurisma della comunicante posteriore, erniazione uncale): urgenza.</p>'},
lomb:{t:'Radici lombari',h:tab(['Radice (disco tipico)','Dolore e sensibilità','Deficit motorio','Riflesso','Test'],[
 ['L3 (L2–L3)','faccia anteriore della coscia, ginocchio','quadricipite, psoas','rotuleo ridotto','Wassermann'],
 ['L4 (L3–L4)','faccia anteriore della coscia, gamba mediale, malleolo mediale','quadricipite, tibiale anteriore','rotuleo ridotto','Wassermann, cammino sui talloni'],
 ['L5 (L4–L5)','gamba laterale, dorso del piede, alluce','estensore dell\'alluce, tibiale anteriore, medio gluteo (piede cadente)','nessuno','Lasègue, cammino sui talloni'],
 ['S1 (L5–S1)','polpaccio, margine laterale e pianta del piede, 5° dito','tricipite surale (flessione plantare)','achilleo ridotto','Lasègue, cammino sulle punte'],
 ['Cauda equina','anestesia a sella, bilaterale','deficit bilaterali','achillei assenti','ritenzione urinaria, tono anale']])+
 '<p class="desc">Un\'ernia foraminale o extraforaminale colpisce la radice dello stesso livello (es. L4–L5 foraminale = L4).</p>'},
cerv:{t:'Radici cervicali',h:tab(['Radice (disco)','Dolore e sensibilità','Deficit motorio','Riflesso'],[
 ['C5 (C4–C5)','spalla, faccia laterale del braccio','deltoide, bicipite','bicipitale'],
 ['C6 (C5–C6)','faccia laterale dell\'avambraccio, pollice e indice','bicipite, estensori del polso','stiloradiale (bicipitale)'],
 ['C7 (C6–C7)','dito medio','tricipite, estensori delle dita, flessori del polso','tricipitale'],
 ['C8 (C7–T1)','anulare e mignolo, avambraccio mediale','flessori delle dita','flessori delle dita'],
 ['T1 (T1–T2)','faccia mediale del braccio','interossei','nessuno'],
 ['Mielopatia','mani intorpidite, Lhermitte','goffaggine, marcia spastica','ROT vivaci sotto la lesione, Hoffmann, Babinski']])+
 '<p class="desc">Riflesso stiloradiale invertito (flessione delle dita senza flessione del gomito) = lesione a livello C5–C6 con mielopatia.</p>'},
mano:{t:'Dermatomeri della mano sinistra, palmo (schema semplificato)',h:hand()},
gamba:{t:'Dermatomeri dell\'arto inferiore sinistro (schema semplificato)',h:leg()},
viso:{t:'Branche del trigemino',h:face()},
livelli:{t:'Livelli sensitivi di riferimento',h:tab(['Livello','Punto di repere'],[['C4','clavicole'],['C6','pollice'],['C7','dito medio'],['C8','mignolo'],['T4','capezzoli'],['T6','processo xifoideo'],['T10','ombelico'],['T12–L1','legamento inguinale'],['L4','malleolo mediale'],['L5','dorso del piede, alluce'],['S1','margine laterale del piede'],['S2–S4','regione perianale (sella)']])},
gcs:{t:'Glasgow Coma Scale',h:tab(['','4','3','2','1'],[['Occhi (E)','spontanea','alla voce','al dolore','nessuna']])+
 tab(['','5','4','3','2','1'],[['Verbale (V)','orientato','confuso','parole inappropriate','suoni incomprensibili','nessuna']])+
 tab(['','6','5','4','3','2','1'],[['Motoria (M)','esegue ordini','localizza','retrae','flessione anomala','estensione','nessuna']])+
 '<p class="desc">Trauma lieve 13–15, moderato 9–12, grave ≤8.</p>'},
lobi:{t:'Funzioni dei lobi: cosa cercare',h:tab(['Lobo','Deficit da cercare'],[
 ['Frontale','emiparesi controlaterale, afasia motoria (emisfero dominante), disinibizione, apatia, incontinenza, riflessi di prensione'],
 ['Temporale','afasia sensitiva (dominante), memoria, quadrantanopsia superiore, crisi con aura'],
 ['Parietale','ipoestesia controlaterale, neglect (non dominante), aprassia, acalculia, quadrantanopsia inferiore'],
 ['Occipitale','emianopsia omonima controlaterale'],
 ['Cervelletto','atassia, dismetria, nistagmo, marcia a base allargata'],
 ['Tronco','nervi cranici + deficit crociati, disfagia, disartria']])},
marce:{t:'Marce tipiche',h:tab(['Marcia','Come appare','Dove pensare'],[
 ['Magnetica','piedi incollati, avvio difficile, girata a più passi','idrocefalo normoteso'],
 ['Parkinsoniana','piccoli passi, festinante, tronco flesso, poca pendolarità','Parkinson'],
 ['Spastica (a forbice)','rigida, punte che strisciano','mielopatia, lesione parasagittale'],
 ['Atassica','base allargata, sbanda','cervelletto (o propriocezione se peggiora a occhi chiusi)'],
 ['Steppante','solleva il ginocchio, piede cadente','L5, nervo peroneo']])}
};
function tab(h,rows){return '<div class="tw"><table class="ftab"><thead><tr>'+h.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr></thead><tbody>'+
  rows.map(function(r){return '<tr>'+r.map(function(x,i){return i?'<td>'+x+'</td>':'<th>'+x+'</th>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'}
function eyes(cap,ptosis,down,mid,mio){ // occhio sinistro del paziente a destra della figura
  function one(cx,aff){var iy=aff&&down?5:0,ix=aff&&down?-8:0,pr=aff?(mio?2.5:mid>0.5?7:3.5):3.5,lid=aff&&ptosis?-2:aff&&mio?-8:-13;
    return '<ellipse cx="'+cx+'" cy="30" rx="22" ry="13" class="fv"/><circle cx="'+(cx+ix)+'" cy="'+(30+iy)+'" r="9" class="fi"/><circle cx="'+(cx+ix)+'" cy="'+(30+iy)+'" r="'+pr+'" class="fp"/>'+
     '<path class="fl" d="M'+(cx-24)+' 30 Q'+cx+' '+(30+lid*2)+' '+(cx+24)+' 30 L'+(cx+24)+' 10 L'+(cx-24)+' 10z"/>'}
  return '<figure class="vf"><svg viewBox="0 0 130 56" role="img" aria-label="'+cap.replace(/<br>/,' ')+'">'+one(36,1)+one(96,0)+'<text x="36" y="54" class="ft">dx</text><text x="96" y="54" class="ft">sx</text></svg><figcaption>'+cap+'</figcaption></figure>'}
function hand(){return '<figure class="fig1"><svg viewBox="0 0 220 230" role="img" aria-label="Dermatomeri della mano">'+
 '<rect x="60" y="100" width="100" height="90" rx="18" class="d7"/>'+
 '<path d="M60 110 L60 190 Q60 200 70 205 L110 205 L110 100 Q75 100 60 110z" class="d6"/><path d="M110 100 L110 205 L150 205 Q160 200 160 190 L160 110 Q145 100 110 100z" class="d8"/>'+
 '<rect x="20" y="100" width="28" height="70" rx="14" transform="rotate(-35 34 135)" class="d6"/>'+
 '<rect x="62" y="20" width="22" height="88" rx="11" class="d6"/><rect x="88" y="8" width="22" height="100" rx="11" class="d7"/>'+
 '<rect x="114" y="16" width="22" height="92" rx="11" class="d8"/><rect x="140" y="36" width="20" height="72" rx="10" class="d8"/>'+
 '<rect x="70" y="200" width="80" height="28" class="d8" opacity=".5"/><rect x="70" y="200" width="40" height="28" class="d6" opacity=".5"/>'+
 '<text x="30" y="88" class="ft">C6</text><text x="99" y="60" class="ft">C7</text><text x="137" y="60" class="ft">C8</text><text x="86" y="160" class="ft">C6</text><text x="136" y="160" class="ft">C8</text></svg>'+
 '<figcaption>C6 pollice e indice · C7 dito medio · C8 anulare e mignolo (con il margine ulnare). Confini individuali variabili.</figcaption></figure>'}
function leg(){return '<figure class="fig1"><svg viewBox="0 0 260 300" role="img" aria-label="Dermatomeri arto inferiore">'+
 '<text x="65" y="14" class="ft">Faccia anteriore</text><text x="195" y="14" class="ft">Faccia posteriore</text>'+
 '<path d="M40 20 L90 20 L86 110 L44 110z" class="d3"/><path d="M44 110 L65 110 L62 230 L48 230z" class="d4"/><path d="M65 110 L86 110 L80 230 L62 230z" class="d5"/>'+
 '<path d="M48 230 L80 230 L96 270 Q98 282 86 282 L40 282 Q34 280 38 270z" class="d5"/><path d="M38 262 L48 230 L54 230 L46 282 L40 282 Q34 280 38 262z" class="d4"/><path d="M86 250 L96 270 Q98 282 86 282 L82 282z" class="d1"/>'+
 '<path d="M170 20 L220 20 L216 110 L174 110z" class="d2"/><path d="M174 110 L216 110 L210 230 L178 230z" class="d1"/>'+
 '<path d="M178 230 L210 230 L214 282 L174 282z" class="d1"/>'+
 '<text x="65" y="70" class="ft">L3</text><text x="55" y="170" class="ft">L4</text><text x="73" y="170" class="ft">L5</text><text x="66" y="262" class="ft">L5</text><text x="91" y="296" class="ft">S1</text>'+
 '<text x="195" y="70" class="ft">S2</text><text x="195" y="170" class="ft">S1</text><text x="194" y="262" class="ft">S1 (pianta)</text></svg>'+
 '<figcaption>L4 gamba mediale e malleolo mediale · L5 gamba laterale, dorso del piede e alluce · S1 polpaccio, margine laterale e pianta del piede. Schema semplificato.</figcaption></figure>'}
function face(){return '<figure class="fig1"><svg viewBox="0 0 200 220" role="img" aria-label="Branche del trigemino">'+
 '<defs><clipPath id="fc"><ellipse cx="100" cy="110" rx="70" ry="95"/></clipPath></defs>'+
 '<g clip-path="url(#fc)"><rect x="0" y="0" width="200" height="88" class="d6"/><rect x="0" y="88" width="200" height="56" class="d7"/><rect x="0" y="144" width="200" height="80" class="d8"/></g>'+
 '<ellipse cx="100" cy="110" rx="70" ry="95" fill="none" class="fo"/><ellipse cx="75" cy="92" rx="11" ry="6" class="fo" fill="none"/><ellipse cx="125" cy="92" rx="11" ry="6" class="fo" fill="none"/>'+
 '<path d="M100 98 L94 128 L106 128" class="fo" fill="none"/><path d="M80 158 Q100 168 120 158" class="fo" fill="none"/>'+
 '<text x="100" y="50" class="ft">V1</text><text x="150" y="122" class="ft">V2</text><text x="100" y="190" class="ft">V3</text></svg>'+
 '<figcaption>V1 fronte, palpebra superiore, dorso del naso (corneale) · V2 zigomo, labbro superiore, ala del naso · V3 mento, labbro inferiore, mandibola (risparmia l\'angolo: C2–C3); motorio ai masseteri.</figcaption></figure>'}
return {P:P,MAP:MAP,FIG:FIG,prof:function(cat){return P[MAP[cat]||'gen']}};
})();
