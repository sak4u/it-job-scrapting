"""Tunisian governorate and city normalisation (FR / EN / AR)."""
from __future__ import annotations

from dataclasses import dataclass

from ..utils import normalize_text

GOVERNORATES: tuple[str, ...] = (
    "Tunis",
    "Ariana",
    "Ben Arous",
    "La Manouba",
    "Nabeul",
    "Bizerte",
    "Béja",
    "Jendouba",
    "Le Kef",
    "Siliana",
    "Zaghouan",
    "Kairouan",
    "Kasserine",
    "Sidi Bouzid",
    "Sousse",
    "Monastir",
    "Mahdia",
    "Sfax",
    "Gabès",
    "Médenine",
    "Tataouine",
    "Gafsa",
    "Tozeur",
    "Kébili",
)

REMOTE = "Remote"
UNKNOWN = "Unknown"

_GOV_ALIASES: dict[str, str] = {}
_CITY_ALIASES: dict[str, str] = {}


def _register_governorate(name: str, aliases: list[str]) -> None:
    for alias in [name, *aliases]:
        _GOV_ALIASES[normalize_text(alias)] = name


_register_governorate("Tunis", ["tunis", "تونس", "gouvernorat de tunis", "wilaya de tunis"])
_register_governorate("Ariana", ["ariana", "أريانة", "aryanah"])
_register_governorate("Ben Arous", ["ben arous", "ben arouss", "بن عروس", "benarous"])
_register_governorate("La Manouba", ["manouba", "la manouba", "منوبة", "el manouba"])
_register_governorate("Nabeul", ["nabeul", "نابل", "cap bon"])
_register_governorate("Bizerte", ["bizerte", "بنزرت", "bizerta"])
_register_governorate("Béja", ["beja", "béja", "باجة"])
_register_governorate("Jendouba", ["jendouba", "جندوبة", "jendoubа"])
_register_governorate("Le Kef", ["le kef", "kef", "الكاف", "el kef"])
_register_governorate("Siliana", ["siliana", "سليانة"])
_register_governorate("Zaghouan", ["zaghouan", "زغوان", "zaghwan"])
_register_governorate("Kairouan", ["kairouan", "القيروان", "kerouan"])
_register_governorate("Kasserine", ["kasserine", "القصرين", "kasrine"])
_register_governorate("Sidi Bouzid", ["sidi bouzid", "سيدي بوزيد", "sidi bou zid"])
_register_governorate("Sousse", ["sousse", "سوسة", "susa"])
_register_governorate("Monastir", ["monastir", "المنستير", "monastere"])
_register_governorate("Mahdia", ["mahdia", "المهدية"])
_register_governorate("Sfax", ["sfax", "صفاقس", "safaqis"])
_register_governorate("Gabès", ["gabes", "gabès", "قابس"])
_register_governorate("Médenine", ["medenine", "médenine", "مدنين"])
_register_governorate("Tataouine", ["tataouine", "تطاوين", "tataouine"])
_register_governorate("Gafsa", ["gafsa", "قفصة"])
_register_governorate("Tozeur", ["tozeur", "توزر"])
_register_governorate("Kébili", ["kebili", "kébili", "قبلي"])

_CITY_MAP: dict[str, str] = {
    # Tunis
    "tunis": "Tunis",
    "bab bhar": "Tunis",
    "bab souika": "Tunis",
    "el menzah": "Tunis",
    "menzah": "Tunis",
    "la marsa": "Tunis",
    "carthage": "Tunis",
    "la goulette": "Tunis",
    "el kram": "Tunis",
    "le bardo": "Tunis",
    "la medina": "Tunis",
    "centre urbain nord": "Tunis",
    "lac 1": "Tunis",
    "lac 2": "Tunis",
    "les berges du lac": "Tunis",
    "berges du lac": "Tunis",
    "mutuelleville": "Tunis",
    "el omrane": "Tunis",
    "ez zahra": "Tunis",
    "ez-zahra": "Tunis",
    "la charguia": "Tunis",
    "la charguia 1": "Tunis",
    "la charguia 2": "Tunis",
    "charguia": "Tunis",
    "el aouina": "Tunis",
    "jebel jelloud": "Tunis",
    "sidi hassine": "Tunis",
    "sejoumi": "Tunis",
    "المرسى": "Tunis",
    "قرطاج": "Tunis",
    "حلق الوادي": "Tunis",
    "الكرم": "Tunis",
    "باردو": "Tunis",
    "المدينة": "Tunis",
    "المنزه": "Tunis",
    "البحيرة": "Tunis",
    # Ariana
    "ariana": "Ariana",
    "la soukra": "Ariana",
    "soukra": "Ariana",
    "raoued": "Ariana",
    "kalaat el andalous": "Ariana",
    "sidi thabet": "Ariana",
    "mnihla": "Ariana",
    "borj louzir": "Ariana",
    "ennasr": "Ariana",
    "سكرة": "Ariana",
    "رواد": "Ariana",
    # Ben Arous
    "ben arous": "Ben Arous",
    "rades": "Ben Arous",
    "hammam lif": "Ben Arous",
    "hammam chott": "Ben Arous",
    "bou mhel": "Ben Arous",
    "boumhel": "Ben Arous",
    "el mourouj": "Ben Arous",
    "mourouj": "Ben Arous",
    "megrine": "Ben Arous",
    "mégrine": "Ben Arous",
    "mornag": "Ben Arous",
    "mhamdia": "Ben Arous",
    "fouchana": "Ben Arous",
    "naassen": "Ben Arous",
    "mghira": "Ben Arous",
    "khelidia": "Ben Arous",
    "rades": "Ben Arous",
    "رادس": "Ben Arous",
    "حمام الأنف": "Ben Arous",
    "المروج": "Ben Arous",
    # Manouba
    "manouba": "La Manouba",
    "la manouba": "La Manouba",
    "douar hicher": "La Manouba",
    "ouerdia": "La Manouba",
    "tebourba": "La Manouba",
    "borj el amri": "La Manouba",
    "den den": "La Manouba",
    "jedaida": "La Manouba",
    # Nabeul
    "nabeul": "Nabeul",
    "hammamet": "Nabeul",
    "kelibia": "Nabeul",
    "korba": "Nabeul",
    "menzel temime": "Nabeul",
    "dar chaabane": "Nabeul",
    "beni khiar": "Nabeul",
    "el haouaria": "Nabeul",
    "grombalia": "Nabeul",
    "soliman": "Nabeul",
    "menzel bouzelfa": "Nabeul",
    "bou argoub": "Nabeul",
    "takelsa": "Nabeul",
    "korbous": "Nabeul",
    "الحمامات": "Nabeul",
    "قليبية": "Nabeul",
    # Bizerte
    "bizerte": "Bizerte",
    "menzel bourguiba": "Bizerte",
    "ras jebel": "Bizerte",
    "mateur": "Bizerte",
    "zarzouna": "Bizerte",
    "menzel jemil": "Bizerte",
    "sejnane": "Bizerte",
    "ghar el melh": "Bizerte",
    # Beja
    "beja": "Béja",
    "testour": "Béja",
    "medjez el bab": "Béja",
    "thibar": "Béja",
    "teboursouk": "Béja",
    "nefza": "Béja",
    # Jendouba
    "jendouba": "Jendouba",
    "tabarka": "Jendouba",
    "ain draham": "Jendouba",
    "bousalem": "Jendouba",
    "fernana": "Jendouba",
    "ghardimaou": "Jendouba",
    "oued meliz": "Jendouba",
    # Kef
    "le kef": "Le Kef",
    "kef": "Le Kef",
    "dahmani": "Le Kef",
    "tajerouine": "Le Kef",
    "sakiet sidi youssef": "Le Kef",
    "jerissa": "Le Kef",
    "nebeur": "Le Kef",
    # Siliana
    "siliana": "Siliana",
    "makthar": "Siliana",
    "kesra": "Siliana",
    "bargou": "Siliana",
    "bou arada": "Siliana",
    "gaafour": "Siliana",
    "el aroussa": "Siliana",
    # Zaghouan
    "zaghouan": "Zaghouan",
    "el fahs": "Zaghouan",
    "bir mchergua": "Zaghouan",
    "nadhour": "Zaghouan",
    "saouaf": "Zaghouan",
    "hammam zriba": "Zaghouan",
    "zriba": "Zaghouan",
    # Kairouan
    "kairouan": "Kairouan",
    "sbikha": "Kairouan",
    "hajeb el ayoun": "Kairouan",
    "oueslatia": "Kairouan",
    "chrarda": "Kairouan",
    "bouhajla": "Kairouan",
    "haffouz": "Kairouan",
    "nasrallah": "Kairouan",
    "ain jeloula": "Kairouan",
    # Kasserine
    "kasserine": "Kasserine",
    "sbeitla": "Kasserine",
    "sbiba": "Kasserine",
    "thala": "Kasserine",
    "feriana": "Kasserine",
    "hidra": "Kasserine",
    "foussana": "Kasserine",
    "majel bel abbes": "Kasserine",
    "haidra": "Kasserine",
    # Sidi Bouzid
    "sidi bouzid": "Sidi Bouzid",
    "regueb": "Sidi Bouzid",
    "meknassy": "Sidi Bouzid",
    "sidi ali ben aoun": "Sidi Bouzid",
    "jelma": "Sidi Bouzid",
    "souk jedid": "Sidi Bouzid",
    "cebbala": "Sidi Bouzid",
    "menzel bouzaiene": "Sidi Bouzid",
    "bir el hafey": "Sidi Bouzid",
    # Sousse
    "sousse": "Sousse",
    "hammam sousse": "Sousse",
    "akouda": "Sousse",
    "kalaa kebira": "Sousse",
    "kalâa kebira": "Sousse",
    "msaken": "Sousse",
    "kantaoui": "Sousse",
    "port el kantaoui": "Sousse",
    "hergla": "Sousse",
    "enfidha": "Sousse",
    "bouficha": "Sousse",
    "kondar": "Sousse",
    "sidi bou ali": "Sousse",
    "chott meriem": "Sousse",
    "zaouiet sousse": "Sousse",
    # Monastir
    "monastir": "Monastir",
    "ksar hellal": "Monastir",
    "jemmal": "Monastir",
    "sahline": "Monastir",
    "ksibet el mediouni": "Monastir",
    "beni hassen": "Monastir",
    "ouerdanine": "Monastir",
    "sayada": "Monastir",
    "teboulba": "Monastir",
    "bekalta": "Monastir",
    "zeramdine": "Monastir",
    "amiret touazra": "Monastir",
    # Mahdia
    "mahdia": "Mahdia",
    "ksour essef": "Mahdia",
    "chebba": "Mahdia",
    "el jem": "Mahdia",
    "rejiche": "Mahdia",
    "boumerdes": "Mahdia",
    "ouled chamekh": "Mahdia",
    "chorbane": "Mahdia",
    "hebira": "Mahdia",
    "melloulech": "Mahdia",
    "sidi alouane": "Mahdia",
    "souassi": "Mahdia",
    "tlelsa": "Mahdia",
    # Sfax
    "sfax": "Sfax",
    "sakiet ezzit": "Sfax",
    "sakiet eddaier": "Sfax",
    "thyna": "Sfax",
    "chihia": "Sfax",
    "gremda": "Sfax",
    "jebiniana": "Sfax",
    "el hencha": "Sfax",
    "menzel chaker": "Sfax",
    "bir ali ben khalifa": "Sfax",
    "skhira": "Sfax",
    "ghraiba": "Sfax",
    "kerkennah": "Sfax",
    "mahres": "Sfax",
    "agareb": "Sfax",
    # Gabes
    "gabes": "Gabès",
    "gabès": "Gabès",
    "mareth": "Gabès",
    "matmata": "Gabès",
    "el hamma": "Gabès",
    "chenini": "Gabès",
    "nouvelle matmata": "Gabès",
    "dkhilet toujane": "Gabès",
    "menzel el habib": "Gabès",
    "metouia": "Gabès",
    "ouerref": "Gabès",
    # Medenine
    "medenine": "Médenine",
    "djerba": "Médenine",
    "houmt souk": "Médenine",
    "midoun": "Médenine",
    "ajim": "Médenine",
    "beni khedache": "Médenine",
    "ben gardane": "Médenine",
    "zarzis": "Médenine",
    "sidi makhlouf": "Médenine",
    # Tataouine
    "tataouine": "Tataouine",
    "ghomrassen": "Tataouine",
    "remada": "Tataouine",
    "bir lahmar": "Tataouine",
    "dehiba": "Tataouine",
    "smar": "Tataouine",
    "beni barka": "Tataouine",
    # Gafsa
    "gafsa": "Gafsa",
    "metlaoui": "Gafsa",
    "redyef": "Gafsa",
    "moularès": "Gafsa",
    "sened": "Gafsa",
    "gauge": "Gafsa",
    "belkhir": "Gafsa",
    "el ksar": "Gafsa",
    "el guettar": "Gafsa",
    # Tozeur
    "tozeur": "Tozeur",
    "nefta": "Tozeur",
    "degache": "Tozeur",
    "hamet jerid": "Tozeur",
    "tamaghza": "Tozeur",
    "hazoua": "Tozeur",
    # Kebili
    "kebili": "Kébili",
    "douz": "Kébili",
    "souk lahad": "Kébili",
    "faouar": "Kébili",
    # Remote / ambiguous
    "teletravail": REMOTE,
    "télétravail": REMOTE,
    "remote": REMOTE,
    "a distance": REMOTE,
    "à distance": REMOTE,
    "distance": REMOTE,
    "عن بعد": REMOTE,
}

for _city, _gov in list(_CITY_MAP.items()):
    _CITY_ALIASES[normalize_text(_city)] = _gov

_REMOTE_HINTS = ("teletravail", "remote", "a distance", "travail a distance", "عن بعد", "hybride")


@dataclass(frozen=True)
class LocationResult:
    governorate: str
    city: str
    confidence: float
    is_remote: bool


def _clean_city(raw: str | None) -> str:
    if not raw:
        return ""
    first = str(raw).split(",")[0].strip()
    first = first.replace("Tunisie", "").replace("Tunisia", "").strip(" -/")
    return first


def resolve_location(city: str | None, location: str | None = None) -> LocationResult:
    city_clean = _clean_city(city)
    haystack = normalize_text(" ".join(filter(None, [location, city])))
    if not haystack:
        return LocationResult(UNKNOWN, city_clean or UNKNOWN, 0.0, False)

    if any(hint in haystack for hint in _REMOTE_HINTS):
        return LocationResult(REMOTE, city_clean or REMOTE, 0.9, True)

    for alias, gov in sorted(_GOV_ALIASES.items(), key=lambda item: len(item[0]), reverse=True):
        if alias and f" {alias} " in f" {haystack} ":
            return LocationResult(gov, city_clean or gov, 1.0, False)

    city_norm = normalize_text(city_clean)
    if city_norm in _CITY_ALIASES:
        gov = _CITY_ALIASES[city_norm]
        return LocationResult(gov, city_clean or gov, 0.85, gov == REMOTE)
    for alias, gov in sorted(_CITY_ALIASES.items(), key=lambda item: len(item[0]), reverse=True):
        if alias and alias in haystack:
            return LocationResult(gov, city_clean or alias.title(), 0.8, gov == REMOTE)

    return LocationResult(UNKNOWN, city_clean or UNKNOWN, 0.0, False)


def governorate_for_city(city: str | None) -> str:
    return resolve_location(city).governorate
