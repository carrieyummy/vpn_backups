/**
 * 兼容 Clash Verge 与 FlClash：以 ChatGPT 页面检测筛选 AI 路径，缩短兜底复查并补充启动定向 DNS。
 * @param {object} config Clash/mihomo 订阅配置；节点名称用于识别国家。
 * @param {string} profileName 覆写运行时传入的订阅名称，当前逻辑未使用。
 * @returns {object} 修改后的配置；AI 候选为空时拒绝连接，仅 provider 的订阅不作覆写。
 */
function main(config, profileName) {
  // 通用自动测速的默认间隔，单位：秒；保留订阅中已有的值。
  const autoTestInterval = 60;
  // 通用、AI 和国家测速组共用的默认切换容差（毫秒），保留订阅已有值（含 0）。
  const autoTolerance = 500;
  // AI 与国家自动组的默认间隔，单位：秒。
  const aiTestInterval = 30;
  // 父兜底组更频繁复查，减少子节点测活后等待父组下一轮检测的空窗，单位：秒。
  const fallbackInterval = 10;
  // AI 自动组共用成功条件；选择依据定时检测及内核缓存，并非逐请求验证。
  const aiHealthCheck = {
    url: "https://chatgpt.com/",
    "expected-status": 200,
    timeout: 8000,
    lazy: false,
  };
  const defaultAutoGroupName = "自动选择";
  const aiGroupName = "AI";
  const aiAutoGroupName = "AI自动";
  const aiFallbackGroupName = "AI自动兜底";
  const otherCountryAutoGroupName = "其他国家自动";
  const countryAutoGroups = [
    {
      name: "新加坡自动",
      keywords: ["新加坡", "狮城", "SG", "SGP", "Singapore", "🇸🇬"],
    },
    {
      name: "韩国自动",
      keywords: [
        "韩国",
        "韓國",
        "南韩",
        "南韓",
        "首尔",
        "首爾",
        "釜山",
        "KR",
        "KOR",
        "Korea",
        "Seoul",
        "Busan",
        "🇰🇷",
      ],
    },
    {
      name: "日本自动",
      keywords: [
        "日本",
        "东京",
        "大阪",
        "JP",
        "JPN",
        "Japan",
        "Tokyo",
        "Osaka",
        "🇯🇵",
      ],
    },
    {
      name: "美国自动",
      keywords: [
        "美国",
        "美國",
        "美",
        "US",
        "USA",
        "United States",
        "America",
        "Los Angeles",
        "San Jose",
        "Seattle",
        "Dallas",
        "New York",
        "🇺🇸",
      ],
    },
  ];

  // AI 和兜底国家组按节点名称排除中国大陆、香港、澳门、台湾。
  const blockKeywords = [
    "中国",
    "中國",
    "大陆",
    "大陸",
    "内地",
    "內地",
    "北京",
    "上海",
    "广州",
    "廣州",
    "深圳",
    "CN",
    "CHN",
    "China",
    "Mainland",
    "Beijing",
    "Shanghai",
    "Guangzhou",
    "Shenzhen",
    "🇨🇳",
    "香港",
    "港",
    "HK",
    "HKG",
    "Hong Kong",
    "HongKong",
    "Hong-Kong",
    "🇭🇰",
    "澳门",
    "澳門",
    "MO",
    "MAC",
    "MFM",
    "Macau",
    "Macao",
    "🇲🇴",
    "台湾",
    "台灣",
    "臺灣",
    "台北",
    "臺北",
    "TW",
    "TWN",
    "Taiwan",
    "Taipei",
    "TPE",
    "🇹🇼",
  ];

  const infoKeywords = [
    "剩余流量",
    "套餐到期",
    "距离下次",
    "官网",
    "流量",
    "到期",
    "过期",
    "expire",
    "traffic",
    "subscription",
    "官网",
    "重置",
  ];

  // 私有域名由 build_clash_script.js 从本地 JSON 注入；公开版本为空，客户端无需文件 IO。
  const privateForceProxyDomains = /* @private-force-proxy-domains */ [];

  // 对 AI 域名强制代理；私有域名排在通用名单之前。
  const forceProxyDomains = [
    ...privateForceProxyDomains,
    // OpenAI
    "openai.com",
    "chatgpt.com",
    "api.openai.com",
    "auth.openai.com",
    "oaistatic.com",
    "oaiusercontent.com",
    // Grok
    "grok.com",
    "x.ai",
    "grokusercontent.com",
    "grok-sandbox.com",
    "grokipedia.com",
    "x.com",
    "twitter.com",
    "twimg.com",
    "t.co",
    "accounts.google.com",
    "gstatic.com",
    "googleapis.com",
    "googleusercontent.com"
  ];

  // 强制直连：B 站、Outlook、Teams、微软身份验证及 Windows 网络检测。
  const forceDirectDomains = [
    // B 站主站、短链接、接口、图片与视频 CDN；优先于原订阅中被改写到 AI 的规则。
    "bilibili.com",
    "b23.tv",
    "biliapi.com",
    "biliapi.net",
    "hdslb.com",
    "hdslb.org",
    "bilivideo.com",
    "bilivideo.cn",
    "bilivideo.net",
    // 微软服务
    "outlook.cloud.microsoft",
    "outlook.office.com",
    "outlook.office365.com",
    "outlook.live.com",
    "outlook.com",
    "live.com",
    "office.com",
    "office.net",
    "office365.com",
    "microsoft.com",
    "msftncsi.com",
    "msftconnecttest.com",
    "static.microsoft",
    "cdn.office.net",
    "sharepoint.com",
    "onedrive.com",
    "cloud.microsoft",
    "microsoftusercontent.com",
    "smtp.office365.com",
    "imap-mail.outlook.com",
    "smtp-mail.outlook.com",
    "autodiscover-s.outlook.com",
    "teams.cloud.microsoft",
    "teams.microsoft.com",
    "skype.com",
    "lync.com",
    "broadcast.skype.com",
    "login.microsoftonline.com",
    "login.windows.net",
    "microsoftonline.com",
    // Teams/OneAuth 登录还会访问这些独立域名，仅直连 teams.microsoft.com 并不完整。
    // 来源：https://learn.microsoft.com/microsoft-365/enterprise/urls-and-ip-address-ranges
    "microsoftonline-p.com",
    "clientconfig.microsoftonline-p.net",
    "msidentity.com",
    "msftidentity.com",
    "microsoftazuread-sso.com",
    "account.activedirectory.windowsazure.com",
    "accounts.accesscontrol.windows.net",
    "enterpriseregistration.windows.net",
    "graph.windows.net",
    "msftauth.net",
    "msauth.net",
    "msftauthimages.net",
    "msauthimages.net",
    "msecnd.net",
    "phonefactor.net",
  ];

  // 强制直连域名及启动解析共用定向 DoH；#DIRECT 使查询本身直连，避开 fallback 代理路径。
  const forceDirectDnsServers = [
    "https://dns.alidns.com/dns-query#DIRECT",
    "https://doh.pub/dns-query#DIRECT",
  ];

  // 可选的整 IP 直连名单，影响该地址的所有端口；仅在确认目标能稳定直连时启用。
  // 微软域名的 DNS 已单独处理，无需为修复 Teams 把所有备用 DNS 地址加入此处。
  const forceDirectCidrs = [
    // "1.1.1.1/32",
    // "8.8.8.8/32"
  ];

  if (!config || typeof config !== "object" || Array.isArray(config)) {
    return config;
  }

  // 覆写运行时无法展开 provider 中的节点；混合订阅的 AI 候选只取内联节点。
  const providers = config["proxy-providers"];
  const providerNames = new Set(
    providers && typeof providers === "object" && !Array.isArray(providers) ? Object.keys(providers) : [],
  );
  if (
    (!Array.isArray(config.proxies) || config.proxies.length === 0) &&
    providerNames.size > 0
  ) {
    return config;
  }

  config.proxies = Array.isArray(config.proxies) ? config.proxies : [];
  config["proxy-groups"] = Array.isArray(config["proxy-groups"])
    ? config["proxy-groups"].filter((group) => group && typeof group.name === "string")
    : [];
  config.rules = Array.isArray(config.rules) ? config.rules : [];
  const proxyGroups = config["proxy-groups"];
  const realNodeNames = unique(
    config.proxies.map((proxy) => proxy?.name).filter((name) => typeof name === "string" && name),
  );
  const realNodeSet = new Set(realNodeNames);
  const countryAutoGroupNames = [
    ...countryAutoGroups.map((group) => group.name),
    otherCountryAutoGroupName,
  ];
  const groupMap = new Map();
  for (const group of proxyGroups) {
    if (groupMap.has(group.name) || realNodeSet.has(group.name)) {
      throw new Error(`节点或策略组名称冲突：${group.name}`);
    }
    groupMap.set(group.name, group);
  }
  const originalGroupNames = new Set(groupMap.keys());

  /**
   * 按输入顺序去重名称。
   * @param {string[]} names 节点或策略组名称数组。
   * @returns {string[]} 保持首次出现顺序的新数组。
   */
  function unique(names) {
    return [...new Set(names)];
  }

  /**
   * 检查文本是否包含任一提示关键词。
   * @param {string} value 节点名称。
   * @param {string[]} keywords 需要忽略大小写匹配的关键词。
   * @returns {boolean} 是否命中关键词。
   */
  function includesAny(value, keywords) {
    const text = String(value || "").toLowerCase();
    return keywords.some((keyword) => text.includes(keyword.toLowerCase()));
  }

  /**
   * 匹配地区名称、旗帜及短代码；代码可紧接编号，不误匹配 Montreal。
   * @param {string} value 节点名称。
   * @param {string[]} keywords 地区标识，两至三位大写字母按字母边界匹配。
   * @returns {boolean} 是否命中地区。
   */
  function includesCountryKeyword(value, keywords) {
    const text = String(value || "").toLowerCase();
    return keywords.some((keyword) =>
      /^[A-Z]{2,3}$/.test(keyword)
        ? new RegExp("(^|[^a-z])" + keyword.toLowerCase() + "([^a-z]|$)").test(text)
        : text.includes(keyword.toLowerCase()),
    );
  }

  /**
   * 排除订阅流量、到期等提示节点。
   * @param {string} name 内联节点名称。
   * @returns {boolean} 是否为可供通用代理使用的真实节点。
   */
  function isUsableRealNode(name) {
    return realNodeSet.has(name) && !includesAny(name, infoKeywords);
  }

  /**
   * 为 AI 候选额外排除中国大陆及港澳台名称。
   * @param {string} name 内联节点名称，地区识别仅依据名称。
   * @returns {boolean} 是否允许进入 GPT 检测候选池。
   */
  function isWantedRealNode(name) {
    return isUsableRealNode(name) && !includesCountryKeyword(name, blockKeywords);
  }

  /**
   * 按英文字母边界识别 AI 组，兼容中文、数字及 emoji 前后缀。
   * @param {string} name 策略组名称；Main、Taiwan 等单词不会命中。
   * @returns {boolean} 是否含独立 AI、OpenAI 或 ChatGPT 标识。
   */
  function isAiGroupName(name) {
    return /(^|[^a-z])(?:OpenAI|ChatGPT|AI)(?=$|[^a-z])/i.test(String(name || ""));
  }

  /**
   * 判断是否为脚本管理的国家自动组。
   * @param {string} name 策略组名称。
   * @returns {boolean} 是否匹配固定国家组名称。
   */
  function isCountryAutoGroupName(name) {
    return countryAutoGroupNames.includes(name);
  }

  /**
   * 判断组是否从已配置的 provider 动态引入节点；不尝试展开其内容。
   * @param {object} group 待检查的策略组。
   * @returns {boolean} 是否使用 use、include-all 或 include-all-providers 引入 provider。
   */
  function hasProviderCandidates(group) {
    return providerNames.size > 0 && Boolean(
      group["include-all"] || group["include-all-providers"] ||
      (Array.isArray(group.use) && group.use.some((name) => providerNames.has(name))),
    );
  }

  /**
   * 读取或创建指定类型的受控组，拒绝与真实节点重名。
   * @param {string} name 组名，必须在配置中唯一。
   * @param {string} type select、url-test 或 fallback。
   * @returns {object} 保留已有自定义间隔等字段的策略组。
   */
  function ensureGroup(name, type) {
    if (realNodeSet.has(name)) {
      throw new Error(`生成的策略组与节点重名：${name}`);
    }
    let group = groupMap.get(name);
    if (!group) {
      group = { name, type, proxies: [] };
      groupMap.set(name, group);
      proxyGroups.push(group);
    }
    group.type = type;
    return group;
  }

  /**
   * 写入封闭候选名单，移除可能追加节点或过滤 REJECT 的订阅设置。
   * @param {object} group 受控 AI 或国家策略组。
   * @param {string[]} names 已筛选的节点或受控组名称。
   * @returns {void} 自动组将 REJECT 置首，全部失败时由内核回到拒绝候选。
   */
  function setExplicitProxies(group, names) {
    group.proxies = unique(group.type === "select" ? names : ["REJECT", ...names]);
    for (const key of [
      "use", "include-all", "include-all-proxies", "include-all-providers",
      "filter", "exclude-filter", "exclude-type",
    ]) {
      delete group[key];
    }
    group["empty-fallback"] = "REJECT";
  }

  /**
   * 为自动组统一 GPT 检测条件，手选入口只负责选择，不重复启动后台检测。
   * @param {object} group 受控 AI 手选入口、自动父组或国家子组。
   * @returns {void} 保留自动组已有合法正整数间隔和零容差；切换仍需等待检测及内核缓存。
   */
  function applyAiHealthCheck(group) {
    if (group.type === "select") {
      for (const key of ["url", "expected-status", "timeout", "lazy", "interval"]) {
        delete group[key];
      }
      return;
    }
    Object.assign(group, aiHealthCheck);
    if (!Number.isInteger(group.interval) || group.interval <= 0) {
      group.interval = group.type === "fallback" ? fallbackInterval : aiTestInterval;
    }
    if (group.type === "url-test" && group.tolerance === undefined) {
      group.tolerance = autoTolerance;
    }
    delete group["default-selected"];
  }

  /**
   * 拆分规则的顶层逗号，保留逻辑括号、正则字符类、量词及字段引号。
   * @param {string} rule 原始 Clash 规则字符串。
   * @returns {string[]|null} 原样字段数组；括号或引号不完整时返回 null。
   */
  function splitRuleFields(rule) {
    if (typeof rule !== "string") return null;
    const parts = [];
    const stack = [];
    let quote = "";
    let start = 0;
    for (let i = 0; i < rule.length; i += 1) {
      const char = rule[i];
      if (char === "\\") {
        i += 1;
        continue;
      }
      if (quote) {
        if (char === quote) quote = "";
        continue;
      }
      if ((char === '"' || char === "'") &&
          (!rule.slice(start, i).trim() || /[(,]\s*$/.test(rule.slice(start, i)))) {
        quote = char;
      } else if (stack[stack.length - 1] === "[" && char !== "]") {
        continue;
      } else if (["(", "[", "{"].includes(char)) {
        stack.push(char);
      } else if (")]}".includes(char)) {
        const expected = { ")": "(", "]": "[", "}": "{" }[char];
        if (stack.pop() !== expected) return null;
      } else if (char === "," && stack.length === 0) {
        parts.push(rule.slice(start, i));
        start = i + 1;
      }
    }
    if (quote || stack.length) return null;
    parts.push(rule.slice(start));
    return parts;
  }

  /**
   * 识别实际策略字段，SUB-RULE 的末字段属于子规则名，不参与策略替换。
   * @param {string} rule 原始规则，可包含尾部 no-resolve、src 参数。
   * @returns {object|null} 字段、规则类型和策略位置，非字符串或不完整规则返回 null。
   */
  function parseRule(rule) {
    const parts = splitRuleFields(rule);
    if (!parts || parts.length < 2) return null;
    const type = parts[0].trim().toUpperCase();
    let policyIndex = parts.length - 1;
    while (policyIndex > 0 && ["no-resolve", "src"].includes(parts[policyIndex].trim())) {
      policyIndex -= 1;
    }
    if (type === "SUB-RULE") return { parts, type, policyIndex: -1 };
    if (policyIndex < (type === "MATCH" ? 1 : 2)) return null;
    return { parts, type, policyIndex };
  }

  /**
   * 将普通代理规则统一送入兜底，明确直连、拒绝和透传策略保持原样。
   * @param {string} rule 原始规则；子规则入口和无法解析的内容原样保留。
   * @returns {string} 只替换策略字段、保留空白与附加参数的规则。
   */
  function rewriteRulePolicy(rule) {
    const parsed = parseRule(rule);
    if (!parsed || parsed.policyIndex < 0) return rule;
    const { parts, policyIndex } = parsed;
    const value = parts[policyIndex].trim();
    if (["DIRECT", "REJECT", "REJECT-DROP", "PASS", "PASS-RULE", "COMPATIBLE", aiFallbackGroupName].includes(value)) {
      return rule;
    }
    parts[policyIndex] = parts[policyIndex].replace(/\S(?:[\s\S]*\S)?/, aiFallbackGroupName);
    return parts.join(",");
  }

  const allWantedNodes = realNodeNames.filter(isUsableRealNode);
  const allAiNodes = realNodeNames.filter(isWantedRealNode);

  // 先同步旧组名，再生成新组；规则策略在末尾统一改写，无需逐次重命名。
  const legacyAutoGroupName = "XDL自动选择";
  const legacyAutoGroup = groupMap.get(legacyAutoGroupName);
  if (legacyAutoGroup) {
    if (!groupMap.has(defaultAutoGroupName)) {
      legacyAutoGroup.name = defaultAutoGroupName;
      groupMap.set(defaultAutoGroupName, legacyAutoGroup);
    } else {
      proxyGroups.splice(proxyGroups.indexOf(legacyAutoGroup), 1);
    }
    groupMap.delete(legacyAutoGroupName);
    for (const group of proxyGroups) {
      if (Array.isArray(group.proxies)) {
        group.proxies = unique(group.proxies.map((name) =>
          name === legacyAutoGroupName ? defaultAutoGroupName : name,
        ));
      }
      if (group["default-selected"] === legacyAutoGroupName) {
        group["default-selected"] = defaultAutoGroupName;
      }
    }
    ensureGroup(defaultAutoGroupName, "url-test");
  }

  // 通用测速组保留原用途，不加入 AI 路径。源组仅从非 AI 手选组中选择。
  let autoGroups = proxyGroups.filter((group) =>
    group.type === "url-test" && !isAiGroupName(group.name) &&
    !isCountryAutoGroupName(group.name) && /自动|auto|♻/i.test(group.name),
  );
  if (!autoGroups.length) autoGroups = [ensureGroup(defaultAutoGroupName, "url-test")];
  for (const group of autoGroups) {
    const selects = proxyGroups.filter((candidate) =>
      candidate.type === "select" && !isAiGroupName(candidate.name) && Array.isArray(candidate.proxies),
    );
    const containing = selects.filter((candidate) => candidate.proxies.includes(group.name));
    const source = (containing.length ? containing : selects)
      .map((candidate) => ({ group: candidate, nodes: unique(candidate.proxies.filter(isUsableRealNode)) }))
      .sort((left, right) => right.nodes.length - left.nodes.length)[0];
    const nodes = group.name !== defaultAutoGroupName && source?.nodes.length ? source.nodes : allWantedNodes;
    // provider 组保留原显式名单及过滤范围，避免额外加入内联节点或丢失原候选。
    if (!hasProviderCandidates(group)) group.proxies = nodes.length ? nodes : ["REJECT"];
    group.url = group.url || "https://www.gstatic.com/generate_204";
    group.interval = group.interval || autoTestInterval;
    if (group.tolerance === undefined) group.tolerance = autoTolerance;
    group.lazy = false;
    if (source && !source.group.proxies.includes(group.name)) source.group.proxies.unshift(group.name);
  }

  const countryGroupNames = [];
  const countryCandidates = countryAutoGroups.map((country) => ({
    name: country.name,
    nodes: allAiNodes.filter((name) => includesCountryKeyword(name, country.keywords)),
  }));
  countryCandidates.push({
    name: otherCountryAutoGroupName,
    nodes: allAiNodes.filter((name) => !countryAutoGroups.some((country) => includesCountryKeyword(name, country.keywords))),
  });
  for (const { name, nodes } of countryCandidates) {
    if (!nodes.length) {
      groupMap.delete(name);
      continue;
    }
    const group = ensureGroup(name, "url-test");
    setExplicitProxies(group, nodes);
    applyAiHealthCheck(group);
    countryGroupNames.push(name);
  }

  if (allAiNodes.length) ensureGroup(aiAutoGroupName, "url-test");
  else groupMap.delete(aiAutoGroupName);
  const aiFallbackGroup = ensureGroup(aiFallbackGroupName, "fallback");
  setExplicitProxies(aiFallbackGroup, [
    ...countryGroupNames,
    ...(allAiNodes.length ? [aiAutoGroupName] : []),
  ]);
  applyAiHealthCheck(aiFallbackGroup);
  ensureGroup(aiGroupName, "select");

  // 受控手选入口只允许选择自动组，避免普通组或原始节点绕过 GPT 检测。
  const safeAiOptions = [aiFallbackGroupName, ...countryGroupNames, ...(allAiNodes.length ? [aiAutoGroupName] : [])];
  for (const group of groupMap.values()) {
    if (!isAiGroupName(group.name) || group.name === aiFallbackGroupName) continue;
    if (group.type === "select") {
      setExplicitProxies(group, safeAiOptions);
      group["default-selected"] = aiFallbackGroupName;
    } else {
      if (group.type !== "fallback") group.type = "url-test";
      setExplicitProxies(group, allAiNodes);
    }
    applyAiHealthCheck(group);
  }

  // 普通主手选组继续提供通用自动选择；AI 入口不经过此处，避免重新混入普通组。
  const autoGroupNames = autoGroups.map((group) => group.name);
  const preferredMainOptions = unique([...safeAiOptions, defaultAutoGroupName, ...autoGroupNames])
    .filter((name) => groupMap.has(name));
  for (const group of proxyGroups) {
    if (group.type === "select" && !isAiGroupName(group.name) && Array.isArray(group.proxies) &&
        autoGroupNames.some((name) => group.proxies.includes(name))) {
      group.proxies = unique([...preferredMainOptions, ...group.proxies]);
    }
  }

  // 固定管理组的位置；不依赖首次创建的插入顺序，保证再次覆写结果相同。
  const orderedNames = [defaultAutoGroupName, aiAutoGroupName, aiFallbackGroupName, aiGroupName, ...countryGroupNames];
  const firstGroups = orderedNames.filter((name) => groupMap.has(name)).map((name) => groupMap.get(name));
  const restGroups = proxyGroups.filter((group) => groupMap.get(group.name) === group && !orderedNames.includes(group.name));
  proxyGroups.splice(0, proxyGroups.length, ...firstGroups, ...restGroups);

  /**
   * 清理不存在的组、自引用与回边，修正失效默认选项。
   * @returns {void} 原地更新静态引用；保留 provider 的引入设置及未展开节点的默认选择。
   */
  function sanitizeGroupReferences() {
    const builtins = new Set(["DIRECT", "REJECT", "REJECT-DROP", "PASS", "PASS-RULE", "COMPATIBLE", "GLOBAL"]);
    const visiting = new Set();
    const visited = new Set();

    /**
     * 深度遍历并移除当前路径上的回边。
     * @param {object} group 待校验的现存策略组。
     * @returns {void} 更新名单；同一组最多完整遍历一次。
     */
    function visit(group) {
      if (visited.has(group.name)) return;
      visiting.add(group.name);
      if (Array.isArray(group.proxies)) {
        group.proxies = unique(group.proxies).filter((name) => {
          if (name === group.name || visiting.has(name)) return false;
          if (groupMap.has(name)) {
            visit(groupMap.get(name));
            return true;
          }
          return realNodeSet.has(name) || (builtins.has(name) && name !== "GLOBAL");
        });
        if (!group.proxies.length && !group.use?.length &&
            !group["include-all"] && !group["include-all-proxies"] && !group["include-all-providers"]) {
          group.proxies = ["REJECT"];
        }
        const selected = group["default-selected"];
        // provider 节点可作为默认选择，但不能直接写入 proxies；由内核解析和校验。
        // 已删除组、未动态引入的静态节点及内置策略仍按显式名单修正。
        const knownSelected = realNodeSet.has(selected) || groupMap.has(selected) ||
          originalGroupNames.has(selected) || builtins.has(selected);
        const dynamicSelected = (hasProviderCandidates(group) && !knownSelected) ||
          ((group["include-all"] || group["include-all-proxies"]) && realNodeSet.has(selected));
        if (selected && !group.proxies.includes(selected) && !dynamicSelected) {
          group["default-selected"] = group.proxies[0];
        }
      }
      visiting.delete(group.name);
      visited.add(group.name);
    }
    for (const group of proxyGroups) visit(group);
  }
  sanitizeGroupReferences();

  // 不创建或启用原先不存在/禁用的 DNS；业务出站规则与 DNS 查询的直连路径相互独立。
  const dns = config.dns;
  if (dns && typeof dns === "object" && !Array.isArray(dns) && dns.enable !== false) {
    dns["fallback-lazy-query"] = true;
    const current = dns["nameserver-policy"];
    const policy = current && typeof current === "object" && !Array.isArray(current) ? { ...current } : {};
    for (const domain of forceDirectDomains) policy["+." + domain] = [...forceDirectDnsServers];
    // 从检测配置读取主机名；使用精确策略覆盖同名旧设置，避免测活解析依赖未就绪的 AI 组。
    const healthCheckHost = aiHealthCheck.url.match(/^https?:\/\/([^/:?#]+)/i)?.[1];
    if (healthCheckHost) policy[healthCheckHost] = [...forceDirectDnsServers];
    dns["nameserver-policy"] = policy;
    // 显式节点 DNS 已有独立用途时保留；缺失或空列表时补齐，避免回落到依赖 AI 组的普通解析。
    const nodeDns = dns["proxy-server-nameserver"];
    if (!nodeDns || (Array.isArray(nodeDns) && nodeDns.length === 0)) {
      dns["proxy-server-nameserver"] = [...forceDirectDnsServers];
    }
  }

  const forcedDomains = new Set([...forceDirectDomains, ...forceProxyDomains]);
  const forcedCidrs = new Set(forceDirectCidrs);
  const cleanedRules = config.rules.filter((rule) => {
    const parsed = parseRule(rule);
    if (!parsed) return true;
    const payload = parsed.parts[1].trim().toLowerCase();
    return !(["DOMAIN", "DOMAIN-SUFFIX"].includes(parsed.type) && forcedDomains.has(payload)) &&
      !(parsed.type === "IP-CIDR" && forcedCidrs.has(payload));
  });
  const rewrittenRules = cleanedRules.map(rewriteRulePolicy);
  // 子规则入口名保持不变，代理策略只在子规则内容中改写。
  const subRules = config["sub-rules"];
  if (subRules && typeof subRules === "object" && !Array.isArray(subRules)) {
    for (const name of Object.keys(subRules)) {
      if (Array.isArray(subRules[name])) subRules[name] = subRules[name].map(rewriteRulePolicy);
    }
  }
  config.rules = [
    ...unique(forceDirectCidrs).map((cidr) => `IP-CIDR,${cidr},DIRECT,no-resolve`),
    ...unique(forceDirectDomains).map((domain) => `DOMAIN-SUFFIX,${domain},DIRECT`),
    ...unique(forceProxyDomains).map((domain) => `DOMAIN-SUFFIX,${domain},${aiGroupName}`),
    ...rewrittenRules,
  ];
  return config;
}
