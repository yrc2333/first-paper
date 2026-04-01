<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, computed, nextTick } from 'vue'
import { useRoute, useRouter, onBeforeRouteUpdate } from 'vue-router'
import { useArticleStore } from '../stores/article'
import { useEditor, EditorContent, type Editor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip'
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link2,
  Image as ImageIcon,
  Quote,
  Code,
  Minus,
  Heading1,
  Heading2,
  Heading3,
  ArrowLeft,
  Save,
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const store = useArticleStore()
const title = ref('')
const titleManuallyEdited = ref(false)
const currentArticleId = ref('')
let isUpdating = false
let setContentTriggered = false

const articleId = computed(() => route.params.id as string)

const editor = useEditor({
  extensions: [
    StarterKit,
    Underline,
    Image,
    Link.configure({ openOnClick: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Placeholder.configure({ placeholder: '开始写作...' }),
  ],
  content: '',
})

function setLink() {
  const url = prompt('输入链接地址:')
  if (url && editor.value) {
    editor.value.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }
}

function addImage() {
  const url = prompt('输入图片地址:')
  if (url && editor.value) {
    editor.value.chain().focus().setImage({ src: url }).run()
  }
}

async function save() {
  const id = currentArticleId.value
  if (id && editor.value) {
    const html = editor.value.getHTML() || ''
    const updates: Record<string, unknown> = { content: html }

    if (!titleManuallyEdited.value) {
      const extractedTitle = store.extractTitleFromContent(html)
      if (extractedTitle) {
        title.value = extractedTitle
        updates.title = extractedTitle
      }
      titleManuallyEdited.value = true
    } else {
      updates.title = title.value
    }

    await store.updateArticle(id, updates)
    store.markClean(id)
  }
}

async function saveAndBack() {
  await save()
  router.push('/')
}

function handleKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key === 's') {
    e.preventDefault()
    save()
  }
}

document.addEventListener('keydown', handleKeydown)

onMounted(async () => {
  if (!store.loaded) {
    await store.loadArticles()
  }
  loadArticle(articleId.value)
})

onBeforeRouteUpdate(async (to) => {
  const newId = to.params.id as string
  if (newId) {
    loadArticle(newId)
  }
})

async function loadArticle(id: string) {
  const a = store.getArticle(id)
  if (a) {
    currentArticleId.value = id
    title.value = a.title
    titleManuallyEdited.value = a.titleManuallySet
    if (!a.content) {
      setContentTriggered = true
      editor.value?.commands.setContent('<h1></h1><p></p>')
      const focusEditor = () => {
        if (editor.value) {
          editor.value.commands.focus('start', { scrollIntoView: true })
        } else {
          setTimeout(focusEditor, 50)
        }
      }
      focusEditor()
    } else {
      setContentTriggered = true
      editor.value?.commands.setContent(a.content)
    }
  } else {
    router.push('/')
  }
}

watch(
  () => editor.value?.getHTML(),
  async () => {
    if (setContentTriggered) {
      setContentTriggered = false
      return
    }
    const id = currentArticleId.value
    if (id && !isUpdating && editor.value) {
      isUpdating = true
      const html = editor.value.getHTML() || ''

      store.markDirty(id)
      await store.updateArticle(id, { content: html })
      isUpdating = false
    }
  },
  { deep: true }
)

function onTitleInput() {
  titleManuallyEdited.value = true
}

onBeforeUnmount(() => {
  editor.value?.destroy()
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="flex flex-col h-full">
    <div class="bg-card border-b px-6 py-3 flex items-center gap-4">
      <Button variant="ghost" size="icon" @click="router.push('/')">
        <ArrowLeft class="h-4 w-4" />
      </Button>
      <Input
        v-model="title"
        placeholder="文章标题"
        class="flex-1 text-lg font-semibold border-none shadow-none focus-visible:ring-0 px-0"
        @input="onTitleInput"
      />
      <Button @click="saveAndBack" size="sm">
        <Save class="h-3.5 w-3.5 mr-1.5" />
        保存
      </Button>
    </div>

    <div class="bg-card border-b px-4 py-1.5">
      <div class="flex flex-wrap items-center gap-0.5">
        <TooltipProvider :delay-duration="300">
          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleBold().run()"
                :class="editor?.isActive('bold') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <Bold class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">粗体</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleItalic().run()"
                :class="editor?.isActive('italic') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <Italic class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">斜体</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleUnderline().run()"
                :class="editor?.isActive('underline') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <UnderlineIcon class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">下划线</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleStrike().run()"
                :class="editor?.isActive('strike') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <Strikethrough class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">删除线</TooltipContent>
          </Tooltip>

          <Separator orientation="vertical" class="h-6 mx-1" />

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleHeading({ level: 1 }).run()"
                :class="editor?.isActive('heading', { level: 1 }) ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 px-2 rounded-md text-xs font-medium transition-colors"
              >
                H1
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">标题 1</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleHeading({ level: 2 }).run()"
                :class="editor?.isActive('heading', { level: 2 }) ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 px-2 rounded-md text-xs font-medium transition-colors"
              >
                H2
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">标题 2</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleHeading({ level: 3 }).run()"
                :class="editor?.isActive('heading', { level: 3 }) ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 px-2 rounded-md text-xs font-medium transition-colors"
              >
                H3
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">标题 3</TooltipContent>
          </Tooltip>

          <Separator orientation="vertical" class="h-6 mx-1" />

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleBulletList().run()"
                :class="editor?.isActive('bulletList') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <List class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">无序列表</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleOrderedList().run()"
                :class="editor?.isActive('orderedList') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <ListOrdered class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">有序列表</TooltipContent>
          </Tooltip>

          <Separator orientation="vertical" class="h-6 mx-1" />

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().setTextAlign('left').run()"
                :class="editor?.isActive({ textAlign: 'left' }) ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <AlignLeft class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">左对齐</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().setTextAlign('center').run()"
                :class="editor?.isActive({ textAlign: 'center' }) ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <AlignCenter class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">居中</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().setTextAlign('right').run()"
                :class="editor?.isActive({ textAlign: 'right' }) ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <AlignRight class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">右对齐</TooltipContent>
          </Tooltip>

          <Separator orientation="vertical" class="h-6 mx-1" />

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="setLink"
                :class="editor?.isActive('link') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <Link2 class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">链接</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="addImage"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <ImageIcon class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">图片</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleBlockquote().run()"
                :class="editor?.isActive('blockquote') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <Quote class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">引用</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleCodeBlock().run()"
                :class="editor?.isActive('codeBlock') ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground'"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors"
              >
                <Code class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">代码块</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger as-child>
              <button
                @click="editor?.chain().focus().toggleHorizontalRule().run()"
                class="inline-flex items-center justify-center h-8 w-8 rounded-md text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <Minus class="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" class="text-xs">分割线</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>

    <div class="flex-1 overflow-auto">
      <div class="max-w-4xl mx-auto px-8 py-8">
        <editor-content
          :editor="editor"
          class="prose max-w-none min-h-[400px] outline-none"
        />
      </div>
    </div>
  </div>
</template>

<style>
.ProseMirror {
  min-height: 400px;
  padding: 1rem 0;
}

.ProseMirror:focus {
  outline: none;
}

.ProseMirror p.is-editor-empty:first-child::before {
  content: attr(data-placeholder);
  float: left;
  color: hsl(var(--muted-foreground));
  pointer-events: none;
  height: 0;
}

.ProseMirror h1 {
  font-size: 2rem;
  font-weight: bold;
  margin: 1rem 0 0.5rem;
}

.ProseMirror h2 {
  font-size: 1.5rem;
  font-weight: bold;
  margin: 0.875rem 0 0.5rem;
}

.ProseMirror h3 {
  font-size: 1.25rem;
  font-weight: bold;
  margin: 0.75rem 0 0.5rem;
}

.ProseMirror p {
  margin: 0.5rem 0;
  line-height: 1.75;
}

.ProseMirror ul,
.ProseMirror ol {
  padding-left: 1.5rem;
  margin: 0.5rem 0;
}

.ProseMirror ul {
  list-style-type: disc;
}

.ProseMirror ol {
  list-style-type: decimal;
}

.ProseMirror blockquote {
  border-left: 3px solid hsl(var(--border));
  padding-left: 1rem;
  margin: 0.5rem 0;
  color: hsl(var(--muted-foreground));
}

.ProseMirror code {
  background: hsl(var(--muted));
  padding: 0.2rem 0.4rem;
  border-radius: 0.25rem;
  font-size: 0.875rem;
}

.ProseMirror pre {
  background: hsl(var(--muted));
  padding: 1rem;
  border-radius: 0.5rem;
  overflow-x: auto;
  margin: 0.5rem 0;
}

.ProseMirror pre code {
  background: none;
  padding: 0;
  color: inherit;
}

.ProseMirror img {
  max-width: 100%;
  height: auto;
  margin: 0.5rem 0;
  border-radius: 0.5rem;
}

.ProseMirror a {
  color: hsl(var(--primary));
  text-decoration: underline;
}

.ProseMirror hr {
  margin: 1rem 0;
  border: none;
  border-top: 2px solid hsl(var(--border));
}
</style>
