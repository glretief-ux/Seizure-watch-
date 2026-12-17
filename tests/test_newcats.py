# -*- coding: utf-8 -*-
import pytest

from swatch import collect, extract, newcats
from swatch import lexicon as L

YES = [
    ("Customs seize counterfeit handbags and shoes at Durban port", newcats.COUNTERFEIT),
    ("Police seize fake medicines worth R2m", newcats.COUNTERFEIT),
    ("Gold smuggling: 3 kg of gold bars seized at airport", newcats.CASH),
    ("Traveller held with undeclared cash at border", newcats.CASH),
    ("Thai customs intercept e-waste containers from the US", newcats.WASTE),
    ("Customs seize 5,000 litres of illicit alcohol", newcats.ALCFUEL),
    ("Navy intercepts fuel smuggling vessel off Libya", newcats.ALCFUEL),
    ("Police seize abalone worth millions in Cape Town", newcats.MARINE),
    ("Refrigerant gas smuggling ring busted", newcats.REFRIG),
    ("Six stowaways found on container ship in Durban", newcats.MIGRANT),
    ("Migrants found in lorry at Dover", newcats.MIGRANT),
    ("Incautan medicamentos falsificados en la aduana", newcats.COUNTERFEIT),
    ("海关查获走私黄金", newcats.CASH),
]
NO = [
    "Police seize cocaine and cash in Netley raid",
    "Man arrested with drugs, gold and guns",
    "Customs seize counterfeit cigarettes at port",
    "Gold medal winner found guilty of nothing",
    "Council fines resident for illegal waste dumping",
    "Smuggler sentenced for people smuggling offences",
    "How to spot a fake medicine",
]


@pytest.mark.parametrize("title,cat", YES)
def test_topic_headlines(title, cat):
    rec = extract.extract(title)
    assert rec["relevant"] == 1 and rec["category"] == cat
    assert collect.prefilter([{"url": "http://x/1", "title": title, "published": None}], "2000-01-01")


@pytest.mark.parametrize("title", NO)
def test_not_topic_headlines(title):
    assert newcats.classify(L.norm(title)) is None


def test_stolen_goods_on_a_truck_are_not_a_stolen_vehicle():
    assert extract.extract("Stolen Nvidia chips worth millions recovered from truck").get("category") != "Stolen vehicle"
    for title in ("Police recover stolen truck at border", "Stolen luxury car seized at port",
                  "Car reported stolen in UK found in shipping container, seized"):
        assert extract.extract(title).get("category") == "Stolen vehicle", title


def test_every_cites_timber_entry_is_recognised():
    from swatch.cites_timber import TAXA
    assert len(TAXA) == 39
    for label, _id, _p in TAXA:
        name = label.split(" (")[0].split(" / ")[0].split(" and ")[0].replace("Asian yews", "Himalayan yew")
        name = {"Argentine lignum vitae": "bulnesia", "Gavilan": "Oreomunnea", "Oleander podocarp": "thitmin",
                "Champ": "Magnolia liliifera", "Ajillo": "Caryocar costaricense", "Parlatore's podocarp": "Podocarpus parlatorei",
                "Cristobal": "Platymiscium", "Pernambuco": "pau-brasil", "Korean pine": "Pinus koraiensis"}.get(name, name)
        r = extract.extract(f"Customs seize 3 tonnes of {name} timber at port", "")
        assert r.get("category") == "CITES protected timber", (label, r)
