export interface Dictionary {
  common: {
    brandHomeAria: string;
    toggleTheme: string;
    switchLanguage: string;
    languageShort: string;
    backToHome: string;
    cancel: string;
    close: string;
    saving: string;
    edit: string;
    delete: string;
    creditsUnit: string;
    creditSingular: string;
    creditPlural: string;
  };
  nav: {
    dashboard: string;
    signIn: string;
    signOut: string;
    signingOut: string;
  };
  home: {
    badge: string;
    heroTitle: string;
    heroDescription: string;
    openDashboard: string;
    exploreCapabilities: string;
    featuresAria: string;
    features: {
      seoTitle: string;
      seoDescription: string;
      seoDetail: string;
      ragTitle: string;
      ragDescription: string;
      ragDetail: string;
      billingTitle: string;
      billingDescription: string;
      billingDetail: string;
    };
    footerStack: string;
  };
  login: {
    title: string;
    description: string;
    continueWithGitHub: string;
    continueWithGoogle: string;
    redirecting: string;
    noProvidersNotice: string;
    starterCreditsNote: string;
    errors: {
      OAuthAccountNotLinked: string;
      AccessDenied: string;
      Configuration: string;
      Default: string;
    };
  };
  dashboard: {
    welcomeBack: string;
    defaultMerchantName: string;
    oauthConnectedFallback: string;
    creditsAvailable: string;
    metricsAria: string;
    managementAria: string;
    metrics: {
      creditBalance: string;
      creditBalanceHint: string;
      storeProfiles: string;
      storeProfilesHint: string;
      generationHistory: string;
      generationHistoryHint: string;
    };
  };
  stores: {
    title: string;
    description: string;
    addStore: string;
    emptyTitle: string;
    emptyDescription: string;
    addFirstStore: string;
    noAudienceNote: string;
    dialogCreateTitle: string;
    dialogEditTitle: string;
    dialogDescription: string;
    fieldName: string;
    fieldNamePlaceholder: string;
    fieldUrl: string;
    fieldUrlPlaceholder: string;
    fieldBrandTone: string;
    fieldAudience: string;
    fieldAudiencePlaceholder: string;
    submitCreate: string;
    submitEdit: string;
    validationFallback: string;
    brandTones: {
      professional: string;
      friendly: string;
      luxury: string;
      playful: string;
    };
    toastAdded: string;
    toastUpdated: string;
    toastDeleted: string;
  };
  generations: {
    title: string;
    description: string;
    saveDraft: string;
    urlPlaceholder: string;
    promptPlaceholder: string;
    draftCostHint: string;
    saveToHistory: string;
    validationFallback: string;
    emptyTitle: string;
    emptyDescription: string;
    deleteRecordAria: string;
    types: {
      seo_diagnostic: string;
      rag_qa: string;
      chat: string;
    };
    toastSaved: string;
    toastDeleted: string;
    viewDetails: string;
    detailTitle: string;
    promptLabel: string;
    responseLabel: string;
    sourceUrlLabel: string;
    modelLabel: string;
    storeLabel: string;
    noResultYet: string;
    copyResponse: string;
    copiedToast: string;
    followUpPlaceholder: string;
    filterAll: string;
    prevPage: string;
    nextPage: string;
    totalRecordsLabel: string;
  };
  billing: {
    buyCredits: string;
    dialogTitle: string;
    dialogDescription: string;
    popularBadge: string;
    oneTime: string;
    redirectingCheckout: string;
    choosePack: string;
    perCreditUnit: string;
    secureStripeNote: string;
    packs: {
      starter_50: { name: string; subtitle: string };
      growth_200: { name: string; subtitle: string };
      scale_600: { name: string; subtitle: string };
    };
    toastSuccess: string;
    toastCanceled: string;
    ledgerTitle: string;
    ledgerDescription: string;
    ledgerEmptyTitle: string;
    ledgerEmptyDescription: string;
    balanceAfterLabel: string;
    viewHistory: string;
    historyDialogTitle: string;
    historyDialogDescription: string;
    filterAll: string;
    loadMore: string;
    loadingHistory: string;
    showingLatestHint: string;
    types: {
      stripe_topup: string;
      ai_usage: string;
      signup_bonus: string;
      refund: string;
    };
  };
  chat: {
    title: string;
    description: string;
    costBadge: string;
    storeContextLabel: string;
    noStoreContext: string;
    clearChat: string;
    emptyTitle: string;
    emptyDescription: string;
    starterPrompts: [string, string, string];
    inputPlaceholder: string;
    send: string;
    stop: string;
    thinking: string;
    youLabel: string;
    assistantLabel: string;
    noCreditsWarning: string;
    genericError: string;
  };
  seo: {
    title: string;
    description: string;
    costBadge: string;
    urlLabel: string;
    urlPlaceholder: string;
    storeContextLabel: string;
    noStoreContext: string;
    useStoreUrl: string;
    runAudit: string;
    auditing: string;
    stop: string;
    clear: string;
    noCreditsWarning: string;
    invalidUrlError: string;
    genericError: string;
    toastCompleted: string;
    scoreLabel: string;
    scoreExcellent: string;
    scoreFair: string;
    scorePoor: string;
    pageTitleHeading: string;
    metaDescriptionHeading: string;
    currentLabel: string;
    recommendedLabel: string;
    reasonLabel: string;
    copyBtn: string;
    copiedToast: string;
    keywordsHeading: string;
    issuesHeading: string;
    recommendationLabel: string;
    conversionTipsHeading: string;
    schemaFound: string;
    schemaMissing: string;
    imagesAltSummary: string;
    severity: {
      high: string;
      medium: string;
      low: string;
    };
  };
  rag: {
    title: string;
    description: string;
    costBadge: string;
    freeIndexingBadge: string;
    documentsTitle: string;
    addDocument: string;
    importSamples: string;
    importingSamples: string;
    emptyDocsTitle: string;
    emptyDocsDescription: string;
    chunksUnit: string;
    deleteDocAria: string;
    storeScopeLabel: string;
    allStoresOption: string;
    dialogTitle: string;
    dialogDescription: string;
    uploadFileBtn: string;
    fileTooLargeError: string;
    fieldTitle: string;
    fieldTitlePlaceholder: string;
    fieldCategory: string;
    fieldStore: string;
    fieldContent: string;
    fieldContentPlaceholder: string;
    indexing: string;
    saveAndIndex: string;
    toastIndexed: string;
    toastSeeded: string;
    toastDeleted: string;
    categories: {
      shipping: string;
      returns: string;
      product: string;
      faq: string;
    };
    qaTitle: string;
    qaEmptyTitle: string;
    qaEmptyDescription: string;
    qaNeedsDocsHint: string;
    starterQuestions: [string, string, string];
    inputPlaceholder: string;
    ask: string;
    stop: string;
    clearQa: string;
    searching: string;
    citationsHeading: string;
    noCitationsMatched: string;
    similarityLabel: string;
    noCreditsWarning: string;
    genericError: string;
  };
}

export const enDictionary: Dictionary = {
  common: {
    brandHomeAria: "ShopPulse AI Home",
    toggleTheme: "Toggle theme",
    switchLanguage: "Switch to Chinese",
    languageShort: "中文",
    backToHome: "Back to Home",
    cancel: "Cancel",
    close: "Close",
    saving: "Saving",
    edit: "Edit",
    delete: "Delete",
    creditsUnit: "credits",
    creditSingular: "credit",
    creditPlural: "credits",
  },
  nav: {
    dashboard: "Dashboard",
    signIn: "Sign in",
    signOut: "Sign out",
    signingOut: "Signing out...",
  },
  home: {
    badge: "AI-Powered E-Commerce SaaS",
    heroTitle: "Turn Shopify product pages into high-converting search assets.",
    heroDescription:
      "ShopPulse AI combines structured product SEO diagnostics with a retrieval-augmented customer support knowledge base, built for modern e-commerce teams.",
    openDashboard: "Open Dashboard",
    exploreCapabilities: "Explore Capabilities",
    featuresAria: "Core capabilities",
    features: {
      seoTitle: "Shopify SEO Diagnostics",
      seoDescription:
        "Structured audits for product titles, metadata, and copy.",
      seoDetail:
        "Paste any Shopify product URL to stream actionable SEO scorecards, keyword gaps, and conversion-ready rewrites.",
      ragTitle: "RAG Support Knowledge Base",
      ragDescription: "Vector-powered answers grounded in your store policies.",
      ragDetail:
        "Index shipping, refund, and product docs with pgvector so customer questions receive accurate, cited responses.",
      billingTitle: "Transparent Credit Billing",
      billingDescription: "Pay-as-you-grow credits backed by Stripe webhooks.",
      billingDetail:
        "Start with 20 free credits on sign-in and top up anytime with transactional, idempotent credit accounting.",
    },
    footerStack: "Next.js 16 · Tailwind CSS v4 · shadcn/ui",
  },
  login: {
    title: "Sign in to your workspace",
    description:
      "Connect your account to run Shopify SEO diagnostics and manage your store knowledge base.",
    continueWithGitHub: "Continue with GitHub",
    continueWithGoogle: "Continue with Google",
    redirecting: "Redirecting...",
    noProvidersNotice:
      "No OAuth providers are configured yet. Add AUTH_GITHUB_ID and AUTH_GITHUB_SECRET in .env.local to enable sign-in.",
    starterCreditsNote: "20 free credits granted automatically on first sign-in",
    errors: {
      OAuthAccountNotLinked:
        "This email is already linked to another sign-in provider. Please use your original provider.",
      AccessDenied: "Access was denied by the OAuth provider. Please try again.",
      Configuration:
        "Authentication provider configuration is incomplete. Check your environment variables.",
      Default: "Unable to complete sign-in. Please try again.",
    },
  },
  dashboard: {
    welcomeBack: "Welcome back",
    defaultMerchantName: "Merchant",
    oauthConnectedFallback: "OAuth account connected",
    creditsAvailable: "credits available",
    metricsAria: "Workspace metrics",
    managementAria: "Workspace management",
    metrics: {
      creditBalance: "Credit Balance",
      creditBalanceHint:
        "New accounts start with 20 free credits for SEO audits and RAG chat.",
      storeProfiles: "Store Profiles",
      storeProfilesHint:
        "Connected Shopify storefronts and brand tones saved for AI context.",
      generationHistory: "Generation History",
      generationHistoryHint:
        "Recent diagnostic drafts and AI runs persisted in Supabase PostgreSQL.",
    },
  },
  stores: {
    title: "Store Profiles",
    description:
      "Manage your Shopify stores and brand voice with instant optimistic updates.",
    addStore: "Add Store",
    emptyTitle: "No store profiles yet",
    emptyDescription:
      "Add your first Shopify store so SEO diagnostics and RAG answers stay aligned with your brand tone.",
    addFirstStore: "Add your first store",
    noAudienceNote: "No target audience note added yet.",
    dialogCreateTitle: "Add store profile",
    dialogEditTitle: "Edit store profile",
    dialogDescription:
      "Save your Shopify store details and brand voice so AI diagnostics tailor recommendations automatically.",
    fieldName: "Store name",
    fieldNamePlaceholder: "Nordic Brew Coffee",
    fieldUrl: "Shopify store URL",
    fieldUrlPlaceholder: "https://nordicbrew.myshopify.com",
    fieldBrandTone: "Brand tone",
    fieldAudience: "Target audience (optional)",
    fieldAudiencePlaceholder:
      "Specialty coffee enthusiasts looking for single-origin beans and pour-over gear.",
    submitCreate: "Add store",
    submitEdit: "Save changes",
    validationFallback: "Please check your store details.",
    brandTones: {
      professional: "Professional",
      friendly: "Friendly",
      luxury: "Luxury",
      playful: "Playful",
    },
    toastAdded: "Added store",
    toastUpdated: "Updated store",
    toastDeleted: "Deleted store",
  },
  generations: {
    title: "Generation History",
    description:
      "Track saved SEO diagnostic drafts and AI runs persisted in Supabase.",
    saveDraft: "Save Draft",
    urlPlaceholder: "Product URL (optional, e.g. myshop.com/products/mug)",
    promptPlaceholder:
      "SEO focus (e.g. Improve title keywords & meta description)",
    draftCostHint: "Drafts cost 0 credits until AI analysis runs.",
    saveToHistory: "Save to History",
    validationFallback: "Please enter a valid prompt.",
    emptyTitle: "No generation history yet",
    emptyDescription:
      "Save a diagnostic draft now to test optimistic history updates, or run AI diagnostics to populate this list.",
    deleteRecordAria: "Delete generation record",
    types: {
      seo_diagnostic: "SEO Diagnostic",
      rag_qa: "RAG Q&A",
      chat: "AI Chat",
    },
    toastSaved: "Diagnostic draft saved to history",
    toastDeleted: "Removed history record",
    viewDetails: "View details",
    detailTitle: "Generation Details",
    promptLabel: "Prompt",
    responseLabel: "AI Output",
    sourceUrlLabel: "Source URL",
    modelLabel: "Model",
    storeLabel: "Store",
    noResultYet: "No AI output generated for this record yet.",
    copyResponse: "Copy output",
    copiedToast: "Copied to clipboard",
    followUpPlaceholder:
      "Ask a follow-up question in this thread... (Enter to send, 1 credit)",
    filterAll: "All",
    prevPage: "Previous",
    nextPage: "Next",
    totalRecordsLabel: "records",
  },
  billing: {
    buyCredits: "Buy Credits",
    dialogTitle: "Top up your credit balance",
    dialogDescription:
      "One-time credit packs powered by Stripe Checkout. Credits are granted automatically via signed webhooks.",
    popularBadge: "Popular",
    oneTime: "one-time",
    redirectingCheckout: "Opening Checkout...",
    choosePack: "Purchase",
    perCreditUnit: "/ credit",
    secureStripeNote:
      "Processed securely by Stripe. Credits never expire and are added via idempotent database transactions.",
    packs: {
      starter_50: {
        name: "Starter Pack",
        subtitle: "Ideal for testing SEO diagnostics on key products.",
      },
      growth_200: {
        name: "Growth Pack",
        subtitle: "Best value for active Shopify catalogs & RAG Q&A.",
      },
      scale_600: {
        name: "Scale Pack",
        subtitle: "High-volume audits for multi-store merchants.",
      },
    },
    toastSuccess:
      "Payment received! Your credit balance is syncing via Stripe webhook.",
    toastCanceled: "Checkout was canceled. No charges were made.",
    ledgerTitle: "Credit Activity",
    ledgerDescription:
      "Verified Stripe top-ups and credit ledger recorded in PostgreSQL.",
    ledgerEmptyTitle: "No billing transactions yet",
    ledgerEmptyDescription:
      "Your 20 starter credits are ready to use. Any Stripe top-ups will appear here automatically once confirmed.",
    balanceAfterLabel: "Balance",
    viewHistory: "View History",
    historyDialogTitle: "Credit Transaction History",
    historyDialogDescription:
      "Browse all Stripe top-ups, AI usage deductions, and refunds.",
    filterAll: "All",
    loadMore: "Load more",
    loadingHistory: "Loading history...",
    showingLatestHint: "Showing latest 5 records",
    types: {
      stripe_topup: "Stripe Top-up",
      ai_usage: "AI Usage",
      signup_bonus: "Signup Bonus",
      refund: "Refund",
    },
  },
  chat: {
    title: "AI SEO Copilot",
    description:
      "Stream real-time Shopify SEO copywriting, keyword ideas, and store growth advice.",
    costBadge: "1 credit / msg",
    storeContextLabel: "Store context",
    noStoreContext: "General Shopify advice",
    clearChat: "New Chat",
    emptyTitle: "Ask your Shopify SEO Copilot anything",
    emptyDescription:
      "Select a saved store profile above to automatically inject your brand tone and target audience.",
    starterPrompts: [
      "Write 3 high-CTR Shopify product titles and meta descriptions for a ceramic pour-over coffee dripper.",
      "Give me a 5-point on-page SEO checklist to lift organic traffic on a Shopify product page.",
      "Draft a clear, trust-building shipping & 30-day return FAQ block for an international DTC store.",
    ],
    inputPlaceholder:
      "Ask about product titles, meta descriptions, keywords, or conversion copy... (Enter to send)",
    send: "Send",
    stop: "Stop",
    thinking: "Streaming response...",
    youLabel: "You",
    assistantLabel: "ShopPulse AI",
    noCreditsWarning:
      "You have 0 credits left. Top up your balance above to keep chatting.",
    genericError: "Failed to get AI response. Please try again.",
  },
  seo: {
    title: "Shopify Product SEO Audit",
    description:
      "Paste any public product URL to scrape live HTML metadata and stream structured SEO diagnostic scorecards.",
    costBadge: "2 credits / audit",
    urlLabel: "Product URL",
    urlPlaceholder: "https://your-store.com/products/product-handle",
    storeContextLabel: "Brand context",
    noStoreContext: "General e-commerce audit",
    useStoreUrl: "Fill store URL",
    runAudit: "Run SEO Audit",
    auditing: "Scraping & streaming audit...",
    stop: "Stop",
    clear: "Clear",
    noCreditsWarning:
      "An SEO audit requires 2 credits. Top up your balance above to continue.",
    invalidUrlError:
      "Enter a valid public product URL (e.g. https://store.com/products/item).",
    genericError: "Unable to complete the SEO diagnostic. Please try again.",
    toastCompleted: "SEO diagnostic completed and saved to history.",
    scoreLabel: "SEO Health Score",
    scoreExcellent: "Strong",
    scoreFair: "Needs Work",
    scorePoor: "Critical",
    pageTitleHeading: "Page Title",
    metaDescriptionHeading: "Meta Description",
    currentLabel: "Current",
    recommendedLabel: "Recommended",
    reasonLabel: "Why it works",
    copyBtn: "Copy",
    copiedToast: "Copied recommendation to clipboard",
    keywordsHeading: "Keyword Opportunities",
    issuesHeading: "Prioritized SEO Issues",
    recommendationLabel: "Fix",
    conversionTipsHeading: "Conversion Copy Tips",
    schemaFound: "Product Schema",
    schemaMissing: "No Product Schema",
    imagesAltSummary: "missing alt",
    severity: {
      high: "High",
      medium: "Medium",
      low: "Low",
    },
  },
  rag: {
    title: "RAG Customer Support Knowledge Base",
    description:
      "Index store shipping, returns, and product docs into Supabase pgvector and stream citation-backed support answers.",
    costBadge: "1 credit / Q&A",
    freeIndexingBadge: "Free indexing",
    documentsTitle: "Indexed Policy Documents",
    addDocument: "Add Document",
    importSamples: "Import Sample Policies",
    importingSamples: "Indexing samples...",
    emptyDocsTitle: "No knowledge documents indexed yet",
    emptyDocsDescription:
      "Upload or paste your shipping, return, or product care docs — or import 3 sample policies in one click to test pgvector retrieval.",
    chunksUnit: "chunks",
    deleteDocAria: "Delete knowledge document",
    storeScopeLabel: "Store scope",
    allStoresOption: "All store docs",
    dialogTitle: "Add knowledge document",
    dialogDescription:
      "Text is split into overlapping chunks and embedded with BAAI/bge-m3 (1024-dim) into Supabase pgvector.",
    uploadFileBtn: "Load .txt / .md",
    fileTooLargeError: "File exceeds the 30,000-character limit.",
    fieldTitle: "Document title",
    fieldTitlePlaceholder: "e.g. Global Shipping & Delivery Policy",
    fieldCategory: "Category",
    fieldStore: "Store scope (optional)",
    fieldContent: "Policy or product content",
    fieldContentPlaceholder:
      "Paste shipping rates, return windows, warranty terms, or sizing details...",
    indexing: "Embedding & indexing...",
    saveAndIndex: "Index into pgvector",
    toastIndexed: "Document chunked & indexed into pgvector",
    toastSeeded: "Imported 3 sample store policies",
    toastDeleted: "Deleted document and its vector chunks",
    categories: {
      shipping: "Shipping",
      returns: "Returns",
      product: "Product Guide",
      faq: "General FAQ",
    },
    qaTitle: "Grounded Support Q&A (Top-3 Cosine Retrieval)",
    qaEmptyTitle: "Test a customer support question",
    qaEmptyDescription:
      "Answers are strictly grounded in your indexed pgvector chunks with source citations and similarity scores.",
    qaNeedsDocsHint:
      "Add or import at least one policy document above before asking a question.",
    starterQuestions: [
      "How much do I need to spend for free shipping, and how fast is express delivery?",
      "Can I return an opened item after 20 days, and who pays return shipping?",
      "Do you accept Bitcoin or cryptocurrency payments?",
    ],
    inputPlaceholder:
      "Ask a customer support question based on your store policies... (Enter to send)",
    ask: "Ask RAG",
    stop: "Stop",
    clearQa: "Clear",
    searching: "Retrieving Top-3 vectors & streaming...",
    citationsHeading: "Retrieved Sources",
    noCitationsMatched:
      "No policy chunks matched above the similarity threshold (anti-hallucination guard active).",
    similarityLabel: "match",
    noCreditsWarning:
      "You have 0 credits left. Top up your balance above to run RAG queries.",
    genericError: "RAG query failed. Please try again.",
  },
};
