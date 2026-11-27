import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import { describe, expect, it } from 'vitest'
import { KeParagraph } from './extensions/KeParagraph'
import { KeBlockquote, KeDocument } from './extensions/KeBlockJoin'
import { HtmlPassthroughExtension, HtmlPassthroughInlineExtension } from './extensions/HtmlPassthroughExtension'
import { GenericFallbackExtension, GenericFallbackInlineExtension } from './extensions/GenericFallbackExtension'
import { OrderedListParenExtension, KeListItem } from './extensions/ListExtension'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { ImageMarkdownExtension } from './extensions/ImageMarkdownExtension'
import { MathExtension } from './extensions/MathExtension'
import { MathBlockExtension } from './extensions/MathBlockExtension'
import { MathIdUniqueness } from './extensions/MathIdUniqueness'
import { NoteExtension } from './extensions/NoteExtension'
import { ModuleExtension } from './extensions/ModuleExtension'
import { AttachmentExtension } from './extensions/AttachmentExtension'
import { VideoExtension } from './extensions/VideoExtension'
import { FootnoteExtension } from './extensions/FootnoteExtension'
import { FootnotesExtension } from './extensions/FootnotesExtension'
import { TableMarkdownExtension, TableRow, TableCell, TableHeader } from './extensions/TableMarkdownExtension'
import './markdown-boundary'
import './markdown-escape'
import { setKeContent, clearMdDocCache } from './index'
import { stripFrontmatter, withFrontmatter, KE_VERSION } from './ke'

const EXT = [
  StarterKit.configure({ orderedList: false, listItem: false, paragraph: false, document: false, blockquote: false, trailingNode: { node: 'paragraph', notAfter: ['paragraph', 'footnotes'] } }),
  KeParagraph, KeDocument, KeBlockquote,
  HtmlPassthroughExtension, HtmlPassthroughInlineExtension,
  GenericFallbackExtension, GenericFallbackInlineExtension,
  OrderedListParenExtension, KeListItem, TaskList, TaskItem,
  ImageMarkdownExtension, MathExtension, MathBlockExtension, MathIdUniqueness,
  NoteExtension, ModuleExtension, AttachmentExtension, VideoExtension,
  FootnoteExtension, FootnotesExtension,
  TableMarkdownExtension, TableRow, TableCell, TableHeader,
  Markdown.configure({ indentation: { style: 'space', size: 2 } }),
]

function parse(md: string) {
  clearMdDocCache()
  const ed = new Editor({ extensions: EXT, content: '', contentType: 'markdown' })
  setKeContent(ed, md)
  const json = ed.getJSON()
  const out = ed.getMarkdown()
  ed.destroy()
  return { json, out }
}

describe('docs/markdown-format.md 完整示例可解析', () => {
  it('示例文档：frontmatter 剥除后结构齐全、往返稳定', () => {
    const raw = readFileSync(resolve(process.cwd(), '../docs/markdown-format.md'), 'utf8')
    const blocks = [...raw.matchAll(/````markdown\n([\s\S]*?)\n````/g)].map((x) => x[1])
    const m = blocks.find((b) => b.includes('ke_version: 1'))
    expect(m, '未找到含 ke_version 的完整示例块').toBeTruthy()
    const example = m! + '\n'
    const { version, content } = stripFrontmatter(example)
    expect(version).toBe(1)
    const first = parse(content)
    const markdown = withFrontmatter(first.out, KE_VERSION)
    expect(markdown.startsWith('---\nke_version: 1\n---\n\n')).toBe(true)
    const { content: body2 } = stripFrontmatter(markdown)
    const second = parse(body2)
    expect(second.out).toBe(first.out)

    const types = new Set<string>()
    const walk = (n: any) => { if (!n) return; types.add(n.type); for (const c of n.content ?? []) walk(c) }
    walk(first.json)
    for (const t of ['heading', 'math', 'mathBlock', 'bulletList', 'taskList', 'table', 'blockquote', 'codeBlock', 'note', 'footnote', 'footnotes']) {
      expect(types.has(t), `缺少节点 ${t}`).toBe(true)
    }
  })
})
