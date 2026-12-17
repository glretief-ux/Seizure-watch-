import pytest
from swatch import extract


@pytest.mark.parametrize("title", [
    "Istanbul archaeological museum showcases 100 repatriated antiquities in new exhibition",
    "10 Things a Wildlife Trafficker Doesn't Want You to Know",
    "Inter-departmental Working Group on Using Hydrogen as Fuel reviews latest progress",
])
def test_features_and_meetings_are_not_reports(title):
    assert not extract.extract(title).get("relevant")


@pytest.mark.parametrize("title", [
    "Customs seize 40 kg of elephant ivory at airport",
    "Police seized antiquities worth 2 million on display at a dealer's shop",
])
def test_real_seizures_stay(title):
    assert extract.extract(title).get("relevant")
