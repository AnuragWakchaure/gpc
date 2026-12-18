import type { BilingualText } from "./i18n";

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "email"
  | "tel"
  | "url"
  | "date"
  | "select"
  | "checkbox"
  | "repeatable"
  | "file";

export interface SelectOption {
  value: string;
  label: BilingualText;
}

export interface SubFieldDef {
  key: string;
  label: BilingualText;
  type: "text" | "number" | "tel" | "select" | "textarea";
  placeholder?: BilingualText;
  options?: SelectOption[];
}

export interface FormFieldDef {
  key: string;
  label: BilingualText;
  type: FieldType;
  required?: boolean;
  placeholder?: BilingualText;
  helperText?: BilingualText;
  options?: SelectOption[];
  subFields?: SubFieldDef[];
  multiple?: boolean;
  accept?: "image" | "pdf" | "both";
  maxFiles?: number;
  descriptor?: string;
}

export interface FormSectionDef {
  number: number;
  key: string;
  title: BilingualText;
  shortTitle: BilingualText;
  description: BilingualText;
  cloudinaryFolder: string;
  fields: FormFieldDef[];
}

export const FORM_SECTIONS: FormSectionDef[] = [
  {
    number: 1,
    key: "basic_info",
    title: {
      en: "1. Basic Gram Panchayat Information",
      mr: "१. ग्रामपंचायतीची मूलभूत माहिती",
    },
    shortTitle: { en: "Basic Info", mr: "मूलभूत माहिती" },
    description: {
      en: "Enter core administrative details, primary contact information, and official Gram Panchayat logo/office photo.",
      mr: "ग्रामपंचायतीची प्राथमिक प्रशासकीय माहिती, संपर्क तपशील व अधिकृत लोगो/कार्यालय छायाचित्र भरा.",
    },
    cloudinaryFolder: "village-profile",
    fields: [
      {
        key: "gram_panchayat_name",
        label: { en: "Gram Panchayat Name", mr: "ग्रामपंचायतीचे नाव" },
        type: "text",
        required: true,
        placeholder: { en: "e.g., Gram Panchayat Shirpur", mr: "उदा. ग्रामपंचायत शिरपूर" },
      },
      {
        key: "village_name",
        label: { en: "Main Village Name", mr: "मुख्य गावाचे नाव" },
        type: "text",
        required: true,
        placeholder: { en: "e.g., Shirpur", mr: "उदा. शिरपूर" },
      },
      {
        key: "district",
        label: { en: "District", mr: "जिल्हा" },
        type: "text",
        required: true,
        placeholder: { en: "e.g., Pune / Nashik / Satara", mr: "उदा. पुणे / नाशिक / सातारा" },
      },
      {
        key: "taluka",
        label: { en: "Taluka / Block", mr: "तालुका" },
        type: "text",
        required: true,
        placeholder: { en: "e.g., Haveli", mr: "उदा. हवेली" },
      },
      {
        key: "pin_code",
        label: { en: "PIN Code", mr: "पिन कोड" },
        type: "text",
        placeholder: { en: "6-digit PIN code", mr: "६ अंकी पिन कोड" },
      },
      {
        key: "lgd_code",
        label: { en: "LGD / Census Village Code", mr: "LGD / जनगणना कोड" },
        type: "text",
        placeholder: { en: "Optional LGD code", mr: "ऐच्छिक LGD कोड" },
      },
      {
        key: "establishment_year",
        label: { en: "Establishment Year", mr: "स्थापना वर्ष" },
        type: "number",
        placeholder: { en: "e.g., 1962", mr: "उदा. १९६२" },
      },
      {
        key: "total_wards",
        label: { en: "Total Wards", mr: "एकूण प्रभाग संख्या" },
        type: "number",
        placeholder: { en: "e.g., 5", mr: "उदा. ५" },
      },
      {
        key: "gp_category",
        label: { en: "Gram Panchayat Type", mr: "ग्रामपंचायत प्रकार" },
        type: "select",
        options: [
          { value: "independent", label: { en: "Independent Gram Panchayat", mr: "स्वतंत्र ग्रामपंचायत" } },
          { value: "group", label: { en: "Group Gram Panchayat", mr: "गट ग्रामपंचायत" } },
        ],
      },
      {
        key: "constituent_villages",
        label: { en: "Hamlets / Constituent Villages (Wadis/Padis)", mr: "अंतर्भूत गावे / वाड्या-वस्त्या" },
        type: "textarea",
        placeholder: { en: "List wadis/vastis under this GP", mr: "अंतर्भूत वाड्या, पाडे, वस्त्यांची नावे" },
      },
      {
        key: "contact_person",
        label: { en: "Primary Contact Person Name", mr: "संपर्क व्यक्तीचे नाव" },
        type: "text",
        required: true,
        placeholder: { en: "Full name of official filling form", mr: "माहिती भरणाऱ्या अधिकाऱ्याचे पूर्ण नाव" },
      },
      {
        key: "contact_designation",
        label: { en: "Contact Person Designation", mr: "पदनाम" },
        type: "select",
        options: [
          { value: "gram_sevak", label: { en: "Gram Sevak / VDO", mr: "ग्रामसेवक / ग्रामविकास अधिकारी" } },
          { value: "sarpanch", label: { en: "Sarpanch", mr: "सरपंच" } },
          { value: "upa_sarpanch", label: { en: "Upa-Sarpanch", mr: "उपसरपंच" } },
          { value: "computer_operator", label: { en: "Computer Operator / Clerk", mr: "संगणक परिचालक / लिपिक" } },
          { value: "other", label: { en: "Other Official", mr: "इतर पदाधिकारी" } },
        ],
      },
      {
        key: "mobile_number",
        label: { en: "Mobile Number", mr: "मोबाईल क्रमांक" },
        type: "tel",
        required: true,
        placeholder: { en: "10-digit mobile number", mr: "१० अंकी मोबाईल क्रमांक" },
      },
      {
        key: "email",
        label: { en: "Official Email Address", mr: "अधिकृत ई-मेल" },
        type: "email",
        placeholder: { en: "e.g., gp.shirpur@maharashtra.gov.in", mr: "उदा. gp.shirpur@example.in" },
      },
      {
        key: "office_address",
        label: { en: "Gram Panchayat Office Address", mr: "ग्रामपंचायत कार्यालयाचा पत्ता" },
        type: "textarea",
        placeholder: { en: "Full office address", mr: "संपूर्ण पत्ता" },
      },
      {
        key: "gram_panchayat_logo",
        label: { en: "Gram Panchayat Logo / Emblem", mr: "ग्रामपंचायत लोगो / बोधचिन्ह" },
        type: "file",
        accept: "image",
        descriptor: "gram-panchayat-logo",
      },
      {
        key: "gp_office_photo",
        label: { en: "Gram Panchayat Office Building Photo", mr: "ग्रामपंचायत कार्यालय इमारतीचा फोटो" },
        type: "file",
        accept: "image",
        descriptor: "gp-office-photo",
      },
    ],
  },
  {
    number: 2,
    key: "representatives_staff",
    title: {
      en: "2. Elected Representatives and Staff",
      mr: "२. लोकप्रतिनिधी व कर्मचारी वर्ग",
    },
    shortTitle: { en: "Officials & Staff", mr: "पदाधिकारी व कर्मचारी" },
    description: {
      en: "Details of Sarpanch, Upa-Sarpanch, Gram Sevak, Ward Members, and office staff along with photographs.",
      mr: "सरपंच, उपसरपंच, ग्रामसेवक, प्रभाग सदस्य आणि ग्रामपंचायत कर्मचाऱ्यांची माहिती व फोटो.",
    },
    cloudinaryFolder: "officials",
    fields: [
      { key: "sarpanch_name", label: { en: "Sarpanch Name", mr: "सरपंचांचे नाव" }, type: "text" },
      { key: "sarpanch_mobile", label: { en: "Sarpanch Mobile", mr: "सरपंच मोबाईल क्रमांक" }, type: "tel" },
      { key: "sarpanch_tenure", label: { en: "Sarpanch Tenure (From - To)", mr: "सरपंच कार्यकाळ" }, type: "text", placeholder: { en: "e.g., 2022 - 2027", mr: "उदा. २०२२ - २०२७" } },
      {
        key: "sarpanch_photo",
        label: { en: "Sarpanch Photo", mr: "सरपंचांचा फोटो" },
        type: "file",
        accept: "image",
        descriptor: "sarpanch-photo",
      },
      { key: "upa_sarpanch_name", label: { en: "Upa-Sarpanch Name", mr: "उपसरपंचांचे नाव" }, type: "text" },
      { key: "upa_sarpanch_mobile", label: { en: "Upa-Sarpanch Mobile", mr: "उपसरपंच मोबाईल क्रमांक" }, type: "tel" },
      {
        key: "upa_sarpanch_photo",
        label: { en: "Upa-Sarpanch Photo", mr: "उपसरपंचांचा फोटो" },
        type: "file",
        accept: "image",
        descriptor: "upa-sarpanch-photo",
      },
      { key: "gram_sevak_name", label: { en: "Gram Sevak / VDO Name", mr: "ग्रामसेवक / ग्रामविकास अधिकाऱ्याचे नाव" }, type: "text" },
      { key: "gram_sevak_mobile", label: { en: "Gram Sevak Mobile", mr: "ग्रामसेवक मोबाईल क्रमांक" }, type: "tel" },
      {
        key: "gram_sevak_photo",
        label: { en: "Gram Sevak Photo", mr: "ग्रामसेवकांचा फोटो" },
        type: "file",
        accept: "image",
        descriptor: "gram-sevak-photo",
      },
      {
        key: "ward_members",
        label: { en: "Ward Members List", mr: "ग्रामपंचायत सदस्य यादी" },
        type: "repeatable",
        subFields: [
          { key: "name", label: { en: "Member Name", mr: "सदस्याचे नाव" }, type: "text" },
          { key: "ward_no", label: { en: "Ward No.", mr: "प्रभाग क्र." }, type: "text" },
          {
            key: "gender",
            label: { en: "Gender", mr: "लिंग" },
            type: "select",
            options: [
              { value: "male", label: { en: "Male", mr: "पुरुष" } },
              { value: "female", label: { en: "Female", mr: "महिला" } },
              { value: "other", label: { en: "Other", mr: "इतर" } },
            ],
          },
          { key: "mobile", label: { en: "Mobile", mr: "मोबाईल" }, type: "tel" },
        ],
      },
      {
        key: "gp_staff",
        label: { en: "Office Staff Details", mr: "कार्यालयीन कर्मचारी तपशील" },
        type: "repeatable",
        subFields: [
          { key: "name", label: { en: "Staff Name", mr: "कर्मचाऱ्याचे नाव" }, type: "text" },
          { key: "designation", label: { en: "Role / Post", mr: "पद" }, type: "text" },
          { key: "mobile", label: { en: "Contact No.", mr: "संपर्क क्र." }, type: "tel" },
        ],
      },
    ],
  },
  {
    number: 3,
    key: "village_history",
    title: {
      en: "3. Village Introduction and History",
      mr: "३. गावाची ओळख व इतिहास",
    },
    shortTitle: { en: "History", mr: "ओळख व इतिहास" },
    description: {
      en: "Historical background, cultural heritage, geographical details, and village milestones.",
      mr: "गावाची ऐतिहासिक पार्श्वभूमी, सांस्कृतिक वारसा, भौगोलिक माहिती व विशेष वैशिष्ट्ये.",
    },
    cloudinaryFolder: "village-profile",
    fields: [
      { key: "village_overview", label: { en: "Village Introduction / About Village", mr: "गावाचा थोडक्यात परिचय" }, type: "textarea" },
      { key: "historical_significance", label: { en: "Historical Background & Origin of Name", mr: "ऐतिहासिक महत्त्व व नावाचा इतिहास" }, type: "textarea" },
      { key: "cultural_heritage", label: { en: "Cultural Heritage, Traditions & Festivals", mr: "सांस्कृतिक परंपरा व सण-उत्सव" }, type: "textarea" },
      { key: "notable_personalities", label: { en: "Notable Personalities / Freedom Fighters", mr: "गावातील उल्लेखनीय व्यक्ती / स्वातंत्र्यसैनिक" }, type: "textarea" },
      { key: "geographical_area_hectares", label: { en: "Total Geographical Area (Hectares)", mr: "एकूण भौगोलिक क्षेत्रफळ (हेक्टर)" }, type: "number" },
      { key: "nearest_railway_bus", label: { en: "Connectivity (Nearest Highway / Bus Stand / Railway)", mr: "दळणवळण (जवळचा महामार्ग / बसस्थानक / रेल्वे)" }, type: "text" },
      {
        key: "village_heritage_photos",
        label: { en: "Village Map or Heritage Photos", mr: "गावाचा नकाशा किंवा ऐतिहासिक फोटो" },
        type: "file",
        accept: "both",
        multiple: true,
        maxFiles: 5,
        descriptor: "village-heritage",
      },
    ],
  },
  {
    number: 4,
    key: "demographics",
    title: {
      en: "4. Population and Demographics",
      mr: "४. लोकसंख्या व जनसांख्यिकी",
    },
    shortTitle: { en: "Population", mr: "लोकसंख्या" },
    description: {
      en: "Census / latest survey population figures, households, literacy rate, and demographic breakdown.",
      mr: "जनगणना किंवा अद्ययावत सर्वेक्षणानुसार लोकसंख्या, कुटुंब संख्या, साक्षरता दर व इतर तपशील.",
    },
    cloudinaryFolder: "village-profile",
    fields: [
      { key: "census_year", label: { en: "Reference Year (Census / Survey)", mr: "संदर्भ वर्ष (जनगणना / सर्वेक्षण)" }, type: "text", placeholder: { en: "e.g., 2011 Census / 2025 Survey", mr: "उदा. २०११ जनगणना / २०२५ सर्वेक्षण" } },
      { key: "total_population", label: { en: "Total Population", mr: "एकूण लोकसंख्या" }, type: "number" },
      { key: "male_population", label: { en: "Male Population", mr: "पुरुष लोकसंख्या" }, type: "number" },
      { key: "female_population", label: { en: "Female Population", mr: "महिला लोकसंख्या" }, type: "number" },
      { key: "total_households", label: { en: "Total Households / Families", mr: "एकूण कुटुंब संख्या" }, type: "number" },
      { key: "literacy_rate", label: { en: "Literacy Rate (%)", mr: "साक्षरता दर (%)" }, type: "number" },
      { key: "sc_population", label: { en: "SC Population (Optional)", mr: "अनुसूचित जाती लोकसंख्या (ऐच्छिक)" }, type: "number" },
      { key: "st_population", label: { en: "ST Population (Optional)", mr: "अनुसूचित जमाती लोकसंख्या (ऐच्छिक)" }, type: "number" },
      { key: "languages_spoken", label: { en: "Major Languages Spoken", mr: "बोलल्या जाणाऱ्या प्रमुख भाषा" }, type: "text", placeholder: { en: "e.g., Marathi, Hindi", mr: "उदा. मराठी, हिंदी" } },
      { key: "demographic_notes", label: { en: "Additional Demographic Notes", mr: "इतर जनसांख्यिकीय माहिती" }, type: "textarea" },
      {
        key: "population_document",
        label: { en: "Census / Demographic Summary PDF (Optional)", mr: "लोकसंख्या सारांश दस्तऐवज PDF (ऐच्छिक)" },
        type: "file",
        accept: "both",
        descriptor: "population-summary",
      },
    ],
  },
  {
    number: 5,
    key: "infrastructure",
    title: {
      en: "5. Infrastructure and Public Facilities",
      mr: "५. पायाभूत सुविधा व सार्वजनिक सोयी",
    },
    shortTitle: { en: "Infrastructure", mr: "पायाभूत सुविधा" },
    description: {
      en: "Water supply, roads, streetlights, sanitation, community halls, internet connectivity, and civic amenities.",
      mr: "पिण्याचे पाणी, रस्ते, पथदिवे, स्वच्छता, समाजमंदिर, इंटरनेट व इतर सार्वजनिक सुविधा.",
    },
    cloudinaryFolder: "infrastructure",
    fields: [
      {
        key: "water_supply_source",
        label: { en: "Primary Drinking Water Source", mr: "पिण्याच्या पाण्याचा मुख्य स्रोत" },
        type: "select",
        options: [
          { value: "piped_jjm", label: { en: "Piped Water Supply (Jal Jeevan Mission)", mr: "नळ पाणीपुरवठा (जल जीवन मिशन)" } },
          { value: "borewell_handpump", label: { en: "Borewells & Handpumps", mr: "बोअरवेल व हातपंप" } },
          { value: "well_reservoir", label: { en: "Open Wells / Lake / Dam", mr: "विहिरी / तलाव / धरण" } },
          { value: "mixed", label: { en: "Multiple Sources", mr: "मिश्र स्रोत" } },
        ],
      },
      { key: "water_tanks_count", label: { en: "Number of Overhead Water Tanks", mr: "पाण्याच्या टाक्यांची संख्या" }, type: "number" },
      { key: "internal_roads_km", label: { en: "Total Internal Roads Length (km)", mr: "अंतर्गत रस्त्यांची एकूण लांबी (कि.मी.)" }, type: "number" },
      { key: "street_lights_count", label: { en: "Total Street Lights (LED / Solar)", mr: "एकूण पथदिवे (LED / सौर)" }, type: "number" },
      {
        key: "sanitation_status",
        label: { en: "Solid Waste & Drainage Management", mr: "कचरा व्यवस्थापन व गटार योजना" },
        type: "select",
        options: [
          { value: "door_to_door", label: { en: "Door-to-Door Waste Collection + Segregation", mr: "घरोघरी कचरा संकलन व वर्गीकरण" } },
          { value: "partial", label: { en: "Partial Waste Collection / Open Drains", mr: "अंशत: सुविधा उपलब्ध" } },
          { value: "planned", label: { en: "Under Development", mr: "कामे प्रगतीपथावर" } },
        ],
      },
      { key: "community_halls_count", label: { en: "Community Halls / Samaj Mandir Count", mr: "समाजमंदिर / सभागृह संख्या" }, type: "number" },
      { key: "public_toilets_count", label: { en: "Public Toilet Complexes", mr: "सार्वजनिक स्वच्छतागृहे संख्या" }, type: "number" },
      {
        key: "internet_connectivity",
        label: { en: "BharatNet / Broadband Connectivity at GP", mr: "ग्रामपंचायतीत इंटरनेट / भारतनेट सुविधा" },
        type: "select",
        options: [
          { value: "available", label: { en: "Active & Working", mr: "कार्यान्वित आहे" } },
          { value: "intermittent", label: { en: "Intermittent / Limited", mr: "मर्यादित स्वरूपात" } },
          { value: "unavailable", label: { en: "Not Available Yet", mr: "अद्याप उपलब्ध नाही" } },
        ],
      },
      { key: "other_public_facilities", label: { en: "Other Facilities (Library, Gymnasium, Crematorium, Playground)", mr: "इतर सुविधा (वाचनालय, व्यायामशाळा, स्मशानभूमी, क्रीडांगण)" }, type: "textarea" },
      {
        key: "water_tank_photos",
        label: { en: "Water Tank / Infrastructure Photos", mr: "पाण्याची टाकी / पायाभूत सुविधांचे फोटो" },
        type: "file",
        accept: "image",
        multiple: true,
        maxFiles: 6,
        descriptor: "water-tank",
      },
    ],
  },
  {
    number: 6,
    key: "education",
    title: {
      en: "6. Education Facilities",
      mr: "६. शैक्षणिक सुविधा",
    },
    shortTitle: { en: "Education", mr: "शिक्षण" },
    description: {
      en: "Anganwadis, Zilla Parishad schools, high schools, colleges, digital classrooms, and school list.",
      mr: "अंगणवाडी, जिल्हा परिषद शाळा, माध्यमिक शाळा, महाविद्यालये व डिजिटल वर्गखोल्यांची माहिती.",
    },
    cloudinaryFolder: "education",
    fields: [
      { key: "anganwadi_count", label: { en: "Number of Anganwadi Centers", mr: "अंगणवाडी केंद्रांची संख्या" }, type: "number" },
      { key: "primary_schools_count", label: { en: "Number of Primary Schools", mr: "प्राथमिक शाळांची संख्या" }, type: "number" },
      { key: "secondary_schools_count", label: { en: "Number of Secondary / High Schools", mr: "माध्यमिक / हायस्कूल संख्या" }, type: "number" },
      { key: "colleges_count", label: { en: "Junior / Degree Colleges (if any)", mr: "कनिष्ठ / वरिष्ठ महाविद्यालये संख्या" }, type: "number" },
      {
        key: "digital_school_available",
        label: { en: "Digital Classrooms / E-Learning Available?", mr: "डिजिटल शाळा / ई-लर्निंग सुविधा आहे का?" },
        type: "select",
        options: [
          { value: "yes", label: { en: "Yes", mr: "होय" } },
          { value: "partial", label: { en: "In Some Schools", mr: "काही शाळांमध्ये" } },
          { value: "no", label: { en: "No", mr: "नाही" } },
        ],
      },
      {
        key: "schools_list",
        label: { en: "Schools & Educational Institutions List", mr: "शाळा व शैक्षणिक संस्थांची यादी" },
        type: "repeatable",
        subFields: [
          { key: "school_name", label: { en: "School / Institution Name", mr: "शाळेचे नाव" }, type: "text" },
          {
            key: "level",
            label: { en: "Level", mr: "स्तर" },
            type: "select",
            options: [
              { value: "anganwadi", label: { en: "Anganwadi", mr: "अंगणवाडी" } },
              { value: "primary", label: { en: "Primary (1-7/8)", mr: "प्राथमिक" } },
              { value: "secondary", label: { en: "Secondary (8-10)", mr: "माध्यमिक" } },
              { value: "college", label: { en: "Junior / Senior College", mr: "महाविद्यालय" } },
            ],
          },
          { key: "students_count", label: { en: "Approx. Students", mr: "अंदाजे विद्यार्थी संख्या" }, type: "number" },
          { key: "medium", label: { en: "Medium", mr: "माध्यम" }, type: "text" },
        ],
      },
      {
        key: "school_building_photos",
        label: { en: "School Building Photos", mr: "शाळेच्या इमारतींचे फोटो" },
        type: "file",
        accept: "image",
        multiple: true,
        maxFiles: 6,
        descriptor: "school-building",
      },
    ],
  },
  {
    number: 7,
    key: "healthcare",
    title: {
      en: "7. Healthcare Facilities",
      mr: "७. आरोग्य सुविधा",
    },
    shortTitle: { en: "Healthcare", mr: "आरोग्य सुविधा" },
    description: {
      en: "Primary Health Center (PHC), Sub-centers, ASHA workers, ambulance access, and local medical services.",
      mr: "प्राथमिक आरोग्य केंद्र, उपकेंद्र, आशा सेविका, रुग्णवाहिका सेवा व स्थानिक आरोग्य सोयी.",
    },
    cloudinaryFolder: "healthcare",
    fields: [
      {
        key: "phc_available",
        label: { en: "Health Facility in Village", mr: "गावातील आरोग्य केंद्र प्रकार" },
        type: "select",
        options: [
          { value: "phc", label: { en: "Primary Health Center (PHC)", mr: "प्राथमिक आरोग्य केंद्र" } },
          { value: "sub_center", label: { en: "Health Sub-Center", mr: "आरोग्य उपकेंद्र" } },
          { value: "private_clinic", label: { en: "Private Clinics Only", mr: "फक्त खाजगी दवाखाने" } },
          { value: "nearby", label: { en: "Located in Nearby Village", mr: "जवळच्या गावात उपलब्ध" } },
        ],
      },
      { key: "nearest_hospital", label: { en: "Nearest Major Hospital & Distance (km)", mr: "जवळचे मोठे रुग्णालय व अंतर (कि.मी.)" }, type: "text" },
      { key: "asha_workers_count", label: { en: "Number of ASHA Workers", mr: "आशा सेविकांची संख्या" }, type: "number" },
      { key: "medical_stores_count", label: { en: "Number of Medical Stores / Pharmacies", mr: "औषध दुकानांची संख्या" }, type: "number" },
      { key: "veterinary_center", label: { en: "Veterinary Clinic / Animal Health Facility", mr: "पशुवैद्यकीय दवाखाना माहिती" }, type: "text" },
      {
        key: "health_facilities_list",
        label: { en: "Health Centers / Clinics Directory", mr: "आरोग्य केंद्रे / दवाखाने यादी" },
        type: "repeatable",
        subFields: [
          { key: "name", label: { en: "Center / Clinic Name", mr: "केंद्राचे नाव" }, type: "text" },
          { key: "doctor_staff", label: { en: "Doctor / CHO Name", mr: "डॉक्टर / आरोग्य अधिकारी" }, type: "text" },
          { key: "timings", label: { en: "OPD Timings", mr: "वेळ" }, type: "text" },
          { key: "contact", label: { en: "Contact Number", mr: "संपर्क क्रमांक" }, type: "tel" },
        ],
      },
      {
        key: "healthcare_photos",
        label: { en: "PHC / Health Sub-Center Photos", mr: "आरोग्य केंद्राचे फोटो" },
        type: "file",
        accept: "image",
        multiple: true,
        maxFiles: 4,
        descriptor: "health-center",
      },
    ],
  },
  {
    number: 8,
    key: "government_schemes",
    title: {
      en: "8. Government Schemes",
      mr: "८. शासकीय योजना व अंमलबजावणी",
    },
    shortTitle: { en: "Gov Schemes", mr: "शासकीय योजना" },
    description: {
      en: "Active Central and State government welfare schemes implemented in the Gram Panchayat.",
      mr: "ग्रामपंचायत क्षेत्रात राबविल्या जाणाऱ्या केंद्र व राज्य शासनाच्या विविध योजना.",
    },
    cloudinaryFolder: "development-works",
    fields: [
      { key: "flagship_schemes_summary", label: { en: "Major Active Schemes (PMAY-G, MGNREGA, JJM, SBM, PM-KISAN, etc.)", mr: "प्रमुख कार्यरत योजना (आवास योजना, मनरेगा, जल जीवन, स्वच्छ भारत, इ.)" }, type: "textarea" },
      {
        key: "schemes_list",
        label: { en: "Scheme-wise Implementation Details", mr: "योजनानिहाय लाभार्थी तपशील" },
        type: "repeatable",
        subFields: [
          { key: "scheme_name", label: { en: "Scheme Name", mr: "योजनेचे नाव" }, type: "text" },
          { key: "department", label: { en: "Department / Level", mr: "विभाग (केंद्र / राज्य)" }, type: "text" },
          { key: "beneficiaries", label: { en: "Beneficiaries Count", mr: "लाभार्थी संख्या" }, type: "number" },
          {
            key: "status",
            label: { en: "Status", mr: "स्थिती" },
            type: "select",
            options: [
              { value: "active", label: { en: "Active", mr: "सुरू आहे" } },
              { value: "completed", label: { en: "Completed", mr: "पूर्ण" } },
              { value: "proposed", label: { en: "Proposed", mr: "प्रस्तावित" } },
            ],
          },
        ],
      },
      {
        key: "scheme_documents",
        label: { en: "Scheme Summary / Beneficiary Notice PDF (Optional)", mr: "योजना तपशील / यादी PDF (ऐच्छिक)" },
        type: "file",
        accept: "both",
        multiple: true,
        maxFiles: 4,
        descriptor: "scheme-document",
      },
    ],
  },
  {
    number: 9,
    key: "development_works",
    title: {
      en: "9. Development Works and Projects",
      mr: "९. विकासकामे व प्रकल्प",
    },
    shortTitle: { en: "Dev Works", mr: "विकासकामे" },
    description: {
      en: "Completed, ongoing, and proposed infrastructure/village development works with budgets and photos.",
      mr: "गावात पूर्ण झालेली, सुरू असलेली आणि प्रस्तावित विकासकामे व त्यांचा तपशील.",
    },
    cloudinaryFolder: "development-works",
    fields: [
      { key: "completed_works_summary", label: { en: "Key Completed Works (Last 3 Years)", mr: "मागील ३ वर्षांतील पूर्ण झालेली कामे" }, type: "textarea" },
      { key: "ongoing_proposed_works", label: { en: "Ongoing & Future Proposed Projects", mr: "सुरू असलेली व प्रस्तावित विकासकामे" }, type: "textarea" },
      {
        key: "projects_list",
        label: { en: "Project-wise Details", mr: "प्रकल्पनिहाय यादी" },
        type: "repeatable",
        subFields: [
          { key: "project_title", label: { en: "Work / Project Name", mr: "कामाचे नाव" }, type: "text" },
          { key: "funding_source", label: { en: "Funding (15th FC / MGNREGA / State)", mr: "निधीचा स्रोत" }, type: "text" },
          { key: "budget_lakhs", label: { en: "Estimated Cost (₹ Lakhs)", mr: "अंदाजित खर्च (लाख ₹)" }, type: "number" },
          {
            key: "work_status",
            label: { en: "Status", mr: "स्थिती" },
            type: "select",
            options: [
              { value: "completed", label: { en: "Completed", mr: "पूर्ण" } },
              { value: "ongoing", label: { en: "Ongoing", mr: "प्रगतीपथावर" } },
              { value: "planned", label: { en: "Proposed", mr: "प्रस्तावित" } },
            ],
          },
        ],
      },
      {
        key: "development_work_photos",
        label: { en: "Road / Development Work Photos", mr: "रस्ते व विकासकामांचे फोटो" },
        type: "file",
        accept: "image",
        multiple: true,
        maxFiles: 8,
        descriptor: "road-development",
      },
      {
        key: "development_work_reports",
        label: { en: "Work Progress / Budget Report PDF (Optional)", mr: "विकासकामे अहवाल PDF (ऐच्छिक)" },
        type: "file",
        accept: "pdf",
        multiple: true,
        maxFiles: 3,
        descriptor: "work-report",
      },
    ],
  },
  {
    number: 10,
    key: "agriculture_economy",
    title: {
      en: "10. Agriculture and Village Economy",
      mr: "१०. शेती व ग्राम अर्थव्यवस्था",
    },
    shortTitle: { en: "Agriculture", mr: "शेती व अर्थव्यवस्था" },
    description: {
      en: "Major crops, irrigation, dairy, Self-Help Groups (SHGs), cooperative societies, and weekly markets.",
      mr: "प्रमुख पिके, सिंचन, दुग्धव्यवसाय, महिला बचत गट, सहकारी संस्था व आठवडी बाजार.",
    },
    cloudinaryFolder: "development-works",
    fields: [
      { key: "primary_occupation", label: { en: "Primary Occupations", mr: "मुख्य व्यवसाय" }, type: "text", placeholder: { en: "e.g., Agriculture, Dairy, Poultry, Handloom", mr: "उदा. शेती, दुग्धव्यवसाय, कुक्कुटपालन" } },
      { key: "cultivable_land_hectares", label: { en: "Total Cultivable Land (Hectares)", mr: "एकूण लागवडीखालील क्षेत्र (हेक्टर)" }, type: "number" },
      { key: "major_crops", label: { en: "Major Crops (Kharif & Rabi)", mr: "प्रमुख पिके (खरीप व रब्बी)" }, type: "textarea" },
      { key: "irrigation_sources", label: { en: "Irrigation Sources", mr: "सिंचनाचे स्रोत (कालवा / विहीर / ठिबक)" }, type: "text" },
      { key: "shg_count", label: { en: "Number of Women Self-Help Groups (SHGs)", mr: "महिला बचत गटांची संख्या" }, type: "number" },
      { key: "weekly_bazaar_day", label: { en: "Weekly Market Day & Location", mr: "आठवडी बाजाराचा वार व ठिकाण" }, type: "text" },
      { key: "banks_cooperatives", label: { en: "Banks / Credit Societies / Dairy Societies", mr: "बँका / विविध कार्यकारी सोसायटी / दूध डेअरी" }, type: "textarea" },
      {
        key: "economy_photos",
        label: { en: "Agriculture / SHG / Market Photos", mr: "शेती / बचत गट / स्थानिक बाजार फोटो" },
        type: "file",
        accept: "image",
        multiple: true,
        maxFiles: 5,
        descriptor: "agriculture-economy",
      },
    ],
  },
  {
    number: 11,
    key: "religious_tourism",
    title: {
      en: "11. Religious Places and Tourism",
      mr: "११. धार्मिक स्थळे व पर्यटन",
    },
    shortTitle: { en: "Tourism", mr: "धार्मिक व पर्यटन" },
    description: {
      en: "Temples, mosques, viharas, forts, natural spots, annual fairs (Yatra/Utsav), and visitor info.",
      mr: "मंदिरे, मस्जिद, विहार, गड-किल्ले, निसर्गरम्य ठिकाणे, वार्षिक यात्रा व उत्सवांची माहिती.",
    },
    cloudinaryFolder: "tourism",
    fields: [
      { key: "annual_fairs_details", label: { en: "Annual Fairs / Yatra / Village Festivals", mr: "वार्षिक जत्रा / यात्रा / ग्रामोत्सव माहिती" }, type: "textarea" },
      { key: "visitor_facilities", label: { en: "Visitor / Pilgrim Facilities Available", mr: "पर्यटक / भाविकांसाठी उपलब्ध सुविधा" }, type: "textarea" },
      {
        key: "places_list",
        label: { en: "Religious & Tourist Places List", mr: "धार्मिक व पर्यटन स्थळांची यादी" },
        type: "repeatable",
        subFields: [
          { key: "place_name", label: { en: "Place Name", mr: "स्थळाचे नाव" }, type: "text" },
          {
            key: "category",
            label: { en: "Type", mr: "प्रकार" },
            type: "select",
            options: [
              { value: "religious", label: { en: "Religious Place", mr: "धार्मिक स्थळ" } },
              { value: "historical", label: { en: "Historical / Monument", mr: "ऐतिहासिक स्थळ" } },
              { value: "nature", label: { en: "Nature / Lake / Waterfall", mr: "निसर्ग पर्यटन" } },
            ],
          },
          { key: "description", label: { en: "Short Description", mr: "थोडक्यात माहिती" }, type: "textarea" },
        ],
      },
      {
        key: "tourism_photos",
        label: { en: "Temples & Tourist Spot Photos", mr: "मंदिरे व पर्यटन स्थळांचे फोटो" },
        type: "file",
        accept: "image",
        multiple: true,
        maxFiles: 8,
        descriptor: "tourist-spot",
      },
    ],
  },
  {
    number: 12,
    key: "awards_achievements",
    title: {
      en: "12. Awards and Achievements",
      mr: "१२. पुरस्कार व विशेष कामगिरी",
    },
    shortTitle: { en: "Awards", mr: "पुरस्कार व यश" },
    description: {
      en: "State, National, or District recognitions such as Sant Gadge Baba Swachhata Abhiyan, Nirmal Gram, ISO, etc.",
      mr: "संत गाडगेबाबा ग्रामस्वच्छता अभियान, निर्मल ग्राम, स्मार्ट व्हिलेज, ISO व इतर पुरस्कार.",
    },
    cloudinaryFolder: "gallery",
    fields: [
      { key: "achievements_highlight", label: { en: "Special Village Achievements / Initiatives", mr: "गावाचे विशेष उपक्रम व यशोगाथा" }, type: "textarea" },
      {
        key: "awards_list",
        label: { en: "Awards & Recognitions List", mr: "पुरस्कार व सन्मानांची यादी" },
        type: "repeatable",
        subFields: [
          { key: "award_name", label: { en: "Award / Certification Name", mr: "पुरस्काराचे नाव" }, type: "text" },
          { key: "awarding_body", label: { en: "Awarded By", mr: "पुरस्कार देणारी संस्था" }, type: "text" },
          { key: "year", label: { en: "Year", mr: "वर्ष" }, type: "text" },
          { key: "remarks", label: { en: "Details", mr: "तपशील" }, type: "text" },
        ],
      },
      {
        key: "award_certificates",
        label: { en: "Award Certificates / Trophy Photos", mr: "पुरस्कार प्रमाणपत्र / ट्रॉफीचे फोटो" },
        type: "file",
        accept: "both",
        multiple: true,
        maxFiles: 6,
        descriptor: "award-certificate",
      },
    ],
  },
  {
    number: 13,
    key: "media_social",
    title: {
      en: "13. Photographs, Videos and Social Media",
      mr: "१३. छायाचित्रे, व्हिडिओ व सोशल मीडिया",
    },
    shortTitle: { en: "Media & Gallery", mr: "फोटो व सोशल मीडिया" },
    description: {
      en: "Social media links, YouTube video links, and high-resolution village gallery images for the website.",
      mr: "अधिकृत सोशल मीडिया लिंक्स, युट्यूब व्हिडिओ आणि संकेतस्थळ गॅलरीसाठी गावाचे सुंदर फोटो.",
    },
    cloudinaryFolder: "gallery",
    fields: [
      { key: "youtube_url", label: { en: "YouTube Channel / Village Video Link", mr: "युट्यूब चॅनेल / व्हिडिओ लिंक" }, type: "url" },
      { key: "facebook_url", label: { en: "Facebook Page URL", mr: "फेसबुक पेज लिंक" }, type: "url" },
      { key: "instagram_url", label: { en: "Instagram Profile URL", mr: "इंस्टाग्राम प्रोफाइल लिंक" }, type: "url" },
      { key: "other_social_links", label: { en: "Other Media / WhatsApp Channel Info", mr: "इतर सोशल मीडिया / व्हॉट्सअॅप चॅनेल माहिती" }, type: "textarea" },
      {
        key: "gallery_photos",
        label: { en: "Village Gallery Photos (Scenic, Gram Sabha, Events)", mr: "गाव गॅलरी फोटो (निसर्ग, ग्रामसभा, कार्यक्रम)" },
        type: "file",
        accept: "image",
        multiple: true,
        maxFiles: 12,
        descriptor: "village-gallery",
      },
    ],
  },
  {
    number: 14,
    key: "citizen_services",
    title: {
      en: "14. Citizen Services and Online Applications",
      mr: "१४. नागरिक सेवा व ऑनलाइन अर्ज",
    },
    shortTitle: { en: "Citizen Services", mr: "नागरिक सेवा" },
    description: {
      en: "Certificates, tax payment methods, Aaple Sarkar / CSC center details, and RTI / grievance information.",
      mr: "विविध दाखले, कर भरणा पद्धत, आपले सरकार / महा-ई-सेवा केंद्र व माहिती अधिकार तपशील.",
    },
    cloudinaryFolder: "documents",
    fields: [
      { key: "csc_center_details", label: { en: "Aaple Sarkar / CSC / Maha-e-Seva Kendra Details", mr: "आपले सरकार / महा-ई-सेवा केंद्राची माहिती" }, type: "textarea" },
      { key: "tax_payment_modes", label: { en: "House & Water Tax Payment Modes (UPI / QR / Office)", mr: "घरपट्टी व पाणीपट्टी भरणा पद्धत" }, type: "text" },
      { key: "rti_officer_details", label: { en: "Public Information Officer (RTI) Name & Contact", mr: "जनमाहिती अधिकारी (RTI) नाव व संपर्क" }, type: "text" },
      {
        key: "services_list",
        label: { en: "Citizen Services Offered", mr: "उपलब्ध नागरिक सेवा यादी" },
        type: "repeatable",
        subFields: [
          { key: "service_name", label: { en: "Certificate / Service Name", mr: "सेवा / दाखल्याचे नाव" }, type: "text" },
          { key: "required_docs", label: { en: "Required Documents", mr: "आवश्यक कागदपत्रे" }, type: "text" },
          { key: "fee_rs", label: { en: "Fee (₹)", mr: "शुल्क (₹)" }, type: "text" },
          { key: "timeline_days", label: { en: "Time Limit (Days)", mr: "कालावधी (दिवस)" }, type: "text" },
        ],
      },
      {
        key: "citizen_charter_document",
        label: { en: "Citizen Charter / Fee Schedule PDF", mr: "नागरिक सनद / शुल्क दरपत्रक PDF" },
        type: "file",
        accept: "both",
        multiple: true,
        maxFiles: 3,
        descriptor: "citizen-charter",
      },
    ],
  },
  {
    number: 15,
    key: "contacts_helplines",
    title: {
      en: "15. Contact Details and Emergency Helplines",
      mr: "१५. संपर्क तपशील व आपत्कालीन हेल्पलाइन",
    },
    shortTitle: { en: "Helplines", mr: "संपर्क व हेल्पलाइन" },
    description: {
      en: "Office hours, Talathi, Police Station, Ambulance, Electricity Board, and local emergency numbers.",
      mr: "कार्यालयीन वेळ, तलाठी, पोलीस स्टेशन, रुग्णवाहिका, महावितरण व आपत्कालीन क्रमांक.",
    },
    cloudinaryFolder: "documents",
    fields: [
      { key: "office_timings", label: { en: "GP Office Working Days & Hours", mr: "कार्यालयीन कामाचे दिवस व वेळ" }, type: "text", placeholder: { en: "e.g., Mon-Sat, 9:45 AM - 6:15 PM", mr: "उदा. सोमवार ते शनिवार, सकाळी ९:४५ ते सायं. ६:१५" } },
      { key: "office_phone", label: { en: "Office Landline / Helpline Phone", mr: "कार्यालयीन दूरध्वनी क्रमांक" }, type: "tel" },
      { key: "police_station_contact", label: { en: "Nearest Police Station Name & Number", mr: "जवळचे पोलीस स्टेशन नाव व क्रमांक" }, type: "text" },
      { key: "ambulance_contact", label: { en: "Ambulance / Health Helpline (108 / Local)", mr: "रुग्णवाहिका क्रमांक (१०८ / स्थानिक)" }, type: "text" },
      { key: "fire_brigade_contact", label: { en: "Fire Brigade Helpline", mr: "अग्निशमन दल संपर्क" }, type: "text" },
      { key: "electricity_helpline", label: { en: "Electricity / MSEDCL Helpline", mr: "महावितरण / वीज तक्रार क्रमांक" }, type: "text" },
      { key: "talathi_contact", label: { en: "Talathi Name & Mobile", mr: "तलाठी नाव व मोबाईल" }, type: "text" },
      { key: "panchayat_samiti_contact", label: { en: "Taluka Panchayat Samiti Contact", mr: "तालुका पंचायत समिती संपर्क" }, type: "text" },
      {
        key: "helpline_directory_file",
        label: { en: "Helpline Directory / Contact Card (Optional)", mr: "हेल्पलाइन संपर्क पत्रक (ऐच्छिक)" },
        type: "file",
        accept: "both",
        descriptor: "helpline-directory",
      },
    ],
  },
  {
    number: 16,
    key: "declaration_documents",
    title: {
      en: "16. Final Declaration and Supporting Documents",
      mr: "१६. अंतिम घोषणापत्र व सहाय्यक कागदपत्रे",
    },
    shortTitle: { en: "Declaration", mr: "अंतिम घोषणापत्र" },
    description: {
      en: "Upload signed declaration/Gram Sabha resolution and confirm official authorization to publish this data on the Gram Panchayat website.",
      mr: "स्वाक्षरी केलेले घोषणापत्र / ग्रामसभा ठराव अपलोड करा आणि संकेतस्थळावर माहिती प्रसिद्ध करण्यास संमती द्या.",
    },
    cloudinaryFolder: "documents",
    fields: [
      {
        key: "authorized_signatory_name",
        label: { en: "Authorized Signatory Name (Sarpanch / Gram Sevak)", mr: "अधिकृत स्वाक्षरीकर्त्याचे नाव (सरपंच / ग्रामसेवक)" },
        type: "text",
        required: true,
      },
      {
        key: "authorized_signatory_designation",
        label: { en: "Signatory Designation", mr: "स्वाक्षरीकर्त्याचे पदनाम" },
        type: "select",
        required: true,
        options: [
          { value: "sarpanch", label: { en: "Sarpanch", mr: "सरपंच" } },
          { value: "gram_sevak", label: { en: "Gram Sevak / VDO", mr: "ग्रामसेवक / ग्रामविकास अधिकारी" } },
          { value: "administrator", label: { en: "Administrator / Authorized Officer", mr: "प्रशासक / अधिकृत अधिकारी" } },
        ],
      },
      {
        key: "verification_date",
        label: { en: "Verification Date", mr: "पडताळणी दिनांक" },
        type: "date",
      },
      {
        key: "final_remarks",
        label: { en: "Additional Instructions for Website Team", mr: "संकेतस्थळ टीमसाठी विशेष सूचना (असल्यास)" },
        type: "textarea",
      },
      {
        key: "signed_declaration_pdf",
        label: { en: "Signed Declaration / Authorization Letter (PDF/Image)", mr: "स्वाक्षरी केलेले घोषणापत्र / संमती पत्र (PDF/फोटो)" },
        type: "file",
        accept: "both",
        descriptor: "signed-declaration",
      },
      {
        key: "supporting_documents",
        label: { en: "Gram Sabha Resolution / Additional Supporting Documents", mr: "ग्रामसभा ठराव / इतर सहाय्यक कागदपत्रे" },
        type: "file",
        accept: "both",
        multiple: true,
        maxFiles: 6,
        descriptor: "supporting-document",
      },
      {
        key: "declaration_confirmed",
        label: {
          en: "I hereby declare that all information and files submitted above are true, verified by the Gram Panchayat, and authorized for developing the official Gram Panchayat website.",
          mr: "मी घोषित करतो/करते की वर दिलेली सर्व माहिती व अपलोड केलेली कागदपत्रे सत्य असून ग्रामपंचायतीच्या अधिकृत संकेतस्थळासाठी प्रसिद्ध करण्यास संमती आहे.",
        },
        type: "checkbox",
        required: true,
      },
    ],
  },
];

export const SECTION_BY_KEY = Object.fromEntries(
  FORM_SECTIONS.map((section) => [section.key, section])
);
