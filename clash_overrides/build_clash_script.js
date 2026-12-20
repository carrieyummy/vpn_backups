/**
 * 在 Node.js 中读取私有域名并生成独立的 Clash/FlClash 覆写脚本。
 * 文件读取只发生在本地构建时；生成的客户端脚本不依赖 Node.js 或文件系统 API。
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { domainToASCII } = require("node:url");
const { parseArgs } = require("node:util");

const injectionMarker = "/* @private-force-proxy-domains */ []";

/**
 * 读取并校验私有域名，统一为小写 ASCII 域名并去重。
 * @param {string} configPath 私有 JSON 文件的绝对路径；forceProxyDomains 必须是字符串数组。
 * @returns {string[]} 可用于 DOMAIN-SUFFIX 的域名，不包含协议、路径、端口或通配符。
 */
function readPrivateDomains(configPath) {
  const text = fs.readFileSync(configPath, "utf8").replace(/^\uFEFF/, "");
  let config;
  try {
    config = JSON.parse(text);
  } catch {
    throw new Error("私有配置不是有效的 JSON，请检查引号和逗号。");
  }

  if (!config || !Array.isArray(config.forceProxyDomains)) {
    throw new Error("私有配置必须包含 forceProxyDomains 字符串数组。");
  }

  const domainPattern =
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  const domains = config.forceProxyDomains.map((value, index) => {
    if (typeof value !== "string" || /[\s/:\\?#*,]/.test(value.trim())) {
      throw new Error(`第 ${index + 1} 个私有域名格式错误，请只填写域名。`);
    }
    const domain = domainToASCII(value.trim().toLowerCase());
    if (!domainPattern.test(domain)) {
      throw new Error(`第 ${index + 1} 个私有域名格式错误，请检查域名标签。`);
    }
    return domain;
  });

  return [...new Set(domains)];
}

/**
 * 将私有域名注入公开脚本中的唯一占位符，用 START/END 标记本地区块，并检查生成结果的 JavaScript 语法。
 * @param {string} source 公开覆写脚本内容，必须包含且仅包含一个注入占位符。
 * @param {string[]} domains 已校验、去重的私有域名。
 * @returns {string} 可直接粘贴到客户端的完整脚本；此结果包含私有内容。
 */
function renderPrivateScript(source, domains) {
  const parts = source.split(injectionMarker);
  if (parts.length !== 2) {
    throw new Error("公开脚本必须包含且仅包含一个私有域名注入占位符。");
  }
  const literal = JSON.stringify(domains, null, 2).replace(/\n/g, "\n  ");
  const script = `${parts[0]}/* START */ ${literal} /* END */${parts[1]}`;
  new vm.Script(script, { filename: "Script.local.js" });
  return script;
}

/**
 * 解析命令行选项并生成私有脚本；默认路径均相对于脚本所在目录，与当前目录无关。
 * @param {string[]} args 命令行参数，支持 --source、--private-config、--output 和 --help。
 * @returns {void} 写入本地输出文件并显示路径及域名数量，不打印私有域名。
 */
function main(args = process.argv.slice(2)) {
  const { values } = parseArgs({
    args,
    options: {
      source: {
        type: "string",
        default: path.join(__dirname, "clash_win_apk.js"),
      },
      "private-config": {
        type: "string",
        default: path.join(__dirname, "..", "local", "clash.private.json"),
      },
      output: {
        type: "string",
        default: path.join(__dirname, "Script.local.js"),
      },
      help: { type: "boolean", short: "h", default: false },
    },
    strict: true,
    allowPositionals: false,
  });

  if (values.help) {
    console.log(
      "用法：node clash_overrides/build_clash_script.js [选项]\n" +
        "  --source <文件>          公开脚本，默认 clash_overrides/clash_win_apk.js\n" +
        "  --private-config <文件>  私有 JSON，默认 local/clash.private.json\n" +
        "  --output <文件>          私有输出，默认 clash_overrides/Script.local.js\n" +
        "  --help, -h               仅显示帮助，不生成文件\n" +
        "显式传入的相对路径基于当前目录；非默认输出必须使用 .private.js 后缀。",
    );
    return;
  }

  const sourcePath = path.resolve(values.source);
  const configPath = path.resolve(values["private-config"]);
  const outputPath = path.resolve(values.output);
  if ([sourcePath, configPath].includes(outputPath)) {
    throw new Error("输出路径不能覆盖公开脚本或私有配置。");
  }
  if (outputPath !== path.join(__dirname, "Script.local.js") && !outputPath.endsWith(".private.js")) {
    throw new Error("非默认输出必须使用 .private.js 后缀，使 Git 忽略规则生效。");
  }

  const domains = readPrivateDomains(configPath);
  const script = renderPrivateScript(fs.readFileSync(sourcePath, "utf8"), domains);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, script, "utf8");
  console.log(`已生成：${outputPath}`);
  console.log(`已注入 ${domains.length} 个私有域名；此生成文件仅供本地客户端使用。`);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(`生成失败：${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { readPrivateDomains, renderPrivateScript, main };
