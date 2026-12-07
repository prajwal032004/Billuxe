/** Every currency in circulation (ISO 4217): code, name in words, smaller unit, and decimals when they aren't two. The Indian rupee leads as the default. */
const LIST = `INR|Indian Rupees|Paise
USD|US Dollars|Cents
EUR|Euros|Cents
GBP|Pounds Sterling|Pence
AED|UAE Dirhams|Fils
SGD|Singapore Dollars|Cents
AUD|Australian Dollars|Cents
CAD|Canadian Dollars|Cents
SAR|Saudi Riyals|Halalas
JPY|Japanese Yen||0
CNY|Chinese Yuan|Fen
CHF|Swiss Francs|Rappen
AFN|Afghan Afghanis|Puls
ALL|Albanian Lek|Qindarka
AMD|Armenian Drams|Luma
AOA|Angolan Kwanzas|Centimos
ARS|Argentine Pesos|Centavos
AWG|Aruban Florins|Cents
AZN|Azerbaijani Manats|Qepik
BAM|Bosnian Convertible Marks|Fening
BBD|Barbadian Dollars|Cents
BDT|Bangladeshi Taka|Poisha
BHD|Bahraini Dinars|Fils|3
BIF|Burundian Francs||0
BMD|Bermudian Dollars|Cents
BND|Brunei Dollars|Sen
BOB|Bolivian Bolivianos|Centavos
BRL|Brazilian Reais|Centavos
BSD|Bahamian Dollars|Cents
BTN|Bhutanese Ngultrum|Chhertum
BWP|Botswana Pula|Thebe
BYN|Belarusian Rubles|Kopecks
BZD|Belize Dollars|Cents
CDF|Congolese Francs|Centimes
CLP|Chilean Pesos||0
COP|Colombian Pesos|Centavos
CRC|Costa Rican Colones|Centimos
CUP|Cuban Pesos|Centavos
CVE|Cape Verdean Escudos|Centavos
CZK|Czech Koruna|Haleru
DJF|Djiboutian Francs||0
DKK|Danish Kroner|Ore
DOP|Dominican Pesos|Centavos
DZD|Algerian Dinars|Centimes
EGP|Egyptian Pounds|Piastres
ERN|Eritrean Nakfa|Cents
ETB|Ethiopian Birr|Santim
FJD|Fijian Dollars|Cents
FKP|Falkland Islands Pounds|Pence
GEL|Georgian Lari|Tetri
GHS|Ghanaian Cedis|Pesewas
GIP|Gibraltar Pounds|Pence
GMD|Gambian Dalasis|Bututs
GNF|Guinean Francs||0
GTQ|Guatemalan Quetzales|Centavos
GYD|Guyanese Dollars|Cents
HKD|Hong Kong Dollars|Cents
HNL|Honduran Lempiras|Centavos
HTG|Haitian Gourdes|Centimes
HUF|Hungarian Forints|Filler
IDR|Indonesian Rupiah|Sen
ILS|Israeli New Shekels|Agorot
IQD|Iraqi Dinars|Fils|3
IRR|Iranian Rials|Dinars
ISK|Icelandic Kronur||0
JMD|Jamaican Dollars|Cents
JOD|Jordanian Dinars|Fils|3
KES|Kenyan Shillings|Cents
KGS|Kyrgyzstani Som|Tyiyn
KHR|Cambodian Riels|Sen
KMF|Comorian Francs||0
KPW|North Korean Won|Chon
KRW|South Korean Won||0
KWD|Kuwaiti Dinars|Fils|3
KYD|Cayman Islands Dollars|Cents
KZT|Kazakhstani Tenge|Tiyn
LAK|Lao Kip|Att
LBP|Lebanese Pounds|Piastres
LKR|Sri Lankan Rupees|Cents
LRD|Liberian Dollars|Cents
LSL|Lesotho Maloti|Lisente
LYD|Libyan Dinars|Dirhams|3
MAD|Moroccan Dirhams|Centimes
MDL|Moldovan Lei|Bani
MGA|Malagasy Ariary|Iraimbilanja
MKD|Macedonian Denars|Deni
MMK|Myanmar Kyats|Pyas
MNT|Mongolian Tugriks|Mongo
MOP|Macanese Patacas|Avos
MRU|Mauritanian Ouguiyas|Khoums
MUR|Mauritian Rupees|Cents
MVR|Maldivian Rufiyaa|Laari
MWK|Malawian Kwachas|Tambala
MXN|Mexican Pesos|Centavos
MYR|Malaysian Ringgit|Sen
MZN|Mozambican Meticais|Centavos
NAD|Namibian Dollars|Cents
NGN|Nigerian Naira|Kobo
NIO|Nicaraguan Cordobas|Centavos
NOK|Norwegian Kroner|Ore
NPR|Nepalese Rupees|Paisa
NZD|New Zealand Dollars|Cents
OMR|Omani Rials|Baisa|3
PAB|Panamanian Balboas|Centesimos
PEN|Peruvian Soles|Centimos
PGK|Papua New Guinean Kina|Toea
PHP|Philippine Pesos|Centavos
PKR|Pakistani Rupees|Paisa
PLN|Polish Zloty|Groszy
PYG|Paraguayan Guaranies||0
QAR|Qatari Riyals|Dirhams
RON|Romanian Lei|Bani
RSD|Serbian Dinars|Para
RUB|Russian Rubles|Kopecks
RWF|Rwandan Francs||0
SBD|Solomon Islands Dollars|Cents
SCR|Seychellois Rupees|Cents
SDG|Sudanese Pounds|Piastres
SEK|Swedish Kronor|Ore
SHP|Saint Helena Pounds|Pence
SLE|Sierra Leonean Leones|Cents
SOS|Somali Shillings|Cents
SRD|Surinamese Dollars|Cents
SSP|South Sudanese Pounds|Piastres
STN|Sao Tome Dobras|Centimos
SYP|Syrian Pounds|Piastres
SZL|Swazi Emalangeni|Cents
THB|Thai Baht|Satang
TJS|Tajikistani Somoni|Diram
TMT|Turkmenistani Manats|Tenge
TND|Tunisian Dinars|Millimes|3
TOP|Tongan Paanga|Seniti
TRY|Turkish Lira|Kurus
TTD|Trinidad and Tobago Dollars|Cents
TWD|New Taiwan Dollars|Cents
TZS|Tanzanian Shillings|Cents
UAH|Ukrainian Hryvnias|Kopiykas
UGX|Ugandan Shillings||0
UYU|Uruguayan Pesos|Centesimos
UZS|Uzbekistani Som|Tiyin
VES|Venezuelan Bolivares|Centimos
VND|Vietnamese Dong||0
VUV|Vanuatu Vatu||0
WST|Samoan Tala|Sene
XAF|Central African CFA Francs||0
XCD|East Caribbean Dollars|Cents
XCG|Caribbean Guilders|Cents
XOF|West African CFA Francs||0
XPF|CFP Francs||0
YER|Yemeni Rials|Fils
ZAR|South African Rand|Cents
ZMW|Zambian Kwachas|Ngwee
ZWG|Zimbabwe Gold|Cents`;

export interface Currency { code: string; name: string; sub: string; dp: number }
export const CURRENCIES: Currency[] = LIST.split("\n").map((l) => { const [code, name, sub, dp] = l.split("|"); return { code, name, sub, dp: dp ? +dp : 2 }; });
const BY = new Map(CURRENCIES.map((c) => [c.code, c]));
export const currencyOf = (code: string): Currency => BY.get(code) ?? { code, name: code, sub: "Cents", dp: 2 };
/** Yen has no decimals, a dinar has three. */
export const decimals = (code = "INR") => BY.get(code)?.dp ?? 2;

/** Currencies whose everyday prices run to thousands or more per dollar-sized purchase. */
const LARGE = new Set("JPY KRW VND IDR IRR LBP GNF UZS LAK PYG KHR MGA UGX TZS COP MMK IQD BIF MWK RWF NGN CLP ARS CRC XAF XOF AOA MNT SYP KZT CDF SOS SDG SSP HUF AMD".split(" "));
/** The largest amount one line, payment or price can hold: 10 crore, or a thousand times that where the unit is small. */
export const limitOf = (code: string) => (LARGE.has(code) ? 1e11 : 1e8);
