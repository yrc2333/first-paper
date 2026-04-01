<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useArticleStore } from '../stores/article'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Pencil, Calendar, ArrowLeft } from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const store = useArticleStore()

onMounted(async () => {
  if (!store.loaded) {
    await store.loadArticles()
  }
})

const articleId = route.params.id as string
const article = computed(() => store.getArticle(articleId))

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString('zh-CN')
}

function editArticle() {
  router.push(`/editor/${articleId}`)
}
</script>

<template>
  <div class="max-w-4xl mx-auto px-8 py-8">
    <div v-if="article" class="bg-card rounded-lg border shadow-sm">
      <div class="p-6 border-b flex items-start justify-between">
        <div>
          <h1 class="text-2xl font-bold text-card-foreground">{{ article.title }}</h1>
          <div class="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
            <span class="flex items-center gap-1.5">
              <Calendar class="h-3.5 w-3.5" />
              创建于 {{ formatDate(article.createdAt) }}
            </span>
            <span class="flex items-center gap-1.5">
              <Calendar class="h-3.5 w-3.5" />
              更新于 {{ formatDate(article.updatedAt) }}
            </span>
          </div>
        </div>
        <Button @click="editArticle" size="sm">
          <Pencil class="h-3.5 w-3.5 mr-1.5" />
          编辑
        </Button>
      </div>
      <div
        class="prose max-w-none p-6"
        v-html="article.content"
      ></div>
    </div>

    <div v-else class="flex items-center justify-center h-64 text-muted-foreground">
      <p>文章不存在</p>
    </div>
  </div>
</template>

<style scoped>
.prose :deep(h1) {
  font-size: 2rem;
  font-weight: bold;
  margin: 1rem 0 0.5rem;
  color: hsl(var(--foreground));
}

.prose :deep(h2) {
  font-size: 1.5rem;
  font-weight: bold;
  margin: 0.875rem 0 0.5rem;
  color: hsl(var(--foreground));
}

.prose :deep(h3) {
  font-size: 1.25rem;
  font-weight: bold;
  margin: 0.75rem 0 0.5rem;
  color: hsl(var(--foreground));
}

.prose :deep(p) {
  margin: 0.5rem 0;
  line-height: 1.75;
  color: hsl(var(--foreground));
}

.prose :deep(ul),
.prose :deep(ol) {
  padding-left: 1.5rem;
  margin: 0.5rem 0;
}

.prose :deep(ul) {
  list-style-type: disc;
}

.prose :deep(ol) {
  list-style-type: decimal;
}

.prose :deep(blockquote) {
  border-left: 3px solid hsl(var(--border));
  padding-left: 1rem;
  margin: 0.5rem 0;
  color: hsl(var(--muted-foreground));
}

.prose :deep(code) {
  background: hsl(var(--muted));
  padding: 0.2rem 0.4rem;
  border-radius: 0.25rem;
  font-size: 0.875rem;
}

.prose :deep(pre) {
  background: hsl(var(--muted));
  padding: 1rem;
  border-radius: 0.5rem;
  overflow-x: auto;
  margin: 0.5rem 0;
}

.prose :deep(pre code) {
  background: none;
  padding: 0;
  color: inherit;
}

.prose :deep(img) {
  max-width: 100%;
  height: auto;
  margin: 0.5rem 0;
  border-radius: 0.5rem;
}

.prose :deep(a) {
  color: hsl(var(--primary));
  text-decoration: underline;
}

.prose :deep(hr) {
  margin: 1rem 0;
  border: none;
  border-top: 2px solid hsl(var(--border));
}
</style>
