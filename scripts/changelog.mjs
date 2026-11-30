// Keep a Changelog 风格 CHANGELOG.md 的 release notes 提取/校验工具。
// 适配 Axiom 的 Keep a Changelog 格式（## [version] 分节）。
//
// 用法：
//   node scripts/changelog.mjs extract --tag v0.1.0 --changelog CHANGELOG.md [--output release-notes.md]
//   node scripts/changelog.mjs validate --tag v0.1.0 --changelog CHANGELOG.md
//   node scripts/changelog.mjs stamp --tag v0.1.0 --changelog CHANGELOG.md [--date YYYY-MM-DD] [--in-place]
//
// stamp 的两种用法：
//   --output <file>  对副本盖章（发布链生成 changelog.json / 发布说明时用，仓库文件不动）
//   --in-place       把发布日期写回仓库 CHANGELOG 本身（release:tag 打 tag 前调用：
//                    发布日期自此有唯一权威来源，下一次 bump 不再猜日期）
//
// 纯 Node 实现（无第三方依赖）；extract/validate/stamp 的纯函数可被单测直接 import。

import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/**
 * 从标题行解析版本号："## [0.1.0] - 未发布" → "0.1.0"。
 * 非版本分节（如 "## [Unreleased]" 仍会解析出 "Unreleased"）由调用方按需忽略。
 */
export function parseVersionFromHeading(line) {
  const match = line.match(/^##\s*\[([^\]]+)\]/)
  return match ? match[1] : null
}

/**
 * 提取指定 tag 的 release notes 正文。
 * 定位 "## [<version>]" 分节，采集到下一个 "## " 分节前；返回 trim 后的正文。
 * 条目不存在或正文为空时返回 null。
 */
export function extractReleaseNotes({ tag, changelog }) {
  const version = tag.replace(/^v/, '')
  const content = readFileSync(changelog, 'utf8')
  const lines = content.split('\n')
  let inSection = false
  const captured = []
  for (const line of lines) {
    if (/^##\s/.test(line)) {
      if (inSection) break
      if (parseVersionFromHeading(line) === version) {
        inSection = true
        continue
      }
    }
    if (inSection) captured.push(line)
  }
  if (!inSection) return null
  const text = captured.join('\n').trim()
  return text.length > 0 ? text : null
}

/** 校验 tag 在 CHANGELOG 中存在且非空。 */
export function validateReleaseNotes({ tag, changelog }) {
  return extractReleaseNotes({ tag, changelog }) !== null
}

/** 本地日期 YYYY-MM-DD（发布日用本地时区，而非 UTC）。 */
function localDate() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 转义正则元字符（版本号里的「.」必须转义，否则 1.0.0 会匹配任意字符）。 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
}

/**
 * 把指定版本分节的「未发布」占位改成发布日期。
 *
 * 版本分节在 bump 时以「未发布」占位创建，发布日期要等到真正发布那一刻才确定——
 * 但发布产物（官网 changelog.json）在发布瞬间从 CHANGELOG 生成，此时标题仍是
 * 「未发布」，官网就会把「未发布」当发布日期显示给用户。本函数在生成发布产物前
 * 对 CHANGELOG 副本盖上真实发布日期（默认不改仓库文件，避免污染工作树）。
 *
 * **幂等**：标题已带发布日期时原样返回。发布日期的唯一权威来源是仓库 CHANGELOG
 * 本身——release:tag 打 tag 那一刻就把真实发布日期写进仓库文件；
 * 之后的任何一次产物生成都不得用「生成时刻」覆盖它（覆盖会把真实发布日改成跑
 * 脚本那天，v0.7.8 就曾因此在仓库里差了一天）。
 *
 * 找不到该版本分节、或日期格式非法时返回 null（调用方 fail-closed）。
 */
export function stampReleaseDate({ tag, changelog, date }) {
  const version = tag.replace(/^v/, '')
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(date)) return null
  const content = readFileSync(changelog, 'utf8')
  const heading = new RegExp(`^## \\[${escapeRegExp(version)}\\] - (\\S+)$`, 'mu')
  const match = content.match(heading)
  if (!match) return null
  if (match[1] !== '未发布') return content
  return content.replace(heading, `## [${version}] - ${date}`)
}

function main() {
  const args = process.argv.slice(2)
  const command = args[0]
  const options = { tag: null, changelog: null, output: null, date: null, inPlace: false }
  for (let i = 1; i < args.length; i++) {
    switch (args[i]) {
      case '--tag':
        options.tag = args[++i]
        break
      case '--changelog':
        options.changelog = args[++i]
        break
      case '--output':
        options.output = args[++i]
        break
      case '--date':
        options.date = args[++i]
        break
      case '--in-place':
        options.inPlace = true
        break
      default:
        console.error(`unknown argument: ${args[i]}`)
        process.exit(2)
    }
  }
  if (!options.tag || !options.changelog) {
    console.error(
      'usage: node scripts/changelog.mjs <extract|validate|stamp> --tag vX.Y.Z --changelog CHANGELOG.md [--output <file>] [--date YYYY-MM-DD] [--in-place]',
    )
    process.exit(2)
  }

  const changelog = path.resolve(root, options.changelog)

  if (command === 'validate') {
    if (validateReleaseNotes({ tag: options.tag, changelog })) {
      console.log(`Validated changelog entry: ${options.tag}`)
      process.exit(0)
    }
    console.error(`Missing or empty changelog entry for ${options.tag}`)
    process.exit(1)
  }

  if (command === 'extract') {
    const notes = extractReleaseNotes({ tag: options.tag, changelog })
    if (notes === null) {
      console.error(`Missing or empty changelog entry for ${options.tag}`)
      process.exit(1)
    }
    if (options.output) {
      writeFileSync(path.resolve(root, options.output), `${notes}\n`)
      console.log(`Extracted changelog entry: ${options.tag} -> ${options.output}`)
    } else {
      process.stdout.write(`${notes}\n`)
    }
    process.exit(0)
  }

  if (command === 'stamp') {
    // 未给 --date 时用本地当天（发布当天的日期）。
    const date = options.date ?? localDate()
    const stamped = stampReleaseDate({ tag: options.tag, changelog, date })
    if (stamped === null) {
      console.error(
        `无法盖发布日期：${options.tag} 分节不存在或日期格式非法（收到 ${date}）`,
      )
      process.exit(1)
    }
    // --in-place：把发布日期写回仓库 CHANGELOG 本身（release:tag 打 tag 前调用），
    // 此后仓库文件即为发布日期的唯一权威来源；重复调用幂等（已带日期则不改）。
    if (options.inPlace) {
      const current = readFileSync(changelog, 'utf8')
      const version = options.tag.replace(/^v/, '')
      const heading = new RegExp(`^## \\[${escapeRegExp(version)}\\] - (\\S+)$`, 'mu')
      const headingDate = stamped.match(heading)?.[1] ?? date
      if (current === stamped) {
        console.log(`发布日期已是 ${headingDate}：${options.tag} 分节未改动`)
      } else {
        writeFileSync(changelog, stamped)
        console.log(`已写入发布日期：${options.tag} -> ${headingDate}`)
      }
      process.exit(0)
    }
    const target = options.output ? path.resolve(root, options.output) : null
    if (target) {
      writeFileSync(target, stamped)
      console.log(`Stamped changelog entry: ${options.tag} -> ${target}`)
    } else {
      process.stdout.write(stamped)
    }
    process.exit(0)
  }

  console.error(`unknown command: ${command}`)
  process.exit(2)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main()
}
