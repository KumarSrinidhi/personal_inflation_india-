import { useState, useEffect, useRef, useCallback } from "react";
import Chart from "chart.js/auto";

// ─── DATA ────────────────────────────────────────────────────────────────────
const OFFICIAL_CPI = 3.48; // India CPI Apr 2026

const CPI_STATUS = {
  ok:      { label: "In CPI",     color: "#639922", bg: "#EAF3DE", text: "#27500A" },
  partial: { label: "Partial",    color: "#BA7517", bg: "#FAEEDA", text: "#633806" },
  miss:    { label: "Not in CPI", color: "#A32D2D", bg: "#FCEBEB", text: "#791F1F" },
  new:     { label: "New 2024",   color: "#185FA5", bg: "#E6F1FB", text: "#0C447C" },
};

const CATS = [
  {
    id: "food", label: "Food & groceries", icon: "🛒", color: "#1D9E75", bg: "#E1F5EE",
    note: "CPI tracks food but uses national avg — misses delivery surcharges & premium brands",
    subs: [
      { id: "rice_wheat",   label: "Rice, wheat & atta",          cpi: "ok",      defSpend: 1500, defP: 4.5,  note: "Core staple — well tracked in CPI" },
      { id: "vegetables",   label: "Vegetables & fruits",          cpi: "ok",      defSpend: 2000, defP: 8.0,  note: "Highly volatile, seasonal spikes" },
      { id: "pulses",       label: "Dal & pulses",                 cpi: "ok",      defSpend: 800,  defP: 6.5,  note: "Tracked; affected by monsoon & MSP" },
      { id: "milk_dairy",   label: "Milk, curd & dairy",           cpi: "ok",      defSpend: 1500, defP: 7.0,  note: "Amul etc. price hikes tracked" },
      { id: "eggs_meat",    label: "Eggs, meat & fish",            cpi: "ok",      defSpend: 1000, defP: 6.0,  note: "Well tracked but volatile" },
      { id: "edible_oil",   label: "Edible oil & ghee",            cpi: "ok",      defSpend: 700,  defP: 5.5,  note: "India imports 60%+ — global price linked" },
      { id: "spices",       label: "Spices, salt & condiments",    cpi: "ok",      defSpend: 500,  defP: 5.0,  note: "Tracked in CPI" },
      { id: "packaged",     label: "Packaged & branded snacks",    cpi: "partial", defSpend: 1000, defP: 8.0,  note: "Brand premium & shrinkflation missed" },
      { id: "beverages",    label: "Tea, coffee & soft drinks",    cpi: "partial", defSpend: 500,  defP: 7.0,  note: "Tea tracked; premium coffee brands missed" },
      { id: "delivery",     label: "Food delivery (Zomato/Swiggy)",cpi: "new",     defSpend: 2000, defP: 12.0, note: "Added CPI 2024; delivery fee hikes significant" },
      { id: "restaurant",   label: "Restaurant & café meals",      cpi: "new",     defSpend: 2000, defP: 9.0,  note: "Now in CPI 2024 under Restaurants category" },
      { id: "tiffin",       label: "Dabba / tiffin service",       cpi: "partial", defSpend: 1000, defP: 10.0, note: "Informal sector — price hikes rarely captured" },
      { id: "alcohol",      label: "Alcohol & liquor",             cpi: "partial", defSpend: 500,  defP: 6.0,  note: "State excise changes distort CPI tracking" },
      { id: "health_food",  label: "Health foods & superfoods",    cpi: "miss",    defSpend: 500,  defP: 12.0, note: "Whey protein, oats, quinoa — not in CPI" },
    ]
  },
  {
    id: "housing", label: "Housing & utilities", icon: "🏠", color: "#185FA5", bg: "#E6F1FB",
    note: "CPI now includes rent but uses surveyed rent — actual market rent in metros rises faster",
    subs: [
      { id: "rent",         label: "Rent (monthly)",               cpi: "partial", defSpend: 15000,defP: 8.0,  note: "CPI tracks rent but lags market; metros see 15-20% hikes" },
      { id: "emi_interest", label: "Home loan EMI (interest part)",cpi: "miss",    defSpend: 0,    defP: 9.5,  note: "CPI excludes EMI cost entirely — only rent counted" },
      { id: "electricity",  label: "Electricity bill",             cpi: "partial", defSpend: 1500, defP: 7.0,  note: "Govt subsidies distort; real tariff hikes missed" },
      { id: "piped_gas",    label: "Piped gas / LPG cylinder",     cpi: "ok",      defSpend: 800,  defP: 5.0,  note: "LPG price well tracked; volatile with global crude" },
      { id: "water",        label: "Water & sewage charges",       cpi: "ok",      defSpend: 200,  defP: 4.0,  note: "Tracked in CPI 2024 under utilities" },
      { id: "maintenance",  label: "Society maintenance & repairs",cpi: "partial", defSpend: 2000, defP: 9.0,  note: "RWA charges rising fast — not well captured" },
      { id: "domestic",     label: "Domestic help / maids",        cpi: "miss",    defSpend: 3000, defP: 13.0, note: "Informal sector wage inflation — completely absent from CPI" },
      { id: "cook",         label: "Cook / part-time cook",        cpi: "miss",    defSpend: 2000, defP: 12.0, note: "Informal — not measured in CPI" },
      { id: "driver",       label: "Personal driver salary",       cpi: "miss",    defSpend: 0,    defP: 11.0, note: "Informal — not measured" },
      { id: "security",     label: "Security / watchman charges",  cpi: "miss",    defSpend: 500,  defP: 8.0,  note: "Society security cost — not in CPI" },
      { id: "internet_home",label: "Broadband / fiber internet",   cpi: "new",     defSpend: 700,  defP: 5.0,  note: "Separately tracked in CPI 2024" },
      { id: "cable_tv",     label: "Cable TV / DTH subscription",  cpi: "partial", defSpend: 400,  defP: 6.0,  note: "Partially tracked; OTT shift complicates measurement" },
      { id: "home_furnish", label: "Furniture & home furnishing",  cpi: "partial", defSpend: 500,  defP: 6.0,  note: "Durable goods tracked but infrequent purchase" },
      { id: "appliance",    label: "Home appliances & repairs",    cpi: "partial", defSpend: 400,  defP: 5.0,  note: "Tracked; service/repair cost inflation missed" },
      { id: "pest_control", label: "Pest control & cleaning",      cpi: "miss",    defSpend: 200,  defP: 8.0,  note: "Service inflation not in CPI basket" },
    ]
  },
  {
    id: "health", label: "Healthcare", icon: "🏥", color: "#D85A30", bg: "#FAECE7",
    note: "CPI severely underweights healthcare — diagnostic labs, specialist fees, insurance premiums largely absent",
    subs: [
      { id: "medicine",     label: "Prescription medicines",       cpi: "partial", defSpend: 800,  defP: 8.5,  note: "Generic tracked; branded drug hikes missed; NPPA controls only some" },
      { id: "otc_drugs",    label: "OTC drugs & supplements",      cpi: "partial", defSpend: 500,  defP: 9.0,  note: "Vitamin D, multivitamin — partially tracked" },
      { id: "diagnostics",  label: "Lab tests & diagnostics",      cpi: "partial", defSpend: 500,  defP: 11.0, note: "Blood tests, MRI, CT — barely in old CPI; added 2024 but underweighted" },
      { id: "doctor_fee",   label: "Doctor / specialist fees",     cpi: "partial", defSpend: 1000, defP: 12.0, note: "Specialist consultation — partial coverage only" },
      { id: "hospital",     label: "Hospital / surgery costs",     cpi: "partial", defSpend: 300,  defP: 10.0, note: "Private hospital charges rising 12-15%/yr — CPI underestimates" },
      { id: "health_ins",   label: "Health insurance premium",     cpi: "miss",    defSpend: 2500, defP: 22.0, note: "Rising 15-25% annually — NOT in CPI basket at all" },
      { id: "dental",       label: "Dental treatment",             cpi: "miss",    defSpend: 300,  defP: 9.0,  note: "Implants, root canal, orthodontics — not in CPI" },
      { id: "eye_care",     label: "Eye care & spectacles",        cpi: "partial", defSpend: 200,  defP: 7.0,  note: "Spectacles tracked; LASIK, contacts missed" },
      { id: "physio",       label: "Physiotherapy & alternative",  cpi: "miss",    defSpend: 300,  defP: 10.0, note: "Ayurveda, physio, yoga therapy — not in CPI" },
      { id: "mental_health",label: "Mental health / therapy",      cpi: "miss",    defSpend: 0,    defP: 10.0, note: "Psychiatrist / psychologist fees — completely absent" },
      { id: "ambulance",    label: "Ambulance & emergency",        cpi: "miss",    defSpend: 0,    defP: 8.0,  note: "Emergency services — not tracked" },
    ]
  },
  {
    id: "digital", label: "Digital & connectivity", icon: "📱", color: "#534AB7", bg: "#EEEDFE",
    note: "Entire category was missing from CPI 2012 — added only in 2024 revision",
    subs: [
      { id: "mobile_plan",  label: "Mobile recharge / data plan",  cpi: "new",     defSpend: 500,  defP: 25.0, note: "Jio/Airtel 25% tariff hike 2024 — now in CPI 2024" },
      { id: "broadband",    label: "Home broadband / WiFi",        cpi: "new",     defSpend: 700,  defP: 5.0,  note: "Separately tracked in CPI 2024" },
      { id: "ott_video",    label: "Netflix / Prime / Hotstar",    cpi: "new",     defSpend: 500,  defP: 18.0, note: "Added CPI 2024; price hikes frequent" },
      { id: "ott_music",    label: "Spotify / music streaming",    cpi: "miss",    defSpend: 200,  defP: 12.0, note: "Not separately tracked" },
      { id: "cloud_storage",label: "Cloud storage (iCloud/Drive)", cpi: "miss",    defSpend: 150,  defP: 10.0, note: "Not in CPI at all" },
      { id: "productivity", label: "Productivity apps (MS Office)",cpi: "miss",    defSpend: 200,  defP: 12.0, note: "Software subscriptions — not in CPI" },
      { id: "gaming",       label: "Gaming subscriptions & in-app",cpi: "miss",    defSpend: 0,    defP: 8.0,  note: "Not tracked in any CPI basket" },
      { id: "devices",      label: "Phones, laptops & gadgets",    cpi: "partial", defSpend: 1000, defP: 5.0,  note: "Tracked but hedonic adjustments understate real cost" },
      { id: "accessories",  label: "Chargers, cases, peripherals", cpi: "miss",    defSpend: 200,  defP: 6.0,  note: "Not separately tracked" },
      { id: "cybersec",     label: "Antivirus / VPN subscription", cpi: "miss",    defSpend: 0,    defP: 10.0, note: "Not in CPI" },
    ]
  },
  {
    id: "education", label: "Education", icon: "📚", color: "#854F0B", bg: "#FAEEDA",
    note: "School fees tracked but private coaching, entrance prep & international education costs are missed",
    subs: [
      { id: "school_fees",  label: "School tuition fees",          cpi: "partial", defSpend: 3000, defP: 12.0, note: "Tracked at 3.33% weight — but private school hikes run 10-15%/yr" },
      { id: "college_fees", label: "College / university fees",    cpi: "partial", defSpend: 2000, defP: 8.0,  note: "Govt colleges stable; private fees surge 10-20%" },
      { id: "coaching_jee", label: "JEE / NEET coaching",         cpi: "miss",    defSpend: 5000, defP: 15.0, note: "Kota/Hyderabad coaching — completely absent from CPI" },
      { id: "coaching_upsc",label: "UPSC / CLAT / other prep",    cpi: "miss",    defSpend: 2000, defP: 14.0, note: "Not in CPI basket" },
      { id: "tuition",      label: "Private tuition / home tutor", cpi: "miss",    defSpend: 2000, defP: 12.0, note: "Huge urban expense — not measured" },
      { id: "school_bus",   label: "School bus / transport fees",  cpi: "miss",    defSpend: 1000, defP: 10.0, note: "Not tracked in CPI" },
      { id: "books_stat",   label: "Books, stationery & uniforms", cpi: "new",     defSpend: 500,  defP: 6.0,  note: "Now separately in CPI 2024" },
      { id: "online_course",label: "Online courses (Coursera etc)",cpi: "miss",    defSpend: 500,  defP: 10.0, note: "EdTech entirely absent from CPI" },
      { id: "skill_dev",    label: "Skill dev / language classes", cpi: "miss",    defSpend: 500,  defP: 10.0, note: "Not in CPI" },
      { id: "daycare",      label: "Daycare / creche / play school",cpi: "miss",   defSpend: 3000, defP: 12.0, note: "Massive urban expense — not in CPI basket" },
    ]
  },
  {
    id: "transport", label: "Transport", icon: "🚗", color: "#0F6E56", bg: "#E1F5EE",
    note: "Fuel tracked; ride-hailing & air travel added in 2024; vehicle purchase & insurance costs poorly tracked",
    subs: [
      { id: "petrol",       label: "Petrol / diesel",              cpi: "ok",      defSpend: 3000, defP: 3.0,  note: "Well tracked — volatile with global crude" },
      { id: "cng",          label: "CNG (auto / cab)",             cpi: "ok",      defSpend: 500,  defP: 4.0,  note: "Tracked in CPI" },
      { id: "ola_uber",     label: "Ola / Uber / rapido",          cpi: "new",     defSpend: 2000, defP: 20.0, note: "Added CPI 2024; surge pricing not well captured" },
      { id: "auto_local",   label: "Auto / local bus / metro",     cpi: "ok",      defSpend: 800,  defP: 5.0,  note: "Public transport tracked" },
      { id: "train",        label: "Train travel (non-daily)",     cpi: "partial", defSpend: 500,  defP: 6.0,  note: "Base fares tracked; tatkal/premium not" },
      { id: "flight",       label: "Air travel / flights",         cpi: "new",     defSpend: 1000, defP: 12.0, note: "Airfares now collected from online platforms in CPI 2024" },
      { id: "car_service",  label: "Car / bike servicing",         cpi: "partial", defSpend: 800,  defP: 9.0,  note: "Labour cost inflation at workshops missed" },
      { id: "car_ins",      label: "Vehicle insurance premium",    cpi: "miss",    defSpend: 600,  defP: 10.0, note: "General insurance premium hikes — not in CPI" },
      { id: "car_emi",      label: "Vehicle loan EMI (interest)",  cpi: "miss",    defSpend: 0,    defP: 9.0,  note: "Financing cost excluded from CPI" },
      { id: "parking",      label: "Parking & toll charges",       cpi: "miss",    defSpend: 500,  defP: 8.0,  note: "Toll hikes (NHAI), parking fee inflation — not measured" },
      { id: "ev_charging",  label: "EV charging",                  cpi: "miss",    defSpend: 0,    defP: 5.0,  note: "New category — not in CPI yet" },
    ]
  },
  {
    id: "personal_care", label: "Clothing & personal care", icon: "👕", color: "#993556", bg: "#FBEAF0",
    note: "Clothing well tracked in CPI at 2.38%; salon and premium grooming missed",
    subs: [
      { id: "clothes",      label: "Clothing & innerwear",         cpi: "ok",      defSpend: 1500, defP: 4.5,  note: "Well tracked in CPI — 2.38% weight" },
      { id: "footwear",     label: "Footwear",                     cpi: "ok",      defSpend: 500,  defP: 5.0,  note: "Tracked in CPI" },
      { id: "salon_men",    label: "Haircut & men's grooming",     cpi: "partial", defSpend: 500,  defP: 8.0,  note: "Basic haircut tracked; premium salons missed" },
      { id: "salon_women",  label: "Women's salon & beauty",       cpi: "miss",    defSpend: 1000, defP: 11.0, note: "Salon services inflation not captured well" },
      { id: "cosmetics",    label: "Cosmetics & skincare",         cpi: "partial", defSpend: 800,  defP: 9.0,  note: "Select items tracked; premium brands missed" },
      { id: "perfume",      label: "Perfume & deodorants",         cpi: "partial", defSpend: 300,  defP: 7.0,  note: "Partially tracked" },
      { id: "detergent",    label: "Detergent, soap & toiletries", cpi: "ok",      defSpend: 600,  defP: 5.5,  note: "Well tracked in CPI" },
      { id: "luxury_wear",  label: "Designer / branded clothing",  cpi: "miss",    defSpend: 0,    defP: 10.0, note: "Premium brands not represented in CPI basket" },
      { id: "laundry",      label: "Laundry / dry cleaning",       cpi: "miss",    defSpend: 400,  defP: 9.0,  note: "Service inflation — not tracked" },
    ]
  },
  {
    id: "lifestyle", label: "Lifestyle & leisure", icon: "🎭", color: "#3C3489", bg: "#EEEDFE",
    note: "CPI has recreation at just 1.52% — dramatically underrepresents urban lifestyle spending",
    subs: [
      { id: "dining_out",   label: "Fine dining & premium cafés",  cpi: "new",     defSpend: 2000, defP: 10.0, note: "Now in CPI 2024 Restaurants category" },
      { id: "cinema",       label: "Cinema & OTT events",          cpi: "partial", defSpend: 500,  defP: 12.0, note: "Cinema tracked; premium formats (IMAX) missed" },
      { id: "concerts",     label: "Concerts, sports & events",    cpi: "miss",    defSpend: 500,  defP: 20.0, note: "Live events — completely absent from CPI" },
      { id: "gym",          label: "Gym / fitness membership",     cpi: "miss",    defSpend: 1500, defP: 10.0, note: "Not in CPI basket" },
      { id: "yoga_fitness", label: "Yoga / pilates / crossfit",    cpi: "miss",    defSpend: 1000, defP: 10.0, note: "Not tracked" },
      { id: "holiday_dom",  label: "Domestic holiday & hotel",     cpi: "partial", defSpend: 2000, defP: 14.0, note: "Hotel prices partially tracked; package tourism missed" },
      { id: "holiday_int",  label: "International travel",         cpi: "miss",    defSpend: 0,    defP: 12.0, note: "Forex, visa, international hotels — not in CPI" },
      { id: "pet_care",     label: "Pet food & vet care",          cpi: "miss",    defSpend: 0,    defP: 10.0, note: "Significant and growing urban expense — not in CPI" },
      { id: "hobby",        label: "Hobbies & sports equipment",   cpi: "miss",    defSpend: 500,  defP: 8.0,  note: "Not measured" },
      { id: "books_leisure",label: "Books & magazines (leisure)",  cpi: "partial", defSpend: 300,  defP: 5.0,  note: "Print tracked; ebooks/audiobooks missed" },
      { id: "gifts",        label: "Gifts & celebrations",         cpi: "miss",    defSpend: 1000, defP: 9.0,  note: "Not in CPI basket" },
      { id: "tobacco",      label: "Tobacco / cigarettes / pan",   cpi: "ok",      defSpend: 0,    defP: 7.0,  note: "Tracked in CPI — 2.99% weight (Paan & intoxicants)" },
    ]
  },
  {
    id: "finance", label: "Financial costs & fees", icon: "💳", color: "#5F5E5A", bg: "#F1EFE8",
    note: "CPI only measures goods/services consumed — financial costs are excluded by design but are real expenses",
    subs: [
      { id: "life_ins",     label: "Life insurance premium",       cpi: "miss",    defSpend: 2000, defP: 8.0,  note: "Term/endowment premium — not tracked in CPI" },
      { id: "health_ins2",  label: "Top-up health insurance",      cpi: "miss",    defSpend: 500,  defP: 18.0, note: "Not in CPI" },
      { id: "bank_fees",    label: "Bank charges & AMB penalties", cpi: "miss",    defSpend: 200,  defP: 8.0,  note: "Account maintenance, demat charges — not in CPI" },
      { id: "ca_tax",       label: "CA / tax filing / compliance", cpi: "miss",    defSpend: 500,  defP: 10.0, note: "Professional service fees — not in CPI" },
      { id: "locker",       label: "Bank locker rent",             cpi: "miss",    defSpend: 200,  defP: 8.0,  note: "Bank locker charges — not in CPI" },
      { id: "credit_fee",   label: "Credit card fees / interest",  cpi: "miss",    defSpend: 0,    defP: 0,    note: "Finance charges excluded from CPI" },
      { id: "demat_brok",   label: "Demat / brokerage charges",    cpi: "miss",    defSpend: 200,  defP: 5.0,  note: "Not in CPI" },
      { id: "emi_personal", label: "Personal loan EMI (interest)", cpi: "miss",    defSpend: 0,    defP: 9.0,  note: "Interest cost excluded from CPI" },
    ]
  },
  {
    id: "investments", label: "Savings & investments", icon: "💰", color: "#0C447C", bg: "#E6F1FB",
    note: "Asset prices excluded from CPI by definition — but cost of acquiring assets rises sharply",
    subs: [
      { id: "sip_mf",       label: "SIP / mutual funds",           cpi: "miss",    defSpend: 5000, defP: 0,    note: "Investments not tracked in CPI — but equity inflation is real" },
      { id: "ppf_nps",      label: "PPF / NPS / ELSS",            cpi: "miss",    defSpend: 2000, defP: 0,    note: "Long-term savings vehicles" },
      { id: "fd_rd",        label: "FD / RD deposits",             cpi: "miss",    defSpend: 2000, defP: 0,    note: "Bank deposits" },
      { id: "gold_buy",     label: "Gold jewellery / SGB",         cpi: "ok",      defSpend: 0,    defP: 28.0, note: "Gold in CPI at 0.62% — gold up 69% in Dec 2025" },
      { id: "silver",       label: "Silver jewellery / coins",     cpi: "ok",      defSpend: 0,    defP: 35.0, note: "Silver in CPI at 0.31% — silver up 97% in Dec 2025" },
      { id: "property",     label: "Property / real estate",       cpi: "miss",    defSpend: 0,    defP: 13.0, note: "Asset prices excluded — but property up 10-15%/yr in metros" },
    ]
  },
  {
    id: "children", label: "Children & family", icon: "👶", color: "#D85A30", bg: "#FAECE7",
    note: "Family-specific costs largely absent from CPI — huge expense category for parents",
    subs: [
      { id: "baby_food",    label: "Baby food & formula",          cpi: "partial", defSpend: 0,    defP: 9.0,  note: "Some tracking; branded formula hikes missed" },
      { id: "diapers",      label: "Diapers & baby care",          cpi: "miss",    defSpend: 0,    defP: 8.0,  note: "Not in CPI basket" },
      { id: "toys",         label: "Toys & children's products",   cpi: "partial", defSpend: 0,    defP: 7.0,  note: "Partially tracked" },
      { id: "kids_clothes", label: "Children's clothing",          cpi: "ok",      defSpend: 0,    defP: 5.0,  note: "Tracked under clothing category" },
      { id: "creche",       label: "Creche / playschool fees",     cpi: "miss",    defSpend: 0,    defP: 13.0, note: "Not in CPI — huge urban cost" },
      { id: "kids_activity",label: "Children's activities & sports",cpi:"miss",    defSpend: 0,    defP: 11.0, note: "Swimming, dance, art classes — not measured" },
      { id: "elder_care",   label: "Elderly care / nursing",       cpi: "miss",    defSpend: 0,    defP: 12.0, note: "Elder care services not tracked in CPI" },
    ]
  },
  {
    id: "wedding_social", label: "Social & religious", icon: "🎊", color: "#7F77DD", bg: "#EEEDFE",
    note: "One of the biggest spends for Indian families — almost entirely absent from CPI",
    subs: [
      { id: "wedding",      label: "Wedding expenses",             cpi: "miss",    defSpend: 0,    defP: 15.0, note: "Venue, catering, decoration — not in CPI" },
      { id: "pooja",        label: "Pooja / religious ceremonies", cpi: "miss",    defSpend: 500,  defP: 8.0,  note: "Pandit fees, flowers, prasad — not tracked" },
      { id: "donations",    label: "Donations & charity",          cpi: "miss",    defSpend: 500,  defP: 0,    note: "Not a consumption expense in CPI terms" },
      { id: "social_gifts", label: "Social gifts & functions",     cpi: "miss",    defSpend: 1000, defP: 9.0,  note: "Weddings, festivals, gifting — not in CPI" },
      { id: "festivals",    label: "Festival spending (Diwali etc)",cpi:"miss",    defSpend: 500,  defP: 10.0, note: "Seasonal; not captured in monthly CPI" },
    ]
  },
];

const STEPS = ["Income", "Spending", "Price changes", "My inflation"];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const fmt = n => "₹" + Math.round(n).toLocaleString("en-IN");
const pSign = n => (n > 0 ? "+" : "") + n.toFixed(1) + "%";
const sendPrompt = message => console.log(message);

// ─── COMPONENT ───────────────────────────────────────────────────────────────
export default function App() {
  const [step, setStep] = useState(0);
  const [income, setIncome] = useState(80000);
  const [spend, setSpend] = useState(() => {
    const s = {};
    CATS.forEach(g => g.subs.forEach(sub => { s[sub.id] = sub.defSpend; }));
    return s;
  });
  const [priceChg, setPriceChg] = useState(() => {
    const p = {};
    CATS.forEach(g => g.subs.forEach(sub => { p[sub.id] = sub.defP; }));
    return p;
  });
  const [openCats, setOpenCats] = useState(() => {
    const o = {};
    CATS.forEach(g => { o[g.id] = g.id === "food" || g.id === "housing"; });
    return o;
  });
  const [filterCpi, setFilterCpi] = useState("all");
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  const totalSpend = Object.values(spend).reduce((a, b) => a + b, 0);
  const consumptionSpend = CATS.flatMap(g => g.subs)
    .filter(s => !["sip_mf","ppf_nps","fd_rd","property"].includes(s.id))
    .reduce((a, s) => a + (spend[s.id] || 0), 0);

  // weighted personal inflation
  const activeForInflation = CATS.flatMap(g => g.subs)
    .filter(s => spend[s.id] > 0 && !["sip_mf","ppf_nps","fd_rd"].includes(s.id));
  const inflationBase = activeForInflation.reduce((a, s) => a + spend[s.id], 0);
  const myRate = inflationBase === 0 ? 0
    : activeForInflation.reduce((a, s) => a + (priceChg[s.id] * spend[s.id] / inflationBase), 0);
  const diff = myRate - OFFICIAL_CPI;

  // CPI miss contribution
  const missItems = activeForInflation.filter(s => {
    const cat = CATS.flatMap(g => g.subs).find(x => x.id === s.id);
    return cat?.cpi === "miss";
  });
  const missContrib = inflationBase === 0 ? 0
    : missItems.reduce((a, s) => a + (priceChg[s.id] * spend[s.id] / inflationBase), 0);

  // donut chart
  useEffect(() => {
    if (step !== 3) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
    const catData = CATS.filter(g => g.id !== "investments")
      .map(g => ({
        label: g.label,
        color: g.color,
        val: g.subs.reduce((a, s) => a + (spend[s.id] || 0), 0)
      })).filter(x => x.val > 0);
    const total = catData.reduce((a, x) => a + x.val, 0);
    if (total === 0) return;
    chartRef.current = new Chart(canvas.getContext("2d"), {
      type: "doughnut",
      data: {
        labels: catData.map(x => x.label),
        datasets: [{ data: catData.map(x => x.val), backgroundColor: catData.map(x => x.color), borderWidth: 0, hoverOffset: 4 }]
      },
      options: {
        cutout: "70%", animation: { duration: 500 },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ` ${fmt(c.raw)} (${(c.raw/total*100).toFixed(0)}%)` } } }
      }
    });
  }, [step, spend]);

  const goTo = n => setStep(n);

  const toggleCat = id => setOpenCats(o => ({ ...o, [id]: !o[id] }));

  const setSpendVal = (id, val) => setSpend(s => ({ ...s, [id]: Math.max(0, val || 0) }));
  const setPriceVal = (id, val) => setPriceChg(p => ({ ...p, [id]: val }));

  // filter subs for step 3 price changes
  const filteredForPrice = CATS.map(g => ({
    ...g,
    subs: g.subs.filter(s => {
      if (spend[s.id] <= 0) return false;
      if (filterCpi === "all") return true;
      return s.cpi === filterCpi;
    })
  })).filter(g => g.subs.length > 0);

  // contrib data for results
  const contribData = activeForInflation.map(s => {
    const cat = CATS.flatMap(g => g.subs).find(x => x.id === s.id);
    const grp = CATS.find(g => g.subs.find(x => x.id === s.id));
    return {
      name: s.label, cpi: cat?.cpi || "ok",
      contrib: inflationBase > 0 ? priceChg[s.id] * spend[s.id] / inflationBase : 0,
      color: grp?.color || "#888"
    };
  }).filter(x => Math.abs(x.contrib) > 0.01).sort((a, b) => Math.abs(b.contrib) - Math.abs(a.contrib));

  // per-category spend totals
  const catTotals = {};
  CATS.forEach(g => { catTotals[g.id] = g.subs.reduce((a, s) => a + (spend[s.id] || 0), 0); });

  const remaining = income - totalSpend;

  return (
    <div className="app-shell">
      <div className="app-hero">
        <div className="app-kicker">Personal inflation simulator</div>
        <div className="app-hero-row">
          <div>
            <h1>Your real cost of living</h1>
            <p>Compare your actual household inflation with India’s official CPI, category by category.</p>
          </div>
          <div className="app-badge">
            <span className="app-badge-label">Official CPI</span>
            <strong>{OFFICIAL_CPI}%</strong>
            <span>Apr 2026</span>
          </div>
        </div>
      </div>

      <div className="app-frame">
      {/* Step nav */}
      <div className="step-nav" style={{ display: "flex", borderBottom: "0.5px solid var(--color-border-tertiary)", marginBottom: "1.5rem", overflowX: "auto" }}>
        {STEPS.map((s, i) => (
          <button key={i} onClick={() => goTo(i)} style={{
            padding: "10px 16px", fontSize: 13, cursor: "pointer", border: "none", background: "none",
            borderBottom: step === i ? "2px solid var(--color-text-primary)" : "2px solid transparent",
            color: step === i ? "var(--color-text-primary)" : i < step ? "var(--color-text-secondary)" : "var(--color-text-tertiary)",
            fontWeight: step === i ? 500 : 400, display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap",
            marginBottom: -1
          }}>
            <span style={{
              width: 18, height: 18, borderRadius: "50%", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center",
              background: i < step ? "#639922" : step === i ? "var(--color-text-primary)" : "var(--color-border-secondary)",
              color: i < step || step === i ? "#fff" : "var(--color-text-tertiary)", fontWeight: 500, flexShrink: 0
            }}>{i < step ? "✓" : i + 1}</span>
            {s}
          </button>
        ))}
      </div>

      {/* ── STEP 0: Income ── */}
      {step === 0 && (
        <div>
          <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "16px 18px", display: "flex", alignItems: "center", gap: 12, marginBottom: "1.5rem" }}>
            <span style={{ fontSize: 13, color: "var(--color-text-secondary)", whiteSpace: "nowrap" }}>Monthly take-home</span>
            <span style={{ fontSize: 16, color: "var(--color-text-secondary)", fontWeight: 500 }}>₹</span>
            <input type="number" value={income} min={1000} step={1000}
              onChange={e => setIncome(+e.target.value || 0)}
              style={{ flex: 1, border: "none", background: "transparent", fontSize: 20, fontWeight: 500, color: "var(--color-text-primary)", outline: "none", minWidth: 0 }} />
            <span style={{ fontSize: 12, color: "var(--color-text-tertiary)", whiteSpace: "nowrap" }}>after tax</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 8, marginBottom: "1.5rem" }}>
            {[
              { label: "Monthly income", val: fmt(income), sub: "take-home" },
              { label: "Spending entered", val: fmt(totalSpend), sub: `${(totalSpend/income*100).toFixed(0)}% of income` },
              { label: "Remaining", val: fmt(remaining), sub: remaining < 0 ? "Over budget!" : `${(remaining/income*100).toFixed(0)}% unaccounted`, warn: remaining < 0 }
            ].map((m, i) => (
              <div key={i} style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", padding: "12px 14px" }}>
                <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 3 }}>{m.label}</div>
                <div style={{ fontSize: 20, fontWeight: 500, color: m.warn ? "#A32D2D" : "var(--color-text-primary)" }}>{m.val}</div>
                <div style={{ fontSize: 11, color: m.warn ? "#A32D2D" : "var(--color-text-tertiary)", marginTop: 2 }}>{m.sub}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button onClick={() => goTo(1)} style={{ padding: "10px 20px", background: "var(--color-text-primary)", color: "var(--color-background-primary)", border: "none", borderRadius: "var(--border-radius-md)", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
              Next — add spending →
            </button>
          </div>

          {/* Footer */}
          <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: "1.5rem", marginTop: "2rem", textAlign: "center" }}>
            <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: "0.75rem" }}>
              Created by <strong>Kumar Srinidhi</strong>
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem" }}>
              <a href="https://github.com/KumarSrinidhi/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#378ADD", textDecoration: "none", fontWeight: 500 }}>
                GitHub
              </a>
              <a href="https://www.linkedin.com/in/kumar-s-r-rao-205b48336/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#378ADD", textDecoration: "none", fontWeight: 500 }}>
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── STEP 1: Spending ── */}
      {step === 1 && (
        <div>
          {/* summary strip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 8, marginBottom: "1.25rem" }}>
            {[
              { label: "Total spending", val: fmt(totalSpend), sub: `${income > 0 ? (totalSpend/income*100).toFixed(0) : 0}% of income` },
              { label: "Saved / unaccounted", val: fmt(remaining), sub: remaining < 0 ? "Over budget!" : `${income > 0 ? (remaining/income*100).toFixed(0) : 0}% saved`, warn: remaining < 0 },
              { label: "Categories used", val: Object.values(spend).filter(v => v > 0).length, sub: `of ${Object.keys(spend).length}` },
            ].map((m, i) => (
              <div key={i} style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", padding: "12px 14px" }}>
                <div style={{ fontSize: 11, color: "var(--color-text-secondary)", marginBottom: 3 }}>{m.label}</div>
                <div style={{ fontSize: 20, fontWeight: 500, color: m.warn ? "#A32D2D" : "var(--color-text-primary)" }}>{m.val}</div>
                <div style={{ fontSize: 11, color: m.warn ? "#A32D2D" : "var(--color-text-tertiary)", marginTop: 2 }}>{m.sub}</div>
              </div>
            ))}
          </div>

          {/* spend bars overview */}
          <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "12px 14px", marginBottom: "1.25rem" }}>
            <div style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-text-secondary)", marginBottom: 10 }}>Spending breakdown</div>
            {CATS.map(g => {
              const t = catTotals[g.id];
              if (!t) return null;
              const pct = totalSpend > 0 ? t / totalSpend * 100 : 0;
              return (
                <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 11, width: 140, color: "var(--color-text-secondary)", flexShrink: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{g.label}</span>
                  <div style={{ flex: 1, height: 5, background: "var(--color-border-tertiary)", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct.toFixed(1)}%`, background: g.color, borderRadius: 3, transition: "width 0.3s" }} />
                  </div>
                  <span style={{ fontSize: 11, minWidth: 60, textAlign: "right", color: "var(--color-text-secondary)" }}>{fmt(t)} ({pct.toFixed(0)}%)</span>
                </div>
              );
            })}
          </div>

          {/* category accordion */}
          {CATS.map(g => (
            <div key={g.id} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", marginBottom: 8, overflow: "hidden" }}>
              <div onClick={() => toggleCat(g.id)} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", cursor: "pointer", userSelect: "none" }}>
                <span style={{ width: 28, height: 28, borderRadius: 7, background: g.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 }}>{g.icon}</span>
                <span style={{ fontSize: 14, fontWeight: 500, color: "var(--color-text-primary)", flex: 1 }}>{g.label}</span>
                <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>{fmt(catTotals[g.id])}</span>
                <span style={{ fontSize: 12, color: "var(--color-text-tertiary)", marginLeft: 4 }}>{totalSpend > 0 ? (catTotals[g.id]/totalSpend*100).toFixed(0) : 0}%</span>
                <span style={{ color: "var(--color-text-tertiary)", fontSize: 12, transform: openCats[g.id] ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s", marginLeft: 4 }}>▾</span>
              </div>
              {openCats[g.id] && (
                <div style={{ padding: "0 14px 14px", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                  <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", padding: "8px 0 10px", lineHeight: 1.4 }}>{g.note}</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {g.subs.map(s => {
                      const ci = CPI_STATUS[s.cpi];
                      return (
                        <div key={s.id}>
                          <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 3 }}>
                            <span style={{ fontSize: 11, color: "var(--color-text-secondary)", flex: 1, lineHeight: 1.3 }}>{s.label}</span>
                            <span style={{ fontSize: 9, padding: "1px 4px", borderRadius: 3, background: ci.bg, color: ci.text, fontWeight: 500, flexShrink: 0 }}>{ci.label}</span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 4, background: "var(--color-background-secondary)", borderRadius: 6, padding: "5px 8px", border: "0.5px solid var(--color-border-tertiary)" }}>
                            <span style={{ fontSize: 12, color: "var(--color-text-tertiary)" }}>₹</span>
                            <input type="number" min={0} step={100} value={spend[s.id]}
                              onChange={e => setSpendVal(s.id, +e.target.value)}
                              style={{ border: "none", background: "transparent", fontSize: 13, fontWeight: 500, color: "var(--color-text-primary)", outline: "none", width: "100%", minWidth: 0 }} />
                          </div>
                          <div style={{ fontSize: 10, color: "var(--color-text-tertiary)", marginTop: 2, lineHeight: 1.3 }}>{s.note}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.5rem" }}>
            <button onClick={() => goTo(0)} style={{ padding: "9px 18px", background: "transparent", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", fontSize: 13, cursor: "pointer", color: "var(--color-text-secondary)" }}>← Back</button>
            <button onClick={() => goTo(2)} style={{ padding: "10px 20px", background: "var(--color-text-primary)", color: "var(--color-background-primary)", border: "none", borderRadius: "var(--border-radius-md)", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>Next — set price changes →</button>
          </div>

          {/* Footer */}
          <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: "1.5rem", marginTop: "2rem", textAlign: "center" }}>
            <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: "0.75rem" }}>
              Created by <strong>Kumar Srinidhi</strong>
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem" }}>
              <a href="https://github.com/KumarSrinidhi/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#378ADD", textDecoration: "none", fontWeight: 500 }}>
                GitHub
              </a>
              <a href="https://www.linkedin.com/in/kumar-s-r-rao-205b48336/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#378ADD", textDecoration: "none", fontWeight: 500 }}>
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── STEP 2: Price changes ── */}
      {step === 2 && (
        <div>
          <div style={{ fontSize: 13, color: "var(--color-text-secondary)", marginBottom: "1rem", lineHeight: 1.6 }}>
            Showing only categories you spend on. Drag to set what prices actually rose for you in the last 12 months. Pre-filled with typical urban India data.
          </div>
          {/* filter */}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: "1.25rem" }}>
            {[["all","All"], ["miss","Not in CPI"], ["partial","Partial"], ["new","New 2024"], ["ok","In CPI"]].map(([val, lbl]) => (
              <button key={val} onClick={() => setFilterCpi(val)} style={{
                padding: "5px 12px", fontSize: 12, borderRadius: 20, cursor: "pointer",
                border: `0.5px solid ${filterCpi === val ? "var(--color-border-primary)" : "var(--color-border-tertiary)"}`,
                background: filterCpi === val ? "var(--color-text-primary)" : "transparent",
                color: filterCpi === val ? "var(--color-background-primary)" : "var(--color-text-secondary)",
                fontWeight: filterCpi === val ? 500 : 400
              }}>{lbl}</button>
            ))}
          </div>

          {filteredForPrice.length === 0 && (
            <div style={{ fontSize: 13, color: "var(--color-text-tertiary)", padding: "2rem 0" }}>No categories match. Go back to spending and enter some amounts first.</div>
          )}

          {filteredForPrice.map(g => (
            <div key={g.id} style={{ marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <span style={{ width: 24, height: 24, borderRadius: 6, background: g.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>{g.icon}</span>
                <span style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-primary)" }}>{g.label}</span>
              </div>
              {g.subs.map(s => {
                const p = priceChg[s.id];
                const ci = CPI_STATUS[s.cpi];
                const trackW = Math.max(0, (p + 10) / 50 * 100);
                const barColor = p > 12 ? "#E24B4A" : p > 6 ? "#EF9F27" : p >= 0 ? "#639922" : "#378ADD";
                return (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 150, flexShrink: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ fontSize: 12, color: "var(--color-text-secondary)", lineHeight: 1.3 }}>{s.label}</span>
                      </div>
                      <span style={{ fontSize: 9, padding: "1px 5px", borderRadius: 3, background: ci.bg, color: ci.text, fontWeight: 500 }}>{ci.label}</span>
                    </div>
                    <div style={{ flex: 1, height: 4, background: "var(--color-border-tertiary)", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${trackW.toFixed(1)}%`, background: barColor, transition: "width 0.15s, background 0.15s" }} />
                    </div>
                    <input type="range" min={-10} max={40} step={0.5} value={p}
                      onChange={e => setPriceVal(s.id, +e.target.value)}
                      style={{ width: 80, flexShrink: 0 }} />
                    <span style={{ fontSize: 12, fontWeight: 500, minWidth: 44, textAlign: "right", color: p > 0 ? "#A32D2D" : p < 0 ? "#3B6D11" : "var(--color-text-secondary)" }}>
                      {pSign(p)}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1.5rem" }}>
            <button onClick={() => goTo(1)} style={{ padding: "9px 18px", background: "transparent", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", fontSize: 13, cursor: "pointer", color: "var(--color-text-secondary)" }}>← Back</button>
            <button onClick={() => goTo(3)} style={{ padding: "10px 20px", background: "var(--color-text-primary)", color: "var(--color-background-primary)", border: "none", borderRadius: "var(--border-radius-md)", fontSize: 13, fontWeight: 500, cursor: "pointer" }}>See my inflation →</button>
          </div>

          {/* Footer */}
          <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: "1.5rem", marginTop: "2rem", textAlign: "center" }}>
            <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: "0.75rem" }}>
              Created by <strong>Kumar Srinidhi</strong>
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem" }}>
              <a href="https://github.com/KumarSrinidhi/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#378ADD", textDecoration: "none", fontWeight: 500 }}>
                GitHub
              </a>
              <a href="https://www.linkedin.com/in/kumar-s-r-rao-205b48336/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#378ADD", textDecoration: "none", fontWeight: 500 }}>
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── STEP 3: Results ── */}
      {step === 3 && (
        <div>
          {/* hero metrics */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, marginBottom: "1.5rem" }}>
            {[
              { label: "Your personal inflation", val: `${myRate.toFixed(2)}%`, sub: "weighted by your spend", highlight: true },
              { label: "Official CPI (Apr 2026)", val: `${OFFICIAL_CPI}%`, sub: "India CPI 2024 series" },
              { label: "Your gap vs CPI", val: `${diff >= 0 ? "+" : ""}${diff.toFixed(2)}%`,
                sub: diff > 1 ? "↑ You're hit harder" : diff < -1 ? "↓ You're better off" : "≈ Close to CPI",
                color: diff > 1 ? "#A32D2D" : diff < -1 ? "#3B6D11" : undefined },
              { label: "CPI blind spots cost", val: `${missContrib.toFixed(2)}%`, sub: "from uncounted categories", color: missContrib > 1 ? "#A32D2D" : undefined },
            ].map((m, i) => (
              <div key={i} style={{ background: m.highlight ? "var(--color-text-primary)" : "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", padding: "14px" }}>
                <div style={{ fontSize: 11, color: m.highlight ? "rgba(255,255,255,0.7)" : "var(--color-text-secondary)", marginBottom: 4 }}>{m.label}</div>
                <div style={{ fontSize: 22, fontWeight: 500, color: m.highlight ? "#fff" : m.color || "var(--color-text-primary)" }}>{m.val}</div>
                <div style={{ fontSize: 11, marginTop: 3, color: m.highlight ? "rgba(255,255,255,0.6)" : m.color || "var(--color-text-tertiary)" }}>{m.sub}</div>
              </div>
            ))}
          </div>

          {/* CPI comparison bar */}
          <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", marginBottom: "1.25rem" }}>
            <div style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-text-secondary)", marginBottom: 10 }}>Your rate vs official CPI</div>
            {[
              { label: "Official CPI", val: OFFICIAL_CPI, color: "#639922", max: Math.max(myRate, OFFICIAL_CPI) + 2 },
              { label: "Your inflation", val: myRate, color: myRate > OFFICIAL_CPI ? "#E24B4A" : "#378ADD", max: Math.max(myRate, OFFICIAL_CPI) + 2 }
            ].map(b => (
              <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 12, color: "var(--color-text-secondary)", width: 100, flexShrink: 0 }}>{b.label}</span>
                <div style={{ flex: 1, height: 8, background: "var(--color-border-tertiary)", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(b.val / b.max * 100).toFixed(1)}%`, background: b.color, borderRadius: 4, transition: "width 0.5s" }} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 500, minWidth: 44, textAlign: "right", color: b.color }}>{b.val.toFixed(2)}%</span>
              </div>
            ))}
          </div>

          {/* spending donut + legend */}
          <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", marginBottom: "1.25rem" }}>
            <div style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-text-secondary)", marginBottom: 12 }}>Your spending breakdown</div>
            <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
              <canvas ref={canvasRef} width={150} height={150} style={{ flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 160 }}>
                {CATS.filter(g => catTotals[g.id] > 0 && g.id !== "investments").sort((a, b) => catTotals[b.id] - catTotals[a.id]).map(g => (
                  <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                    <div style={{ width: 9, height: 9, borderRadius: "50%", background: g.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 11, color: "var(--color-text-secondary)", flex: 1 }}>{g.label}</span>
                    <span style={{ fontSize: 11, fontWeight: 500, color: "var(--color-text-primary)" }}>{totalSpend > 0 ? (catTotals[g.id] / totalSpend * 100).toFixed(0) : 0}%</span>
                    <span style={{ fontSize: 11, color: "var(--color-text-tertiary)" }}>{fmt(catTotals[g.id])}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* inflation contribution bars */}
          <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", marginBottom: "1.25rem" }}>
            <div style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--color-text-secondary)", marginBottom: 4 }}>Biggest inflation drivers</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              {Object.entries(CPI_STATUS).map(([k, v]) => (
                <span key={k} style={{ fontSize: 10, padding: "1px 6px", borderRadius: 3, background: v.bg, color: v.text, fontWeight: 500 }}>{v.label}</span>
              ))}
            </div>
            {contribData.slice(0, 15).map(x => {
              const ci = CPI_STATUS[x.cpi];
              const maxC = contribData[0]?.contrib || 1;
              return (
                <div key={x.name} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 150, flexShrink: 0 }}>
                    <div style={{ fontSize: 11, color: "var(--color-text-secondary)", lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.name}</div>
                    <span style={{ fontSize: 9, padding: "1px 4px", borderRadius: 3, background: ci.bg, color: ci.text, fontWeight: 500 }}>{ci.label}</span>
                  </div>
                  <div style={{ flex: 1, height: 5, background: "var(--color-border-tertiary)", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(Math.abs(x.contrib) / Math.abs(maxC) * 100).toFixed(1)}%`, background: x.color, borderRadius: 3 }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 500, minWidth: 44, textAlign: "right", color: x.contrib > 0 ? "#A32D2D" : "#3B6D11" }}>
                    {x.contrib >= 0 ? "+" : ""}{x.contrib.toFixed(2)}%
                  </span>
                </div>
              );
            })}

          </div>

          {/* CPI miss section */}
          {missItems.length > 0 && (
            <div style={{ background: "#FCEBEB", border: "0.5px solid #F09595", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", marginBottom: "1.25rem" }}>
              <div style={{ fontSize: 11, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em", color: "#791F1F", marginBottom: 8 }}>What the government doesn't count for you</div>
              <div style={{ fontSize: 12, color: "#A32D2D", marginBottom: 10 }}>
                These {missItems.length} categories add {missContrib.toFixed(2)}% to your inflation but are invisible in official CPI.
              </div>
              {missItems.sort((a, b) => (priceChg[b.id] * spend[b.id]) - (priceChg[a.id] * spend[a.id])).map(s => {
                const c = inflationBase > 0 ? priceChg[s.id] * spend[s.id] / inflationBase : 0;
                return (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                    <span style={{ fontSize: 12, color: "#791F1F", flex: 1 }}>{s.label}</span>
                    <span style={{ fontSize: 11, color: "#A32D2D" }}>{fmt(spend[s.id])}/mo at {priceChg[s.id].toFixed(0)}% rise</span>
                    <span style={{ fontSize: 12, fontWeight: 500, color: "#A32D2D", minWidth: 40, textAlign: "right" }}>+{c.toFixed(2)}%</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* real cost summary */}
          <div style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-lg)", padding: "14px 16px", fontSize: 13, color: "var(--color-text-secondary)", lineHeight: 1.7, marginBottom: "1.25rem" }}>
            Your monthly spending of <strong style={{ color: "var(--color-text-primary)" }}>{fmt(consumptionSpend)}</strong> is inflating at <strong style={{ color: myRate > OFFICIAL_CPI ? "#A32D2D" : "#3B6D11" }}>{myRate.toFixed(1)}%</strong> vs the official {OFFICIAL_CPI}%. This means your cost of living rises by approximately <strong style={{ color: "var(--color-text-primary)" }}>{fmt(consumptionSpend * myRate / 1200)}</strong> extra per month — or <strong style={{ color: "var(--color-text-primary)" }}>{fmt(consumptionSpend * myRate / 100)}</strong> extra per year — compared to last year.
            {diff > 0 && <> The CPI would imply only {fmt(consumptionSpend * OFFICIAL_CPI / 100)}/yr, underestimating your actual extra burden by <strong style={{ color: "#A32D2D" }}>{fmt(consumptionSpend * diff / 100)}</strong>.</>}
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <button onClick={() => goTo(2)} style={{ padding: "9px 18px", background: "transparent", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", fontSize: 13, cursor: "pointer", color: "var(--color-text-secondary)" }}>← Adjust</button>
          </div>

          {/* Footer */}
          <div style={{ borderTop: "0.5px solid var(--color-border-tertiary)", paddingTop: "1.5rem", marginTop: "2rem", textAlign: "center" }}>
            <p style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: "0.75rem" }}>
              Created by <strong>Kumar Srinidhi</strong>
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: "1.5rem" }}>
              <a href="https://github.com/KumarSrinidhi/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#378ADD", textDecoration: "none", fontWeight: 500 }}>
                GitHub
              </a>
              <a href="https://www.linkedin.com/in/kumar-s-r-rao-205b48336/" target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "#378ADD", textDecoration: "none", fontWeight: 500 }}>
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
