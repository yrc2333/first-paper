import { defineStore } from 'pinia'
import { v4 as uuidv4 } from 'uuid'
import localforage from 'localforage'
import { toRaw } from 'vue'

export interface Article {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  titleManuallySet: boolean
}

interface PersistedData {
  articles: Article[]
  dirtyIds: string[]
}

const STORE_KEY = 'article-platform-data'

localforage.config({
  name: 'article-platform',
  storeName: 'data',
})

export const useArticleStore = defineStore('articles', {
  state: () => ({
    articles: [] as Article[],
    loaded: false,
    dirtyIds: [] as string[],
  }),

  actions: {
    async loadArticles(): Promise<void> {
      const data = await localforage.getItem<PersistedData>(STORE_KEY)
      if (data) {
        this.articles = (data.articles || []).sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )
        this.dirtyIds = data.dirtyIds || []
      }
      this.loaded = true
    },

    async saveToStorage(): Promise<void> {
      await localforage.setItem(STORE_KEY, {
        articles: toRaw(this.articles),
        dirtyIds: toRaw(this.dirtyIds),
      })
    },

    async createArticle(title: string = 'Untitled'): Promise<Article> {
      const article: Article = {
        id: uuidv4(),
        title,
        content: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        titleManuallySet: false,
      }
      this.articles.unshift(article)
      await this.saveToStorage()
      return article
    },

    extractTitleFromContent(content: string): string {
      const div = document.createElement('div')
      div.innerHTML = content
      const text = div.textContent || div.innerText || ''
      const trimmed = text.trim()
      return trimmed.substring(0, 10)
    },

    markDirty(id: string): void {
      if (!this.dirtyIds.includes(id)) {
        this.dirtyIds.push(id)
      }
    },

    markClean(id: string): void {
      this.dirtyIds = this.dirtyIds.filter(dirtyId => dirtyId !== id)
    },

    isDirty(id: string): boolean {
      return this.dirtyIds.includes(id)
    },

    async updateArticle(id: string, updates: Partial<Omit<Article, 'id' | 'createdAt'>>): Promise<void> {
      const index = this.articles.findIndex(a => a.id === id)
      if (index !== -1) {
        const existing = this.articles[index]
        const newArticle = {
          ...existing,
          ...updates,
          updatedAt: new Date().toISOString(),
        }

        if (updates.title !== undefined && updates.title !== existing.title) {
          newArticle.titleManuallySet = true
        }

        this.articles[index] = newArticle
        this.dirtyIds = this.dirtyIds.filter(dirtyId => dirtyId !== id)
        await this.saveToStorage()
      }
    },

    async deleteArticle(id: string): Promise<void> {
      this.articles = this.articles.filter(a => a.id !== id)
      this.dirtyIds = this.dirtyIds.filter(dirtyId => dirtyId !== id)
      await this.saveToStorage()
    },

    getArticle(id: string): Article | undefined {
      return this.articles.find(a => a.id === id)
    },
  },
})
