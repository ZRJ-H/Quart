import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { resolveRelative } from "../util/path"
import { classNames } from "../util/lang"
import { QuartzPluginData } from "../plugins/vfile"

interface Category {
  slug: string
  label: string
  kind?: "daily" | "weekly"
}

const defaultCategories = (): Category[] => [
  { slug: "AI科技动态", label: "AI动态", kind: "daily" },
  { slug: "GitHub-Trending", label: "GitHub", kind: "daily" },
  { slug: "时政要闻", label: "时政", kind: "daily" },
  { slug: "AI论文日报", label: "论文", kind: "daily" },
  { slug: "Hacker-News", label: "HN", kind: "daily" },
  { slug: "周报", label: "周报", kind: "weekly" },
]

const slugOrderKey = (file: QuartzPluginData): number => {
  const slug = file.slug ?? ""
  const dateMatch = slug.match(/(\d{4}-\d{2}-\d{2})/)
  if (dateMatch) {
    const ts = Date.parse(dateMatch[1])
    if (!Number.isNaN(ts)) return ts
  }
  const weekMatch = slug.match(/(\d{4})-?W(\d{1,2})/i)
  if (weekMatch) {
    const year = Number(weekMatch[1])
    const week = Number(weekMatch[2])
    return Date.UTC(year, 0, 1 + (week - 1) * 7)
  }
  const dt = file.dates?.published ?? file.dates?.modified ?? file.dates?.created
  return dt ? dt.getTime() : 0
}

const formatLatestSuffix = (file: QuartzPluginData): string => {
  const slug = file.slug ?? ""
  const dateMatch = slug.match(/\d{4}-(\d{2}-\d{2})/)
  if (dateMatch) return dateMatch[1]
  const weekMatch = slug.match(/W(\d{1,2})/i)
  if (weekMatch) return `W${weekMatch[1].padStart(2, "0")}`
  return (file.frontmatter?.title ?? slug.split("/").pop() ?? "").slice(-5)
}

export default (() => {
  const LatestByCategory: QuartzComponent = ({
    allFiles,
    fileData,
    displayClass,
  }: QuartzComponentProps) => {
    const categories = defaultCategories()
    const entries = categories
      .map((cat) => {
        const prefix = `${cat.slug}/`
        const latest = allFiles
          .filter(
            (f) =>
              f.slug?.startsWith(prefix) &&
              f.slug !== cat.slug &&
              f.slug !== `${cat.slug}/index`,
          )
          .sort((a, b) => {
            const diff = slugOrderKey(b) - slugOrderKey(a)
            if (diff !== 0) return diff
            return (b.slug ?? "").localeCompare(a.slug ?? "")
          })[0]

        if (!latest) return null

        return {
          cat,
          latest,
          suffix: formatLatestSuffix(latest),
        }
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)

    if (entries.length === 0) return null

    return (
      <nav class={classNames(displayClass, "latest-by-category")} aria-label="最新日报与周报入口">
        <div class="lbc-list">
          {entries.map(({ cat, latest, suffix }) => (
            <a
              href={resolveRelative(fileData.slug!, latest.slug!)}
              class="lbc-link internal"
              data-kind={cat.kind ?? "daily"}
            >
              <span class="lbc-cat">{cat.label}</span>
              <span class="lbc-date">{suffix}</span>
            </a>
          ))}
        </div>
      </nav>
    )
  }

  LatestByCategory.css = `
  .latest-by-category {
    padding: 0 0 12px;
    border-bottom: 1px solid var(--border, var(--lightgray));
    margin-bottom: 14px;
  }
  .lbc-list {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
  }
  .latest-by-category a.lbc-link.internal {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 0.34rem 0.68rem;
    border-radius: 8px;
    border: 1px solid var(--border, var(--lightgray));
    background: var(--bg-secondary, var(--light));
    color: var(--text, var(--dark));
    text-decoration: none;
    line-height: 1.3;
    white-space: nowrap;
    transition: border-color 150ms ease, background-color 150ms ease, color 150ms ease;
  }
  .latest-by-category a.lbc-link.internal[data-kind="weekly"] {
    border-left: 3px solid var(--accent);
  }
  .latest-by-category a.lbc-link.internal:hover {
    border-color: var(--accent);
    color: var(--primary, var(--secondary));
  }
  .lbc-cat {
    font-size: 0.86rem;
    font-weight: 600;
    color: inherit;
  }
  .lbc-date {
    font-size: 0.76rem;
    font-weight: 500;
    color: var(--text-muted, var(--gray));
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 800px) {
    .latest-by-category {
      padding: 2px 0 12px;
      margin-bottom: 12px;
    }
    .lbc-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }
    .latest-by-category a.lbc-link.internal {
      min-height: 40px;
      box-sizing: border-box;
      padding: 0.45rem 0.7rem;
      border-radius: 9px;
    }
    .lbc-cat {
      font-size: 0.88rem;
    }
    .lbc-date {
      font-size: 0.75rem;
    }
  }
  `
  return LatestByCategory
}) satisfies QuartzComponentConstructor
