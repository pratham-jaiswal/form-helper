import type { FormSpec } from "./form-spec";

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
  speakShort: string;
  stop: string;
  stopShort: string;
  listening: string;
  processing: string;
  thinking: string;
  speaking: string;
  ready: string;
  type: string;
  placeholder: string;
  send: string;
  search: string;
  searchShort: string;
  on: string;
  off: string;
  soundOn: string;
  soundOff: string;
  voiceReplies: string;
  voiceRepliesShort: string;
  preview: string;
  previewHint: string;
  required: string;
  optional: string;
  connect: string;
  connected: string;
  connecting: string;
  signOut: string;
  signInPrompt: string;
  inviteOnlyNote: string;
  loginToUse: string;
  darkTheme: string;
  lightTheme: string;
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
  micPermissionDenied: string;
  noMicrophone: string;
  deviceInUse: string;
  suggestedReplies: string;
  dismiss: string;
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
  openExistingShort: string;
  restricted: string;
  specificPeople: string;
  group: string;
  anyoneLink: string;
  emails: string;
  groupEmail: string;
  undo: string;
  duplicate: string;
  moveUp: string;
  moveDown: string;
  viewResponses: string;
  linkedSheet: string;
  newChat: string;
  clearChatPrompt: string;
  clearChatConfirm: string;
  cancel: string;
  createSheetHint: string;
  whoCanRespond: string;
  loadedFormPrompt: string;
  creationUncertain: string;
  loadFormFailed: string;
  loadResponsesFailed: string;
  defaultSuggestions: string[];
  loggedOutDemos: Array<{ userPrompt: string; assistantReply: string; draft: FormSpec }>;
  deleteQuestion: string;
  editQuestion: string;
  doneEditing: string;
  questionTitleLabel: string;
  requiredQuestion: string;
  optionsLabel: string;
  sharingConfirmedPrivate: string;
  anonymousResponse: string;
  noAnswer: string;
  footerSupport: string;
  agentSharing: {
    personalNoGroup: string;
    matchedContacts: string;
    missingContact: string;
    ambiguousContact: string;
    groupLookupFailed: string;
    ambiguousGroup: string;
    missingGroupWithAvailable: string;
    missingGroup: string;
  };
  nav: {
    home: string;
    about: string;
    privacy: string;
    terms: string;
    contact: string;
    backToHome: string;
    siteNav: string;
    mobileNav: string;
    menu: string;
    close: string;
  };
  pages: {
    englishGovernsNote?: string;
    about: {
      title: string;
      lead: string;
      featuresHeading: string;
      features: { title: string; body: string }[];
      privacyHeading: string;
      privacyBodyPrefix: string;
      privacyLink: string;
      privacyBodyMid: string;
      termsLink: string;
      privacyBodySuffix: string;
      creatorHeading: string;
      creatorPrefix: string;
      patreonLink: string;
      creatorMid: string;
      contactLink: string;
      creatorSuffix: string;
    };
    privacy: {
      title: string;
      lead: string;
      operatorHeading: string;
      sections: { heading: string; paragraphs?: string[]; items?: { label: string; body: string }[] }[];
      contactPromptPrefix: string;
      contactLink: string;
      contactPromptSuffix: string;
      childrenHeading: string;
      childrenPrefix: string;
      childrenContactLink: string;
      childrenSuffix: string;
      lastUpdatedLabel: string;
      lastUpdatedDate: string;
    };
    terms: {
      title: string;
      lead: string;
      sections: { heading: string; body: string }[];
      lastUpdatedLabel: string;
      lastUpdatedDate: string;
    };
    contact: {
      title: string;
      lead: string;
      emailLabel: string;
      sourceCodeLabel: string;
      sourceCodeLink: string;
      issuesLabel: string;
      issuesLink: string;
      patreonLabel: string;
      patreonLink: string;
      maintainerHeading: string;
      maintainerBodyPrefix: string;
      privacyLink: string;
      maintainerBodySuffix: string;
    };
  };
};

export const translations: Record<Language, TranslationStrings> = {
  en: {
    language: "Language",
    title: "Let’s make your form.",
    subtitle: "Tell me what you need, in your own words.",
    greeting: "Hello! What would you like to make a form for?",
    speak: "Tap to speak",
    speakShort: "Speak",
    stop: "Stop listening",
    stopShort: "Stop",
    listening: "Listening...",
    processing: "Processing...",
    thinking: "Thinking...",
    speaking: "Speaking...",
    ready: "Ready when you are",
    type: "Or type your message",
    placeholder: "Describe the form you want to make...",
    send: "Send message",
    search: "Search the web",
    searchShort: "Web",
    on: "On",
    off: "Off",
    soundOn: "Turn sound off",
    soundOff: "Turn sound on",
    voiceReplies: "Read aloud",
    voiceRepliesShort: "Voice",
    preview: "Your form is ready to review",
    previewHint: "Take a moment to check the questions.",
    required: "Required",
    optional: "Optional",
    connect: "Connect Google account",
    connected: "Connected as",
    connecting: "Connecting...",
    signOut: "Sign out",
    signInPrompt: "Sign in with Google to chat with the assistant and create forms.",
    inviteOnlyNote: "FormHelper is currently invite-only. If you are unable to sign in, your Google account may not have access yet.",
    loginToUse: "Log in to use",
    darkTheme: "Switch to dark mode",
    lightTheme: "Switch to light mode",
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
    micPermissionDenied: "Microphone permission denied. Please allow microphone access in your browser and device settings.",
    noMicrophone: "No microphone found on this device.",
    deviceInUse: "Your account is currently in use on another device. Please use one device at a time.",
    suggestedReplies: "Suggested replies",
    dismiss: "Dismiss",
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
    openExistingShort: "Open",
    restricted: "Only you",
    specificPeople: "Specific people",
    group: "Google Group",
    anyoneLink: "Anyone with link",
    emails: "Email addresses separated by commas",
    groupEmail: "Google Group email address",
    undo: "Undo",
    duplicate: "Duplicate",
    moveUp: "Move up",
    moveDown: "Move down",
    viewResponses: "View responses",
    linkedSheet: "Open linked Sheet",
    newChat: "New chat",
    clearChatPrompt: "Clear this chat and start fresh?",
    clearChatConfirm: "Clear chat",
    cancel: "Cancel",
    createSheetHint: "To link a Sheet, open this form's Responses tab and choose Link to Sheets.",
    whoCanRespond: "Who can respond?",
    loadedFormPrompt: "I loaded the existing form. What would you like to change?",
    creationUncertain: "The form may already exist. Please check Google Drive before trying again.",
    loadFormFailed: "Could not load that form.",
    loadResponsesFailed: "Could not load responses.",
    defaultSuggestions: ["Add name and phone number", "Collect email addresses", "Choose who can respond"],
    loggedOutDemos: [
      {
        userPrompt: "Create a workshop feedback form with participant name, a 1-5 overall rating, favorite session, and suggestions.",
        assistantReply: "I drafted a 4-question Workshop Feedback Form. Review the preview on the right or ask for changes.",
        draft: {
          title: "Workshop Feedback Form",
          description: "Share your thoughts to help us improve future workshops.",
          collectEmail: false,
          items: [
            {
              title: "Your name",
              type: "SHORT_TEXT",
              required: true,
            },
            {
              title: "How would you rate the overall workshop?",
              type: "RADIO",
              required: true,
              options: ["1 - Poor", "2 - Fair", "3 - Good", "4 - Very good", "5 - Excellent"],
            },
            {
              title: "Which session was your favorite?",
              type: "RADIO",
              required: true,
              options: ["Opening Keynote", "Hands-on Lab", "Live Q&A Panel"],
            },
            {
              title: "What could we improve for next time?",
              type: "PARAGRAPH",
              required: false,
            },
          ],
        },
      },
      {
        userPrompt: "Build an event RSVP form collecting emails, full name, attendance status, meal preference, and dietary notes.",
        assistantReply: "Here is your Event RSVP Form with email collection enabled and 4 questions ready to review.",
        draft: {
          title: "Event RSVP",
          description: "Please let us know if you can join us and share your meal preference.",
          collectEmail: true,
          items: [
            {
              title: "Full name",
              type: "SHORT_TEXT",
              required: true,
            },
            {
              title: "Will you be attending?",
              type: "RADIO",
              required: true,
              options: ["Yes, I will attend", "No, I cannot make it"],
            },
            {
              title: "Meal preference",
              type: "RADIO",
              required: false,
              options: ["Vegetarian", "Vegan", "Non-vegetarian"],
            },
            {
              title: "Allergies or dietary notes",
              type: "PARAGRAPH",
              required: false,
            },
          ],
        },
      },
      {
        userPrompt: "Make a job application form with email collection, full name, portfolio or LinkedIn URL, role interest, and a short pitch.",
        assistantReply: "I put together a Job Application Form with email collection and 4 structured questions.",
        draft: {
          title: "Job Application",
          description: "Tell us about your background and the role you are applying for.",
          collectEmail: true,
          items: [
            {
              title: "Full name",
              type: "SHORT_TEXT",
              required: true,
            },
            {
              title: "Portfolio or LinkedIn URL",
              type: "SHORT_TEXT",
              required: true,
            },
            {
              title: "Which role are you applying for?",
              type: "RADIO",
              required: true,
              options: ["Frontend Engineer", "Product Designer", "Full-Stack Engineer"],
            },
            {
              title: "Why are you a strong fit for this role?",
              type: "PARAGRAPH",
              required: true,
            },
          ],
        },
      },
    ],
    deleteQuestion: "Delete",
    editQuestion: "Edit",
    doneEditing: "Done",
    questionTitleLabel: "Question text",
    requiredQuestion: "Required",
    optionsLabel: "Options (one per line)",
    sharingConfirmedPrivate: "Restricted sharing is active as you chose.",
    anonymousResponse: "Anonymous response",
    noAnswer: "No answer",
    footerSupport: "Support Me",
    agentSharing: {
      personalNoGroup: "Personal Google accounts don't have Google Groups. Would you like to share with Only you, Specific people, or Anyone with link instead?",
      matchedContacts: "Matched {names}.",
      missingContact: "I couldn't find a saved contact for {name} — please provide their email address.",
      ambiguousContact: "Multiple contacts matched \"{query}\": {matches}. Please pick which one(s) to include.",
      groupLookupFailed: "I couldn't look up your Google Groups for \"{query}\" — please provide the group's email address.",
      ambiguousGroup: "Multiple Google Groups matched \"{query}\": {matches}. Please pick which group to share with.",
      missingGroupWithAvailable: "I couldn't find a Google Group matching \"{query}\". Available groups: {groups}. Please pick one or provide the group's email address.",
      missingGroup: "I couldn't find a Google Group matching \"{query}\" — please provide the group's email address.",
    },
    nav: {
      home: "Home",
      about: "About",
      privacy: "Privacy",
      terms: "Terms",
      contact: "Contact",
      backToHome: "Back to FormHelper",
      siteNav: "Site navigation",
      mobileNav: "Mobile navigation",
      menu: "Menu",
      close: "Close",
    },
    pages: {
      about: {
        title: "About FormHelper",
        lead: "FormHelper is a simple AI assistant that helps you create, edit, and share Google Forms using everyday conversation or your voice.",
        featuresHeading: "What you can do",
        features: [
          { title: "Build by chat or voice:", body: "Describe the form you want in plain language, or tap the microphone to speak." },
          { title: "Save straight to your Google account:", body: "Forms are created and updated directly in your own Google Drive, with easy sharing for anyone, specific people, or Google Groups." },
          { title: "Review before publishing:", body: "Preview questions, reorder or edit them, and check responses in one place." },
          { title: "Multi-language & accessible:", body: "Switch languages anytime, use optional read-aloud replies, and choose light or dark mode." },
        ],
        privacyHeading: "Privacy by design",
        privacyBodyPrefix: "FormHelper does not store your forms in a separate database and does not use ads or behavioral tracking. Read our ",
        privacyLink: "Privacy Policy",
        privacyBodyMid: " and ",
        termsLink: "Terms of Service",
        privacyBodySuffix: " for full details.",
        creatorHeading: "Creator",
        creatorPrefix: "Built and maintained by Pratham Jaiswal. If FormHelper saved you time, you can support the project on ",
        patreonLink: "Patreon",
        creatorMid: " or reach out via the ",
        contactLink: "Contact",
        creatorSuffix: " page.",
      },
      privacy: {
        title: "Privacy Policy",
        lead: "FormHelper is built to help you create and manage Google Forms without unnecessary data collection, ads, or tracking.",
        operatorHeading: "1. Who operates FormHelper",
        contactPromptPrefix: "FormHelper is operated by Pratham Jaiswal (India). For privacy questions or data requests, please see the ",
        contactLink: "Contact",
        contactPromptSuffix: " page.",
        childrenHeading: "7. Children",
        childrenPrefix: "FormHelper is not designed for children under 13. If you believe a child has provided personal information, please ",
        childrenContactLink: "contact us",
        childrenSuffix: " so we can review and address the request.",
        lastUpdatedLabel: "Last updated:",
        lastUpdatedDate: "January 1, 2027",
        sections: [
          {
            heading: "2. Information we process",
            items: [
              { label: "Google account & session data:", body: "When you connect your Google account, we receive your Google email address, account ID, and OAuth tokens for the permissions you approve (Google Forms, Contacts, and Groups lookup when used)." },
              { label: "Chat & voice prompts:", body: "FormHelper does not store your chat history or voice recordings on its own servers — messages live only in your browser for the active session and are forwarded (along with optional audio clips) to OpenRouter to generate replies or transcribe speech. When you turn on Search the web, form-related search queries are also sent via OpenRouter." },
              { label: "Technical, session & rate-limit data:", body: "Active session lists (up to 2 signed-in devices per Google account), a short-lived active-device lock (~35 seconds), per-user/IP rate-limit counters (60-second expiry), and standard hosting logs are used to prevent abuse and enforce single-active-device usage." },
            ],
          },
          {
            heading: "3. Why we use it (lawful basis)",
            paragraphs: [
              "We process your Google session and prompts solely to provide the form-building features you request (performance of a service / consent when connecting Google), and short-lived rate-limit and device-lock records under our legitimate interest in protecting the service from abuse. We never sell your data or use it for targeted advertising or behavioral profiling.",
              "FormHelper’s use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements, and Google Workspace data is never used to train generalized AI or machine learning models.",
            ],
          },
          {
            heading: "4. Cookies & browser storage",
            paragraphs: ["FormHelper uses only strictly necessary storage:"],
            items: [
              { label: "formhelper_session (HTTP-only encrypted cookie):", body: "keeps you signed in to your Google session for up to 7 days and is cleared when you disconnect." },
              { label: "Browser storage:", body: "localStorage remembers your light/dark theme and language choice, and sessionStorage temporarily holds an unsaved form draft while you complete Google sign-in." },
            ],
          },
          {
            heading: "5. Third-party service providers",
            items: [
              { label: "Google:", body: "Creates, updates, and lists your forms and looks up contacts/groups you choose to share with." },
              { label: "OpenRouter:", body: "Processes AI chat messages and optional speech-to-text / text-to-speech requests." },
              { label: "Upstash Redis:", body: "Stores encrypted session credentials and per-account device lists (up to 2 devices, 7-day expiry), short-lived active-device locks (~35 seconds), and rate-limit counters (60-second expiry)." },
              { label: "Vercel:", body: "Hosts the web application and processes standard HTTP request logs." },
            ],
          },
          {
            heading: "6. Retention & your rights",
            paragraphs: ["FormHelper does not store your chat history, voice recordings, or form data — your forms live only in your own Google account. Encrypted session records expire automatically after 7 days, or immediately when you click Sign out. You may also revoke access anytime from your Google Account permissions. Depending on where you live, you may have rights to request access, correction, deletion, restriction, or objection regarding personal data, and to lodge a complaint with a data protection authority."],
          },
          {
            heading: "8. Changes to this policy",
            paragraphs: ["We may update this Privacy Policy when our practices or legal requirements change. Any updates will be posted on this page with a revised “Last updated” date."],
          },
        ],
      },
      terms: {
        title: "Terms of Service",
        lead: "By using FormHelper, you agree to these terms. If you do not agree, please do not use the service.",
        lastUpdatedLabel: "Last updated:",
        lastUpdatedDate: "January 1, 2027",
        sections: [
          { heading: "1. What FormHelper provides", body: "FormHelper is an AI-assisted web tool strictly scoped to drafting, editing, and managing Google Forms in your connected Google account. Access is currently invite-only during testing, and the service is provided on an “as-is” and “as-available” basis without guarantees of uptime, reliability, or uninterrupted availability." },
          { heading: "2. Your Google Forms & AI output", body: "You retain full ownership and responsibility for any forms, questions, sharing settings, and responses in your Google account. AI-generated suggestions can occasionally be inaccurate — always review your form preview and sharing permissions before sending a form to respondents." },
          { heading: "3. Eligibility & acceptable use", body: "You must be at least 13 years old (or the minimum age required in your jurisdiction) to use FormHelper. You agree not to use the service for spam, phishing, malware, harassment, illegal content, automated scraping, or attempting to bypass rate limits or security controls." },
          { heading: "4. Rate limiting, device limits & enforcement", body: "We apply rate limits, a limit of 2 signed-in devices per Google account (a third sign-in invalidates the oldest device session), a one-active-device-at-a-time restriction, and technical safeguards to protect service stability and prevent abuse. We reserve the right to restrict, suspend, or block access for misuse or violation of these terms without prior notice." },
          { heading: "5. Privacy & third-party services", body: "Your use of FormHelper is governed by our Privacy Policy. FormHelper relies on third-party providers (including Google, OpenRouter, Upstash Redis, and Vercel) to operate; their respective terms and policies also apply where relevant." },
          { heading: "6. Disclaimer of warranties", body: "To the fullest extent permitted by law, FormHelper is provided without warranties of any kind, express or implied, including warranties of merchantability, fitness for a particular purpose, non-infringement, or error-free operation. You use the service at your own risk." },
          { heading: "7. Limitation of liability", body: "To the maximum extent permitted by law, Pratham Jaiswal and service contributors are not liable for any indirect, incidental, special, consequential, or punitive damages, or loss of data, profits, or business opportunities arising from your use of FormHelper or third-party services. Nothing in these terms excludes liability that cannot lawfully be excluded." },
          { heading: "8. Indemnification", body: "You agree to indemnify and hold harmless Pratham Jaiswal from any claims, damages, losses, or expenses arising from your misuse of FormHelper, your violation of these terms or applicable law, or the content of forms you create and share." },
          { heading: "9. Governing law & jurisdiction", body: "These terms are governed by the laws of India, without regard to conflict-of-law principles. Any disputes arising from these terms or the service shall be subject to the exclusive jurisdiction of the courts in India." },
          { heading: "10. Changes & severability", body: "We may update these terms from time to time by posting a revised version on this page; continued use after changes constitutes acceptance. If any provision of these terms is held invalid or unenforceable, the remaining provisions remain in full force and effect." },
        ],
      },
      contact: {
        title: "Contact",
        lead: "Have a question, found a bug, or want to make a privacy request? Reach out directly below.",
        emailLabel: "Email",
        sourceCodeLabel: "Source Code",
        sourceCodeLink: "github.com/pratham-jaiswal/form-helper",
        issuesLabel: "Bug Reports & Issues",
        issuesLink: "Open an issue on GitHub",
        patreonLabel: "Patreon",
        patreonLink: "Support FormHelper on Patreon",
        maintainerHeading: "Maintainer",
        maintainerBodyPrefix: "FormHelper is built and maintained by Pratham Jaiswal in India. For privacy details, see our ",
        privacyLink: "Privacy Policy",
        maintainerBodySuffix: ".",
      },
    },
  },
  hi: {
    language: "भाषा",
    title: "आइए, आपका फॉर्म बनाएं।",
    subtitle: "अपनी बात अपने शब्दों में बताएं।",
    greeting: "नमस्ते! आप किस लिए फॉर्म बनाना चाहते हैं?",
    speak: "बोलने के लिए दबाएं",
    speakShort: "बोलें",
    stop: "सुनना बंद करें",
    stopShort: "रोकें",
    listening: "सुन रहा हूँ...",
    processing: "प्रोसेस हो रहा है...",
    thinking: "सोच रहा हूँ...",
    speaking: "बोल रहा हूँ...",
    ready: "मैं तैयार हूँ",
    type: "या अपना संदेश लिखें",
    placeholder: "बताएं कि आप कैसा फॉर्म बनाना चाहते हैं...",
    send: "संदेश भेजें",
    search: "इंटरनेट पर खोजें",
    searchShort: "वेब",
    on: "चालू",
    off: "बंद",
    soundOn: "आवाज़ बंद करें",
    soundOff: "आवाज़ चालू करें",
    voiceReplies: "आवाज़ में पढ़ें",
    voiceRepliesShort: "आवाज़",
    preview: "अपना फॉर्म देख लें",
    previewHint: "कृपया सवालों को ध्यान से देखें।",
    required: "ज़रूरी",
    optional: "वैकल्पिक",
    connect: "Google खाता जोड़ें",
    connected: "जुड़ा हुआ खाता",
    connecting: "जोड़ रहे हैं...",
    signOut: "साइन आउट",
    signInPrompt: "सहायक से बात करने और फॉर्म बनाने के लिए Google से साइन इन करें।",
    inviteOnlyNote: "FormHelper अभी केवल आमंत्रण (invite-only) पर उपलब्ध है। यदि आप साइन इन नहीं कर पा रहे हैं, तो संभव है कि आपके Google खाते को अभी उपयोग की अनुमति न मिली हो।",
    loginToUse: "उपयोग करने के लिए लॉग इन करें",
    darkTheme: "डार्क मोड चालू करें",
    lightTheme: "लाइट मोड चालू करें",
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
    micPermissionDenied: "माइक्रोफ़ोन की अनुमति अस्वीकृत है। कृपया ब्राउज़र और डिवाइस सेटिंग में माइक की अनुमति दें।",
    noMicrophone: "इस डिवाइस पर कोई माइक्रोफ़ोन नहीं मिला।",
    deviceInUse: "आपका खाता इस समय किसी दूसरे डिवाइस पर उपयोग में है। कृपया एक समय में एक ही डिवाइस का उपयोग करें।",
    suggestedReplies: "सुझाए गए जवाब",
    dismiss: "बंद करें",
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
    openExistingShort: "खोलें",
    restricted: "केवल आप",
    specificPeople: "चुने हुए लोग",
    group: "Google Group",
    anyoneLink: "लिंक वाला कोई व्यक्ति",
    emails: "कई ईमेल को कॉमा से अलग लिखें",
    groupEmail: "Google Group का ईमेल पता",
    undo: "वापस करें",
    duplicate: "नकल बनाएं",
    moveUp: "ऊपर भेजें",
    moveDown: "नीचे भेजें",
    viewResponses: "जवाब देखें",
    linkedSheet: "Sheet खोलें",
    newChat: "नई चैट",
    clearChatPrompt: "क्या इस चैट को साफ़ करके नई शुरुआत करें?",
    clearChatConfirm: "चैट साफ़ करें",
    cancel: "रद्द करें",
    createSheetHint: "Sheet जोड़ने के लिए फॉर्म का Responses टैब खोलें और Link to Sheets चुनें।",
    whoCanRespond: "कौन जवाब दे सकता है?",
    loadedFormPrompt: "मैंने मौजूदा फॉर्म लोड कर दिया है। आप क्या बदलना चाहते हैं?",
    creationUncertain: "फॉर्म शायद बन गया है। फिर कोशिश करने से पहले Google Drive में जांचें।",
    loadFormFailed: "फॉर्म लोड नहीं हो पाया।",
    loadResponsesFailed: "जवाब लोड नहीं हो पाए।",
    defaultSuggestions: ["नाम और फ़ोन नंबर जोड़ें", "ईमेल पता लें", "साझा करने के तरीके चुनें"],
    loggedOutDemos: [
      {
        userPrompt: "एक वर्कशॉप फीडबैक फॉर्म बनाएं जिसमें प्रतिभागी का नाम, 1 से 5 की रेटिंग, पसंदीदा सत्र और सुझाव हों।",
        assistantReply: "मैंने 4 प्रश्नों वाला वर्कशॉप फीडबैक फॉर्म तैयार किया है। दाईं ओर प्रीव्यू देखें या बदलाव बताएं।",
        draft: {
          title: "वर्कशॉप फीडबैक फॉर्म",
          description: "आने वाली वर्कशॉप को बेहतर बनाने के लिए अपने विचार साझा करें।",
          collectEmail: false,
          items: [
            {
              title: "आपका नाम",
              type: "SHORT_TEXT",
              required: true,
            },
            {
              title: "आप इस वर्कशॉप को कुल मिलाकर कितनी रेटिंग देंगे?",
              type: "RADIO",
              required: true,
              options: ["1 - खराब", "2 - ठीक-ठाक", "3 - अच्छा", "4 - बहुत अच्छा", "5 - उत्कृष्ट"],
            },
            {
              title: "आपको कौन-सा सत्र सबसे ज़्यादा पसंद आया?",
              type: "RADIO",
              required: true,
              options: ["मुख्य उद्बोधन", "प्रैक्टिकल लैब", "लाइव प्रश्नोत्तर पैनल"],
            },
            {
              title: "अगली बार के लिए हम क्या सुधार कर सकते हैं?",
              type: "PARAGRAPH",
              required: false,
            },
          ],
        },
      },
      {
        userPrompt: "ईमेल संग्रह के साथ एक इवेंट RSVP फॉर्म बनाएं जिसमें पूरा नाम, उपस्थिति (हाँ/नहीं), भोजन की पसंद और डाइटरी नोट्स हों।",
        assistantReply: "ईमेल संग्रह और 4 प्रश्नों के साथ आपका इवेंट RSVP फॉर्म तैयार है।",
        draft: {
          title: "इवेंट RSVP",
          description: "कृपया बताएं कि क्या आप शामिल हो पाएंगे और अपनी भोजन की पसंद चुनें।",
          collectEmail: true,
          items: [
            {
              title: "पूरा नाम",
              type: "SHORT_TEXT",
              required: true,
            },
            {
              title: "क्या आप कार्यक्रम में शामिल होंगे?",
              type: "RADIO",
              required: true,
              options: ["हाँ, मैं शामिल होऊँगा/होऊँगी", "नहीं, मैं नहीं आ पाऊँगा/पाऊँगी"],
            },
            {
              title: "भोजन की पसंद",
              type: "RADIO",
              required: false,
              options: ["शाकाहारी", "वीगन", "मांसाहारी"],
            },
            {
              title: "एलर्जी या भोजन से जुड़े विशेष निर्देश",
              type: "PARAGRAPH",
              required: false,
            },
          ],
        },
      },
      {
        userPrompt: "ईमेल संग्रह के साथ नौकरी आवेदन फॉर्म बनाएं जिसमें पूरा नाम, पोर्टफोलियो या LinkedIn URL, पसंदीदा भूमिका और संक्षिप्त परिचय हो।",
        assistantReply: "मैंने ईमेल संग्रह और 4 प्रश्नों के साथ नौकरी आवेदन फॉर्म तैयार कर दिया है।",
        draft: {
          title: "नौकरी आवेदन",
          description: "अपने अनुभव और जिस भूमिका के लिए आप आवेदन कर रहे हैं, उसके बारे में बताएं।",
          collectEmail: true,
          items: [
            {
              title: "पूरा नाम",
              type: "SHORT_TEXT",
              required: true,
            },
            {
              title: "पोर्टफोलियो या LinkedIn URL",
              type: "SHORT_TEXT",
              required: true,
            },
            {
              title: "आप किस भूमिका के लिए आवेदन कर रहे हैं?",
              type: "RADIO",
              required: true,
              options: ["फ्रंटएंड इंजीनियर", "प्रोडक्ट डिज़ाइनर", "फुल-स्टैक इंजीनियर"],
            },
            {
              title: "आप इस भूमिका के लिए उपयुक्त क्यों हैं?",
              type: "PARAGRAPH",
              required: true,
            },
          ],
        },
      },
    ],
    deleteQuestion: "हटाएं",
    editQuestion: "संपादित करें",
    doneEditing: "हो गया",
    questionTitleLabel: "प्रश्न का टेक्स्ट",
    requiredQuestion: "अनिवार्य",
    optionsLabel: "विकल्प (प्रत्येक पंक्ति में एक)",
    sharingConfirmedPrivate: "आपकी चुनी हुई सीमित शेयरिंग सक्रिय है।",
    anonymousResponse: "गुमनाम जवाब",
    noAnswer: "कोई उत्तर नहीं",
    footerSupport: "सपोर्ट करें",
    agentSharing: {
      personalNoGroup: "व्यक्तिगत Google खातों में Google Groups समर्थित नहीं हैं। क्या आप इसके बजाय 'केवल आप', 'विशिष्ट लोग', या 'लिंक वाला कोई भी व्यक्ति' के साथ साझा करना चाहेंगे?",
      matchedContacts: "{names} मिल गए।",
      missingContact: "मुझे {name} के लिए कोई सेव किया गया संपर्क नहीं मिला — कृपया उनका ईमेल पता दें।",
      ambiguousContact: "\"{query}\" के लिए एक से अधिक संपर्क मिले: {matches}। कृपया चुनें कि किसे शामिल करना है।",
      groupLookupFailed: "मैं \"{query}\" के लिए आपके Google Groups नहीं खोज पाया — कृपया ग्रुप का ईमेल पता दें।",
      ambiguousGroup: "\"{query}\" के लिए एक से अधिक Google Groups मिले: {matches}। कृपया चुनें कि किस ग्रुप के साथ साझा करना है।",
      missingGroupWithAvailable: "मुझे \"{query}\" से मेल खाने वाला कोई Google Group नहीं मिला। उपलब्ध ग्रुप: {groups}। कृपया इनमें से एक चुनें या ग्रुप का ईमेल पता दें।",
      missingGroup: "मुझे \"{query}\" से मेल खाने वाला कोई Google Group नहीं मिला — कृपया ग्रुप का ईमेल पता दें।",
    },
    nav: {
      home: "होम",
      about: "परिचय",
      privacy: "गोपनीयता",
      terms: "शर्तें",
      contact: "संपर्क",
      backToHome: "FormHelper पर वापस जाएं",
      siteNav: "साइट नेविगेशन",
      mobileNav: "मोबाइल नेविगेशन",
      menu: "मेनू",
      close: "बंद करें",
    },
    pages: {
      englishGovernsNote: "नोट: किसी भी कानूनी अंतर की स्थिति में अंग्रेज़ी संस्करण मान्य होगा।",
      about: {
        title: "FormHelper के बारे में",
        lead: "FormHelper एक सरल AI सहायक है जो आपको रोज़मर्रा की बातचीत या आवाज़ की मदद से Google Forms बनाने, बदलने और साझा करने में मदद करता है।",
        featuresHeading: "आप क्या कर सकते हैं",
        features: [
          { title: "चैट या आवाज़ से बनाएं:", body: "आसान भाषा में बताएं कि आपको कैसा फॉर्म चाहिए, या बोलने के लिए माइक दबाएं।" },
          { title: "सीधे आपके Google खाते में सेव:", body: "फॉर्म सीधे आपके अपने Google Drive में बनते और अपडेट होते हैं, जिन्हें आप किसी को भी, चुने हुए लोगों को या Google Groups को आसानी से भेज सकते हैं।" },
          { title: "भेजने से पहले जांचें:", body: "सवालों का प्रीव्यू देखें, उन्हें ऊपर-नीचे करें या बदलें, और एक ही जगह जवाब देखें।" },
          { title: "कई भाषाएं और आसान उपयोग:", body: "कभी भी भाषा बदलें, चाहें तो जवाब आवाज़ में सुनें, और लाइट या डार्क मोड चुनें।" },
        ],
        privacyHeading: "गोपनीयता का ध्यान",
        privacyBodyPrefix: "FormHelper आपके फॉर्म को किसी अलग डेटाबेस में सेव नहीं करता और न ही कोई विज्ञापन या ट्रैकिंग दिखाता है। पूरी जानकारी के लिए हमारी ",
        privacyLink: "गोपनीयता नीति",
        privacyBodyMid: " और ",
        termsLink: "सेवा की शर्तें",
        privacyBodySuffix: " देखें।",
        creatorHeading: "निर्माता",
        creatorPrefix: "इसे Pratham Jaiswal द्वारा बनाया और संभाला जाता है। अगर FormHelper से आपका समय बचा हो, तो आप ",
        patreonLink: "Patreon",
        creatorMid: " पर सहायता कर सकते हैं या ",
        contactLink: "संपर्क",
        creatorSuffix: " पेज से बात कर सकते हैं।",
      },
      privacy: {
        title: "गोपनीयता नीति",
        lead: "FormHelper बिना किसी अनावश्यक डेटा संग्रह, विज्ञापन या ट्रैकिंग के Google Forms बनाने और संभालने के लिए बनाया गया है।",
        operatorHeading: "1. FormHelper कौन संचालित करता है",
        contactPromptPrefix: "FormHelper को Pratham Jaiswal (भारत) द्वारा संचालित किया जाता है। गोपनीयता से जुड़े सवालों या डेटा अनुरोधों के लिए कृपया ",
        contactLink: "संपर्क",
        contactPromptSuffix: " पेज देखें।",
        childrenHeading: "7. बच्चे",
        childrenPrefix: "FormHelper 13 वर्ष से कम आयु के बच्चों के लिए नहीं बनाया गया है। यदि आपको लगता है कि किसी बच्चे ने व्यक्तिगत जानकारी साझा की है, तो कृपया ",
        childrenContactLink: "हमसे संपर्क करें",
        childrenSuffix: " ताकि हम अनुरोध की समीक्षा कर सकें।",
        lastUpdatedLabel: "अंतिम अपडेट:",
        lastUpdatedDate: "1 जनवरी 2027",
        sections: [
          {
            heading: "2. हम कौन-सी जानकारी उपयोग करते हैं",
            items: [
              { label: "Google खाता और सेशन डेटा:", body: "जब आप अपना Google खाता जोड़ते हैं, तो हमें आपका Google ईमेल पता, खाता ID, और आपके द्वारा दी गई अनुमतियों के OAuth टोकन मिलते हैं (Google Forms, Contacts और Groups खोजने के लिए)।" },
              { label: "चैट और आवाज़ के संदेश:", body: "FormHelper आपकी चैट हिस्ट्री या आवाज़ की रिकॉर्डिंग अपने सर्वर पर सेव नहीं करता — संदेश केवल सक्रिय सेशन के लिए आपके ब्राउज़र में रहते हैं और जवाब बनाने या आवाज़ को टेक्स्ट में बदलने के लिए OpenRouter को भेजे जाते हैं। 'इंटरनेट पर खोजें' चालू करने पर फॉर्म से जुड़े खोज प्रश्न भी OpenRouter के माध्यम से भेजे जाते हैं।" },
              { label: "तकनीकी, सेशन और सुरक्षा डेटा:", body: "दुरुपयोग रोकने, प्रति खाते अधिकतम 2 साइन-इन डिवाइस और एक समय में एक सक्रिय डिवाइस की सीमा लागू करने के लिए सक्रिय सेशन सूची, अल्पकालिक डिवाइस लॉक (~35 सेकंड), अनुरोध काउंटर (60 सेकंड) और सामान्य होस्टिंग लॉग उपयोग किए जाते हैं।" },
            ],
          },
          {
            heading: "3. हम इसका उपयोग क्यों करते हैं",
            paragraphs: [
              "हम आपके Google सेशन और संदेशों का उपयोग केवल आपके द्वारा मांगे गए फॉर्म बनाने के लिए करते हैं, और सुरक्षा के लिए छोटे अवधि के रेट-लिमिट व डिवाइस-लॉक रिकॉर्ड रखते हैं। हम आपका डेटा कभी नहीं बेचते और न ही लक्षित विज्ञापनों या प्रोफाइलिंग के लिए उपयोग करते हैं।",
              "Google APIs से प्राप्त जानकारी का FormHelper द्वारा उपयोग Google API Services User Data Policy (Limited Use आवश्यकताओं सहित) का पालन करता है, और Google Workspace डेटा का उपयोग कभी भी सामान्य AI मॉडल प्रशिक्षित करने के लिए नहीं किया जाता।",
            ],
          },
          {
            heading: "4. कुकीज़ और ब्राउज़र स्टोरेज",
            paragraphs: ["FormHelper केवल ज़रूरी स्टोरेज का उपयोग करता है (कोई विज्ञापन या ट्रैकिंग कुकी नहीं):"],
            items: [
              { label: "formhelper_session (HTTP-only एन्क्रिप्टेड कुकी):", body: "आपको अधिकतम 7 दिनों तक Google सेशन में साइन इन रखती है और डिस्कनेक्ट करने पर हट जाती है।" },
              { label: "ब्राउज़र स्टोरेज:", body: "localStorage आपकी लाइट/डार्क थीम और भाषा की पसंद याद रखता है, और sessionStorage Google साइन-इन के दौरान अस्थायी फॉर्म ड्राफ्ट रखता है।" },
            ],
          },
          {
            heading: "5. तृतीय-पक्ष सेवा प्रदाता",
            items: [
              { label: "Google:", body: "आपके फॉर्म बनाता, अपडेट करता और सूचीबद्ध करता है, तथा आपके चुने हुए संपर्क/समूह खोजता है।" },
              { label: "OpenRouter:", body: "AI चैट संदेश और वैकल्पिक आवाज़ (STT/TTS) अनुरोध प्रोसेस करता है।" },
              { label: "Upstash Redis:", body: "एन्क्रिप्टेड सेशन और डिवाइस सूची (प्रति खाता अधिकतम 2 डिवाइस, 7 दिन), अल्पकालिक सक्रिय-डिवाइस लॉक (~35 सेकंड) और रेट-लिमिट काउंटर (60 सेकंड) रखता है।" },
              { label: "Vercel:", body: "वेब ऐप को होस्ट करता है और सामान्य HTTP अनुरोध लॉग संभालता है।" },
            ],
          },
          {
            heading: "6. डेटा संग्रहण अवधि और आपके अधिकार",
            paragraphs: ["FormHelper आपकी चैट हिस्ट्री, आवाज़ की रिकॉर्डिंग या फॉर्म डेटा को स्थायी रूप से सेव नहीं करता — आपके फॉर्म केवल आपके अपने Google खाते में रहते हैं। एन्क्रिप्टेड सेशन 7 दिनों में अपने आप समाप्त हो जाता है, या 'साइन आउट' दबाते ही हट जाता है। आप अपनी Google Account अनुमतियों से भी कभी भी एक्सेस हटा सकते हैं। आपके क्षेत्र के कानून के अनुसार, आपको अपने व्यक्तिगत डेटा तक पहुंच, सुधार, हटाने, सीमित करने या डेटा सुरक्षा प्राधिकरण में शिकायत करने का अधिकार हो सकता है।"],
          },
          {
            heading: "8. इस नीति में बदलाव",
            paragraphs: ["हमारी प्रथाओं या कानूनी आवश्यकताओं में बदलाव होने पर हम इस गोपनीयता नीति को अपडेट कर सकते हैं। कोई भी बदलाव नई 'अंतिम अपडेट' तारीख के साथ इसी पेज पर पोस्ट किया जाएगा।"],
          },
        ],
      },
      terms: {
        title: "सेवा की शर्तें",
        lead: "FormHelper का उपयोग करके आप इन शर्तों से सहमत होते हैं। यदि आप सहमत नहीं हैं, तो कृपया सेवा का उपयोग न करें।",
        lastUpdatedLabel: "अंतिम अपडेट:",
        lastUpdatedDate: "1 जनवरी 2027",
        sections: [
          { heading: "1. FormHelper क्या प्रदान करता है", body: "FormHelper केवल आपके जुड़े हुए Google खाते में Google Forms बनाने, बदलने और संभालने के लिए बनाया गया एक AI-सहायक वेब टूल है। परीक्षण के दौरान एक्सेस केवल आमंत्रित उपयोगकर्ताओं तक सीमित है, और यह सेवा बिना किसी निरंतर उपलब्धता की गारंटी के 'जैसा है' और 'जैसा उपलब्ध है' आधार पर दी जाती है।" },
          { heading: "2. आपके Google Forms और AI सुझाव", body: "आपके Google खाते के सभी फॉर्म, सवाल, शेयरिंग सेटिंग और जवाबों का पूरा स्वामित्व और जिम्मेदारी आपकी है। AI के सुझाव कभी-कभी गलत हो सकते हैं — फॉर्म भेजने से पहले हमेशा प्रीव्यू और शेयरिंग सेटिंग जांच लें।" },
          { heading: "3. पात्रता और सही उपयोग", body: "FormHelper का उपयोग करने के लिए आपकी आयु कम से कम 13 वर्ष (या आपके क्षेत्र की न्यूनतम आयु) होनी चाहिए। आप स्पैम, फ़िशिंग, मैलवेयर, उत्पीड़न, अवैध सामग्री, ऑटोमेटेड स्क्रैपिंग या सुरक्षा सीमाओं को तोड़ने के लिए इसका उपयोग नहीं करेंगे।" },
          { heading: "4. रेट लिमिट, डिवाइस सीमा और प्रवर्तन", body: "सेवा की स्थिरता और सुरक्षा के लिए हम रेट लिमिट, प्रति Google खाता अधिकतम 2 साइन-इन डिवाइस (तीसरे लॉगिन पर सबसे पुराना डिवाइस सेशन अमान्य हो जाता है), एक समय में एक सक्रिय डिवाइस की सीमा और तकनीकी उपाय लागू करते हैं। दुरुपयोग या इन शर्तों के उल्लंघन पर हम बिना पूर्व सूचना के एक्सेस सीमित या बंद कर सकते हैं।" },
          { heading: "5. गोपनीयता और तृतीय-पक्ष सेवाएं", body: "FormHelper का उपयोग हमारी गोपनीयता नीति के अधीन है। यह सेवा Google, OpenRouter, Upstash Redis और Vercel जैसे तृतीय-पक्ष प्रदाताओं का उपयोग करती है, जिनकी अपनी शर्तें भी लागू हो सकती हैं।" },
          { heading: "6. वारंटी का अस्वीकरण", body: "कानून द्वारा अनुमत अधिकतम सीमा तक, FormHelper बिना किसी व्यक्त या निहित वारंटी (जैसे व्यापारिक योग्यता, विशेष उद्देश्य के लिए उपयुक्तता या त्रुटि-रहित संचालन) के प्रदान किया जाता है। आप अपने जोखिम पर इस सेवा का उपयोग करते हैं।" },
          { heading: "7. दायित्व की सीमा", body: "कानून द्वारा अनुमत अधिकतम सीमा तक, Pratham Jaiswal FormHelper या तृतीय-पक्ष सेवाओं के उपयोग से होने वाले किसी भी अप्रत्यक्ष, आकस्मिक या परिणामी नुकसान, या डेटा/लाभ की हानि के लिए उत्तरदायी नहीं हैं।" },
          { heading: "8. क्षतिपूर्ति (Indemnification)", body: "आप FormHelper के दुरुपयोग, इन शर्तों या कानून के उल्लंघन, या आपके द्वारा बनाए व साझा किए गए फॉर्म की सामग्री से उत्पन्न किसी भी दावे या नुकसान से Pratham Jaiswal को सुरक्षित रखने के लिए सहमत होते हैं।" },
          { heading: "9. लागू कानून और न्याय क्षेत्र", body: "ये शर्तें भारत के कानूनों द्वारा शासित हैं। इन शर्तों या सेवा से जुड़ा कोई भी विवाद भारत की अदालतों के अनन्य क्षेत्राधिकार के अधीन होगा।" },
          { heading: "10. बदलाव और पृथक्करणीयता", body: "हम इस पेज पर नया संस्करण पोस्ट करके इन शर्तों को अपडेट कर सकते हैं; बदलाव के बाद उपयोग जारी रखना आपकी सहमति माना जाएगा। यदि कोई प्रावधान अमान्य पाया जाता है, तो शेष प्रावधान पूरी तरह प्रभावी रहेंगे।" },
        ],
      },
      contact: {
        title: "संपर्क",
        lead: "कोई सवाल है, कोई बग मिला है, या गोपनीयता से जुड़ा कोई अनुरोध करना चाहते हैं? नीचे सीधे संपर्क करें।",
        emailLabel: "ईमेल",
        sourceCodeLabel: "सोर्स कोड",
        sourceCodeLink: "github.com/pratham-jaiswal/form-helper",
        issuesLabel: "बग रिपोर्ट और समस्याएं",
        issuesLink: "GitHub पर समस्या (Issue) दर्ज करें",
        patreonLabel: "Patreon",
        patreonLink: "Patreon पर FormHelper का समर्थन करें",
        maintainerHeading: "संचालक",
        maintainerBodyPrefix: "FormHelper को भारत में Pratham Jaiswal द्वारा बनाया और संभाला जाता है। गोपनीयता जानकारी के लिए हमारी ",
        privacyLink: "गोपनीयता नीति",
        maintainerBodySuffix: " देखें।",
      },
    },
  },
};
