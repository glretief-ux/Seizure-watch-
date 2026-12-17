# -*- coding: utf-8 -*-
"""
Seven further contraband categories, judged from the HEADLINE only (a passing word in the article body
must not move a story here): counterfeit goods and fake medicines, cash and gold, waste, illicit alcohol
and fuel, wildlife and fisheries (the non-CITES side), refrigerant gases, migrant smuggling and stowaways.
A named drug or tobacco in the headline always wins.
"""
import re

from . import lexicon as L

COUNTERFEIT = "Counterfeit goods and medicines"
CASH = "Cash and gold"
WASTE = "Waste trafficking"
ALCFUEL = "Alcohol and fuel"
MARINE = "Wildlife and fisheries"
REFRIG = "Refrigerant gases"
MIGRANT = "Migrant smuggling and stowaways"
CATEGORIES = (COUNTERFEIT, CASH, WASTE, ALCFUEL, MARINE, REFRIG, MIGRANT)

_FAKE = r"(?:counterfeit|fake|falsified|spurious|pirated|bogus)"
_ILLIC = r"(?:illicit|illegal|smuggled|contraband|counterfeit|fake|bootleg|untaxed|spurious)"
_W = r"(?:\s+\w+){0,2}?\s+"          # up to two words in between

# order matters: the first item that matches wins
ITEMS = (
    (MIGRANT, "Stowaways", L.rx(r"\bstowaways?\b", r"\bpolizon(?:es)?\b", r"\bverstekelingen?\b")),
    (MIGRANT, "Migrant smuggling", L.rx(
        r"(?:migrant|people|human|alien)[- ]smuggl\w*", r"smuggl\w+" + _W + r"(?:migrants|people|foreigners)",
        r"migrants?\s+(?:found|discovered|hidden|concealed)\s+(?:\w+\s+){0,3}?(?:lorry|truck|trailer|container|van|compartment|vehicle)",
        r"trafico\s+(?:ilicito\s+)?de\s+migrantes", r"trafic\s+(?:illicite\s+)?de\s+migrants", r"passeurs?\s+de\s+migrants",
        r"contrabando\s+de\s+migrantes", r"تهريب\s+(?:ال)?مهاجرين", r"偷渡", r"контрабанд\w*\s+людей",
        r"gocmen\s+kacakci\w*", r"kacak\s+gocmen", r"\bschleuser\w*", r"mensensmokkel\w*")),
    (COUNTERFEIT, "Counterfeit currency", L.rx(
        _FAKE + r"\s+(?:\w+\s+)?(?:currency|banknotes?|bank\s+notes|money|notes\b|dollars|euros)", r"billetes?\s+falsos?",
        r"faux\s+billets?", r"notas?\s+falsas", r"falschgeld", r"假钞", r"عملات?\s+(?:مزورة|مزيفة)",
        r"фальшив\w+\s+(?:деньг\w*|купюр\w*)", r"sahte\s+(?:para|dolar|euro)")),
    (COUNTERFEIT, "Fake medicines", L.rx(
        _FAKE + _W + r"(?:medicines?|medications?|drugs?\b|pharmaceuticals?|vaccines?|injections?)",
        r"medicamentos?\s+(?:falsos|falsificados)", r"(?:faux\s+medicaments?|medicaments?\s+(?:contrefaits|falsifies))",
        r"(?:ادوية|أدوية)\s+(?:\S+\s+)?(?:مغشوشة|مقلدة|مزيفة|مزورة)", r"假药", r"gefalschte\s+(?:medikamente|arzneimittel)",
        r"sahte\s+ilac", r"(?:контрафактн|поддельн)\w+\s+лекарств", r"namaakmedicijn\w*")),
    (ALCFUEL, "Illicit alcohol", L.rx(
        _ILLIC + _W + r"(?:alcohol|liquor|spirits|whisk(?:e)?y|vodka|booze)\b", r"(?:alcohol|liquor|spirits)\s+smuggl\w*",
        r"\bmoonshine\b", r"(?:licor|alcohol|bebidas?)\s+(?:adulterad\w+|falsificad\w+|de\s+contrabando|contrabandead\w+)",
        r"contrabando\s+de\s+(?:licor|alcohol|bebidas)", r"alcool\s+(?:frelate|de\s+contrebande)",
        r"(?:خمور|مشروبات\s+كحولية)\s+(?:مغشوشة|مهربة|مقلدة)", r"تهريب\s+(?:ال)?(?:خمور|مشروبات)",
        r"kacak\s+(?:icki|alkol)", r"sahte\s+(?:icki|alkol)", r"контрафактн\w+\s+алкогол\w*", r"假酒",
        r"alkoholschmuggel\w*")),
    (ALCFUEL, "Illicit fuel", L.rx(
        r"(?:illicit|illegal|smuggled|contraband)" + _W + r"(?:fuel|diesel|petrol|gasoline|kerosene|crude)\b",
        r"(?:fuel|diesel|petrol|gasoline|oil|crude)[- ]smuggl\w*", r"huachicol\w*",
        r"(?:combustible|gasolina)\s+de\s+contrabando", r"contrabando\s+de\s+(?:combustible|gasolina|diesel)",
        r"(?:contrebande|trafic)\s+de\s+carburant", r"combustivel\s+(?:ilegal|contrabandead\w+)",
        r"تهريب\s+(?:ال)?(?:وقود|مازوت|بنزين|سولار|محروقات)", r"kacak\s+akaryakit", r"контрабанд\w+\s+топлив\w*",
        r"走私(?:成品油|红油|柴油)", r"treibstoffschmuggel\w*")),
    (COUNTERFEIT, "Counterfeit goods", L.rx(
        _FAKE + _W + r"(?:goods|products|items|merchandise|handbags|bags|clothing|clothes|apparel|footwear|sneakers|shoes|watches|electronics|toys|cosmetics|perfumes?|spare\s+parts|batteries|chargers|phones|jerseys)\b",
        r"(?:mercancia|mercaderia|productos?)\s+(?:falsificad\w+|pirata\w*)", r"(?:contrefacons?|produits\s+contrefaits)",
        r"(?:produtos|mercadorias)\s+(?:falsificad\w+|pirat\w+)", r"(?:سلع|بضائع|منتجات)\s+(?:\S+\s+)?(?:مقلدة|مغشوشة)",
        r"假冒", r"контрафакт\w*", r"produktpiraterie", r"plagiate", r"gefalschte\s+(?:waren|markenware)",
        r"(?:taklit|sahte)\s+urun", r"namaak(?:goederen|producten|kleding)")),
    (CASH, "Gold", L.rx(
        r"gold[- ]smuggl\w*", r"smuggl\w+" + _W + r"gold\b", r"(?:smuggled|undeclared|illegal|contraband)\s+gold\b",
        r"gold\s+(?:bars?|biscuits?|ingots?|nuggets?|dust|paste)\b", r"(?:seiz\w+|confiscat\w+)" + _W + r"gold\b",
        r"(?:kg|kilos?|kilograms?)\s+(?:of\s+)?gold\b", r"contrabando\s+de\s+oro", r"lingotes?\s+de\s+oro",
        r"(?:contrebande|trafic)\s+d.or\b", r"lingots?\s+d.or\b", r"(?:barras?|contrabando)\s+de\s+ouro",
        r"تهريب\s+(?:ال)?ذهب", r"سبائك\s+(?:ال)?(?:ذهب|ذهبية)", r"走私黄金", r"黄金走私", r"контрабанд\w+\s+золот\w*",
        r"kacak\s+altin", r"altin\s+kacakci\w*", r"goldschmuggel\w*", r"सोना\s+(?:जब्त|बरामद)")),
    (CASH, "Cash/currency", L.rx(
        r"(?:undeclared|smuggled|unreported)\s+(?:\w+\s+)?(?:cash|currency)", r"(?:cash|currency)[- ]smuggl\w*",
        r"(?:customs|airport|border)\b.{0,50}?(?:seiz\w+|confiscat\w+|intercept\w*)\b.{0,30}?\b(?:cash|currency)\b",
        r"(?:dinero|efectivo|divisas)\s+(?:no|sin)\s+declarad\w+", r"contrabando\s+de\s+divisas",
        r"(?:argent\s+liquide|devises|especes)\s+non\s+declare\w*", r"تهريب\s+(?:ال)?(?:عملة|عملات|نقد\s+الأجنبي)",
        r"bargeldschmuggel\w*", r"валют\w+\s+контрабанд\w*", r"контрабанд\w+\s+(?:валют|наличн)\w*", r"doviz\s+kacak\w*")),
    (WASTE, "Electronic waste", L.rx(r"\be-?waste\b", r"electronic\s+waste", r"basura\s+electronica",
                                    r"dechets\s+electroniques", r"lixo\s+eletronico", r"نفايات\s+(?:ال)?الكترونية", r"电子垃圾")),
    (WASTE, "Plastic waste", L.rx(r"plastic\s+waste", r"waste\s+plastics?", r"dechets\s+plastiques",
                                 r"residuos\s+plasticos", r"نفايات\s+(?:ال)?بلاستيك\w*", r"plasticafval")),
    (WASTE, "Hazardous waste", L.rx(
        r"(?:hazardous|toxic)\s+waste", r"(?:residuos|desechos)\s+(?:peligrosos|toxicos)", r"dechets\s+(?:dangereux|toxiques)",
        r"residuos\s+(?:perigosos|toxicos)", r"نفايات\s+(?:ال)?(?:خطرة|خطيرة|سامة)", r"giftmull", r"危险废物")),
    (WASTE, "Other waste", L.rx(
        r"waste\s+(?:traffick\w*|smuggl\w*|shipments?|containers?|imports?|exports?)", r"illegal\s+(?:\w+\s+)?waste\b",
        r"trafico\s+(?:ilegal\s+)?de\s+(?:residuos|basura)", r"trafic\s+de\s+dechets", r"洋垃圾", r"固体废物", r"afvalsmokkel",
        r"abfallschmuggel\w*", r"mullschmuggel\w*")),
    (MARINE, "Abalone", L.rx(r"\babalones?\b", r"\bperlemoen\b", r"\babulon\b", r"鲍鱼")),
    (MARINE, "Sea cucumber", L.rx(r"sea\s+cucumbers?", r"beche[- ]de[- ]mer", r"pepinos?\s+de\s+mar",
                                 r"concombres?\s+de\s+mer", r"海参")),
    (MARINE, "Totoaba and fish maw", L.rx(r"\btotoaba\b", r"fish\s+maws?", r"swim\s+bladders?", r"鱼胶")),
    (MARINE, "Poached seafood", L.rx(
        r"(?:illegal|smuggled|poached)\s+(?:\w+\s+)?(?:lobsters?|crayfish|seafood|fish\b|catch\b|seahorses?)",
        r"(?:lobster|crayfish|fish|seafood)\s+(?:poach\w*|smuggl\w*)", r"\bbushmeat\b")),
)

_ACTION = L.rx(r"seiz", r"confiscat", r"intercept", r"arrest", r"detain", r"nab", r"\bheld\b", r"bust", r"found", r"discover",
               r"uncover", r"foil", r"thwart", r"rescu", r"stopp?ed", r"\braid", r"smuggl", r"traffick", r"impound",
               r"return", r"sent\s+back", r"repatriat", r"crackdown", r"dismantl")
# wording for a border or a shipment: waste stories without it are usually local dumping
_BORDER = L.rx(r"customs", r"\bport\b", r"border", r"container", r"shipment", r"import", r"export", r"smuggl", r"traffick",
               r"cargo", r"vessel", r"aduana", r"puerto", r"douane", r"porto", r"الجمارك", r"ميناء", r"海关", r"走私", r"трансгранич")
# court reports name individuals: they are not collected for the migrant category
_COURT = L.rx(r"sentenced", r"convicted", r"pleads?\b", r"pleaded", r"indicted", r"jailed", r"\bcharged\b", r",\s*\d{2},")
_ARMS_WORDS = L.rx(r"\b(?:firearms?|weapons?|guns?|rifles?|pistols?|ammunition)\b")


_MINING = L.rx(r"gold[- ](?:min(?:e|es|er|ers|ing)\b|rush)")


def classify(title_n):
    """(item, category) for a normalised headline, or None."""
    if not title_n or any(p.search(title_n) for p in L.DRUG_PATTERNS.values()) or _ARMS_WORDS.search(title_n):
        return None
    title_n = _MINING.sub(" ", title_n)                  # "illegal gold mining" is not a gold seizure
    hit = next(((item, cat) for cat, item, pat in ITEMS if pat.search(title_n)), None)
    if not hit:
        pat = L.CHEMICAL_PATTERNS["Ozone-depleting refrigerants"]
        if pat.search(title_n):
            hit = ("Ozone-depleting refrigerants", REFRIG)
    if not hit:
        return None
    item, cat = hit
    if (cat in (CASH, ALCFUEL, MIGRANT) or item == "Counterfeit currency") \
            and (L.GENERIC_DRUG.search(title_n) or "uyusturucu" in title_n):
        return None
    if not (_ACTION.search(title_n) or L.SEIZURE.search(title_n)):
        return None
    if cat == WASTE and not _BORDER.search(title_n):
        return None
    if cat == MIGRANT and _COURT.search(title_n):
        return None
    return item, cat
