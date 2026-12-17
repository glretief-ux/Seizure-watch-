# Object types for cultural heritage reports, read from the headline (first match wins).
import re
T=[
('Human remains and mummies',r'\bmumm(?:y|ies|ified)\b|human remains|ancient (?:human )?(?:skulls?|skeletons?|bones)|shrunken head|momias?\b|momies?\b|mumyas?\b|mumien?\b'),
('Meteorites, minerals and natural history specimens',r'meteorit|ancient amber|mineral specimens|taxidermy antique|meteorito'),
('Fossils',r'fossil|dinosaur|fosiles?|fosseis|fossiel|恐龙|化石|trilobite|mammoth tusk'),
('Cuneiform tablets, seals and inscriptions',r'cuneiform|cylinder seals?|ancient (?:seals?|tablets?|inscriptions?)|inscribed (?:stone|tablet)|clay tablets?|tablillas?|kitabe\b'),
('Sarcophagi and funerary objects',r'sarcophag|\bcoffins? (?:lid|from)|funerary|tomb (?:relics?|objects?|artefacts?|artifacts?|raid|robb)|grave (?:goods|robb)|burial (?:urn|objects?|jar)|sarcofag|sarcophage|lahit\b|盗墓'),
('Architectural elements (mosaics, stelae, reliefs, columns)',r'mosaics?\b|\bstel(?:a|ae|e|es)\b|bas[- ]reliefs?|relief (?:panel|carving|slab)|architectural|ancient (?:columns?|capitals?|doors?|pillars?|stones?)\b|mosaicos?|mozaik|sutun|lintel|mosaique|فسيفساء|sutun basligi'),
('Underwater cultural heritage (shipwreck)',r'shipwreck|sunken (?:ship|treasure)|underwater (?:archaeolog|heritage|artefacts?|artifacts?)|amphora|pecios?\b|epaves?\b|沉船'),
('Ancient and historic coins',r'\bcoins?\b|numismat|monedas? (?:antiguas?|romanas|coloniales|historicas)|monnaies|moedas antigas|munten\b|sikke|عملات|монет|古钱|古錢|सिक्क'),
('Maps and atlases',r'(?:antique|ancient|historic(?:al)?|rare|old) (?:maps?|atlas)|stolen maps?|mapas? antiguos?|cartes? anciennes?'),
('Archives, documents, letters and photographs',r'archival|archives?\b|historic(?:al)? (?:documents?|letters?|photographs?|records?)|ancient documents?|signed letter|autograph|documentos? (?:historicos?|antiguos?)|documents? anciens|وثائق (?:تاريخية|اثرية|أثرية)'),
('Stamps and banknotes',r'(?:rare|antique|old) (?:stamps?|banknotes?)|philatel|sellos postales antiguos'),
('Manuscripts and rare books',r'manuscripts?|rare books?|(?:ancient|antique|old) (?:books?|scrolls?|torah|bible|quran|koran)|torah scroll|manuscritos?|manuscrits?|مخطوط|el yazma|\bincil\b|tevrat|tarihi kitap|рукопис|古籍'),
('Religious statues, idols and icons',r'\bidols?\b|\bicons?\b|panchaloha|ashtadhatu|statue of (?:lord|goddess|buddha|the virgin|saint)|buddha|deit(?:y|ies)|nataraja|vishnu|shiva|krishna|hanuman|ganesh|iconos?\b|icones?\b|икон|मूर्ति|佛像'),
('Church and temple objects (liturgical)',r'church (?:relics?|treasures?|objects?|artefacts?|artifacts?|bells?)|chalices?|reliquar|monstrance|liturg|temple (?:bells?|jewel|ornaments?|artefacts?|artifacts?)|arte sacro|objets? religieux'),
('Paintings',r'paintings?\b|canvas(?:es)? by|picasso|van gogh|rembrandt|renoir|monet\b|matisse|chagall|caravaggio|klimt|cezanne|pinturas?\b|cuadros?\b|tableaux?\b|schilderij|gemalde|tablo\b|картин|名画|油画'),
('Drawings, prints and posters',r'\bdrawings?\b|\bsketch(?:es)?\b|lithograph|engravings?|etchings?|woodcut|grabados?\b|gravures?\b'),
('Arms and armour (antique)',r'(?:antique|ancient|historic(?:al)?|medieval) (?:weapons?|swords?|daggers?|armou?r|guns?|pistols?|cannons?|helmets?)|samurai sword|\bkilic\b|cannon (?:from|recovered)|espadas? antiguas?'),
('Jewellery and precious-metal objects',r'(?:ancient|antique|historic(?:al)?|royal|crown) (?:jewel\w*|gold\w*|silver\w*|crown|necklace|rings?)|crown jewels?|gold (?:torc|treasure|hoard)|\byuzuk|\btaki\b|joyas (?:antiguas|arqueologicas)|bijoux anciens|حلي (?:اثرية|أثرية)'),
('Archaeological ceramics and pottery',r'potter(?:y|ies)|ceramics?\b|\bvases?\b|\bjars?\b|\burns?\b|porcelain|terracotta|\bhuacos?\b|amfora|\bkup\b|canak comlek|ceramicas?\b|poteries?|瓷器|陶'),
('Sculptures, statues and figurines',r'sculptures?|statues?|statuettes?|figurines?|\bbusts?\b|estatuas?|esculturas?|heykel|\bbust\b|\bbustu\b|figurin|تمثال|تماثيل|скульптур|雕像'),
('Ethnographic objects and masks',r'\bmasks?\b|tribal|ethnograph|indigenous (?:artefacts?|artifacts?|objects?)|aboriginal|benin bronze|totem|mascaras?\b|masques?\b'),
('Textiles and carpets',r'(?:ancient|antique|historic(?:al)?) (?:textiles?|carpets?|rugs?|tapestr\w+|fabrics?)|tapestr(?:y|ies)|textiles? arqueologicos?'),
('Musical instruments (antique)',r'stradivari|(?:antique|historic|rare|ancient) (?:violins?|cellos?|drums?|musical instruments?|instruments?)'),
('Clocks, watches and scientific instruments',r'(?:antique|historic|ancient) (?:clocks?|watches|astrolabes?|sextants?|compass)|astrolabe'),
('Furniture and decorative arts',r'(?:antique|historic) (?:furniture|chairs?|cabinets?|chandeliers?|silverware)|antique furniture|muebles antiguos'),
('Forgeries and replicas',r'(?:fake|forged|counterfeit|replica) (?:antiquit\w+|artefacts?|artifacts?|paintings?|artworks?|coins?|manuscripts?|statues?)|art forger\w*|forgery ring'),
]
# forgeries are tested first so that a fake painting is not filed as a painting
T=[T[-1]]+T[:-1]
P=[(n,re.compile(p,re.I)) for n,p in T]
FALLBACK={'Antiquities/archaeological objects':'Antiquities (type not named)','Artworks':'Artworks (type not named)','Ancient coins':'Ancient and historic coins','Manuscripts/rare books':'Manuscripts and rare books','Religious idols and icons':'Religious statues, idols and icons','Unspecified cultural object':'Cultural object (type not named)'}
TYPES=sorted([n for n,_ in T])+['Antiquities (type not named)','Artworks (type not named)','Cultural object (type not named)']
def kind(head,old):
    return next((n for n,p in P if p.search(head)),FALLBACK.get(old,old))
