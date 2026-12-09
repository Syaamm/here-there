// Where every "Get the app" button goes: down to the store badges (there is no web version of the app any more).
const APP_URL = "#get-the-app";

const COPY = {
  en: {
    "nav.features":"Features",
    "hero.here.title":"Be here.<br>Be together.",
    "hero.here.subtitle":"See what is happening near you in the next few hours, a coffee, a run, an aperitivo, and join people you have not met yet. Verified adults only. No payments.",
    "hero.there.title":"Go there.<br>Together.",
    "hero.there.subtitle":"Found a place you want to see? Find people with the same destination and dates, agree a plan as a group, and travel together. Verified adults only. Trips are proposals, never bookings.",
    "footer.desc":"LAMIS brings people together for real-world plans. HERE for what is happening near you soon, THERE for the trips you want to share.",
    "modes.here.tagline":"Be here. Be together.",
    "modes.there.tagline":"Go there. Together.",
    "compare.r2":"Looking ahead",
    "compare.r2.here":"The next few hours, up to tomorrow",
    "compare.r2.there":"Days to months from now",
    "compare.r3":"What you find",
    "compare.r3.here":"A plan at a real public place: coffee, drinks, food, sports, culture",
    "compare.r3.there":"A trip proposal, or people heading to the same place",
    "compare.r4":"How you are matched",
    "compare.r4.here":"Distance, start time, category and free places",
    "compare.r4.there":"Destination, overlapping dates, budget and travel style",
    "compare.r5":"It ends with",
    "compare.r5.here":"You show up and meet",
    "compare.r5.there":"A group that agrees a plan",
    "who.eyebrow":"MADE FOR",
    "who.title":"For people who would<br>rather do it together.",
    "who.subtitle":"You do not need a ready-made group of friends. You need a plan, and someone to share it with.",
    "who.both":"HERE + THERE",
    "who.c1.title":"New in town",
    "who.c1.text":"Meet people nearby without a circle to start from. Join a coffee in the next hour.",
    "who.c2.title":"Busy professional",
    "who.c2.text":"Make a plan on the spot. Host an aperitivo after work for six.",
    "who.c3.title":"Solo traveller",
    "who.c3.text":"Join a public city walk while you are abroad, then find companions for the next trip.",
    "who.c4.title":"Flexible explorer",
    "who.c4.text":"Have dates and a rough budget in mind? Find a group that fits them.",
    "who.c5.title":"Group organiser",
    "who.c5.text":"Recruit the right four to six people for a weekend away.",
    "who.c6.title":"Remote worker",
    "who.c6.text":"Meet people and explore new places while your location keeps changing.",
    "flows.eyebrow":"STEP BY STEP",
    "flows.title":"From hello<br>to a real plan.",
    "flows.subtitle":"Both products work the same way at heart: find it, ask to join, get approved, then do it together.",
    "flows.note":"Nobody can read a group chat before they are approved.",
    "flow.here.s1.title":"Discover nearby",
    "flow.here.s1.text":"Browse the feed or the map for plans starting soon.",
    "flow.here.s2.title":"Check the details",
    "flow.here.s2.text":"Time, place, group size and who is hosting.",
    "flow.here.s3.title":"Ask to join",
    "flow.here.s3.text":"Add a short hello. Some hosts let verified people in straight away.",
    "flow.here.s4.title":"Get approved",
    "flow.here.s4.text":"Once you are in, the plan's group chat opens.",
    "flow.here.s5.title":"Meet up",
    "flow.here.s5.text":"Show up, enjoy it, and build your reliability.",
    "flow.there.s1.title":"Search a destination",
    "flow.there.s1.text":"Filter by place, dates, budget and travel style.",
    "flow.there.s2.title":"Open a trip",
    "flow.there.s2.text":"See the organizer, the plan and the estimated budget.",
    "flow.there.s3.title":"Apply with an intro",
    "flow.there.s3.text":"Say hello and confirm that dates and budget work for you.",
    "flow.there.s4.title":"Get approved",
    "flow.there.s4.text":"The organizer reviews. The private chat and plan open after approval.",
    "flow.there.s5.title":"Agree the plan",
    "flow.there.s5.text":"Vote on dates, build the itinerary, then book for yourself.",
    "features.eyebrow":"WHAT YOU CAN DO",
    "features.title":"Everything you need,<br>nothing you do not.",
    "features.subtitle":"No endless feed. Each product is built around one outcome: people actually meeting, or actually travelling together.",
    "features.note":"Budgets are estimates, not prices. Any booking stays between you and the people you book with.",
    "here.f1.title":"A feed and a map",
    "here.f1.text":"Plans ranked by start time and distance, or pinned at their public venue. Never anyone's live location.",
    "here.f2.title":"Host in minutes",
    "here.f2.text":"Choose a category, a public place, a time and a group size. Approve requests yourself or let verified people join instantly.",
    "here.f3.title":"Requests and waitlist",
    "here.f3.text":"A plan is full? Join the waitlist and get told when a place opens.",
    "here.f4.title":"A group chat per plan",
    "here.f4.text":"A chat for the plan, open only to the people who are going.",
    "here.f5.title":"Always in the loop",
    "here.f5.text":"Alerts when you are approved or when a plan changes or is cancelled, plus a reminder before it starts.",
    "there.f1.title":"Search with flexible dates",
    "there.f1.text":"Match a window of dates, not only exact days. Near matches are clearly labelled.",
    "there.f2.title":"Propose a trip",
    "there.f2.text":"Set the destination, where you leave from, dates, a per-person estimate and the group size.",
    "there.f3.title":"Date polls",
    "there.f3.text":"The group votes on dates and confirms them together.",
    "there.f4.title":"A shared itinerary",
    "there.f4.text":"Stops and ideas for each day, in one place everyone can see.",
    "there.f5.title":"Travel buddies",
    "there.f5.text":"Opt in to meet people heading to the same place and dates. A chat opens only when both say yes.",
    "faq.q7":"What is the difference between HERE and THERE?",
    "faq.a7":"HERE is for plans happening near you in the next few hours, like a coffee or a run. THERE is for trips further ahead, where you find people with the same destination and dates and plan together.",
    "faq.q8":"Can I use both with one account?",
    "faq.a8":"Yes. HERE and THERE are two products inside LAMIS. You have one account, one verification and one profile, and your reliability carries across both.",
    "faq.q9":"Can anyone read the group chat?",
    "faq.a9":"No. A request does not open the chat. Only people who have been approved can read and write, and access ends when someone leaves or is removed.",
    "gallery.welcome.caption":"Welcome: log in, or look around first",
    "gallery.feed.caption":"HERE: plans starting soon, near you",
    "gallery.detail.caption":"A plan: host, place, time and who is going",
    "gallery.going.caption":"Approved: you are going and the chat is open",
    "gallery.trips.caption":"THERE: trips leaving from your city",
    "gallery.trip.caption":"A trip: organizer, destination and dates",
    "gallery.tripGoing.caption":"The plan: dates, budget estimate and who is going",
    "gallery.profile.caption":"Your profile: reliability, friends and interests",
    skip:"Skip to content",
    "nav.how":"How it works","nav.safety":"Safety","nav.faq":"FAQ","nav.open":"Get the app",
    "hero.eyebrow":"NEARBY. SOON.","hero.title":"Be here.<br>Go there.",
    "hero.subtitle":"Join plans happening near you in the next few hours, or find the people to travel with. Only verified adults, and no money ever changes hands.",
    "phone.tag":"Be here. Go there.","phone.login":"Log in","phone.explore":"Explore","phone.noAccount":"Don’t have an account?","phone.signup":"Sign up",
    "hero.open":"Get the app","hero.see":"See how it works","hero.floatTitle":"People, not profiles.","hero.floatText":"Meet in real life.","hero.bottom":"A little more together, wherever you are.",
    "modes.eyebrow":"ONE APP. TWO WAYS TO CONNECT.","modes.title":"Your next good thing<br>could be just around the corner.","modes.subtitle":"A spontaneous plan today. A shared adventure tomorrow. Choose your kind of together. One account, one verification, one profile for both.",
    "modes.here.kicker":"THE NEXT FEW HOURS","modes.here.description":"Make a plan. Find your people. Meet nearby, soon.",
    "modes.here.b1":"Join coffees, runs, aperitivos and more.","modes.here.b2":"Host with approval or let verified people join instantly.","modes.here.b3":"Keep the conversation going in your plan's group chat.","modes.here.foot":"Nearby. Soon.",
    "modes.there.kicker":"THE NEXT ADVENTURE","modes.there.description":"Find travel companions and shape a trip together.",
    "modes.there.b1":"Discover proposed trips and apply with a short intro.","modes.there.b2":"Build the plan with date polls and a shared itinerary.","modes.there.b3":"Match with buddies heading to the same place and dates.","modes.there.foot":"Go there. Together.",
    "modes.disclaimer":"Every trip is a proposal, never a booking. LAMIS never handles money.",
    "cat.coffee":"Coffee","cat.drinks":"Drinks","cat.food":"Food","cat.sports":"Sports","cat.culture":"Culture","cat.adventure":"Adventure","cat.nature":"Nature","cat.beach":"Beach","cat.photo":"Photography",
    "how.eyebrow":"A SIMPLE WAY TO START","how.title":"Three steps.<br>Then see where it goes.","how.subtitle":"Less planning alone. More doing things together.","how.cta":"Get the app",
    "how.step1.title":"Sign up and get verified once.","how.step1.text":"One identity check helps keep the community for verified adults.",
    "how.step2.title":"Find a plan or a trip, or start your own.","how.step2.text":"Pick something happening nearby, explore a trip proposal, or host.",
    "how.step3.title":"Meet up, chat in the group, and build your reliability.","how.step3.text":"Show up for each other. Your reliability grows through completed plans.",
    "safety.eyebrow":"TRUST IS PART OF THE PLAN","safety.title":"Good company<br>starts with feeling safe.","safety.intro":"Meeting new people should feel exciting, not uncertain. These are the basics we build around.",
    "safety.c1.title":"Verified adults only","safety.c1.text":"Browsing is open to everyone. Only verified adults aged 18+ can create, join or chat.",
    "safety.c2.title":"One check. No ID storage.","safety.c2.text":"We keep the verification result, never your identity documents or selfies.",
    "safety.c3.title":"People review reports","safety.c3.text":"Block and report on every profile, plan and message. Real staff review reports, with urgent ones first.",
    "safety.c4.title":"Reliability you can build","safety.c4.text":"New, Reliable and Very reliable levels come only from verified, completed plans.",
    "safety.c5.title":"Fair if plans go wrong","safety.c5.text":"Hosts can mark no-shows, and people can dispute a no-show mark.",
    "safety.c6.title":"Buddies stay between you","safety.c6.text":"Mutual follows are visible only to the two people involved.",
    "inside.eyebrow":"A LOOK AROUND","inside.title":"A little peek inside.","inside.subtitle":"From the first hello to the details that bring a group together.",
       "alt.hereFeed":"The LAMIS HERE feed: plans happening in Milan","alt.thereFeed":"The LAMIS THERE feed: trips leaving from Milan","alt.activity":"An activity page with its host, place, time, who is going and an Open group chat button","alt.going":"An activity page showing who is going, the open places and a You’re going message","alt.trip":"A trip page with its organizer, destination, dates and an Open group chat button","alt.tripGoing":"A trip page showing the dates, budget estimate, who is going and the trip plan","alt.profile":"A LAMIS profile with hosted and joined counts, friends, followers, reliability and interests","alt.welcome":"The LAMIS welcome screen: Be here. Go there.",
    "faq.eyebrow":"GOOD TO KNOW","faq.title":"A few things<br>you might be wondering.","faq.subtitle":"Still curious? Say hello and ask us.","faq.contact":"Contact us ↗︎",
    "faq.q1":"Is it free?","faq.a1":"Yes, LAMIS is free to use.",
    "faq.q2":"Do you handle bookings or payments?","faq.a2":"No. A trip is always a proposal, never a booking. LAMIS never handles money.",
    "faq.q3":"Why do I need to verify?","faq.a3":"Only verified adults aged 18+ can create, join or chat. Browsing remains open to everyone.",
    "faq.q4":"What data do you keep?","faq.a4":"For identity checks, LAMIS keeps only the verification result, never identity documents or selfies.",
    "faq.q5":"Which cities?","faq.a5":"Milan, Italy is the pilot city.","faq.q6":"Which languages?","faq.a6":"LAMIS is available in English and Italian.",
    "footer.privacy":"Privacy","footer.terms":"Terms","footer.contact":"Contact","footer.legal":"18+ only · Privacy first · Terms apply","footer.stores":"Coming soon to the App Store and Google Play","footer.getOn":"Get it on","footer.policies":"Policies","footer.privacyPolicy":"Privacy policy","footer.termsConditions":"Terms & conditions","footer.refund":"Refund & cancellation","footer.deletion":"Account deletion","footer.dataSafety":"Data safety","footer.disclaimer":"Disclaimer","footer.support":"Support","footer.downloadOn":"Download on the"
  },
  it: {
    "nav.features":"Funzioni",
    "hero.here.title":"Sii qui.<br>Sii insieme.",
    "hero.here.subtitle":"Scopri cosa succede vicino a te nelle prossime ore, un caffè, una corsa, un aperitivo, e unisciti a persone che non conosci ancora. Solo adulti verificati. Nessun pagamento.",
    "hero.there.title":"Vai là.<br>Insieme.",
    "hero.there.subtitle":"Hai trovato un posto che vuoi vedere? Trova persone con la stessa destinazione e le stesse date, definite il piano come gruppo e viaggiate insieme. Solo adulti verificati. I viaggi sono proposte, mai prenotazioni.",
    "footer.desc":"LAMIS riunisce le persone per piani nel mondo reale. HERE per ciò che succede vicino a te a breve, THERE per i viaggi da condividere.",
    "modes.here.tagline":"Sii qui. Sii insieme.",
    "modes.there.tagline":"Vai là. Insieme.",
    "compare.r2":"Quando",
    "compare.r2.here":"Le prossime ore, fino a domani",
    "compare.r2.there":"Da qualche giorno a qualche mese",
    "compare.r3":"Cosa trovi",
    "compare.r3.here":"Un piano in un luogo pubblico reale: caffè, drink, cibo, sport, cultura",
    "compare.r3.there":"Una proposta di viaggio, o persone dirette nello stesso posto",
    "compare.r4":"Come ti abbiniamo",
    "compare.r4.here":"Distanza, orario di inizio, categoria e posti liberi",
    "compare.r4.there":"Destinazione, date compatibili, budget e stile di viaggio",
    "compare.r5":"Si conclude con",
    "compare.r5.here":"Ti presenti e vi incontrate",
    "compare.r5.there":"Un gruppo che concorda un piano",
    "who.eyebrow":"PENSATO PER",
    "who.title":"Per chi preferisce<br>farlo insieme.",
    "who.subtitle":"Non serve un gruppo di amici già pronto. Serve un piano e qualcuno con cui condividerlo.",
    "who.both":"HERE + THERE",
    "who.c1.title":"Nuovo in città",
    "who.c1.text":"Conosci persone vicino a te senza partire da una cerchia. Unisciti a un caffè nell'ora successiva.",
    "who.c2.title":"Professionista impegnato",
    "who.c2.text":"Organizza un piano all'ultimo momento. Proponi un aperitivo dopo il lavoro per sei.",
    "who.c3.title":"Viaggiatore solo",
    "who.c3.text":"Partecipa a una passeggiata pubblica in città mentre sei all'estero, poi trova compagni per il prossimo viaggio.",
    "who.c4.title":"Esploratore flessibile",
    "who.c4.text":"Hai in mente delle date e un budget indicativo? Trova un gruppo adatto.",
    "who.c5.title":"Organizzatore di gruppo",
    "who.c5.text":"Trova le quattro o sei persone giuste per un weekend fuori.",
    "who.c6.title":"Lavoratore da remoto",
    "who.c6.text":"Conosci persone ed esplora nuovi posti mentre la tua posizione cambia.",
    "flows.eyebrow":"PASSO DOPO PASSO",
    "flows.title":"Dal primo saluto<br>a un piano vero.",
    "flows.subtitle":"I due prodotti funzionano allo stesso modo: lo trovi, chiedi di partecipare, vieni approvato, poi lo fate insieme.",
    "flows.note":"Nessuno può leggere una chat di gruppo prima di essere approvato.",
    "flow.here.s1.title":"Scopri qui vicino",
    "flow.here.s1.text":"Sfoglia il feed o la mappa per piani in partenza a breve.",
    "flow.here.s2.title":"Guarda i dettagli",
    "flow.here.s2.text":"Orario, luogo, dimensione del gruppo e chi organizza.",
    "flow.here.s3.title":"Chiedi di partecipare",
    "flow.here.s3.text":"Scrivi un breve saluto. Alcuni host accettano subito le persone verificate.",
    "flow.here.s4.title":"Vieni approvato",
    "flow.here.s4.text":"Quando sei dentro, si apre la chat di gruppo del piano.",
    "flow.here.s5.title":"Incontratevi",
    "flow.here.s5.text":"Presentati, goditela e costruisci la tua affidabilità.",
    "flow.there.s1.title":"Cerca una destinazione",
    "flow.there.s1.text":"Filtra per luogo, date, budget e stile di viaggio.",
    "flow.there.s2.title":"Apri un viaggio",
    "flow.there.s2.text":"Guarda l'organizzatore, il piano e il budget stimato.",
    "flow.there.s3.title":"Candidati con una presentazione",
    "flow.there.s3.text":"Saluta e conferma che date e budget vanno bene per te.",
    "flow.there.s4.title":"Vieni approvato",
    "flow.there.s4.text":"L'organizzatore valuta. Chat privata e piano si aprono dopo l'approvazione.",
    "flow.there.s5.title":"Concordate il piano",
    "flow.there.s5.text":"Votate le date, costruite l'itinerario, poi prenota per conto tuo.",
    "features.eyebrow":"COSA PUOI FARE",
    "features.title":"Tutto ciò che serve,<br>niente di superfluo.",
    "features.subtitle":"Nessun feed infinito. Ogni prodotto è costruito attorno a un solo risultato: persone che si incontrano davvero, o che viaggiano davvero insieme.",
    "features.note":"I budget sono stime, non prezzi. Ogni prenotazione resta tra te e chi prenoti.",
    "here.f1.title":"Un feed e una mappa",
    "here.f1.text":"Piani ordinati per orario e distanza, o segnati nel loro luogo pubblico. Mai la posizione in tempo reale di qualcuno.",
    "here.f2.title":"Organizza in pochi minuti",
    "here.f2.text":"Scegli categoria, luogo pubblico, orario e dimensione del gruppo. Approva tu le richieste o fai entrare subito le persone verificate.",
    "here.f3.title":"Richieste e lista d'attesa",
    "here.f3.text":"Il piano è al completo? Entra in lista d'attesa e ti avvisiamo quando si libera un posto.",
    "here.f4.title":"Una chat di gruppo per piano",
    "here.f4.text":"Una chat per il piano, aperta solo a chi partecipa.",
    "here.f5.title":"Sempre aggiornato",
    "here.f5.text":"Avvisi quando vieni approvato o quando un piano cambia o viene annullato, più un promemoria prima dell'inizio.",
    "there.f1.title":"Ricerca con date flessibili",
    "there.f1.text":"Cerca una finestra di date, non solo giorni esatti. Le corrispondenze approssimative sono indicate chiaramente.",
    "there.f2.title":"Proponi un viaggio",
    "there.f2.text":"Indica destinazione, città di partenza, date, una stima a persona e la dimensione del gruppo.",
    "there.f3.title":"Sondaggi sulle date",
    "there.f3.text":"Il gruppo vota le date e le conferma insieme.",
    "there.f4.title":"Un itinerario condiviso",
    "there.f4.text":"Tappe e idee per ogni giorno, in un unico posto visibile a tutti.",
    "there.f5.title":"Compagni di viaggio",
    "there.f5.text":"Scegli di conoscere persone dirette nello stesso posto e nelle stesse date. La chat si apre solo se entrambi dicono sì.",
    "faq.q7":"Che differenza c'è tra HERE e THERE?",
    "faq.a7":"HERE è per i piani che succedono vicino a te nelle prossime ore, come un caffè o una corsa. THERE è per i viaggi più avanti, dove trovi persone con la stessa destinazione e le stesse date e pianificate insieme.",
    "faq.q8":"Posso usarli entrambi con un solo account?",
    "faq.a8":"Sì. HERE e THERE sono due prodotti dentro LAMIS. Hai un solo account, una sola verifica e un solo profilo, e la tua affidabilità vale in entrambi.",
    "faq.q9":"Chiunque può leggere la chat di gruppo?",
    "faq.a9":"No. Una richiesta non apre la chat. Solo chi è stato approvato può leggere e scrivere, e l'accesso termina quando qualcuno esce o viene rimosso.",
    "gallery.welcome.caption":"Benvenuto: accedi, o dai prima un'occhiata",
    "gallery.feed.caption":"HERE: piani in partenza a breve, vicino a te",
    "gallery.detail.caption":"Un piano: host, luogo, orario e chi partecipa",
    "gallery.going.caption":"Approvato: partecipi e la chat è aperta",
    "gallery.trips.caption":"THERE: viaggi in partenza dalla tua città",
    "gallery.trip.caption":"Un viaggio: organizzatore, destinazione e date",
    "gallery.tripGoing.caption":"Il piano: date, stima del budget e chi partecipa",
    "gallery.profile.caption":"Il tuo profilo: affidabilità, amici e interessi",
    skip:"Vai al contenuto",
    "nav.how":"Come funziona","nav.safety":"Sicurezza","nav.faq":"FAQ","nav.open":"Scarica l'app",
    "hero.eyebrow":"VICINO. PRESTO.","hero.title":"Sii qui.<br>Vai là.",
    "hero.subtitle":"Partecipa a piani vicino a te nelle prossime ore o trova le persone con cui viaggiare. Solo adulti verificati, e il denaro non passa mai da LAMIS.",
    "phone.tag":"Sii qui. Vai là.","phone.login":"Accedi","phone.explore":"Esplora","phone.noAccount":"Non hai un account?","phone.signup":"Registrati",
    "hero.open":"Scarica l'app","hero.see":"Scopri come funziona","hero.floatTitle":"Persone, non profili.","hero.floatText":"Incontratevi dal vivo.","hero.bottom":"Un po' più insieme, ovunque tu sia.",
    "modes.eyebrow":"UN'APP. DUE MODI PER CONNETTERSI.","modes.title":"La prossima bella esperienza<br>potrebbe essere dietro l'angolo.","modes.subtitle":"Un piano spontaneo oggi. Un'avventura condivisa domani. Scegli il tuo modo di stare insieme. Un solo account, una sola verifica, un solo profilo per entrambi.",
    "modes.here.kicker":"NELLE PROSSIME ORE","modes.here.description":"Organizza un piano. Trova le tue persone. Incontratevi qui vicino, presto.",
    "modes.here.b1":"Partecipa a caffè, corse, aperitivi e altro.","modes.here.b2":"Organizza con approvazione o consenti l'accesso immediato alle persone verificate.","modes.here.b3":"Continua a parlare nella chat di gruppo del tuo piano.","modes.here.foot":"Vicino. Presto.",
    "modes.there.kicker":"LA PROSSIMA AVVENTURA","modes.there.description":"Trova compagni di viaggio e organizza un viaggio insieme.",
    "modes.there.b1":"Scopri i viaggi proposti e candidati con una breve presentazione.","modes.there.b2":"Organizza il viaggio con sondaggi sulle date e un itinerario condiviso.","modes.there.b3":"Trova persone dirette nello stesso luogo e nelle stesse date.","modes.there.foot":"Vai là. Insieme.",
    "modes.disclaimer":"Ogni viaggio è una proposta, mai una prenotazione. LAMIS non gestisce mai denaro.",
    "cat.coffee":"Caffè","cat.drinks":"Drink","cat.food":"Cibo","cat.sports":"Sport","cat.culture":"Cultura","cat.adventure":"Avventura","cat.nature":"Natura","cat.beach":"Mare","cat.photo":"Fotografia",
    "how.eyebrow":"UN MODO SEMPLICE PER INIZIARE","how.title":"Tre passi.<br>E poi si vede dove porta.","how.subtitle":"Meno programmi da soli. Più cose da fare insieme.","how.cta":"Scarica l'app",
    "how.step1.title":"Iscriviti e verifica la tua identità una sola volta.","how.step1.text":"Un controllo dell'identità aiuta a mantenere la community riservata agli adulti verificati.",
    "how.step2.title":"Trova un piano o un viaggio, oppure creane uno.","how.step2.text":"Scegli qualcosa qui vicino, esplora una proposta di viaggio o organizza tu.",
    "how.step3.title":"Incontratevi, chattate nel gruppo e costruite la vostra affidabilità.","how.step3.text":"Ci si presenta gli uni per gli altri. L'affidabilità cresce con i piani completati.",
    "safety.eyebrow":"LA FIDUCIA FA PARTE DEL PIANO","safety.title":"Le belle compagnie<br>iniziano sentendosi al sicuro.","safety.intro":"Conoscere nuove persone dovrebbe essere emozionante, non incerto. Queste sono le basi su cui ci fondiamo.",
    "safety.c1.title":"Solo adulti verificati","safety.c1.text":"La navigazione è aperta a tutti. Solo gli adulti verificati di almeno 18 anni possono creare, partecipare o chattare.",
    "safety.c2.title":"Una verifica. Nessun documento conservato.","safety.c2.text":"Conserviamo solo il risultato della verifica, mai documenti d'identità o selfie.",
    "safety.c3.title":"Le segnalazioni sono esaminate da persone","safety.c3.text":"Puoi bloccare e segnalare ogni profilo, piano e messaggio. Il nostro staff esamina le segnalazioni, dando priorità a quelle urgenti.",
    "safety.c4.title":"Un'affidabilità che si costruisce","safety.c4.text":"I livelli Nuovo, Affidabile e Molto affidabile derivano solo da piani verificati e completati.",
    "safety.c5.title":"Equità quando qualcosa va storto","safety.c5.text":"Gli host possono segnalare le assenze e le persone possono contestare una segnalazione.",
    "safety.c6.title":"I buddy restano tra voi","safety.c6.text":"Le connessioni reciproche sono visibili solo alle due persone coinvolte.",
    "inside.eyebrow":"UNO SGUARDO ALL'INTERNO","inside.title":"Dai un'occhiata.","inside.subtitle":"Dal primo saluto ai dettagli che uniscono un gruppo.",
       "alt.hereFeed":"Il feed HERE di LAMIS: piani a Milano","alt.thereFeed":"Il feed THERE di LAMIS: viaggi in partenza da Milano","alt.activity":"La pagina di un’attività con host, luogo, orario, chi partecipa e il pulsante Apri la chat di gruppo","alt.going":"La pagina di un’attività con chi partecipa, i posti liberi e il messaggio Partecipi","alt.trip":"La pagina di un viaggio con organizzatore, destinazione, date e il pulsante Apri la chat di gruppo","alt.tripGoing":"La pagina di un viaggio con date, stima del budget, chi partecipa e il piano del viaggio","alt.profile":"Un profilo LAMIS con attività organizzate e partecipate, amici, follower, affidabilità e interessi","alt.welcome":"La schermata di benvenuto di LAMIS: Sii qui. Vai là.",
    "faq.eyebrow":"DA SAPERE","faq.title":"Forse ti stai<br>chiedendo alcune cose.","faq.subtitle":"Hai ancora domande? Scrivici.","faq.contact":"Contattaci ↗︎",
    "faq.q1":"È gratis?","faq.a1":"Sì, LAMIS è gratis.",
    "faq.q2":"Gestite prenotazioni o pagamenti?","faq.a2":"No. Un viaggio è sempre una proposta, mai una prenotazione. LAMIS non gestisce mai denaro.",
    "faq.q3":"Perché devo verificarmi?","faq.a3":"Solo gli adulti verificati di almeno 18 anni possono creare, partecipare o chattare. La navigazione resta aperta a tutti.",
    "faq.q4":"Quali dati conservate?","faq.a4":"Per la verifica dell'identità, LAMIS conserva solo il risultato, mai documenti d'identità o selfie.",
    "faq.q5":"In quali città?","faq.a5":"Milano, in Italia, è la città pilota.","faq.q6":"Quali lingue?","faq.a6":"LAMIS è disponibile in inglese e italiano.",
    "footer.privacy":"Privacy","footer.terms":"Termini","footer.contact":"Contatti","footer.legal":"Solo maggiorenni · Prima la privacy · Si applicano i termini","footer.stores":"In arrivo su App Store e Google Play","footer.getOn":"Disponibile su","footer.policies":"Informative","footer.privacyPolicy":"Informativa sulla privacy","footer.termsConditions":"Termini e condizioni","footer.refund":"Rimborsi e cancellazioni","footer.deletion":"Eliminazione account","footer.dataSafety":"Sicurezza dei dati","footer.disclaimer":"Avvertenze","footer.support":"Assistenza","footer.downloadOn":"Scarica su"
  }
};

const header = document.getElementById("siteHeader");
const hero = document.querySelector(".hero");
const modeButtons = [...document.querySelectorAll(".mode-option")];
const menuToggle = document.getElementById("menuToggle");
const mobileNav = document.getElementById("mobileNav");

function setAppLinks() {
  document.querySelectorAll("[data-app-link]").forEach(link => link.href = APP_URL);
}
setAppLinks();
document.getElementById("year").textContent = new Date().getFullYear();

// Hero headline entrance: each line (split at the <br>) rises out of a mask, one after the other.
// Re-run after a language change (the translation replaces the h1's HTML) and on the HERE | THERE switch.
function animateHeroTitle() {
  const h1 = document.getElementById("heroTitle");
  if (!h1) return;
  const lines = h1.innerHTML.replace(/<span class="hl"[^>]*><span>|<\/span><\/span>/g, "").split(/<br\s*\/?>/i);
  h1.innerHTML = lines.map((line, i) => '<span class="hl"><span style="--i:' + i + '">' + line + "</span></span>").join("");
  h1.classList.remove("is-animating");
  void h1.offsetWidth; // restart the CSS animation
  h1.classList.add("is-animating");
}
animateHeroTitle();

// The hero headline and subtitle follow the mode and the language (each product has its own description).
function setHeroCopy() {
  const strings = COPY[document.documentElement.lang] || COPY.en;
  const m = hero.classList.contains("is-there") ? "there" : "here";
  document.getElementById("heroTitle").innerHTML = strings["hero." + m + ".title"];
  document.getElementById("heroSubtitle").innerHTML = strings["hero." + m + ".subtitle"];
}

// The card reveal observer (set where the reveals are wired up, further down).
let revealObserver = null;

// When the HERE | THERE switch swaps the explainer sections, the cards that just appeared are handed back to the reveal observer:
// each one animates in when it reaches the screen (right away if it is already in view), exactly like on the first visit.
function replayModeCards() {
  if (!revealObserver) return;
  const shown = [...document.querySelectorAll(".flow-title, .flow-step, .feature-col, .audience-card")].filter(el => el.getClientRects().length);
  shown.forEach(el => { el.style.transitionDelay = ""; el.classList.remove("is-visible"); });
  void document.body.offsetWidth; // apply the hidden state before observing
  shown.forEach(el => revealObserver.observe(el));
}

function setMode(mode) {
  const there = mode === "there";
  hero.classList.add("is-transitioning");
  window.setTimeout(() => {
    const changed = hero.classList.contains("is-there") !== there;
    hero.classList.toggle("is-there", there);
    setHeroCopy();
    // the whole page follows the mode, not just the hero (see "The whole page follows the HERE | THERE switch" in styles.css)
    document.body.classList.toggle("mode-there", there);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", there ? "#E9E5DD" : "#102F29");
    updateHeader();
    modeButtons.forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    hero.classList.remove("is-transitioning");
    if (changed) { animateHeroTitle(); replayModeCards(); }
  }, 130);
}
modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));

function setLanguage(lang) {
  const strings = COPY[lang] || COPY.en;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const value = strings[el.dataset.i18n];
    if (value !== undefined) el.innerHTML = value;
  });
  setHeroCopy();
  animateHeroTitle();
  document.querySelectorAll("[data-i18n-label]").forEach(el => {
    const value = strings[el.dataset.i18nLabel];
    if (value !== undefined) el.setAttribute("aria-label", value);
  });
  document.querySelectorAll("[data-i18n-alt]").forEach(el => {
    const value = strings[el.dataset.i18nAlt];
    if (value !== undefined) el.alt = value;
  });
  document.querySelectorAll(".lang-button").forEach(button => {
    const active = button.dataset.lang === lang;
    button.classList.toggle("is-current", active);
    button.setAttribute("aria-pressed", String(active));
  });
  setMode(hero.classList.contains("is-there") ? "there" : "here");
}
document.querySelectorAll(".lang-button").forEach(button => button.addEventListener("click", () => setLanguage(button.dataset.lang)));

function updateHeader() {
  const scrolled = window.scrollY > 16;
  header.classList.toggle("is-scrolled", scrolled);
  // at the top of the page over the forest HERE hero, the header is drawn light (see .over-dark in styles.css)
  header.classList.toggle("over-dark", !scrolled && !hero.classList.contains("is-there"));
}
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") !== "true";
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  mobileNav.classList.toggle("is-open", open);
});
mobileNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mobileNav.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open menu");
}));

// FAQ: the answer slides open (its height grows while the text rises and fades in) and slides shut again.
const faqReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(".faq-question").forEach(button => {
  button.addEventListener("click", () => {
    const expanded = button.getAttribute("aria-expanded") === "true";
    const answer = button.closest(".faq-item").querySelector(".faq-answer");
    const text = answer.firstElementChild;
    button.setAttribute("aria-expanded", String(!expanded));
    if (faqReduce || !answer.animate) { answer.hidden = expanded; return; }
    // a click during an animation takes over from wherever the answer is now
    const from = answer.hidden ? 0 : answer.getBoundingClientRect().height;
    answer.getAnimations().forEach(a => a.cancel());
    text?.getAnimations().forEach(a => a.cancel());
    answer.hidden = false;
    const full = answer.scrollHeight, pad = getComputedStyle(answer).paddingBottom;
    const ease = "cubic-bezier(.22,1,.36,1)";
    answer.style.overflow = "hidden";
    if (!expanded) {
      answer.animate([{ height: from + "px", paddingBottom: from ? pad : "0px" }, { height: full + "px", paddingBottom: pad }], { duration: 420, easing: ease })
        .onfinish = () => { answer.style.overflow = ""; };
      text?.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 80, easing: ease, fill: "backwards" });
    } else {
      const anim = answer.animate([{ height: from + "px", paddingBottom: pad, opacity: 1 }, { height: "0px", paddingBottom: "0px", opacity: 0 }], { duration: 320, easing: ease });
      anim.onfinish = () => { answer.hidden = true; answer.style.overflow = ""; };
    }
  });
});

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const siblings = [...entry.target.parentElement.querySelectorAll(":scope > .reveal")];
        const at = Math.max(0, siblings.indexOf(entry.target));
        // the app screens land one after another along their own row (not all eight in a long chain); everything else keeps the short stagger
        const cols = entry.target.matches(".gallery-item, .safety-card, .audience-card") ? getComputedStyle(entry.target.parentElement).gridTemplateColumns.split(" ").length : 0;
        entry.target.style.transitionDelay = cols ? `${(at % cols) * 130}ms` : entry.target.matches(".step, .flow-step") ? `${at * 140}ms` : `${at * 50}ms`;
        entry.target.classList.add("is-visible");
        const done = entry.target; window.setTimeout(() => { done.style.transitionDelay = ""; }, 1500); // so hover effects are not delayed afterwards
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .12 });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add("is-visible"));
}

// ===== Text reveal on scroll =====
// Every piece of text below the hero (eyebrows, headings, paragraphs, links, FAQ rows, footer) rises and fades in as
// it scrolls into view; pieces that arrive together follow one another. Styles: "Text reveal" in styles.css. The hero text
// plays the same reveal once on load (.hero-intro). Text inside the phone mockups is left alone.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;
  const picks = "main section:not(.hero) :is(.eyebrow, h2, h3, h4, p, .text-link, .faq-item, .mode-kicker, .mode-fact, .category-row), .site-footer :is(.footer-links a, .footer-bottom > span)"; // the "Powered by" line is left out on purpose: it sits at the very end of the page, inside the observer's bottom margin, and would never appear
  const skip = ".phone, .phone-gallery-frame, .hv, [aria-hidden='true'], .faq-answer, .faq-item h3";
  const items = [...document.querySelectorAll(picks)].filter(el => !el.closest(skip) && !el.parentElement.closest(".rt"));
  items.forEach(el => el.classList.add("rt"));
  const observer = new IntersectionObserver(entries => {
    const arriving = entries.filter(e => e.isIntersecting).map(e => e.target)
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    arriving.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i, 8) * 90}ms`;
      el.classList.add("rt-in");
      observer.unobserve(el);
    });
  }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
  items.forEach(el => observer.observe(el));
  document.documentElement.classList.add("rt-on");
})();


// Keep a clearly labelled fallback visible only when the supplied photo is missing.
document.querySelectorAll(".hero-photo").forEach(panel => {
  const match = getComputedStyle(panel).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
  if (!match) return;
  const probe = new Image();
  probe.onload = () => { const fallback = panel.querySelector(".photo-fallback"); if (fallback) fallback.hidden = true; };
  probe.onerror = () => { const fallback = panel.querySelector(".photo-fallback"); if (fallback) fallback.hidden = false; };
  probe.src = match[1];
});

// ===== Hero phones =====
// The LAMIS welcome screen floats in front, with the HERE (or THERE) screen leaning behind it (markup: .hv in index.html; styles: "Hero phones"
// in styles.css). The motion follows the two Motion films it came from: everything floats and turns gently in a seamless 8 s loop, a soft
// light crosses the glass and the Log in button catches a glint once per loop. The back phone follows the HERE | THERE switch through CSS.
(() => {
  const wrap = document.querySelector(".hv");
  if (!wrap) return;
  const $ = (s) => wrap.querySelector(s);
  const el = { sway: $(".hv-sway"), halo: $(".hv-glow"), shadow: $(".hv-shadow"), bshadow: $(".hv-bshadow"), phone: $(".hv-phone"),
    backs: wrap.querySelectorAll(".hv-back"), glare: $(".hv-glare"), shine: $(".hv-shine") };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const lerp = (a, b, p) => a + (b - a) * p;
  const eio = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let start = performance.now(), raf = 0, visible = true;

  function render(t) {
    // A seamless 8 s loop: every motion is a sine whose period divides 8, so second 8 matches second 0.
    const L = 8, lt = t % L, p = lt / L, TAU = Math.PI * 2;
    const a = Math.sin(TAU * p), b = Math.sin(TAU * p * 2), c = Math.cos(TAU * p);
    el.sway.style.transform = "scale(" + (1.012 + 0.008 * c).toFixed(4) + ")";
    el.halo.style.opacity = (0.88 + 0.12 * b).toFixed(3);
    // the back phone, leaning right, bobs a beat behind the front one
    const ba = Math.sin(TAU * p + 1.1), bb = Math.sin(TAU * p * 2 + 1.1);
    const backT = "translate(" + (5 * ba).toFixed(2) + "px," + (-10 * bb).toFixed(2) + "px)";
    el.backs.forEach((img) => (img.style.transform = backT));
    el.bshadow.style.opacity = (0.8 + 0.12 * bb).toFixed(3);
    el.bshadow.style.transform = "translateX(" + (8 * ba).toFixed(1) + "px)";
    // the front phone floats: two gentle bobs and one slow turn per loop
    const y = -12 * b, ry = -8 + 7 * a, rx = 4 + 1.2 * b, rz = -1.2 + 1.0 * c;
    el.phone.style.transform = "translateY(" + y.toFixed(2) + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) rotateZ(" + rz.toFixed(2) + "deg)";
    el.shadow.style.opacity = (0.82 + 0.12 * b).toFixed(3);
    el.shadow.style.transform = "translateX(" + (-10 * a).toFixed(1) + "px) scale(" + (1 + 0.05 * b).toFixed(3) + ", 1)";
    // light glides across the glass, then the Log in button catches a glint
    const gl = seg(lt, 1.2, 3.6);
    el.glare.style.opacity = (Math.sin(gl * Math.PI) * 0.9).toFixed(3);
    el.glare.style.transform = "translateX(" + lerp(-120, 720, eio(gl)).toFixed(1) + "px) rotate(18deg)";
    const sh = seg(lt, 4.6, 5.6);
    el.shine.style.opacity = Math.sin(sh * Math.PI).toFixed(3);
    el.shine.style.transform = "translateX(" + lerp(-90, 400, eio(sh)).toFixed(1) + "px) skewX(-18deg)";
  }

  function frame(now) {
    raf = 0;
    render((now - start) / 1000);
    if (visible) raf = requestAnimationFrame(frame);
  }
  function play() { if (!raf && !reduce) raf = requestAnimationFrame(frame); }

  if (reduce) render(0); // no motion: the screens standing still
  else play();
  // only animate while the hero is on screen
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) play(); }).observe(wrap);
})();
