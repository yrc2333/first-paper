<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { useArticleStore } from '../stores/article'
import { useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Plus, MoreHorizontal, Trash2, FileText } from 'lucide-vue-next'

const store = useArticleStore()
const router = useRouter()

const editingId = ref<string | null>(null)
const editingTitle = ref('')

onMounted(async () => {
  await store.loadArticles()
})

async function createArticle() {
  const article = await store.createArticle('Untitled')
  router.push(`/editor/${article.id}`)
}

async function deleteArticle(id: string) {
  await store.deleteArticle(id)
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

async function startEditTitle(id: string, currentTitle: string) {
  editingId.value = id
  editingTitle.value = currentTitle
  await nextTick()
  const input = document.querySelector('input') as HTMLInputElement
  input?.focus()
  input?.select()
}

async function finishEditTitle(id: string) {
  if (editingTitle.value.trim()) {
    await store.updateArticle(id, { title: editingTitle.value.trim() })
  }
  editingId.value = null
}

function cancelEditTitle() {
  editingId.value = null
}
</script>

<template>
  <div class="flex h-screen bg-background">
    <aside class="w-72 bg-sidebar border-r border-sidebar-border flex flex-col">
      <div class="p-4 flex items-center gap-2">
        <FileText class="h-5 w-5 text-sidebar-foreground" />
        <h1 class="text-base font-semibold text-sidebar-foreground">创作平台</h1>
      </div>

      <div class="px-3 pb-3">
        <Button class="w-full" variant="default" size="sm" @click="createArticle">
          <Plus class="h-4 w-4 mr-1" />
          新建文章
        </Button>
      </div>

      <Separator class="bg-sidebar-border" />

      <nav class="flex-1 overflow-y-auto p-2">
        <div v-if="store.articles.length === 0" class="text-center py-12 text-muted-foreground text-sm">
          <FileText class="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>暂无文章</p>
        </div>

        <router-link
          v-for="article in store.articles"
          :key="article.id"
          :to="`/editor/${article.id}`"
          v-slot="{ isActive, navigate }"
          custom
        >
          <div
              :class="[
                'group flex items-start gap-2 px-3 py-2.5 rounded-md cursor-pointer transition-colors mb-0.5 border',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground border-sidebar-accent/80 shadow-sm'
                  : 'hover:bg-sidebar-accent/50 text-sidebar-foreground border-transparent',
              ]"
            @click="navigate"
          >
            <FileText class="h-4 w-4 mt-0.5 shrink-0 opacity-60" />
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-1.5">
                <input
                  v-if="editingId === article.id"
                  v-model="editingTitle"
                  @blur="finishEditTitle(article.id)"
                  @keydown.enter="finishEditTitle(article.id)"
                  @keydown.escape="cancelEditTitle"
                  class="text-sm font-medium truncate bg-background border rounded px-1 py-0.5 w-full outline-none focus:ring-1 focus:ring-primary"
                />
                <p
                  v-else
                  class="text-sm font-medium truncate"
                  @dblclick.stop="startEditTitle(article.id, article.title)"
                >{{ article.title }}</p>
                <span
                  v-if="store.isDirty(article.id)"
                  class="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0"
                  title="未保存"
                />
              </div>
              <p class="text-xs text-muted-foreground mt-0.5">{{ formatDate(article.updatedAt) }}</p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <Button
                  variant="ghost"
                  size="icon"
                  class="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  @click.prevent
                >
                  <MoreHorizontal class="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  class="text-destructive focus:text-destructive"
                  @select="deleteArticle(article.id)"
                >
                  <Trash2 class="h-3.5 w-3.5 mr-2" />
                  删除
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </router-link>
      </nav>
    </aside>

    <main class="flex-1 overflow-auto bg-background">
      <router-view />
    </main>
  </div>
</template>
