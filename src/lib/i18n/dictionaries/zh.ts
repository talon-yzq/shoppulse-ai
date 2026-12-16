import type { Dictionary } from "@/lib/i18n/dictionaries/en";

export const zhDictionary: Dictionary = {
  common: {
    brandHomeAria: "ShopPulse AI 首页",
    toggleTheme: "切换深浅色主题",
    switchLanguage: "Switch to English",
    languageShort: "EN",
    backToHome: "返回首页",
    cancel: "取消",
    close: "关闭",
    saving: "保存中",
    edit: "编辑",
    delete: "删除",
    creditsUnit: "积分",
    creditSingular: "积分",
    creditPlural: "积分",
  },
  nav: {
    dashboard: "控制台",
    signIn: "登录",
    signOut: "退出登录",
    signingOut: "正在退出...",
  },
  home: {
    badge: "AI 驱动的跨境电商 SaaS",
    heroTitle: "将 Shopify 商品页转化为高转化率的搜索资产。",
    heroDescription:
      "ShopPulse AI 融合结构化商品 SEO 诊断与基于向量检索的 RAG 客服知识库，助力现代电商品牌提升自然流量与服务效率。",
    openDashboard: "进入控制台",
    exploreCapabilities: "了解核心功能",
    featuresAria: "核心能力",
    features: {
      seoTitle: "Shopify SEO 智能诊断",
      seoDescription: "结构化评估商品标题、元信息与转化文案。",
      seoDetail:
        "输入任意 Shopify 商品链接，流式输出可落地的 SEO 评分卡、关键词缺口分析与高转化改写建议。",
      ragTitle: "RAG 客服知识库",
      ragDescription: "基于门店政策文档的向量检索与精准问答。",
      ragDetail:
        "通过 pgvector 索引物流、退换货与商品说明文档，让每一次客户咨询都获得有据可查的准确回复。",
      billingTitle: "透明的积分计费体系",
      billingDescription: "基于 Stripe Webhook 的按需充值与事务记账。",
      billingDetail:
        "首次登录即赠 20 免费积分，随时按需购买积分套餐，全链路幂等与数据库事务保障账务准确。",
    },
    footerStack: "Next.js 16 · Tailwind CSS v4 · shadcn/ui",
  },
  login: {
    title: "登录你的工作台",
    description:
      "连接你的账号以开启 Shopify 商品 SEO 诊断，并管理专属店铺知识库。",
    continueWithGitHub: "使用 GitHub 登录",
    continueWithGoogle: "使用 Google 登录",
    redirecting: "正在跳转...",
    noProvidersNotice:
      "尚未配置 OAuth 登录渠道，请在 .env.local 中补充 AUTH_GITHUB_ID 与 AUTH_GITHUB_SECRET。",
    starterCreditsNote: "首次登录自动赠送 20 免费积分",
    errors: {
      OAuthAccountNotLinked:
        "该邮箱已绑定其他登录方式，请使用原登录方式进入。",
      AccessDenied: "OAuth 授权被拒绝，请重试。",
      Configuration: "认证服务配置不完整，请检查环境变量设置。",
      Default: "登录未能完成，请稍后重试。",
    },
  },
  dashboard: {
    welcomeBack: "欢迎回来",
    defaultMerchantName: "商家",
    oauthConnectedFallback: "已绑定 OAuth 账号",
    creditsAvailable: "可用积分",
    metricsAria: "工作台指标",
    managementAria: "工作台管理",
    metrics: {
      creditBalance: "积分余额",
      creditBalanceHint: "新账号默认获赠 20 免费积分，可用于 SEO 诊断与 RAG 问答。",
      storeProfiles: "店铺档案",
      storeProfilesHint: "已保存的 Shopify 店铺与品牌语气，用于提供 AI 上下文。",
      generationHistory: "生成历史",
      generationHistoryHint: "持久化存储在 Supabase PostgreSQL 中的诊断记录。",
    },
  },
  stores: {
    title: "店铺档案",
    description: "管理你的 Shopify 店铺与品牌调性，支持零延迟乐观更新。",
    addStore: "添加店铺",
    emptyTitle: "暂无店铺档案",
    emptyDescription:
      "添加你的第一个 Shopify 店铺，让后续 SEO 诊断与 RAG 客服回复自动匹配品牌语气。",
    addFirstStore: "添加第一个店铺",
    noAudienceNote: "暂未填写目标受众说明。",
    dialogCreateTitle: "添加店铺档案",
    dialogEditTitle: "编辑店铺档案",
    dialogDescription:
      "保存你的 Shopify 店铺信息与品牌语气，AI 诊断将自动据此定制优化建议。",
    fieldName: "店铺名称",
    fieldNamePlaceholder: "例如：Nordic Brew 精品咖啡",
    fieldUrl: "Shopify 店铺网址",
    fieldUrlPlaceholder: "https://nordicbrew.myshopify.com",
    fieldBrandTone: "品牌语气",
    fieldAudience: "目标受众（选填）",
    fieldAudiencePlaceholder:
      "例如：偏好单一产地手冲豆与高颜值冲煮器具的精品咖啡爱好者。",
    submitCreate: "确认添加",
    submitEdit: "保存修改",
    validationFallback: "请检查填写的店铺信息。",
    brandTones: {
      professional: "专业严谨",
      friendly: "亲切友好",
      luxury: "高端轻奢",
      playful: "活泼有趣",
    },
    toastAdded: "已添加店铺",
    toastUpdated: "已更新店铺",
    toastDeleted: "已删除店铺",
  },
  generations: {
    title: "生成历史",
    description: "查看保存在 Supabase 中的 SEO 诊断草稿与 AI 生成记录。",
    saveDraft: "保存草稿",
    urlPlaceholder: "商品链接（选填，例如 myshop.com/products/mug）",
    promptPlaceholder: "优化重点（例如：优化标题关键词与 Meta 描述）",
    draftCostHint: "保存草稿不消耗积分（0 积分），仅在执行 AI 分析时扣费。",
    saveToHistory: "保存到历史",
    validationFallback: "请输入有效的优化需求描述。",
    emptyTitle: "暂无生成记录",
    emptyDescription:
      "现在就可以保存一条诊断草稿体验乐观更新，或待接入 AI 诊断后自动沉淀记录。",
    deleteRecordAria: "删除该条记录",
    types: {
      seo_diagnostic: "SEO 诊断",
      rag_qa: "RAG 问答",
      chat: "AI 对话",
    },
    toastSaved: "已保存诊断草稿到历史记录",
    toastDeleted: "已删除该条历史记录",
  },
  billing: {
    buyCredits: "充值积分",
    dialogTitle: "购买积分套餐",
    dialogDescription:
      "通过 Stripe Checkout 一次性购买，支付完成后经 Webhook 验签并幂等自动到账。",
    popularBadge: "推荐",
    oneTime: "一次性",
    redirectingCheckout: "正在跳转收银台...",
    choosePack: "立即购买",
    perCreditUnit: "/ 积分",
    secureStripeNote:
      "由 Stripe 安全处理支付；积分永久有效，通过数据库事务与唯一事件键防重复发放。",
    packs: {
      starter_50: {
        name: "入门包",
        subtitle: "适合为核心主力商品快速体验 SEO 诊断。",
      },
      growth_200: {
        name: "成长包",
        subtitle: "高性价比，适合日常 Shopify 选品与 RAG 客服问答。",
      },
      scale_600: {
        name: "旗舰包",
        subtitle: "面向多店铺高频诊断与批量知识库运营。",
      },
    },
    toastSuccess: "支付已提交！积分正通过 Stripe Webhook 同步到账。",
    toastCanceled: "已取消支付，未产生任何扣款。",
    ledgerTitle: "积分流水",
    ledgerDescription: "记录在 PostgreSQL 中的 Stripe 充值与积分变动明细。",
    ledgerEmptyTitle: "暂无充值流水",
    ledgerEmptyDescription:
      "你已拥有 20 初始免费积分；通过 Stripe 完成任意充值后，到账流水会自动展示在这里。",
    balanceAfterLabel: "变动后余额",
    types: {
      stripe_topup: "Stripe 充值",
      ai_usage: "AI 消耗",
      signup_bonus: "注册赠送",
      refund: "退款",
    },
  },
};
