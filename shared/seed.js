// StayLantern launch catalog — single source of truth for web and server.
// 25 cities · 62 luxury hotels (first 12 cities x3, rest x2) · 248 room types.
// Hotel names are fictional. Prices are USD per night, breakfast included.

export const BDT_RATE = 120;
export const CONTACT = {
  phone: '01568244774',
  email: '34sh.shantaislam@gmail.com',
  address: 'Dhaka, Bangladesh',
};
export const POLICY = {
  advancePct: 20,
  dueAtCheckinPct: 80,
  refundPctBefore7Days: 80,
  refundDays: 7,
  checkin: '14:00',
  checkout: '12:00',
};

export const AMENITIES = [
  { id: 'pool', en: 'Swimming pool', bn: 'সুইমিং পুল', icon: '🏊' },
  { id: 'spa', en: 'Spa & wellness', bn: 'স্পা ও ওয়েলনেস', icon: '💆' },
  { id: 'gym', en: 'Fitness centre', bn: 'ফিটনেস সেন্টার', icon: '🏋️' },
  { id: 'wifi', en: 'Fast free Wi-Fi', bn: 'দ্রুত ফ্রি ওয়াই-ফাই', icon: '📶' },
  { id: 'parking', en: 'Free parking', bn: 'ফ্রি পার্কিং', icon: '🅿️' },
  { id: 'restaurant', en: 'Restaurant & bar', bn: 'রেস্টুরেন্ট ও বার', icon: '🍽️' },
  { id: 'beach', en: 'Beach access', bn: 'সৈকতে প্রবেশ', icon: '🏖️' },
  { id: 'shuttle', en: 'Airport shuttle', bn: 'এয়ারপোর্ট শাটল', icon: '🚌' },
  { id: 'roomservice', en: '24h room service', bn: '২৪ ঘণ্টা রুম সার্ভিস', icon: '🛎️' },
  { id: 'business', en: 'Business centre', bn: 'বিজনেস সেন্টার', icon: '💼' },
  { id: 'family', en: 'Family rooms', bn: 'পরিবারের রুম', icon: '👨‍👩‍👧' },
  { id: 'rooftop', en: 'Rooftop lounge', bn: 'রুফটপ লাউঞ্জ', icon: '🌇' },
];

// [slug, name, nameBn, country, countryBn, lat, lng, baseUsd, taglineEn, taglineBn,
//  bestTimeEn, bestTimeBn, areas, attractions[[en,bn,km]...]]
const CITY_ROWS = [
  ['dhaka', 'Dhaka', 'ঢাকা', 'Bangladesh', 'বাংলাদেশ', 23.8103, 90.4125, 85,
    'River capital of rickshaws, Mughal forts and endless hospitality',
    'রিকশা, মুঘল দুর্গ আর অফুরন্ত আতিথেয়তার নদী-রাজধানী',
    'November to February — cool, dry and festive', 'নভেম্বর থেকে ফেব্রুয়ারি — ঠান্ডা, শুষ্ক ও উৎসবমুখর',
    ['Gulshan', 'Banani', 'Uttara'],
    [['Lalbagh Fort', 'লালবাগ কেল্লা', 6.2], ['Ahsan Manzil', 'আহসান মঞ্জিল', 5.8], ['Hatirjheel Lake', 'হাতিরঝিল লেক', 2.4], ['National Parliament House', 'জাতীয় সংসদ ভবন', 4.1]]],
  ['coxs-bazar', "Cox's Bazar", 'কক্সবাজার', 'Bangladesh', 'বাংলাদেশ', 21.4272, 92.0058, 95,
    "The world's longest natural sea beach, golden at sunrise",
    'বিশ্বের দীর্ঘতম প্রাকৃতিক সমুদ্র সৈকত, সূর্যোদয়ে সোনালি',
    'November to March — calm sea and clear skies', 'নভেম্বর থেকে মার্চ — শান্ত সাগর ও পরিষ্কার আকাশ',
    ['Laboni Beach', 'Kolatoli', 'Marine Drive'],
    [['Laboni Beach', 'লাবণী বিচ', 0.6], ['Himchari Waterfall', 'হিমছড়ি ঝরনা', 12], ['Inani Beach', 'ইনানী বিচ', 25], ['Marine Drive', 'মেরিন ড্রাইভ', 3.5]]],
  ['chattogram', 'Chattogram', 'চট্টগ্রাম', 'Bangladesh', 'বাংলাদেশ', 22.3569, 91.7832, 75,
    'Port city of hills, sea breeze and shipyards',
    'পাহাড়, সমুদ্রের হাওয়া আর জাহাজঘাটের বন্দর নগরী',
    'November to February — mild and dry', 'নভেম্বর থেকে ফেব্রুয়ারি — মৃদু ও শুষ্ক',
    ['Agrabad', 'GEC Circle', 'Patenga'],
    [['Patenga Sea Beach', 'পতেঙ্গা সমুদ্র সৈকত', 9.5], ['Foy\u2019s Lake', 'ফয়েজ লেক', 6.8], ['Ethnological Museum', 'জাতিতাত্ত্বিক জাদুঘর', 2.1], ['Karnaphuli Riverfront', 'কর্ণফুলী নদীর পাড়', 3.2]]],
  ['sylhet', 'Sylhet', 'সিলেট', 'Bangladesh', 'বাংলাদেশ', 24.9045, 91.8611, 70,
    'Tea gardens, waterfalls and misty green hills',
    'চা বাগান, ঝরনা আর কুয়াশা-ঢাকা সবুজ পাহাড়',
    'October to March — green hills, gentle weather', 'অক্টোবর থেকে মার্চ — সবুজ পাহাড়, মৃদু আবহাওয়া',
    ['Zindabazar', 'Upashahar', 'Airport Road'],
    [['Ratargul Swamp Forest', 'রাতারগুল জলাবন', 26], ['Jaflong', 'জাফলং', 55], ['Malnicherra Tea Estate', 'মালনীছড়া চা বাগান', 4.5], ['Keane Bridge', 'ক্বীন ব্রিজ', 1.8]]],
  ['bangkok', 'Bangkok', 'ব্যাংকক', 'Thailand', 'থাইল্যান্ড', 13.7563, 100.5018, 110,
    'Golden temples, canals and street food after dark',
    'সোনালি মন্দির, খাল আর রাতের স্ট্রিট ফুড',
    'November to February — cooler and dry', 'নভেম্বর থেকে ফেব্রুয়ারি — তুলনামূলক ঠান্ডা ও শুষ্ক',
    ['Sukhumvit', 'Silom', 'Riverside'],
    [['Grand Palace', 'গ্র্যান্ড প্যালেস', 5.4], ['Wat Arun', 'ওয়াট অরুণ', 6.1], ['Chatuchak Market', 'চাতুচাক মার্কেট', 8.2], ['Chao Phraya River', 'চাও ফ্রায়া নদী', 2.9]]],
  ['kuala-lumpur', 'Kuala Lumpur', 'কুয়ালালামপুর', 'Malaysia', 'মালয়েশিয়া', 3.139, 101.6869, 95,
    'Twin towers, rainforest parks and night markets',
    'জোড়া টাওয়ার, রেইনফরেস্ট পার্ক আর রাতের বাজার',
    'May to July and December to February', 'মে থেকে জুলাই এবং ডিসেম্বর থেকে ফেব্রুয়ারি',
    ['KLCC', 'Bukit Bintang', 'KL Sentral'],
    [['Petronas Twin Towers', 'পেট্রোনাস টুইন টাওয়ার', 1.2], ['Batu Caves', 'বাতু কেভস', 13], ['Merdeka Square', 'মের্দেকা স্কয়ার', 3.4], ['KL Tower', 'কেএল টাওয়ার', 2.0]]],
  ['singapore', 'Singapore', 'সিঙ্গাপুর', 'Singapore', 'সিঙ্গাপুর', 1.3521, 103.8198, 210,
    'Garden city of supertrees and hawker feasts',
    'সুপারট্রি আর হকার খাবারের বাগান-শহর',
    'February to April — driest months', 'ফেব্রুয়ারি থেকে এপ্রিল — সবচেয়ে শুষ্ক মাস',
    ['Marina Bay', 'Orchard Road', 'Sentosa'],
    [['Gardens by the Bay', 'গার্ডেনস বাই দ্য বে', 1.6], ['Marina Bay Sands SkyPark', 'মেরিনা বে স্যান্ডস স্কাইপার্ক', 1.4], ['Sentosa Island', 'সেন্টোসা দ্বীপ', 6.5], ['Chinatown', 'চায়নাটাউন', 2.8]]],
  ['dubai', 'Dubai', 'দুবাই', 'UAE', 'সংযুক্ত আরব আমিরাত', 25.2048, 55.2708, 190,
    'Skyline of the future rising from desert and sea',
    'মরুভূমি আর সাগর থেকে ওঠা ভবিষ্যতের স্কাইলাইন',
    'November to March — warm days, cool evenings', 'নভেম্বর থেকে মার্চ — উষ্ণ দিন, ঠান্ডা সন্ধ্যা',
    ['Downtown Dubai', 'Dubai Marina', 'Palm Jumeirah'],
    [['Burj Khalifa', 'বুর্জ খলিফা', 1.1], ['Dubai Mall', 'দুবাই মল', 1.3], ['Palm Jumeirah', 'পাম জুমেইরাহ', 18], ['Dubai Creek', 'দুবাই ক্রিক', 7.6]]],
  ['doha', 'Doha', 'দোহা', 'Qatar', 'কাতার', 25.2854, 51.531, 165,
    'Pearl-diving heritage meets a glittering corniche',
    'মুক্তা-ডুবুরির ঐতিহ্য আর ঝলমলে কর্নিশ',
    'November to March — pleasant Gulf winter', 'নভেম্বর থেকে মার্চ — মনোরম উপসাগরীয় শীত',
    ['West Bay', 'The Pearl', 'Msheireb'],
    [['Museum of Islamic Art', 'ইসলামিক আর্ট জাদুঘর', 4.8], ['Souq Waqif', 'সুক ওয়াকিফ', 5.2], ['The Pearl Island', 'দ্য পার্ল আইল্যান্ড', 9.4], ['Corniche Promenade', 'কর্নিশ প্রমেনাড', 2.2]]],
  ['istanbul', 'Istanbul', 'ইস্তাম্বুল', 'Türkiye', 'তুরস্ক', 41.0082, 28.9784, 130,
    'Where two continents share one skyline of domes',
    'যেখানে দুই মহাদেশ এক গম্বুজের স্কাইলাইন ভাগ করে',
    'April to June and September to October', 'এপ্রিল থেকে জুন এবং সেপ্টেম্বর থেকে অক্টোবর',
    ['Sultanahmet', 'Beyoğlu', 'Bosphorus Shore'],
    [['Hagia Sophia', 'হাজিয়া সোফিয়া', 1.0], ['Blue Mosque', 'নীল মসজিদ', 1.2], ['Grand Bazaar', 'গ্র্যান্ড বাজার', 1.8], ['Bosphorus Cruise Pier', 'বসফরাস ক্রুজ ঘাট', 2.6]]],
  ['london', 'London', 'লন্ডন', 'United Kingdom', 'যুক্তরাজ্য', 51.5074, -0.1278, 260,
    'Royal parks, West End lights and timeless streets',
    'রাজকীয় পার্ক, ওয়েস্ট এন্ডের আলো আর চিরন্তন রাস্তা',
    'May to September — long bright evenings', 'মে থেকে সেপ্টেম্বর — লম্বা উজ্জ্বল সন্ধ্যা',
    ['Mayfair', 'Kensington', 'South Bank'],
    [['Tower of London', 'টাওয়ার অব লন্ডন', 4.6], ['British Museum', 'ব্রিটিশ মিউজিয়াম', 2.4], ['London Eye', 'লন্ডন আই', 2.1], ['Hyde Park', 'হাইড পার্ক', 1.9]]],
  ['paris', 'Paris', 'প্যারিস', 'France', 'ফ্রান্স', 48.8566, 2.3522, 280,
    'The city of light, cafés and grand boulevards',
    'আলোর শহর, ক্যাফে আর প্রশস্ত বুলেভার্ড',
    'April to June and September to October', 'এপ্রিল থেকে জুন এবং সেপ্টেম্বর থেকে অক্টোবর',
    ['Le Marais', 'Saint-Germain', 'Eiffel Tower District'],
    [['Eiffel Tower', 'আইফেল টাওয়ার', 3.2], ['Louvre Museum', 'লুভর জাদুঘর', 1.7], ['Montmartre', 'মঁমার্ত্র', 4.4], ['Seine River Walk', 'সেইন নদীর পাড়', 0.9]]],
  ['rome', 'Rome', 'রোম', 'Italy', 'ইতালি', 41.9028, 12.4964, 220,
    'An open-air museum of empire, art and espresso',
    'সাম্রাজ্য, শিল্প আর এসপ্রেসোর খোলা জাদুঘর',
    'April to June and September to October', 'এপ্রিল থেকে জুন এবং সেপ্টেম্বর থেকে অক্টোবর',
    ['Centro Storico', 'Trastevere'],
    [['Colosseum', 'কলোসিয়াম', 2.3], ['Vatican Museums', 'ভ্যাটিকান জাদুঘর', 3.8], ['Pantheon', 'প্যানথিয়ন', 1.1], ['Trevi Fountain', 'ত্রেভি ফোয়ারা', 1.5]]],
  ['barcelona', 'Barcelona', 'বার্সেলোনা', 'Spain', 'স্পেন', 41.3874, 2.1686, 200,
    'Gaudí colours between mountains and Mediterranean',
    'পাহাড় আর ভূমধ্যসাগরের মাঝে গাউদির রঙ',
    'May to June and September — warm, fewer crowds', 'মে থেকে জুন এবং সেপ্টেম্বর — উষ্ণ, ভিড় কম',
    ['Eixample', 'Gothic Quarter'],
    [['Sagrada Família', 'সাগ্রাদা ফামিলিয়া', 2.6], ['Park Güell', 'পার্ক গুয়েল', 4.9], ['La Rambla', 'লা রামব্লা', 1.4], ['Barceloneta Beach', 'বার্সেলোনেতা বিচ', 2.8]]],
  ['amsterdam', 'Amsterdam', 'আমস্টারডাম', 'Netherlands', 'নেদারল্যান্ডস', 52.3676, 4.9041, 230,
    'Canals, bicycles and golden-age gables',
    'খাল, সাইকেল আর স্বর্ণযুগের বাড়ি',
    'April to May — tulip season', 'এপ্রিল থেকে মে — টিউলিপের মৌসুম',
    ['Canal Ring', 'Museum Quarter'],
    [['Rijksmuseum', 'রাইক্সমিউজিয়াম', 1.6], ['Anne Frank House', 'অ্যান ফ্রাঙ্ক হাউস', 1.3], ['Vondelpark', 'ভনডেলপার্ক', 2.0], ['Canal Cruise Pier', 'খাল ক্রুজ ঘাট', 0.7]]],
  ['new-york', 'New York', 'নিউইয়র্ক', 'United States', 'যুক্তরাষ্ট্র', 40.7128, -74.006, 320,
    'The city that never sleeps, lit in gold',
    'যে শহর কখনো ঘুমায় না, সোনালি আলোয় ঝলমলে',
    'April to June and September to November', 'এপ্রিল থেকে জুন এবং সেপ্টেম্বর থেকে নভেম্বর',
    ['Midtown Manhattan', 'Upper West Side'],
    [['Central Park', 'সেন্ট্রাল পার্ক', 1.8], ['Times Square', 'টাইমস স্কয়ার', 0.9], ['Statue of Liberty Ferry', 'স্ট্যাচু অব লিবার্টি ফেরি', 5.6], ['Metropolitan Museum', 'মেট্রোপলিটান জাদুঘর', 3.4]]],
  ['los-angeles', 'Los Angeles', 'লস অ্যাঞ্জেলেস', 'United States', 'যুক্তরাষ্ট্র', 34.0522, -118.2437, 270,
    'Palm shadows, studio lots and Pacific sunsets',
    'তালগাছের ছায়া, স্টুডিও আর প্রশান্ত মহাসাগরের সূর্যাস্ত',
    'March to May and September to November', 'মার্চ থেকে মে এবং সেপ্টেম্বর থেকে নভেম্বর',
    ['Beverly Hills', 'Santa Monica'],
    [['Santa Monica Pier', 'সান্তা মনিকা পিয়ার', 1.2], ['Griffith Observatory', 'গ্রিফিথ মানমন্দির', 14], ['Hollywood Walk of Fame', 'হলিউড ওয়াক অব ফেম', 11], ['Getty Center', 'গেটি সেন্টার', 9.8]]],
  ['toronto', 'Toronto', 'টরন্টো', 'Canada', 'কানাডা', 43.6532, -79.3832, 210,
    'Lakefront skyline under the CN Tower',
    'সিএন টাওয়ারের নিচে হ্রদ-পাড়ের স্কাইলাইন',
    'May to October — warm lakefront days', 'মে থেকে অক্টোবর — উষ্ণ হ্রদ-পাড়ের দিন',
    ['Downtown', 'Yorkville'],
    [['CN Tower', 'সিএন টাওয়ার', 1.5], ['Toronto Islands Ferry', 'টরন্টো দ্বীপ ফেরি', 2.2], ['Royal Ontario Museum', 'রয়্যাল অন্টারিও জাদুঘর', 2.9], ['Distillery District', 'ডিস্টিলারি ডিস্ট্রিক্ট', 3.1]]],
  ['sydney', 'Sydney', 'সিডনি', 'Australia', 'অস্ট্রেলিয়া', -33.8688, 151.2093, 240,
    'Harbour sails, surf beaches and endless blue',
    'বন্দরের পাল, সার্ফ বিচ আর অফুরন্ত নীল',
    'September to November and March to May', 'সেপ্টেম্বর থেকে নভেম্বর এবং মার্চ থেকে মে',
    ['Circular Quay', 'Darling Harbour'],
    [['Sydney Opera House', 'সিডনি অপেরা হাউস', 1.0], ['Harbour Bridge', 'হারবার ব্রিজ', 1.4], ['Bondi Beach', 'বন্ডাই বিচ', 7.8], ['Royal Botanic Garden', 'রয়্যাল বোটানিক গার্ডেন', 1.6]]],
  ['tokyo', 'Tokyo', 'টোকিও', 'Japan', 'জাপান', 35.6762, 139.6503, 250,
    'Neon nights, quiet shrines, perfect trains',
    'নিয়ন রাত, শান্ত মন্দির, নিখুঁত ট্রেন',
    'March to May — cherry blossom; October to November — autumn colour',
    'মার্চ থেকে মে — চেরি ফুল; অক্টোবর থেকে নভেম্বর — শরতের রঙ',
    ['Shinjuku', 'Ginza'],
    [['Senso-ji Temple', 'সেনসো-জি মন্দির', 7.4], ['Shibuya Crossing', 'শিবুয়া ক্রসিং', 4.2], ['Tokyo Skytree', 'টোকিও স্কাইট্রি', 9.1], ['Meiji Shrine', 'মেইজি মন্দির', 3.6]]],
  ['seoul', 'Seoul', 'সিউল', 'South Korea', 'দক্ষিণ কোরিয়া', 37.5665, 126.978, 180,
    'Palaces and K-culture between mountain ridges',
    'পাহাড়ের মাঝে প্রাসাদ আর কে-সংস্কৃতি',
    'April to June and September to November', 'এপ্রিল থেকে জুন এবং সেপ্টেম্বর থেকে নভেম্বর',
    ['Myeongdong', 'Gangnam'],
    [['Gyeongbokgung Palace', 'গিয়ংবোকগুং প্রাসাদ', 3.3], ['N Seoul Tower', 'এন সিউল টাওয়ার', 2.7], ['Bukchon Hanok Village', 'বুকচোন হানোক গ্রাম', 3.9], ['Han River Park', 'হান নদীর পার্ক', 5.1]]],
  ['bali', 'Bali (Denpasar)', 'বালি (দেনপাসার)', 'Indonesia', 'ইন্দোনেশিয়া', -8.6705, 115.2126, 120,
    'Island of temples, rice terraces and surf',
    'মন্দির, ধানক্ষেতের সিঁড়ি আর সার্ফের দ্বীপ',
    'April to October — dry season', 'এপ্রিল থেকে অক্টোবর — শুষ্ক মৌসুম',
    ['Seminyak', 'Nusa Dua'],
    [['Tanah Lot Temple', 'তানাহ লট মন্দির', 21], ['Uluwatu Temple', 'উলুওয়াতু মন্দির', 24], ['Tegalalang Rice Terrace', 'তেগালালাং ধান সিঁড়ি', 38], ['Seminyak Beach', 'সেমিনিয়াক বিচ', 1.1]]],
  ['maldives', 'Maldives (Malé)', 'মালদ্বীপ (মালে)', 'Maldives', 'মালদ্বীপ', 4.1755, 73.5093, 340,
    'Turquoise lagoons and overwater villas',
    'ফিরোজা লেগুন আর পানির ওপর ভিলা',
    'November to April — dry, calm seas', 'নভেম্বর থেকে এপ্রিল — শুষ্ক, শান্ত সাগর',
    ['North Malé Atoll', 'Hulhumalé'],
    [['Hulhumalé Beach', 'হুলহুমালে বিচ', 2.4], ['Malé Fish Market', 'মালে মাছের বাজার', 6.8], ['Sandbank Picnic Point', 'স্যান্ডব্যাংক পিকনিক পয়েন্ট', 9.5], ['Coral Garden Dive Site', 'কোরাল গার্ডেন ডাইভ সাইট', 7.2]]],
  ['kathmandu', 'Kathmandu', 'কাঠমান্ডু', 'Nepal', 'নেপাল', 27.7172, 85.324, 80,
    'Himalayan gateway of stupas and old squares',
    'স্তূপ আর পুরনো চত্বরের হিমালয়-দ্বার',
    'October to December — clear mountain views', 'অক্টোবর থেকে ডিসেম্বর — পরিষ্কার পাহাড়ের দৃশ্য',
    ['Thamel', 'Durbar Marg'],
    [['Swayambhunath Stupa', 'স্বয়ম্ভূনাথ স্তূপ', 3.6], ['Kathmandu Durbar Square', 'কাঠমান্ডু দরবার স্কয়ার', 2.2], ['Pashupatinath Temple', 'পশুপতিনাথ মন্দির', 5.4], ['Garden of Dreams', 'গার্ডেন অব ড্রিমস', 0.8]]],
  ['colombo', 'Colombo', 'কলম্বো', 'Sri Lanka', 'শ্রীলঙ্কা', 6.9271, 79.8612, 105,
    'Indian Ocean capital of colonial arcades and spice',
    'ঔপনিবেশিক আর্কেড আর মসলার ভারত মহাসাগরীয় রাজধানী',
    'December to March — dry west coast', 'ডিসেম্বর থেকে মার্চ — শুষ্ক পশ্চিম উপকূল',
    ['Galle Face', 'Colpetty'],
    [['Galle Face Green', 'গল ফেস গ্রিন', 0.9], ['Gangaramaya Temple', 'গঙ্গারামায়া মন্দির', 2.6], ['Pettah Market', 'পেত্তাহ বাজার', 3.4], ['National Museum', 'জাতীয় জাদুঘর', 2.1]]],
];

export const cities = CITY_ROWS.map((r, i) => ({
  id: `city-${r[0]}`,
  slug: r[0], name: r[1], nameBn: r[2], country: r[3], countryBn: r[4],
  lat: r[5], lng: r[6], baseUsd: r[7],
  taglineEn: r[8], taglineBn: r[9], bestTimeEn: r[10], bestTimeBn: r[11],
  areas: r[12],
  attractions: r[13].map((a) => ({ nameEn: a[0], nameBn: a[1], distanceKm: a[2] })),
  image: `images/cities/${r[0]}.webp`,
  hotelCount: i < 12 ? 3 : 2,
  popular: i < 8,
}));

// Deterministic pseudo-random so web, server and tests always agree.
function rng(seed) {
  let s = (seed * 2654435761) % 2147483647;
  if (s <= 0) s += 2147483646;
  const next = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 6; i += 1) next(); // warm up so nearby seeds diverge
  return next;
}
const slugify = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const NAME_A = ['Azure Lantern', 'Golden Palm', 'The Velvet Crown', 'Harbour Light', 'Crystal Bay',
  'Royal Orchid', 'The Opal', 'Serene Sky', 'Imperial Garden', 'Marina Pearl',
  'The Gilded Palm', 'Moonlit Bay', 'The Sapphire', 'Emerald Court', 'The Ivory Lantern'];
const NAME_B = ['Grand Hotel', 'Resort & Spa', 'Luxury Hotel', 'Palace Hotel', 'Hotel & Residences'];
const DESC_EN = [
  'A calm, light-filled luxury stay with generous rooms, a serious breakfast spread and staff who remember your name by the second morning.',
  'Polished marble, warm gold details and quiet corridors — built for travellers who want the city outside and serenity inside.',
  'From the rooftop at golden hour to the spa below, every corner is designed for slow, comfortable luxury.',
];
const DESC_BN = [
  'প্রশস্ত রুম, সমৃদ্ধ সকালের নাস্তা আর দ্বিতীয় সকালেই আপনার নাম মনে রাখা কর্মীদের নিয়ে শান্ত, আলো-ভরা বিলাসবহুল থাকা।',
  'পালিশ করা মার্বেল, উষ্ণ সোনালি ছোঁয়া আর নীরব করিডোর — বাইরে শহর, ভেতরে প্রশান্তি চাওয়া ভ্রমণকারীদের জন্য।',
  'সোনালি বিকেলের রুফটপ থেকে নিচের স্পা পর্যন্ত, প্রতিটি কোণ ধীর, আরামদায়ক বিলাসের জন্য সাজানো।',
];

export const hotels = [];
export const rooms = [];
export const reviews = [];

const ROOM_TYPES = [
  { type: 'deluxe', en: 'Deluxe Room', bn: 'ডিলাক্স রুম', mult: 1, size: 38, guests: 2, bedEn: 'King bed', bedBn: 'কিং বিছানা' },
  { type: 'premium', en: 'Premium Room', bn: 'প্রিমিয়াম রুম', mult: 1.45, size: 52, guests: 3, bedEn: 'King bed + day bed', bedBn: 'কিং বিছানা + ডে বেড' },
  { type: 'suite', en: 'Suite', bn: 'সুইট', mult: 2.3, size: 84, guests: 4, bedEn: 'King bed + living room', bedBn: 'কিং বিছানা + লিভিং রুম' },
  { type: 'presidential', en: 'Presidential Suite', bn: 'প্রেসিডেনশিয়াল সুইট', mult: 4.2, size: 160, guests: 6, bedEn: 'Two bedrooms + private lounge', bedBn: 'দুটি বেডরুম + ব্যক্তিগত লাউঞ্জ' },
];

const REVIEW_POOL = [
  ['Arif Rahman', 'Bangladesh', 9.6, 'Breakfast alone is worth it — fresh, generous and served with a smile. Room was spotless and quiet.'],
  ['Sarah Mitchell', 'United Kingdom', 9.2, 'Booked with 20% advance and paid the rest at check-in, exactly as promised. No hidden charges at all.'],
  ['Tanvir Hasan', 'Bangladesh', 9.8, 'Staff arranged our airport pickup and a late checkout without any fuss. Truly five-star care.'],
  ['Emily Chen', 'Singapore', 9.0, 'Beautiful pool, fast Wi-Fi for work calls, and the bed was the best I have slept in this year.'],
  ['Nusrat Jahan', 'Bangladesh', 9.4, 'We celebrated our anniversary here. They decorated the room and the view at sunset was unforgettable.'],
  ['David Okafor', 'Nigeria', 8.8, 'Honest price, honest service. The advance-and-rest payment split made budgeting easy.'],
  ['Priya Nair', 'India', 9.5, 'Spa and gym are excellent, and housekeeping kept everything immaculate for our four nights.'],
  ['Mehedi Islam', 'Bangladesh', 9.1, 'Location is perfect — everything we wanted to see was a short ride away. Will book again.'],
];

cities.forEach((city, ci) => {
  for (let h = 0; h < city.hotelCount; h += 1) {
    const rand = rng(1000 + ci * 97 + h * 13);
    const name = `${NAME_A[(ci * 3 + h * 5) % NAME_A.length]} ${city.name.replace(/ \(.*\)/, '')} ${NAME_B[(ci + h * 2) % NAME_B.length]}`;
    const slug = slugify(name);
    const star = rand() > 0.42 ? 5 : 4;
    const base = Math.round((city.baseUsd * (0.9 + rand() * 0.55) * (star === 5 ? 1.18 : 0.92)) / 5) * 5;
    const discountPct = rand() > 0.55 ? [10, 15, 20, 25][Math.floor(rand() * 4)] : 0;
    const priceFrom = Math.round(base * (1 - discountPct / 100));
    const amenityIds = AMENITIES.filter((a, ai) => a.id === 'wifi' || a.id === 'restaurant' || rand() > 0.38 + (ai % 3) * 0.08).map((a) => a.id);
    const hotel = {
      id: `hotel-${slug}`,
      slug,
      name,
      citySlug: city.slug,
      area: city.areas[h % city.areas.length],
      star,
      rating: Math.round((8.4 + rand() * 1.4) * 10) / 10,
      reviewCount: 120 + Math.floor(rand() * 1400),
      priceFrom,
      listPriceFrom: base,
      discountPct,
      amenities: [...new Set(amenityIds)],
      breakfastIncluded: true,
      freeCancellation: true,
      image: `images/hotels/hotel-${city.slug}-${h + 1}.webp`,
      gallery: [
        `images/hotels/hotel-${city.slug}-${h + 1}.webp`,
        city.image,
        `images/hotels/hotel-${city.slug}-${(h % city.hotelCount) + 1}.webp`,
        `images/hotels/hotel-${city.slug}-${((h + 1) % city.hotelCount) + 1}.webp`,
      ],
      lat: Math.round((city.lat + (rand() - 0.5) * 0.04) * 10000) / 10000,
      lng: Math.round((city.lng + (rand() - 0.5) * 0.04) * 10000) / 10000,
      descriptionEn: `${name} sits in ${city.areas[h % city.areas.length]}, ${city.name}. ${DESC_EN[(ci + h) % DESC_EN.length]} Breakfast is included in every rate, and you pay only 20% advance to confirm.`,
      descriptionBn: `${name} অবস্থিত ${city.nameBn}-এর ${city.areas[h % city.areas.length]} এলাকায়। ${DESC_BN[(ci + h) % DESC_BN.length]} প্রতিটি রেটে সকালের নাস্তা অন্তর্ভুক্ত, নিশ্চিত করতে মাত্র ২০% অগ্রিম।`,
      popularity: Math.round(rand() * 100),
      checkin: POLICY.checkin,
      checkout: POLICY.checkout,
    };
    hotels.push(hotel);

    ROOM_TYPES.forEach((rt, ri) => {
      const price = Math.round((base * rt.mult * (1 - discountPct / 100)) / 5) * 5;
      rooms.push({
        id: `${slug}-${rt.type}`,
        hotelSlug: slug,
        type: rt.type,
        nameEn: rt.en,
        nameBn: rt.bn,
        priceUsd: price,
        listPriceUsd: Math.round((base * rt.mult) / 5) * 5,
        sizeSqm: rt.size + Math.floor(rand() * 8),
        maxGuests: rt.guests,
        bedEn: rt.bedEn,
        bedBn: rt.bedBn,
        breakfastIncluded: true,
        availableRooms: ri === 3 ? 1 + Math.floor(rand() * 2) : 2 + Math.floor(rand() * 7),
        perksEn: ['Breakfast included', 'Free Wi-Fi', ri >= 2 ? 'Lounge access' : 'Daily housekeeping', ri === 3 ? 'Private butler service' : 'Rain shower'],
        perksBn: ['নাস্তা অন্তর্ভুক্ত', 'ফ্রি ওয়াই-ফাই', ri >= 2 ? 'লাউঞ্জ সুবিধা' : 'প্রতিদিন হাউসকিপিং', ri === 3 ? 'ব্যক্তিগত বাটলার সেবা' : 'রেইন শাওয়ার'],
      });
    });

    for (let r = 0; r < 3; r += 1) {
      const pool = REVIEW_POOL[(ci * 3 + h * 2 + r * 3) % REVIEW_POOL.length];
      reviews.push({
        id: `${slug}-review-${r + 1}`,
        hotelSlug: slug,
        guestName: pool[0],
        guestCountry: pool[1],
        rating: pool[2],
        text: pool[3],
        verified: true,
        date: `2026-${String(1 + ((ci + r) % 11)).padStart(2, '0')}-${String(3 + ((h * 7 + r * 5) % 24)).padStart(2, '0')}`,
      });
    }
  }
});

export const offers = [
  { id: 'offer-early', type: 'early-bird', earlyBirdDays: 30, code: 'EARLY20', pct: 20, titleEn: 'Early bird — book 30+ days ahead', titleBn: 'আর্লি বার্ড — ৩০+ দিন আগে বুক করুন', descEn: 'Save 20% when you confirm a month or more before check-in. Advance is still only 20% of the discounted total.', descBn: 'চেক-ইনের এক মাস বা তার আগে নিশ্চিত করলে ২০% সাশ্রয়। অগ্রিম তখনও ছাড়-পরবর্তী মোটের মাত্র ২০%।', minNights: 1, validTill: '2027-06-30', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
  { id: 'offer-stay3', type: 'coupon', code: 'STAY3PAY2', pct: 33, titleEn: 'Stay 3 nights, pay for 2', titleBn: '৩ রাত থাকুন, ২ রাতের দাম দিন', descEn: 'Every third night is on us at participating hotels. Breakfast included on all three mornings.', descBn: 'অংশগ্রহণকারী হোটেলে প্রতি তৃতীয় রাত আমাদের পক্ষ থেকে। তিন সকালেই নাস্তা অন্তর্ভুক্ত।', minNights: 3, validTill: '2027-03-31', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
  { id: 'offer-honeymoon', type: 'coupon', roomTypes: ['suite', 'presidential'], code: 'HONEYMOON15', pct: 15, titleEn: 'Honeymoon escape', titleBn: 'হানিমুন ছুটি', descEn: '15% off suites plus a welcome fruit platter and late checkout for newlyweds.', descBn: 'নবদম্পতির জন্য সুইটে ১৫% ছাড়, স্বাগত ফলের প্ল্যাটার ও লেট চেকআউট।', minNights: 2, validTill: '2027-12-31', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
  { id: 'offer-family', type: 'coupon', code: 'FAMILY10', pct: 10, titleEn: 'Family getaway', titleBn: 'পারিবারিক ছুটি', descEn: 'Kids under 12 stay and eat breakfast free, plus 10% off family rooms.', descBn: '১২ বছরের কম বয়সী শিশুদের থাকা ও নাস্তা ফ্রি, ফ্যামিলি রুমে আরও ১০% ছাড়।', minNights: 2, validTill: '2027-08-31', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
  { id: 'offer-business', type: 'seasonal', code: 'BIZSTAY12', pct: 12, titleEn: 'Business traveller rate', titleBn: 'ব্যবসায়িক ভ্রমণকারীর রেট', descEn: '12% off weekday stays with fast Wi-Fi, workspace and express laundry.', descBn: 'সপ্তাহের দিনে ১২% ছাড়, দ্রুত ওয়াই-ফাই, ওয়ার্কস্পেস ও এক্সপ্রেস লন্ড্রিসহ।', minNights: 1, validTill: '2027-12-31', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
  { id: 'offer-bd', type: 'seasonal', country: 'Bangladesh', code: 'BANGLA25', pct: 25, titleEn: 'Bangladesh residents — 25% off', titleBn: 'বাংলাদেশের বাসিন্দাদের জন্য ২৫% ছাড়', descEn: 'Our home-country thank-you: 25% off Dhaka, Cox\u2019s Bazar, Chattogram and Sylhet hotels with bKash advance.', descBn: 'নিজের দেশের জন্য ধন্যবাদ: বিকাশ অগ্রিমে ঢাকা, কক্সবাজার, চট্টগ্রাম ও সিলেটের হোটেলে ২৫% ছাড়।', minNights: 1, validTill: '2027-04-30', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
  { id: 'offer-long', type: 'coupon', code: 'LONGSTAY18', pct: 18, titleEn: 'Long stay — 7+ nights', titleBn: 'লম্বা থাকা — ৭+ রাত', descEn: 'Stay a week or more and save 18%, with weekly laundry included.', descBn: 'এক সপ্তাহ বা বেশি থাকলে ১৮% সাশ্রয়, সাপ্তাহিক লন্ড্রিসহ।', minNights: 7, validTill: '2027-10-31', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
  { id: 'offer-weekend', type: 'seasonal', weekendOnly: true, code: 'WEEKEND15', pct: 15, titleEn: 'Weekend lantern nights', titleBn: 'সাপ্তাহিক ছুটির লণ্ঠন রাত', descEn: '15% off Friday–Sunday stays. Wake up slow, breakfast is on us as always.', descBn: 'শুক্র–রবিবারের থাকায় ১৫% ছাড়। ধীরে ঘুম ভাঙুক, নাস্তা বরাবরের মতো আমাদের পক্ষ থেকে।', minNights: 2, validTill: '2027-05-31', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
  { id: 'offer-loyal', type: 'loyalty', loyaltyMinBookings: 1, code: 'LOYAL10', pct: 10, titleEn: 'Loyalty thank-you — 10% off', titleBn: 'লয়ালটি ধন্যবাদ — ১০% ছাড়', descEn: 'For guests who have stayed with us before: log in and save 10% on your next booking.', descBn: 'আগে আমাদের সঙ্গে থাকা অতিথিদের জন্য: লগ ইন করে পরের বুকিংয়ে ১০% সাশ্রয় করুন।', minNights: 1, validTill: '2027-12-31', validFrom: '2026-01-01', maxDiscountUsd: 0, usageLimit: 0, active: true },
];

export const guides = cities.map((c) => ({
  slug: c.slug,
  citySlug: c.slug,
  titleEn: `${c.name} city guide`,
  titleBn: `${c.nameBn} শহর গাইড`,
  taglineEn: c.taglineEn,
  taglineBn: c.taglineBn,
  bestTimeEn: c.bestTimeEn,
  bestTimeBn: c.bestTimeBn,
  attractions: c.attractions,
  image: c.image,
  bodyEn: [
    `${c.name}, ${c.country} — ${c.taglineEn.charAt(0).toLowerCase()}${c.taglineEn.slice(1)}. StayLantern lists ${c.hotelCount} luxury 4–5 star hotels here, every rate with breakfast included and only 20% advance to confirm.`,
    `Plan your days around ${c.attractions.slice(0, 3).map((a) => a.nameEn).join(', ')}. The best time to visit: ${c.bestTimeEn}. Book early for festival weeks — the best rooms in ${c.areas.join(' and ')} go first.`,
  ],
  bodyBn: [
    `${c.nameBn}, ${c.countryBn} — ${c.taglineBn}। StayLantern এখানে ${c.hotelCount}টি বিলাসবহুল ৪–৫ স্টার হোটেল তালিকাভুক্ত করেছে, প্রতিটি রেটে নাস্তা অন্তর্ভুক্ত এবং নিশ্চিত করতে মাত্র ২০% অগ্রিম।`,
    `আপনার দিনগুলো সাজান ${c.attractions.slice(0, 3).map((a) => a.nameBn).join(', ')} ঘিরে। যাওয়ার সেরা সময় ${c.bestTimeBn}। উৎসবের সপ্তাহে আগে বুক করুন — ${c.areas.join(' ও ')} এলাকার সেরা রুমগুলো আগেই শেষ হয়।`,
  ],
}));

// ---- Shared lookup + search logic (web filters and API stay identical) ----
export const cityBySlug = (slug) => cities.find((c) => c.slug === slug);
export const hotelBySlug = (slug) => hotels.find((h) => h.slug === slug);
export const hotelsInCity = (slug) => hotels.filter((h) => h.citySlug === slug);
export const roomsForHotel = (slug) => rooms.filter((r) => r.hotelSlug === slug);
export const reviewsForHotel = (slug) => reviews.filter((r) => r.hotelSlug === slug);
export const amenityById = (id) => AMENITIES.find((a) => a.id === id);

export function searchHotels(f = {}) {
  let list = hotels.slice();
  if (f.city) list = list.filter((h) => h.citySlug === f.city);
  if (f.country) list = list.filter((h) => cityBySlug(h.citySlug)?.country === f.country);
  if (f.minPrice != null) list = list.filter((h) => h.priceFrom >= f.minPrice);
  if (f.maxPrice != null) list = list.filter((h) => h.priceFrom <= f.maxPrice);
  if (f.stars?.length) list = list.filter((h) => f.stars.includes(h.star));
  if (f.minRating) list = list.filter((h) => h.rating >= f.minRating);
  if (f.amenities?.length) list = list.filter((h) => f.amenities.every((a) => h.amenities.includes(a)));
  if (f.breakfast) list = list.filter((h) => h.breakfastIncluded);
  if (f.guests) {
    list = list.filter((h) => roomsForHotel(h.slug).some((r) => r.maxGuests >= f.guests && r.availableRooms >= (f.rooms || 1)));
  } else if (f.rooms) {
    list = list.filter((h) => roomsForHotel(h.slug).some((r) => r.availableRooms >= f.rooms));
  }
  if (f.query) {
    const q = String(f.query).toLowerCase();
    list = list.filter((h) => h.name.toLowerCase().includes(q)
      || cityBySlug(h.citySlug)?.name.toLowerCase().includes(q)
      || cityBySlug(h.citySlug)?.country.toLowerCase().includes(q));
  }
  const sort = f.sort || 'popular';
  if (sort === 'price-low') list.sort((a, b) => a.priceFrom - b.priceFrom);
  else if (sort === 'price-high') list.sort((a, b) => b.priceFrom - a.priceFrom);
  else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  else list.sort((a, b) => b.popularity - a.popularity);
  return list;
}

export const COUNTS = { cities: cities.length, hotels: hotels.length, rooms: rooms.length, reviews: reviews.length, offers: offers.length, guides: guides.length };
