export type LanguageRegion =
  | 'Popular'
  | 'South Asia'
  | 'Europe'
  | 'Asia & Pacific'
  | 'Middle East & Central Asia'
  | 'Africa'
  | 'Americas';

export interface WorldLanguage {
  code: string;
  name: string;
  nativeName: string;
  region: Exclude<LanguageRegion, 'Popular'>;
  dir: 'ltr' | 'rtl';
  popular?: boolean;
}

/**
 * Comprehensive global registry of 150+ world languages spanning every inhabited
 * continent, writing system, and major regional & national language.
 */
export const WORLD_LANGUAGES: WorldLanguage[] = [
  // --- Global & South Asia ---
  { code: 'en', name: 'English', nativeName: 'English', region: 'Europe', dir: 'ltr', popular: true },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'South Asia', dir: 'ltr', popular: true },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', region: 'South Asia', dir: 'rtl', popular: true },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', region: 'South Asia', dir: 'ltr' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', region: 'South Asia', dir: 'ltr' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', region: 'South Asia', dir: 'ltr' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', region: 'South Asia', dir: 'ltr' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'कॉशुर / کٲشُر', region: 'South Asia', dir: 'rtl' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', region: 'South Asia', dir: 'rtl' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', region: 'South Asia', dir: 'ltr' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', region: 'South Asia', dir: 'ltr' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', region: 'South Asia', dir: 'ltr' },
  { code: 'mni', name: 'Manipuri (Meitei)', nativeName: 'মৈতৈলোন্', region: 'South Asia', dir: 'ltr' },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', region: 'South Asia', dir: 'ltr' },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', region: 'South Asia', dir: 'ltr' },
  { code: 'tcy', name: 'Tulu', nativeName: 'ತುಳು', region: 'South Asia', dir: 'ltr' },
  { code: 'bho', name: 'Bhojpuri', nativeName: 'भोजपुरी', region: 'South Asia', dir: 'ltr' },
  { code: 'raj', name: 'Rajasthani', nativeName: 'राजस्थानी', region: 'South Asia', dir: 'ltr' },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', region: 'South Asia', dir: 'ltr' },
  { code: 'dv', name: 'Dhivehi', nativeName: 'ދިވެހި', region: 'South Asia', dir: 'rtl' },
  { code: 'dz', name: 'Dzongkha', nativeName: 'རྫོང་ཁ', region: 'South Asia', dir: 'ltr' },
  { code: 'ps', name: 'Pashto', nativeName: 'پښتو', region: 'South Asia', dir: 'rtl' },

  // --- Europe ---
  { code: 'es', name: 'Spanish', nativeName: 'Español', region: 'Europe', dir: 'ltr', popular: true },
  { code: 'fr', name: 'French', nativeName: 'Français', region: 'Europe', dir: 'ltr', popular: true },
  { code: 'de', name: 'German', nativeName: 'Deutsch', region: 'Europe', dir: 'ltr', popular: true },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', region: 'Europe', dir: 'ltr', popular: true },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', region: 'Europe', dir: 'ltr', popular: true },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', region: 'Europe', dir: 'ltr', popular: true },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', region: 'Europe', dir: 'ltr' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', region: 'Europe', dir: 'ltr' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', region: 'Europe', dir: 'ltr' },
  { code: 'ro', name: 'Romanian', nativeName: 'Română', region: 'Europe', dir: 'ltr' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', region: 'Europe', dir: 'ltr' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština', region: 'Europe', dir: 'ltr' },
  { code: 'hu', name: 'Hungarian', nativeName: 'Magyar', region: 'Europe', dir: 'ltr' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', region: 'Europe', dir: 'ltr' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk', region: 'Europe', dir: 'ltr' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk', region: 'Europe', dir: 'ltr' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi', region: 'Europe', dir: 'ltr' },
  { code: 'bg', name: 'Bulgarian', nativeName: 'Български', region: 'Europe', dir: 'ltr' },
  { code: 'hr', name: 'Croatian', nativeName: 'Hrvatski', region: 'Europe', dir: 'ltr' },
  { code: 'sr', name: 'Serbian', nativeName: 'Српски', region: 'Europe', dir: 'ltr' },
  { code: 'bs', name: 'Bosnian', nativeName: 'Bosanski', region: 'Europe', dir: 'ltr' },
  { code: 'sk', name: 'Slovak', nativeName: 'Slovenčina', region: 'Europe', dir: 'ltr' },
  { code: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', region: 'Europe', dir: 'ltr' },
  { code: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', region: 'Europe', dir: 'ltr' },
  { code: 'lv', name: 'Latvian', nativeName: 'Latviešu', region: 'Europe', dir: 'ltr' },
  { code: 'et', name: 'Estonian', nativeName: 'Eesti', region: 'Europe', dir: 'ltr' },
  { code: 'is', name: 'Icelandic', nativeName: 'Íslenska', region: 'Europe', dir: 'ltr' },
  { code: 'ga', name: 'Irish', nativeName: 'Gaeilge', region: 'Europe', dir: 'ltr' },
  { code: 'cy', name: 'Welsh', nativeName: 'Cymraeg', region: 'Europe', dir: 'ltr' },
  { code: 'gd', name: 'Scottish Gaelic', nativeName: 'Gàidhlig', region: 'Europe', dir: 'ltr' },
  { code: 'ca', name: 'Catalan', nativeName: 'Català', region: 'Europe', dir: 'ltr' },
  { code: 'eu', name: 'Basque', nativeName: 'Euskara', region: 'Europe', dir: 'ltr' },
  { code: 'gl', name: 'Galician', nativeName: 'Galego', region: 'Europe', dir: 'ltr' },
  { code: 'mt', name: 'Maltese', nativeName: 'Malti', region: 'Europe', dir: 'ltr' },
  { code: 'sq', name: 'Albanian', nativeName: 'Shqip', region: 'Europe', dir: 'ltr' },
  { code: 'mk', name: 'Macedonian', nativeName: 'Македонски', region: 'Europe', dir: 'ltr' },
  { code: 'be', name: 'Belarusian', nativeName: 'Беларуская', region: 'Europe', dir: 'ltr' },
  { code: 'lb', name: 'Luxembourgish', nativeName: 'Lëtzebuergesch', region: 'Europe', dir: 'ltr' },
  { code: 'co', name: 'Corsican', nativeName: 'Corsu', region: 'Europe', dir: 'ltr' },
  { code: 'fy', name: 'Western Frisian', nativeName: 'Frysk', region: 'Europe', dir: 'ltr' },
  { code: 'eo', name: 'Esperanto', nativeName: 'Esperanto', region: 'Europe', dir: 'ltr' },
  { code: 'la', name: 'Latin', nativeName: 'Latina', region: 'Europe', dir: 'ltr' },

  // --- Asia & Pacific ---
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', region: 'Asia & Pacific', dir: 'ltr', popular: true },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'yue', name: 'Cantonese', nativeName: '廣東話', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', region: 'Asia & Pacific', dir: 'ltr', popular: true },
  { code: 'ko', name: 'Korean', nativeName: '한국어', region: 'Asia & Pacific', dir: 'ltr', popular: true },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', region: 'Asia & Pacific', dir: 'ltr', popular: true },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', region: 'Asia & Pacific', dir: 'ltr', popular: true },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', region: 'Asia & Pacific', dir: 'ltr', popular: true },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'tl', name: 'Filipino (Tagalog)', nativeName: 'Filipino', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'ceb', name: 'Cebuano', nativeName: 'Cebuano', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'ilo', name: 'Ilocano', nativeName: 'Ilokano', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'jv', name: 'Javanese', nativeName: 'Basa Jawa', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'su', name: 'Sundanese', nativeName: 'Basa Sunda', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'my', name: 'Burmese (Myanmar)', nativeName: 'မြန်မာဘာသာ', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'km', name: 'Khmer', nativeName: 'ភាសាខ្មែរ', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'lo', name: 'Lao', nativeName: 'ລາວ', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'mn', name: 'Mongolian', nativeName: 'Монгол', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'bo', name: 'Tibetan', nativeName: 'བོད་སྐད', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'ug', name: 'Uyghur', nativeName: 'ئۇيغۇرچە', region: 'Asia & Pacific', dir: 'rtl' },
  { code: 'hmn', name: 'Hmong', nativeName: 'Hmoob', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'mi', name: 'Maori', nativeName: 'Te Reo Māori', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'sm', name: 'Samoan', nativeName: 'Gagana Samoa', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'to', name: 'Tongan', nativeName: 'Lea Faka-Tonga', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'fj', name: 'Fijian', nativeName: 'Vosa Vakaviti', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'haw', name: 'Hawaiian', nativeName: 'ʻŌlelo Hawaiʻi', region: 'Asia & Pacific', dir: 'ltr' },
  { code: 'tpi', name: 'Tok Pisin', nativeName: 'Tok Pisin', region: 'Asia & Pacific', dir: 'ltr' },

  // --- Middle East & Central Asia ---
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', region: 'Middle East & Central Asia', dir: 'rtl', popular: true },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', region: 'Middle East & Central Asia', dir: 'ltr', popular: true },
  { code: 'fa', name: 'Persian (Farsi)', nativeName: 'فارسی', region: 'Middle East & Central Asia', dir: 'rtl', popular: true },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', region: 'Middle East & Central Asia', dir: 'rtl' },
  { code: 'ku', name: 'Kurdish (Kurmanji)', nativeName: 'Kurdî', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'ckb', name: 'Kurdish (Sorani)', nativeName: 'کوردی', region: 'Middle East & Central Asia', dir: 'rtl' },
  { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'ka', name: 'Georgian', nativeName: 'ქართული', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'hy', name: 'Armenian', nativeName: 'Հայերեն', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'kk', name: 'Kazakh', nativeName: 'Қазақша', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'uz', name: 'Uzbek', nativeName: 'Oʻzbekcha', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'ky', name: 'Kyrgyz', nativeName: 'Кыргызча', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'tk', name: 'Turkmen', nativeName: 'Türkmençe', region: 'Middle East & Central Asia', dir: 'ltr' },
  { code: 'yi', name: 'Yiddish', nativeName: 'ייִדיש', region: 'Middle East & Central Asia', dir: 'rtl' },
  { code: 'tt', name: 'Tatar', nativeName: 'Татарча', region: 'Middle East & Central Asia', dir: 'ltr' },

  // --- Africa ---
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', region: 'Africa', dir: 'ltr', popular: true },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', region: 'Africa', dir: 'ltr' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa', region: 'Africa', dir: 'ltr' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', region: 'Africa', dir: 'ltr' },
  { code: 'ig', name: 'Igbo', nativeName: 'Asụsụ Igbo', region: 'Africa', dir: 'ltr' },
  { code: 'zu', name: 'Zulu', nativeName: 'isiZulu', region: 'Africa', dir: 'ltr' },
  { code: 'xh', name: 'Xhosa', nativeName: 'isiXhosa', region: 'Africa', dir: 'ltr' },
  { code: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', region: 'Africa', dir: 'ltr' },
  { code: 'so', name: 'Somali', nativeName: 'Soomaali', region: 'Africa', dir: 'ltr' },
  { code: 'om', name: 'Oromo', nativeName: 'Afaan Oromoo', region: 'Africa', dir: 'ltr' },
  { code: 'ti', name: 'Tigrinya', nativeName: 'ትግርኛ', region: 'Africa', dir: 'ltr' },
  { code: 'sn', name: 'Shona', nativeName: 'chiShona', region: 'Africa', dir: 'ltr' },
  { code: 'ny', name: 'Chichewa', nativeName: 'Chichewa', region: 'Africa', dir: 'ltr' },
  { code: 'rw', name: 'Kinyarwanda', nativeName: 'Ikinyarwanda', region: 'Africa', dir: 'ltr' },
  { code: 'rn', name: 'Kirundi', nativeName: 'Ikirundi', region: 'Africa', dir: 'ltr' },
  { code: 'lg', name: 'Luganda', nativeName: 'Luganda', region: 'Africa', dir: 'ltr' },
  { code: 'mg', name: 'Malagasy', nativeName: 'Malagasy', region: 'Africa', dir: 'ltr' },
  { code: 'st', name: 'Sesotho', nativeName: 'Sesotho', region: 'Africa', dir: 'ltr' },
  { code: 'tn', name: 'Setswana', nativeName: 'Setswana', region: 'Africa', dir: 'ltr' },
  { code: 'ak', name: 'Twi (Akan)', nativeName: 'Akan / Twi', region: 'Africa', dir: 'ltr' },
  { code: 'ee', name: 'Ewe', nativeName: 'Eʋegbe', region: 'Africa', dir: 'ltr' },
  { code: 'wo', name: 'Wolof', nativeName: 'Wolof', region: 'Africa', dir: 'ltr' },
  { code: 'bm', name: 'Bambara', nativeName: 'Bamanankan', region: 'Africa', dir: 'ltr' },
  { code: 'ln', name: 'Lingala', nativeName: 'Lingála', region: 'Africa', dir: 'ltr' },
  { code: 'ts', name: 'Tsonga', nativeName: 'Xitsonga', region: 'Africa', dir: 'ltr' },
  { code: 'nso', name: 'Sepedi', nativeName: 'Sepedi', region: 'Africa', dir: 'ltr' },
  { code: 'ff', name: 'Fulfulde', nativeName: 'Fulfulde', region: 'Africa', dir: 'ltr' },
  { code: 'ber', name: 'Tamazight (Berber)', nativeName: 'ⵜⴰⵎⴰⵣⵉⵖⵜ', region: 'Africa', dir: 'ltr' },

  // --- Americas ---
  { code: 'es-419', name: 'Spanish (Latin America)', nativeName: 'Español (Latinoamérica)', region: 'Americas', dir: 'ltr' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', nativeName: 'Português (Brasil)', region: 'Americas', dir: 'ltr' },
  { code: 'fr-CA', name: 'French (Canada)', nativeName: 'Français (Canada)', region: 'Americas', dir: 'ltr' },
  { code: 'ht', name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen', region: 'Americas', dir: 'ltr' },
  { code: 'qu', name: 'Quechua', nativeName: 'Runasimi', region: 'Americas', dir: 'ltr' },
  { code: 'gn', name: 'Guarani', nativeName: 'Avañeʼẽ', region: 'Americas', dir: 'ltr' },
  { code: 'ay', name: 'Aymara', nativeName: 'Aymar Aru', region: 'Americas', dir: 'ltr' },
  { code: 'nah', name: 'Nahuatl', nativeName: 'Nāhuatl', region: 'Americas', dir: 'ltr' },
  { code: 'yua', name: 'Yucatec Maya', nativeName: 'Maaya Tʼaan', region: 'Americas', dir: 'ltr' },
  { code: 'jam', name: 'Jamaican Patois', nativeName: 'Patwa', region: 'Americas', dir: 'ltr' },
  { code: 'chr', name: 'Cherokee', nativeName: 'ᏣᎳᎩ', region: 'Americas', dir: 'ltr' },
  { code: 'nv', name: 'Navajo', nativeName: 'Diné Bizaad', region: 'Americas', dir: 'ltr' },
  { code: 'iu', name: 'Inuktitut', nativeName: 'ᐃᓄᒃᑎᑐᑦ', region: 'Americas', dir: 'ltr' },
  { code: 'pap', name: 'Papiamento', nativeName: 'Papiamentu', region: 'Americas', dir: 'ltr' },
];

export const LANGUAGE_REGIONS: LanguageRegion[] = [
  'Popular',
  'South Asia',
  'Europe',
  'Asia & Pacific',
  'Middle East & Central Asia',
  'Africa',
  'Americas',
];

export function findWorldLanguage(code: string): WorldLanguage {
  return WORLD_LANGUAGES.find((l) => l.code === code) ?? WORLD_LANGUAGES[0];
}
