export const supportedLanguages = [
  { code: "en", label: "English", speechLocale: "en-IN", sttName: "English" },
  { code: "hi", label: "हिन्दी", speechLocale: "hi-IN", sttName: "Hindi" },
] as const;

export type Language = (typeof supportedLanguages)[number]["code"];

export const languageCodes = supportedLanguages.map((item) => item.code) as [Language, ...Language[]];

export function isSupportedLanguage(value: unknown): value is Language {
  return typeof value === "string" && supportedLanguages.some((item) => item.code === value);
}

export function getLanguageMeta(code: Language) {
  return supportedLanguages.find((item) => item.code === code) ?? supportedLanguages[0];
}

export type TranslationStrings = {
  language: string;
  title: string;
  subtitle: string;
  greeting: string;
  speak: string;
  stop: string;
  listening: string;
  thinking: string;
  speaking: string;
  ready: string;
  type: string;
  placeholder: string;
  send: string;
  search: string;
  on: string;
  off: string;
  soundOn: string;
  soundOff: string;
  voiceReplies: string;
  preview: string;
  previewHint: string;
  required: string;
  optional: string;
  connect: string;
  connected: string;
  connecting: string;
  signOut: string;
  signInPrompt: string;
  loginToUse: string;
  darkTheme: string;
  lightTheme: string;
  publicLabel: string;
  publicHint: string;
  collectEmail: string;
  collectEmailHint: string;
  create: string;
  save: string;
  creating: string;
  saving: string;
  change: string;
  back: string;
  done: string;
  success: string;
  saved: string;
  open: string;
  copy: string;
  copied: string;
  newForm: string;
  linkWarning: string;
  missingMic: string;
  voiceError: string;
  retry: string;
  linkManual: string;
  editPartial: string;
  private: string;
  privateLoggedOut: string;
  previewButton: string;
  options: string;
  sources: string;
  searchHelp: string;
  connectionFailed: string;
  reconnect: string;
  removeEmail: string;
  invalidEmails: string;
  connectContacts: string;
  connectGroups: string;
  showGroups: string;
  hideGroups: string;
  moreGroups: string;
  lookupLoading: string;
  lookupUnavailable: string;
  noContacts: string;
  noGroups: string;
  types: { SHORT_TEXT: string; PARAGRAPH: string; RADIO: string; CHECKBOX: string };
  existing: string;
  chooseExisting: string;
  openExisting: string;
  newFormMode: string;
  restricted: string;
  specificPeople: string;
  group: string;
  anyoneLink: string;
  emails: string;
  groupEmail: string;
  loadingForms: string;
  undo: string;
  duplicate: string;
  moveUp: string;
  moveDown: string;
  viewResponses: string;
  linkedSheet: string;
  createSheetHint: string;
  whoCanRespond: string;
  loadedFormPrompt: string;
  creationUncertain: string;
  loadFormFailed: string;
  loadResponsesFailed: string;
  defaultSuggestions: string[];
};

export const translations: Record<Language, TranslationStrings> = {
  en: {
    language: "Language",
    title: "Let’s make your form.",
    subtitle: "Tell me what you need, in your own words.",
    greeting: "Hello! What would you like to make a form for?",
    speak: "Tap to speak",
    stop: "Stop listening",
    listening: "Listening...",
    thinking: "Thinking...",
    speaking: "Speaking...",
    ready: "Ready when you are",
    type: "Or type your message",
    placeholder: "Describe the form you want to make...",
    send: "Send message",
    search: "Search the web",
    on: "On",
    off: "Off",
    soundOn: "Turn sound off",
    soundOff: "Turn sound on",
    voiceReplies: "Read aloud",
    preview: "Your form is ready to review",
    previewHint: "Take a moment to check the questions.",
    required: "Required",
    optional: "Optional",
    connect: "Connect Google account",
    connected: "Connected as",
    connecting: "Connecting...",
    signOut: "Sign out",
    signInPrompt: "Sign in with Google to chat with the assistant and create forms.",
    loginToUse: "Log in to use",
    darkTheme: "Switch to dark mode",
    lightTheme: "Switch to light mode",
    publicLabel: "Anyone with the link can respond",
    publicHint: "Only turn this on if you want to share the form with anyone.",
    collectEmail: "Collect email addresses",
    collectEmailHint: "Google will ask each person to confirm the email address used to sign in. Use this only when you need to know who answered.",
    create: "Yes, create form",
    save: "Save changes",
    creating: "Creating your form...",
    saving: "Saving changes...",
    change: "Change something",
    back: "Back to conversation",
    done: "Your form is ready!",
    success: "Your form has been created in your Google account.",
    saved: "Your changes have been saved in your Google account.",
    open: "Open your form",
    copy: "Copy link to share",
    copied: "Link copied",
    newForm: "Make another form",
    linkWarning: "Your Google account settings may limit who can respond. Check sharing before sending the link.",
    missingMic: "Your browser cannot use the microphone here. You can type instead.",
    voiceError: "Could not hear you. Please try again or type your message.",
    retry: "Something went wrong. Please try again.",
    linkManual: "Copy this link:",
    editPartial: "Open the form that may have been created",
    private: "Your form is saved in your Google account",
    privateLoggedOut: "Your form will be saved in your Google account",
    previewButton: "Review form",
    options: "Choices",
    sources: "Search results",
    searchHelp: "OpenRouter may search the web for this request.",
    connectionFailed: "Could not connect your Google account. Please try again.",
    reconnect: "Please connect your Google account again.",
    removeEmail: "Remove",
    invalidEmails: "Enter up to 50 valid email addresses.",
    connectContacts: "Find people from Google Contacts",
    connectGroups: "Find my Google Groups",
    showGroups: "Show my groups",
    hideGroups: "Hide groups",
    moreGroups: "Load more groups",
    lookupLoading: "Loading...",
    lookupUnavailable: "Could not load results. You can enter an email address instead.",
    noContacts: "No matching contacts found.",
    noGroups: "No matching groups found.",
    types: { SHORT_TEXT: "Short answer", PARAGRAPH: "Long answer", RADIO: "Choose one", CHECKBOX: "Choose more than one" },
    existing: "Edit an existing form",
    chooseExisting: "Choose a form",
    openExisting: "Open selected form",
    newFormMode: "Create a new form",
    restricted: "Restricted",
    specificPeople: "Specific people",
    group: "Google Group",
    anyoneLink: "Anyone with link",
    emails: "Email addresses separated by commas",
    groupEmail: "Google Group email address",
    loadingForms: "Loading forms...",
    undo: "Undo",
    duplicate: "Duplicate",
    moveUp: "Move up",
    moveDown: "Move down",
    viewResponses: "View responses",
    linkedSheet: "Open linked Sheet",
    createSheetHint: "To link a Sheet, open this form's Responses tab and choose Link to Sheets.",
    whoCanRespond: "Who can respond?",
    loadedFormPrompt: "I loaded the existing form. What would you like to change?",
    creationUncertain: "The form may already exist. Please check Google Drive before trying again.",
    loadFormFailed: "Could not load that form.",
    loadResponsesFailed: "Could not load responses.",
    defaultSuggestions: ["Add name and phone number", "Collect email addresses", "Choose who can respond"],
  },
  hi: {
    language: "भाषा",
    title: "आइए, आपका फॉर्म बनाएं।",
    subtitle: "अपनी बात अपने शब्दों में बताएं।",
    greeting: "नमस्ते! आप किस लिए फॉर्म बनाना चाहते हैं?",
    speak: "बोलने के लिए दबाएं",
    stop: "सुनना बंद करें",
    listening: "सुन रहा हूँ...",
    thinking: "सोच रहा हूँ...",
    speaking: "बोल रहा हूँ...",
    ready: "मैं तैयार हूँ",
    type: "या अपना संदेश लिखें",
    placeholder: "बताएं कि आप कैसा फॉर्म बनाना चाहते हैं...",
    send: "संदेश भेजें",
    search: "इंटरनेट पर खोजें",
    on: "चालू",
    off: "बंद",
    soundOn: "आवाज़ बंद करें",
    soundOff: "आवाज़ चालू करें",
    voiceReplies: "आवाज़ में पढ़ें",
    preview: "अपना फॉर्म देख लें",
    previewHint: "कृपया सवालों को ध्यान से देखें।",
    required: "ज़रूरी",
    optional: "वैकल्पिक",
    connect: "Google खाता जोड़ें",
    connected: "जुड़ा हुआ खाता",
    connecting: "जोड़ रहे हैं...",
    signOut: "साइन आउट",
    signInPrompt: "सहायक से बात करने और फॉर्म बनाने के लिए Google से साइन इन करें।",
    loginToUse: "उपयोग करने के लिए लॉग इन करें",
    darkTheme: "डार्क मोड चालू करें",
    lightTheme: "लाइट मोड चालू करें",
    publicLabel: "लिंक वाला कोई भी व्यक्ति जवाब दे सकता है",
    publicHint: "इसे तभी चालू करें जब आप सबके साथ फॉर्म साझा करना चाहते हों।",
    collectEmail: "ईमेल पते लें",
    collectEmailHint: "Google हर व्यक्ति से साइन-इन किया हुआ ईमेल पक्का करने को कहेगा। इसे तभी चालू करें जब आपको जवाब देने वाले का ईमेल चाहिए।",
    create: "हाँ, फॉर्म बनाएं",
    save: "बदलाव सेव करें",
    creating: "आपका फॉर्म बन रहा है...",
    saving: "बदलाव सेव हो रहे हैं...",
    change: "कुछ बदलें",
    back: "बातचीत पर वापस जाएं",
    done: "आपका फॉर्म तैयार है!",
    success: "फॉर्म आपके Google खाते में बन गया है।",
    saved: "आपके बदलाव Google खाते में सेव हो गए हैं।",
    open: "अपना फॉर्म खोलें",
    copy: "साझा करने के लिए लिंक कॉपी करें",
    copied: "लिंक कॉपी हो गया",
    newForm: "एक और फॉर्म बनाएं",
    linkWarning: "आपकी Google सेटिंग तय कर सकती है कि कौन जवाब दे सकता है। लिंक भेजने से पहले शेयरिंग जांचें।",
    missingMic: "इस ब्राउज़र में माइक उपलब्ध नहीं है। आप लिखकर भी बता सकते हैं।",
    voiceError: "आपकी आवाज़ सुन नहीं पाए। फिर कोशिश करें या लिखें।",
    retry: "कुछ गड़बड़ हुई। कृपया फिर कोशिश करें।",
    linkManual: "यह लिंक कॉपी करें:",
    editPartial: "जो फॉर्म बन गया हो उसे खोलें",
    private: "आपका फॉर्म आपके Google खाते में रहेगा",
    privateLoggedOut: "आपका फॉर्म आपके Google खाते में सेव होगा",
    previewButton: "फॉर्म देखें",
    options: "विकल्प",
    sources: "खोज परिणाम",
    searchHelp: "OpenRouter इस अनुरोध के लिए वेब पर खोज कर सकता है।",
    connectionFailed: "Google खाता नहीं जुड़ पाया। कृपया फिर कोशिश करें।",
    reconnect: "कृपया अपना Google खाता फिर से जोड़ें।",
    removeEmail: "हटाएं",
    invalidEmails: "50 तक सही ईमेल पते लिखें।",
    connectContacts: "Google Contacts से लोग खोजें",
    connectGroups: "मेरे Google Groups खोजें",
    showGroups: "मेरे समूह दिखाएं",
    hideGroups: "समूह छिपाएं",
    moreGroups: "और समूह लोड करें",
    lookupLoading: "लोड हो रहा है...",
    lookupUnavailable: "नतीजे लोड नहीं हुए। आप ईमेल पता लिख सकते हैं।",
    noContacts: "कोई मेल खाता संपर्क नहीं मिला।",
    noGroups: "कोई मेल खाता समूह नहीं मिला।",
    types: { SHORT_TEXT: "छोटा जवाब", PARAGRAPH: "लंबा जवाब", RADIO: "एक विकल्प चुनें", CHECKBOX: "एक या अधिक विकल्प चुनें" },
    existing: "मौजूदा फॉर्म बदलें",
    chooseExisting: "फॉर्म चुनें",
    openExisting: "चुना हुआ फॉर्म खोलें",
    newFormMode: "नया फॉर्म बनाएं",
    restricted: "सीमित",
    specificPeople: "चुने हुए लोग",
    group: "Google Group",
    anyoneLink: "लिंक वाला कोई व्यक्ति",
    emails: "कई ईमेल को कॉमा से अलग लिखें",
    groupEmail: "Google Group का ईमेल पता",
    loadingForms: "फॉर्म लोड हो रहे हैं...",
    undo: "वापस करें",
    duplicate: "नकल बनाएं",
    moveUp: "ऊपर भेजें",
    moveDown: "नीचे भेजें",
    viewResponses: "जवाब देखें",
    linkedSheet: "Sheet खोलें",
    createSheetHint: "Sheet जोड़ने के लिए फॉर्म का Responses टैब खोलें और Link to Sheets चुनें।",
    whoCanRespond: "कौन जवाब दे सकता है?",
    loadedFormPrompt: "मैंने मौजूदा फॉर्म लोड कर दिया है। आप क्या बदलना चाहते हैं?",
    creationUncertain: "फॉर्म शायद बन गया है। फिर कोशिश करने से पहले Google Drive में जांचें।",
    loadFormFailed: "फॉर्म लोड नहीं हो पाया।",
    loadResponsesFailed: "जवाब लोड नहीं हो पाए।",
    defaultSuggestions: ["नाम और फ़ोन नंबर जोड़ें", "ईमेल पता लें", "साझा करने के तरीके चुनें"],
  },
};
