export type Language = "en" | "mr";

export interface BilingualText {
  en: string;
  mr: string;
}

export function t(text: BilingualText, lang: Language): string {
  return lang === "mr" ? text.mr : text.en;
}

export const UI_TEXT = {
  portalTitle: {
    en: "Gram Panchayat Information Collection Portal",
    mr: "ग्रामपंचायत माहिती संकलन पोर्टल",
  },
  portalSubtitle: {
    en: "Official Village Website Development Data Portal",
    mr: "अधिकृत ग्रामपंचायत संकेतस्थळ विकास माहिती प्रणाली",
  },
  publicFormBadge: {
    en: "Public Official Submission Form • No Login Required",
    mr: "सार्वजनिक अधिकृत माहिती अर्ज • लॉगिन आवश्यक नाही",
  },
  startNewSubmission: {
    en: "Start New Submission",
    mr: "नवीन माहिती नोंदणी सुरू करा",
  },
  resumeSubmission: {
    en: "Resume Saved / Correction Form",
    mr: "जतन केलेला / दुरुस्ती अर्ज पुन्हा सुरू करा",
  },
  adminPortalLink: {
    en: "Admin Portal",
    mr: "प्रशासन डॅशबोर्ड",
  },
  languageToggleLabel: {
    en: "मराठी",
    mr: "English",
  },
  stepOf: {
    en: "Step {current} of {total}",
    mr: "पायरी {current} / {total}",
  },
  saveProgress: {
    en: "Save Progress",
    mr: "माहिती जतन करा",
  },
  saving: {
    en: "Saving...",
    mr: "जतन करत आहे...",
  },
  savedSuccess: {
    en: "Progress saved! Keep your Submission ID and Resume Code safe.",
    mr: "माहिती जतन झाली! तुमचा नोंदणी क्रमांक आणि रेझ्युमे कोड सुरक्षित ठेवा.",
  },
  previousStep: {
    en: "Previous",
    mr: "मागील",
  },
  nextStep: {
    en: "Save & Next",
    mr: "जतन करा आणि पुढे जा",
  },
  submitFinal: {
    en: "Submit Gram Panchayat Information",
    mr: "ग्रामपंचायत माहिती अंतिम सबमिट करा",
  },
  submitting: {
    en: "Submitting...",
    mr: "सबमिट करत आहे...",
  },
  optionalFieldHint: {
    en: "Non-mandatory fields may be left blank if not applicable.",
    mr: "अनिवार्य नसलेली माहिती लागू नसल्यास रिकामी ठेवू शकता.",
  },
  requiredMark: {
    en: "Required",
    mr: "आवश्यक",
  },
  addEntry: {
    en: "Add Entry",
    mr: "नवीन नोंद जोडा",
  },
  removeEntry: {
    en: "Remove",
    mr: "काढून टाका",
  },
  uploadFile: {
    en: "Choose File(s)",
    mr: "फाईल निवडा",
  },
  uploading: {
    en: "Uploading...",
    mr: "अपलोड होत आहे...",
  },
  uploadHintImagePdf: {
    en: "Allowed: JPG, JPEG, PNG, WEBP (max 5 MB) or PDF (max 10 MB)",
    mr: "परवानगी: JPG, JPEG, PNG, WEBP (कमाल ५ MB) किंवा PDF (कमाल १० MB)",
  },
  submissionNumberLabel: {
    en: "Submission ID",
    mr: "नोंदणी क्रमांक",
  },
  resumeCodeLabel: {
    en: "Resume Code",
    mr: "रेझ्युमे कोड",
  },
  copyDetails: {
    en: "Copy Reference Details",
    mr: "संदर्भ तपशील कॉपी करा",
  },
  captchaLabel: {
    en: "Security Verification",
    mr: "सुरक्षा पडताळणी",
  },
  captchaPlaceholder: {
    en: "Enter answer",
    mr: "उत्तर लिहा",
  },
  refreshCaptcha: {
    en: "Refresh",
    mr: "नवीन कोड",
  },
  confirmationHeading: {
    en: "Gram Panchayat Information Submitted Successfully!",
    mr: "ग्रामपंचायत माहिती यशस्वीरित्या सादर झाली!",
  },
  confirmationSubheading: {
    en: "Thank you. Our website development team will review your submission shortly.",
    mr: "धन्यवाद. आमची संकेतस्थळ विकास टीम लवकरच तुमच्या अर्जाची तपासणी करेल.",
  },
  printReceipt: {
    en: "Print Receipt",
    mr: "पावती प्रिंट करा",
  },
  startAnother: {
    en: "Submit Another Gram Panchayat",
    mr: "दुसऱ्या ग्रामपंचायतीची माहिती भरा",
  },
  correctionNoticeTitle: {
    en: "Corrections / Additional Information Requested by Admin",
    mr: "प्रशासनाकडून दुरुस्ती / अतिरिक्त माहितीची विनंती",
  },
} as const;
