# Hazardous chemical types, read from the headline (first match wins).
import re
T=[
('Not a chemical case (misfiled)',r'blood pressure|mmhg|cold weather|food safety report|nicotine pouches|^(?!.*(chemic|kimyasal|रसायन|केमिकल|مواد كيميائية)).*(\bdrugs? (?:worth|seized|syndicate|operation)|tons of drugs|kilograms of drugs|morphine)'),
('Ammonium nitrate',r'ammonium nitrate|amonyum nitrat|अमोनियम नाइट्रेट|nitrate d.ammonium|nitrato de amonio|نترات الامونيوم|нитрат аммония|硝酸铵'),
('Chlorates, perchlorates and other nitrates',r'chlorate|perchlorate|potassium nitrate|sodium nitrate|potassium permanganate'),
('Hydrogen peroxide',r'hydrogen peroxide'),
('Sulphur and aluminium powder',r'\bsul(?:ph|f)ur\b(?! ?ic| dioxide)|alumini?um powder'),
('Cyanides',r'cyanide|cianuro|cianeto|cyanure|siyanur|سيانيد|氰化|цианид|साइनाइड'),
('Mercury',r'mercury|mercurio|mercure|zebek|\bciva\b|زئبق|ртут|汞|thuy ngan|thủy ngân|पारा\b'),
('Chemical weapons precursors and agents',r'chemical weapon|nerve agent|sarin|mustard gas|phosphorus (?:trichloride|oxychloride)|thiodiglycol|cwc schedule'),
('Toxic gases (chlorine, ammonia, phosgene)',r'chlorine|anhydrous ammonia|phosgene|toxic gas|ammonia gas|gas cylinders? of ammonia'),
('Industrial acids',r'sul(?:ph|f)uric acid|hydrochloric acid|nitric acid|acetic anhydride|hydrofluoric|\bacids?\b|acido sul|तेजाब'),
('Caustic soda and other alkalis',r'caustic soda|sodium hydroxide|soude caustique|soda caustica'),
('Solvents and thinners',r'\bsolvents?\b|toluene|acetone|thinner'),
('Methanol and industrial alcohol',r'methanol|methyl alcohol|industrial alcohol'),
('Asbestos',r'asbestos|amiante|amianto'),
('Persistent organic pollutants (PCB, DDT)',r'\bddt\b|\bpcbs?\b|persistent organic'),
('Fireworks and pyrotechnic chemicals',r'firecracker|fireworks|pyrotechnic|पटाख'),
('Fertilisers: fake, smuggled or unlicensed',r'^(?!.*(pesticid|कीटनाशक|مبيدات)).*(fertili[sz]er|खाद|اسمدة|أسمدة|engrais|fertilizante|gubre)'),
('Pesticides: counterfeit or adulterated',r'(?:counterfeit|fake|adulterat|falsif|unlicensed).*(?:pesticid|agrochemical)|(?:pesticid|agrochemical)\w*.*(?:counterfeit|fake|adulterat|falsif|unlicensed)|नकली.*कीटनाशक|कीटनाशक.*(?:नकली|फर्जी)|مبيدات.*(?:مغشوش|بدون ترخيص|دون ترخيص)'),
('Pesticides: banned or smuggled',r'(?:banned|illegal|smuggl|prohibited|foreign origin|contraband|paraguay).*(?:pesticid|agrochemical|chemicals)|(?:pesticid|agrochemical)\w*.*(?:banned|illegal|smuggl|prohibited|foreign origin|paraguay|seiz)|nafdac|agrotoxic'),
('Pesticides: expired, unsafe or residues',r'pesticid|agrochemical|insecticid|herbicid|paraquat|कीटनाशक|مبيدات|thuốc trừ sâu|农药'),
('Chemicals used to adulterate food',r'formalin|food|cheese|paneer|पनीर|घी|meat|offal|dairy|sweet unit|sauce|ketchup|figs|giò chả|nội tạng|xương|riềng|لحوم|التين|ألبان|مبيضة|المبيض'),
('Chemicals for making drugs (clandestine labs)',r'drug|narcotic|\bmd\b|alprazolam|ड्रग|मादक|毒|兴奋剂|bagcilar|kiziltepe|esenler'),
]
P=[(n,re.compile(p,re.I)) for n,p in T]
FALLBACK={'Explosive precursors':'Chlorates, perchlorates and other nitrates','Pesticides/agrochemicals':'Pesticides: expired, unsafe or residues','Unspecified chemical':'Chemical (type not named)','Industrial/toxic chemicals':'Other industrial or toxic chemicals','Mercury':'Mercury'}
TYPES=sorted(n for n,_ in T[1:])+['Other industrial or toxic chemicals','Chemical (type not named)',T[0][0]]
def kind(head,old):
    return next((n for n,p in P if p.search(head)),FALLBACK.get(old,old))
