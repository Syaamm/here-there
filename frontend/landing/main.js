// Where every "Get the app" button goes: down to the store badges (there is no web version of the app any more).
const APP_URL = "#get-the-app";

const COPY = {
  en: {
    "nav.features":"Features",
    "hero.here.title":"Be here.<br>Be together.",
    "hero.here.subtitle":"See what is happening near you today or tomorrow, a coffee, a run, an aperitivo, and join people you have not met yet. Verified adults only. No payments.",
    "hero.there.title":"Go there.<br>Together.",
    "hero.there.subtitle":"Found a place you want to see? Find people with the same destination and dates, agree a plan as a group, and travel together. Verified adults only. Trips are proposals, never bookings.",
    "footer.desc":"LAMIS brings people together for real-world plans. HERE for what is happening near you soon, THERE for the trips you want to share.",
    "modes.here.tagline":"Be here. Be together.",
    "modes.there.tagline":"Go there. Together.",
    "strip.l6":"Afterwards",
    "strip.r6":"Attendance noted",
    "compare.r6.here":"The host notes anyone who didn't show up. Completed plans build your reliability.",
    "compare.r6.there":"The organizer notes anyone who didn't show up. Completed trips build your reliability.",
    "strip.l2":"When",
    "strip.l3":"You find",
    "strip.l4":"Matched by",
    "strip.l5":"It ends",
    "strip.r2.here":"Today or tomorrow",
    "strip.r2.there":"Days to months",
    "strip.r3.here":"A public place",
    "strip.r3.there":"A trip or companions",
    "strip.r4.here":"Distance and time",
    "strip.r4.there":"Dates and budget",
    "strip.r5.here":"You meet",
    "strip.r5.there":"A plan agreed",
    "compare.r2":"Looking ahead",
    "compare.r2.here":"Right now, today or tomorrow. HERE is built for plans that happen soon.",
    "compare.r2.there":"Days to months from now",
    "compare.r3":"What you find",
    "compare.r3.here":"A plan at a real public place: coffee, drinks, food, sports, culture",
    "compare.r3.there":"A trip proposal, or people heading to the same place",
    "compare.r4":"How you are matched",
    "compare.r4.here":"Plans close to you that start soon come first, along with the ones your friends are going to, your interests and places still free.",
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
    "who.c2.text":"Make a plan on the spot. Host an aperitivo after work.",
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
    "faq.a7":"HERE is for plans happening near you right now, today or tomorrow, like a coffee or a run. THERE is for trips further ahead, where you find people with the same destination and dates and plan together.",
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
    "hero.subtitle":"Join plans happening near you today or tomorrow, or find the people to travel with. Only verified adults, and no money ever changes hands.",
    "phone.tag":"Be here. Go there.","phone.login":"Log in","phone.explore":"Explore","phone.noAccount":"Don’t have an account?","phone.signup":"Sign up",
    "hero.open":"Get the app","hero.see":"See how it works","hero.floatTitle":"People, not profiles.","hero.floatText":"Meet in real life.","hero.bottom":"A little more together, wherever you are.",
    "modes.eyebrow":"ONE APP. TWO WAYS TO CONNECT.","modes.title":"Your next good thing<br>could be just around the corner.","modes.subtitle":"A spontaneous plan today. A shared adventure tomorrow. Choose your kind of together. One account, one verification, one profile for both.",
    "modes.here.kicker":"RIGHT NOW, TODAY, TOMORROW","modes.here.description":"Make a plan. Find your people. Meet nearby, soon.",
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
    "hero.here.subtitle":"Scopri cosa succede vicino a te oggi o domani, un caffè, una corsa, un aperitivo, e unisciti a persone che non conosci ancora. Solo adulti verificati. Nessun pagamento.",
    "hero.there.title":"Vai là.<br>Insieme.",
    "hero.there.subtitle":"Hai trovato un posto che vuoi vedere? Trova persone con la stessa destinazione e le stesse date, definite il piano come gruppo e viaggiate insieme. Solo adulti verificati. I viaggi sono proposte, mai prenotazioni.",
    "footer.desc":"LAMIS riunisce le persone per piani nel mondo reale. HERE per ciò che succede vicino a te a breve, THERE per i viaggi da condividere.",
    "modes.here.tagline":"Sii qui. Sii insieme.",
    "modes.there.tagline":"Vai là. Insieme.",
    "strip.l6":"Dopo",
    "strip.r6":"Presenze segnate",
    "compare.r6.here":"Chi organizza segna chi non si è presentato. I piani completati fanno crescere la tua affidabilità.",
    "compare.r6.there":"Chi organizza segna chi non si è presentato. I viaggi completati fanno crescere la tua affidabilità.",
    "strip.l2":"Quando",
    "strip.l3":"Trovi",
    "strip.l4":"Abbinati per",
    "strip.l5":"Finisce con",
    "strip.r2.here":"Oggi o domani",
    "strip.r2.there":"Giorni o mesi",
    "strip.r3.here":"Un luogo pubblico",
    "strip.r3.there":"Un viaggio o compagni",
    "strip.r4.here":"Distanza e orario",
    "strip.r4.there":"Date e budget",
    "strip.r5.here":"Vi incontrate",
    "strip.r5.there":"Un piano concordato",
    "compare.r2":"Quando",
    "compare.r2.here":"Adesso, oggi o domani. HERE è pensato per i piani che si fanno a breve.",
    "compare.r2.there":"Da qualche giorno a qualche mese",
    "compare.r3":"Cosa trovi",
    "compare.r3.here":"Un piano in un luogo pubblico reale: caffè, drink, cibo, sport, cultura",
    "compare.r3.there":"Una proposta di viaggio, o persone dirette nello stesso posto",
    "compare.r4":"Come ti abbiniamo",
    "compare.r4.here":"Prima i piani vicini a te che iniziano presto, insieme a quelli a cui vanno i tuoi amici, ai tuoi interessi e ai posti ancora liberi.",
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
    "who.c2.text":"Organizza un piano all'ultimo momento. Proponi un aperitivo dopo il lavoro.",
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
    "faq.a7":"HERE è per i piani che succedono vicino a te adesso, oggi o domani, come un caffè o una corsa. THERE è per i viaggi più avanti, dove trovi persone con la stessa destinazione e le stesse date e pianificate insieme.",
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
    "hero.subtitle":"Partecipa a piani vicino a te oggi o domani o trova le persone con cui viaggiare. Solo adulti verificati, e il denaro non passa mai da LAMIS.",
    "phone.tag":"Sii qui. Vai là.","phone.login":"Accedi","phone.explore":"Esplora","phone.noAccount":"Non hai un account?","phone.signup":"Registrati",
    "hero.open":"Scarica l'app","hero.see":"Scopri come funziona","hero.floatTitle":"Persone, non profili.","hero.floatText":"Incontratevi dal vivo.","hero.bottom":"Un po' più insieme, ovunque tu sia.",
    "modes.eyebrow":"UN'APP. DUE MODI PER CONNETTERSI.","modes.title":"La prossima bella esperienza<br>potrebbe essere dietro l'angolo.","modes.subtitle":"Un piano spontaneo oggi. Un'avventura condivisa domani. Scegli il tuo modo di stare insieme. Un solo account, una sola verifica, un solo profilo per entrambi.",
    "modes.here.kicker":"ADESSO, OGGI, DOMANI","modes.here.description":"Organizza un piano. Trova le tue persone. Incontratevi qui vicino, presto.",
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
  const shown = [...document.querySelectorAll(".flow-title, .flow-step, .feature-col, .audience-card, .mode-card")].filter(el => el.getClientRects().length);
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
// Illustrations for the step panel (one per step, HERE and THERE). Pure SVG; CSS animates them while .is-on is set.
const STEP_ART = (() => {
  const MAP = '<rect width="660" height="480" fill="var(--a-tint)"/><rect x="150" y="128" width="130" height="104" rx="12" fill="var(--a-park)"/><rect x="490" y="268" width="80" height="100" rx="12" fill="var(--a-park)"/><path d="M0 110H660M0 250H660M0 380H660M130 0V480M300 0V480M470 0V480M580 0V480M0 440L330 250L660 60" fill="none" stroke="var(--a-road)" stroke-width="16"/>';
  const ICON = {
    coffee: '<path d="M-14 -8h22v14q0 9-9 9h-4q-9 0-9-9z"/><path d="M8 -3h5q5 0 5 6t-5 6h-5"/><path d="M-8 -17q3-4 0-8"/>',
    drinks: '<path d="M-14 -14h28l-14 18z"/><path d="M0 4v13M-8 17h16"/>',
    food: '<path d="M-17 -2h34q0 17-17 17t-17-17z"/><path d="M-6 -9q4-6 0-12M6 -9q4-6 0-12"/>',
    sports: '<circle r="15"/><path d="M-15 0h30M0 -15v30M-10 -11q10 11 0 22M10 -11q-10 11 0 22"/>',
    culture: '<path d="M-18 -10l18-11 18 11z"/><path d="M-12 -4v16M0 -4v16M12 -4v16M-19 15h38"/>',
    compass: '<circle r="16"/><path d="M-6 6L-3 -3 6 -6 3 3z"/>',
  };
  const pin = (icon, cls, style, x, y) => '<g transform="translate(' + x + ' ' + y + ')"><g class="' + cls + '" style="' + style + '"><path d="M0 0C-26 -30 -30 -46 -30 -62a30 30 0 1 1 60 0C30 -46 26 -30 0 0Z" fill="var(--a-ink)"/><g transform="translate(0 -62) scale(.8)" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' + ICON[icon] + '</g></g></g>';
  const dot = (x, y, dark, d) => '<g transform="translate(' + x + ' ' + y + ')"><g class="a-pop" style="--d:' + d + 's"><circle r="34" fill="' + (dark ? 'var(--a-ink)' : 'var(--a-st)') + '" opacity=".18"/><circle r="16" fill="' + (dark ? 'var(--a-ink)' : 'var(--a-st)') + '"/></g></g>';
  const ring = (x, y, d, w) => '<g transform="translate(' + x + ' ' + y + ')"><circle class="a-ring" r="' + (w || 64) + '" fill="none" stroke="var(--a-st)" stroke-width="5" style="--d:' + d + 's"/></g>';
  const P = (a, r) => [330 + r * Math.sin(a * Math.PI / 180), 240 - r * Math.cos(a * Math.PI / 180)];
  const arc = (x, y, r) => { const p = P(x, r), q = P(y, r); return 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + 'A' + r + ' ' + r + ' 0 ' + ((y - x) > 180 ? 1 : 0) + ' 1 ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
  const svg = (inner) => '<svg viewBox="0 0 660 480" aria-hidden="true">' + inner + '</svg>';

  let ticks = '';
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r0 = i % 3 ? 166 : 156, s = Math.sin(a), c = Math.cos(a); ticks += 'M' + (330 + r0 * s).toFixed(1) + ' ' + (240 - r0 * c).toFixed(1) + 'L' + (330 + 178 * s).toFixed(1) + ' ' + (240 - 178 * c).toFixed(1); }
  const cal = (() => {
    let cells = '', n = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      const i = r * 7 + c, inR = i >= 9 && i <= 24, k = inR ? n++ : -1;
      cells += '<rect x="' + (88 + c * 72) + '" y="' + (148 + r * 58) + '" width="58" height="46" rx="12" ' + (inR ? 'class="a-pop" fill="var(--a-st)" style="--d:' + (0.25 + k * 0.07).toFixed(2) + 's"' : 'fill="var(--a-tint)"') + '/>';
    }
    return cells;
  })();
  const around = [0, 1, 2, 3, 4].map(i => { const a = -90 + i * 72, x = 330 + 175 * Math.cos(a * Math.PI / 180), y = 240 + 175 * Math.sin(a * Math.PI / 180); return [x.toFixed(1), y.toFixed(1)]; });

  return {
    here: [
      svg('<circle cx="330" cy="240" r="190" fill="var(--a-tint)" stroke="var(--a-road)" stroke-width="8"/><path d="' + ticks + '" fill="none" stroke="var(--a-muted)" stroke-width="5" stroke-linecap="round"/>' +
        '<path class="a-draw" pathLength="1" style="--d:.3s;--dur:1.3s" d="' + arc(-60, 60, 135) + '" fill="none" stroke="var(--a-st)" stroke-width="22" stroke-linecap="round"/>' +
        '<path class="a-draw" pathLength="1" style="--d:1.8s;--dur:1.4s;--o:.3" d="' + arc(60, 280, 135) + '" fill="none" stroke="var(--a-st)" stroke-opacity=".3" stroke-width="22" stroke-linecap="round"/>' +
        '<path class="a-spin" style="--r0:0deg;--r1:1440deg;--dur:3.6s" d="M330 240V122" fill="none" stroke="var(--a-ink)" stroke-width="6" stroke-linecap="round"/>' +
        '<path class="a-spin" style="--r0:-60deg;--r1:160deg;--dur:3.6s" d="M330 240V158" fill="none" stroke="var(--a-ink)" stroke-width="12" stroke-linecap="round"/><circle cx="330" cy="240" r="13" fill="var(--a-ink)"/>'),
      svg(MAP + [['coffee', 130, 250], ['drinks', 300, 150], ['food', 470, 250], ['sports', 580, 150], ['culture', 300, 400]].map((p, i) => ring(p[1], p[2], (0.9 + i * 0.3).toFixed(2), 60) + pin(p[0], 'a-drop', '--d:' + (0.15 + i * 0.3).toFixed(2) + 's', p[1], p[2])).join('')),
      svg(MAP + '<g transform="translate(170 310)"><circle class="a-grow" r="205" fill="var(--a-st)" fill-opacity=".09" stroke="var(--a-st)" stroke-width="4" style="--d:.2s;--dur:1.4s"/></g>' +
        [[240, 150], [480, 130], [520, 380], [90, 120]].map((p, i) => '<circle class="a-fade" cx="' + p[0] + '" cy="' + p[1] + '" r="12" fill="var(--a-grey)" style="--d:' + (0.2 + i * 0.12).toFixed(2) + 's"/>').join('') +
        '<circle class="a-fade" cx="330" cy="300" r="12" fill="var(--a-grey)" style="--d:.7s"/><g transform="translate(330 300)"><g class="a-pop" style="--d:1.3s"><circle r="30" fill="var(--a-st)" opacity=".25"/><circle r="22" fill="var(--a-st)"/></g></g>' +
        '<path class="a-draw" pathLength="1" style="--d:1.7s;--dur:.7s" d="M170 310L330 300" fill="none" stroke="var(--a-ink)" stroke-width="5" stroke-linecap="round"/>' + dot(170, 310, true, 0.1) +
        '<g transform="translate(250 250)"><g class="a-pop" style="--d:2.3s"><circle r="30" fill="#fff" stroke="var(--a-ink)" stroke-width="5"/><path d="M0 0V-18M0 0L10 6" fill="none" stroke="var(--a-ink)" stroke-width="4.5" stroke-linecap="round"/></g></g>'),
      svg(MAP + pin('coffee', 'a-drop', '--d:.1s', 400, 206) + '<g transform="translate(400 206)"><circle class="a-ring" r="120" fill="none" stroke="var(--a-st)" stroke-width="6" style="--d:2s"/><circle class="a-ring" r="80" fill="none" stroke="var(--a-st)" stroke-width="4" style="--d:2.25s"/></g>' +
        '<g class="a-move" style="--x0:170px;--y0:310px;--x1:372px;--y1:214px;--d:.6s;--dur:1.5s"><circle r="34" fill="var(--a-ink)" opacity=".18"/><circle r="16" fill="var(--a-ink)"/></g>' +
        '<g class="a-move" style="--x0:330px;--y0:300px;--x1:428px;--y1:214px;--d:.6s;--dur:1.5s"><circle r="34" fill="var(--a-st)" opacity=".22"/><circle r="16" fill="var(--a-st)"/></g>'),
      svg('<rect width="660" height="480" fill="var(--a-tint)"/><rect x="90" y="46" width="480" height="388" rx="28" fill="#fff" stroke="var(--a-road)" stroke-width="4"/>' +
        [0, 1, 2].map(i => '<g transform="translate(150 ' + (120 + i * 82) + ')"><g class="a-pop" style="--d:' + (0.1 + i * 0.2).toFixed(2) + 's"><circle r="26" fill="' + (i === 2 ? 'var(--a-grey)' : 'var(--a-st)') + '" opacity=".28"/><circle r="15" fill="' + (i === 2 ? 'var(--a-grey)' : 'var(--a-ink)') + '"/></g></g><rect class="a-sx" x="200" y="' + (110 + i * 82) + '" width="' + (200 - i * 28) + '" height="20" rx="10" fill="var(--a-road)" style="--d:' + (0.2 + i * 0.2).toFixed(2) + 's;--dur:.6s"/>').join('') +
        [0, 1].map(i => '<g transform="translate(494 ' + (120 + i * 82) + ')"><g class="a-pop" style="--d:' + (1 + i * 0.3).toFixed(2) + 's"><circle r="24" fill="var(--a-st)"/></g></g><path class="a-draw" pathLength="1" style="--d:' + (1.15 + i * 0.3).toFixed(2) + 's;--dur:.45s" d="M482 ' + (120 + i * 82) + 'L491 ' + (130 + i * 82) + 'L508 ' + (110 + i * 82) + '" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>').join('') +
        '<path class="a-draw" pathLength="1" style="--d:1.9s;--dur:.4s" d="M482 284H506" fill="none" stroke="var(--a-grey)" stroke-width="6" stroke-linecap="round"/>' +
        '<rect x="150" y="376" width="360" height="16" rx="8" fill="var(--a-road)"/><rect class="a-sx" x="150" y="376" width="270" height="16" rx="8" fill="var(--a-st)" style="--d:2.2s;--dur:1s"/>'),
    ],
    there: [
      svg('<rect x="60" y="40" width="540" height="400" rx="28" fill="#fff" stroke="var(--a-road)" stroke-width="4"/><rect x="60" y="40" width="540" height="76" rx="28" fill="var(--a-tint)"/><rect x="60" y="88" width="540" height="28" fill="var(--a-tint)"/>' +
        '<circle cx="110" cy="78" r="9" fill="var(--a-ink)" opacity=".5"/><circle cx="142" cy="78" r="9" fill="var(--a-ink)" opacity=".25"/><circle cx="174" cy="78" r="9" fill="var(--a-ink)" opacity=".25"/>' + cal),
      svg((() => {
        // a simple world map (equirectangular): continents as flat shapes, a route to the destination and other travellers heading there
        const LAND = [
          [[-168,66],[-156,71],[-141,70],[-125,70],[-110,68],[-95,70],[-82,69],[-78,62],[-92,58],[-83,52],[-77,56],[-65,60],[-61,55],[-56,52],[-66,45],[-70,42],[-76,37],[-81,31],[-80,26],[-83,29],[-90,30],[-97,27],[-97,22],[-92,18],[-88,21],[-87,16],[-83,10],[-78,8],[-80,7],[-86,11],[-92,14],[-105,20],[-112,29],[-115,31],[-110,23],[-117,32],[-124,40],[-124,48],[-135,58],[-148,60],[-158,57],[-165,62]],
          [[-73,78],[-60,82],[-30,83],[-20,80],[-20,70],[-30,68],[-42,60],[-50,62],[-56,70],[-68,76]],
          [[-78,8],[-72,12],[-62,10],[-52,5],[-50,0],[-40,-3],[-35,-7],[-39,-15],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-42],[-66,-47],[-68,-53],[-72,-54],[-75,-48],[-73,-38],[-71,-30],[-70,-18],[-76,-14],[-81,-6],[-80,0],[-77,4]],
          [[-10,36],[-9,43],[-2,43.5],[-4,48],[2,51],[8,54],[10,58],[5,62],[14,68],[26,71],[40,68],[44,66],[60,69],[70,73],[90,76],[110,77],[130,72],[150,71],[170,69],[180,66],[178,62],[160,60],[156,52],[142,46],[135,43],[129,35],[126,38],[121,40],[122,31],[119,24],[110,20],[106,10],[105,9],[100,13],[100,5],[104,1],[98,8],[98,16],[93,19],[88,22],[80,15],[78,8],[73,17],[70,22],[66,25],[58,25],[56,27],[50,30],[48,29],[51,24],[56,26],[57,24],[59,22],[52,17],[44,13],[40,20],[35,28],[34,31],[36,36],[30,36],[27,37],[26,40],[24,38],[22,37],[20,40],[15,38],[12,42],[8,44],[3,43],[-1,38],[-6,36]],
          [[-17,21],[-13,28],[-9,32],[-6,36],[10,37],[11,33],[20,31],[32,31],[34,28],[39,16],[43,12],[51,12],[48,4],[41,-3],[40,-15],[35,-24],[33,-28],[28,-33],[20,-35],[17,-30],[12,-17],[13,-6],[9,4],[-4,5],[-13,8],[-17,15]],
          [[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[135,-35],[129,-32],[115,-34]],
          [[-5,50],[1,51],[0,54],[-3,58],[-6,56],[-4,53]],
          [[130,32],[135,34],[141,38],[142,43],[145,44],[140,40],[139,36],[133,34]],
          [[109,1],[116,7],[119,5],[116,-3],[110,-3]],
          [[95,5],[104,-5],[106,-6],[98,1]],
          [[131,-1],[141,-3],[150,-10],[141,-9],[135,-4]],
          [[44,-25],[47,-25],[50,-15],[49,-12],[45,-16]],
        ];
        const X = lon => ((lon + 180) * 660 / 360).toFixed(1), Y = lat => (70 + (80 - lat) * 2.43).toFixed(1);
        const land = LAND.map(poly => 'M' + poly.map(p => X(p[0]) + ' ' + Y(p[1])).join('L') + 'Z').join('');
        const you = [X(9), Y(45)], dest = [X(115), Y(-8)];
        const others = [[-74, 41], [55, 25], [151, -34]].map(p => [X(p[0]), Y(p[1])]);
        return '<rect width="660" height="480" fill="var(--a-tint)"/><path d="' + land + '" fill="color-mix(in srgb, var(--a-ink) 14%, var(--a-tint))" stroke="var(--a-tint)" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path class="a-draw" pathLength="1" style="--d:.2s;--dur:1.6s" d="M' + you[0] + ' ' + you[1] + 'Q 470 130 ' + dest[0] + ' ' + dest[1] + '" fill="none" stroke="var(--a-st)" stroke-width="5" stroke-linecap="round"/>' +
          others.map((p, i) => '<path class="a-draw" pathLength="1" style="--d:' + (1.6 + i * 0.25).toFixed(2) + 's;--dur:.8s" d="M' + p[0] + ' ' + p[1] + 'L' + dest[0] + ' ' + dest[1] + '" fill="none" stroke="var(--a-ink)" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>').join('') +
          dot(+you[0], +you[1], true, 0.1) +
          others.map((p, i) => '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><g class="a-pop" style="--d:' + (1.4 + i * 0.25).toFixed(2) + 's"><circle r="9" fill="var(--a-st)"/></g></g>').join('') +
          pin('compass', 'a-drop', '--d:1.3s', +dest[0], +dest[1]) + ring(+dest[0], +dest[1], 2.4, 60);
      })()),
      svg((() => {
        const check = (x, y, d) => '<g transform="translate(' + x + ' ' + y + ')"><g class="a-pop" style="--d:' + d + 's"><circle r="20" fill="var(--a-st)"/><path d="M-9 0L-3 7L9 -7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></g>';
        const row = (y, icon, a, b, d) => {
          const ov = [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
          return '<g transform="translate(96 ' + y + ')"><g class="a-pop" style="--d:' + d + 's"><circle r="34" fill="var(--a-tint)"/><g fill="none" stroke="var(--a-ink)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' + icon + '</g></g></g>' +
            '<rect x="170" y="' + (y - 4) + '" width="400" height="8" rx="4" fill="var(--a-road)"/>' +
            '<rect class="a-pop" x="' + (ov[0] - 8) + '" y="' + (y - 48) + '" width="' + (ov[1] - ov[0] + 16) + '" height="96" rx="20" fill="var(--a-st)" fill-opacity=".14" stroke="var(--a-st)" stroke-width="3" style="--d:' + (d + 1.1).toFixed(2) + 's"/>' +
            '<rect class="a-sx" x="' + a[0] + '" y="' + (y - 30) + '" width="' + (a[1] - a[0]) + '" height="26" rx="13" fill="var(--a-ink)" style="--d:' + (d + 0.2).toFixed(2) + 's;--dur:.8s"/>' +
            '<rect class="a-sx" x="' + b[0] + '" y="' + (y + 4) + '" width="' + (b[1] - b[0]) + '" height="26" rx="13" fill="var(--a-st)" style="--d:' + (d + 0.5).toFixed(2) + 's;--dur:.8s"/>' +
            check((ov[0] + ov[1]) / 2, y - 62, d + 1.5);
        };
        const calendar = '<rect x="-15" y="-13" width="30" height="27" rx="6"/><path d="M-15 -3H15M-7 -19V-9M7 -19V-9"/>';
        const coin = '<circle r="15"/><path d="M0 -7V7M-5 -3Q0 -8 5 -3M-5 3Q0 8 5 3"/>';
        return '<rect x="30" y="40" width="600" height="400" rx="28" fill="#fff" stroke="var(--a-road)" stroke-width="4"/>' +
          row(170, calendar, [190, 410], [300, 540], 0.1) + row(350, coin, [190, 450], [270, 520], 2.0);
      })()),
      svg('<rect width="660" height="480" fill="var(--a-tint)"/>' + around.map((p, i) => '<path class="a-draw" pathLength="1" style="--d:' + (0.4 + i * 0.15).toFixed(2) + 's;--dur:.7s" d="M' + p[0] + ' ' + p[1] + 'L330 240" fill="none" stroke="var(--a-ink)" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/>').join('') +
        around.map((p, i) => dot(p[0], p[1], i % 2 === 0, (0.1 + i * 0.15).toFixed(2))).join('') +
        '<g transform="translate(330 240)"><g class="a-pop" style="--d:1.3s"><circle r="62" fill="var(--a-st)" opacity=".22"/><circle r="46" fill="var(--a-st)"/></g></g>' +
        '<path class="a-draw" pathLength="1" style="--d:1.7s;--dur:.6s" d="M308 242L324 258L355 222" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' + ring(330, 240, 1.9, 150)),
      svg('<rect width="660" height="480" fill="var(--a-tint)"/><rect x="90" y="46" width="480" height="388" rx="28" fill="#fff" stroke="var(--a-road)" stroke-width="4"/>' +
        [0, 1, 2].map(i => '<g transform="translate(150 ' + (120 + i * 82) + ')"><g class="a-pop" style="--d:' + (0.1 + i * 0.2).toFixed(2) + 's"><circle r="26" fill="' + (i === 2 ? 'var(--a-grey)' : 'var(--a-st)') + '" opacity=".28"/><circle r="15" fill="' + (i === 2 ? 'var(--a-grey)' : 'var(--a-ink)') + '"/></g></g><rect class="a-sx" x="200" y="' + (110 + i * 82) + '" width="' + (200 - i * 28) + '" height="20" rx="10" fill="var(--a-road)" style="--d:' + (0.2 + i * 0.2).toFixed(2) + 's;--dur:.6s"/>').join('') +
        [0, 1].map(i => '<g transform="translate(494 ' + (120 + i * 82) + ')"><g class="a-pop" style="--d:' + (1 + i * 0.3).toFixed(2) + 's"><circle r="24" fill="var(--a-st)"/></g></g><path class="a-draw" pathLength="1" style="--d:' + (1.15 + i * 0.3).toFixed(2) + 's;--dur:.45s" d="M482 ' + (120 + i * 82) + 'L491 ' + (130 + i * 82) + 'L508 ' + (110 + i * 82) + '" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>').join('') +
        '<path class="a-draw" pathLength="1" style="--d:1.9s;--dur:.4s" d="M482 284H506" fill="none" stroke="var(--a-grey)" stroke-width="6" stroke-linecap="round"/>' +
        '<rect x="150" y="376" width="360" height="16" rx="8" fill="var(--a-road)"/><rect class="a-sx" x="150" y="376" width="270" height="16" rx="8" fill="var(--a-st)" style="--d:2.2s;--dur:1s"/>'),
    ],
  };
})();

// HERE / THERE step strip: hover, tap or focus a step to read what it means
function refreshSteps() { document.querySelectorAll(".mode-steps").forEach(box => box._refresh && box._refresh()); }
document.querySelectorAll(".mode-steps").forEach(box => {
  const facts = [...box.querySelectorAll(".mode-fact")];
  const panel = box.querySelector(".mode-detail");
  const stage = document.createElement("div");
  stage.className = "mode-stage";
  const art = document.createElement("div");
  art.className = "mode-art";
  art.innerHTML = STEP_ART[box.closest(".there-card") ? "there" : "here"].join("");
  box.insertBefore(stage, panel);
  stage.append(panel, art);
  const scenes = [...art.children];
  (box.closest(".there-card") ? [scenes[2]] : [scenes[0]]).forEach(s => s.classList.add("art-bare")); // the clock and the dates card carry their own shape
  const playArt = (at, restart = true) => scenes.forEach((s, i) => {
    s.classList.toggle("is-active", i === at);
    s.classList.remove("is-on");
    if (i === at && restart) { void s.getBoundingClientRect(); s.classList.add("is-on"); }
  });
  let current = facts[0];
  let prevFact = facts[0];
  let inView = false;
  const show = (fact, animate = true) => {
    if (animate && fact === current) return;
    prevFact = current;
    current = fact;
    facts.forEach(f => { const on = f === fact; f.classList.toggle("is-active", on); f.setAttribute("aria-selected", String(on)); });
    const at = facts.indexOf(fact);
    const prev = animate ? facts.indexOf(prevFact) : at;
    box.style.setProperty("--sx", (at >= prev ? 40 : -40) + "px"); // new content slides in from the side the user is moving towards
    // the line fills (or empties) one step at a time, and each dot follows the line
    const hop = Math.min(0.4, 0.8 / Math.max(1, Math.abs(at - prev))); // seconds per segment: a long jump keeps the same total time
    facts.forEach((f, i) => {
      const fwd = at > prev;
      f.style.setProperty("--seg", hop + "s");
      f.style.setProperty("--tl", (fwd ? Math.max(0, i - prev) : Math.max(0, prev - 1 - i)) * hop + "s");
      f.style.setProperty("--td", (fwd ? Math.max(0, i - prev) : Math.max(0, prev - i)) * hop + "s");
      f.classList.toggle("is-passed", i < at);
    });
    clearTimeout(box._t);
    box._t = setTimeout(() => facts.forEach(f => { f.style.removeProperty("--tl"); f.style.removeProperty("--td"); f.style.removeProperty("--seg"); }), 1500);
    panel.textContent = fact.querySelector(".mode-fact-detail").textContent;
    playArt(at, inView);
    if (animate) { panel.classList.remove("is-in"); void panel.offsetWidth; }
    panel.classList.add("is-in");
  };
  facts.forEach((fact, i) => {
    fact.addEventListener("pointerenter", () => show(fact));
    fact.addEventListener("click", () => show(fact));
    fact.addEventListener("focus", () => show(fact));
    fact.addEventListener("keydown", e => {
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (step) { e.preventDefault(); const next = facts[(i + step + facts.length) % facts.length]; next.focus(); }
    });
  });
  box._refresh = () => show(current, false);
  show(current, false);
  // the illustration plays each time the section scrolls into view
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    if (inView) playArt(facts.indexOf(current));
  }, { threshold: 0.35 }).observe(box);
});
modeButtons.forEach(button => button.addEventListener("click", () => setMode(button.dataset.mode)));

function setLanguage(lang) {
  const strings = COPY[lang] || COPY.en;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const value = strings[el.dataset.i18n];
    if (value !== undefined) el.innerHTML = value;
  });
  setHeroCopy();
  refreshSteps();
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
  const onArrive = (entries, observer) => {
    const arriving = entries.filter(e => e.isIntersecting).map(e => e.target)
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    arriving.forEach((el, i) => {
      el.style.transitionDelay = `${Math.min(i, 8) * 90}ms`;
      el.classList.add("rt-in");
      observer.unobserve(el);
    });
  };
  const observer = new IntersectionObserver((e) => onArrive(e, observer), { threshold: .15, rootMargin: "0px 0px -6% 0px" });
  // the very last lines of the page can never rise above a shrunken viewport edge, so the footer is watched at the true edge
  const footObserver = new IntersectionObserver((e) => onArrive(e, footObserver), { threshold: .1 });
  items.forEach(el => (el.closest(".site-footer") ? footObserver : observer).observe(el));
  document.documentElement.classList.add("rt-on");
})();


// ===== Scrolling back up =====
// Blocks and text that have scrolled out of view above are put back to a "waiting at the side" state, so when the reader
// scrolls up to them they slide in from the left or right instead of simply being there.
(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const items = [...document.querySelectorAll("main section:not(.hero) .reveal, main section:not(.hero) .rt, .site-footer .rt")]
    .filter(el => !el.closest(".phone, .phone-gallery-frame, .hv, .hero"));
  items.forEach(el => el.style.setProperty("--sx", "-80px")); // always from the left, like the hero text
  const seen = el => el.classList.contains("is-visible") || el.classList.contains("rt-in");
  const obs = new IntersectionObserver(entries => {
    const back = [];
    entries.forEach(e => {
      const el = e.target;
      if (e.isIntersecting) { if (el.classList.contains("side-out") && e.intersectionRatio >= 0.12) back.push(el); }
      else if (e.boundingClientRect.height > 0 && e.boundingClientRect.bottom < -60 && seen(el) && !el.classList.contains("side-out")) {
        el.style.transitionDelay = "0s";
        el.classList.add("side-out");
        el.classList.remove("is-visible", "rt-in");
      }
    });
    back.sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top).forEach((el, i) => {
      el.style.transitionDelay = Math.min(i, 6) * 90 + "ms";
      el.classList.add("side-in");
      el.classList.remove("side-out");
      el.classList.add(el.classList.contains("reveal") ? "is-visible" : "rt-in");
      window.setTimeout(() => { el.style.transitionDelay = ""; el.classList.remove("side-in"); }, 1700);
    });
  }, { threshold: [0, 0.12], rootMargin: "0px 0px -6% 0px" });
  // wait until the first reveals have been handed out
  window.setTimeout(() => items.forEach(el => obs.observe(el)), 600);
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
