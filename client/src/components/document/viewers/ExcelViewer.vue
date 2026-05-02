<template>
  <div class="excel-viewer w-full h-full flex flex-col bg-white">
    <!-- 工具栏 -->
    <div class="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-200 flex-shrink-0">
      <span class="text-sm text-gray-600">Excel 表格预览</span>

      <div class="flex items-center gap-2">
        <!-- 工作表切换 -->
        <select
          v-if="sheetNames.length > 1"
          :value="activeSheet"
          @change="onSheetChange($event)"
          class="text-xs border border-gray-300 rounded px-2 py-1 cursor-pointer bg-white"
        >
          <option v-for="name in sheetNames" :key="name" :value="name">
            {{ name }}
          </option>
        </select>
      </div>
    </div>

    <!-- 表格渲染区域 -->
    <div ref="tableContainer" class="flex-1 overflow-auto p-4">
      <!-- 加载中 -->
      <div v-if="isLoading" class="flex items-center justify-center" style="min-height: 300px;">
        <LoadingSpinner text="正在解析 Excel 文件..." size="medium" />
      </div>

      <!-- 简化表格 -->
      <div v-else-if="simpleData.length > 0 && !error" class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200 border border-gray-200">
          <thead class="bg-gray-50 sticky top-0">
            <tr>
              <th
                v-for="(header, idx) in simpleHeaders"
                :key="idx"
                class="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-100 border-b border-gray-300"
              >
                {{ header }}
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="(row, rowIdx) in displayData" :key="rowIdx" class="hover:bg-gray-50">
              <td
                v-for="(cell, cellIdx) in row"
                :key="cellIdx"
                class="px-3 py-2 text-sm text-gray-900 whitespace-nowrap max-w-[300px] truncate border-b border-gray-100"
                :title="cell"
              >
                {{ cell || '' }}
              </td>
            </tr>
          </tbody>
        </table>

        <!-- 分页控制（大数据集） -->
        <div v-if="simpleData.length > pageSize" class="mt-4 flex justify-center gap-4 items-center">
          <button
            @click="prevPage"
            :disabled="currentPage <= 1"
            class="px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            上一页
          </button>
          <span class="text-sm text-gray-600">
            {{ currentPage }} / {{ totalPagesCount }}
          </span>
          <button
            @click="nextPage"
            :disabled="currentPage >= totalPagesCount"
            class="px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
          >
            下一页
          </button>
          <span class="text-xs text-gray-400 ml-2">
            共 {{ simpleData.length }} 行
          </span>
        </div>
      </div>

      <!-- 错误状态 -->
      <div v-else-if="error" class="flex items-center justify-center" style="min-height: 300px;">
        <div class="text-center">
          <AlertCircle :size="48" class="text-red-400 mx-auto mb-3" />
          <p class="text-red-600 text-sm">{{ errorMessage }}</p>
          <button @click="reload" class="mt-3 px-4 py-1.5 text-sm bg-primary-500 text-white rounded-lg hover:bg-primary-600 cursor-pointer">重试</button>
        </div>
      </div>

      <!-- 空数据 -->
      <div v-else class="flex items-center justify-center" style="min-height: 300px;">
        <p class="text-gray-400 text-sm">工作表为空</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { AlertCircle } from 'lucide-vue-next'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

const props = defineProps({
  url: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['loaded', 'error', 'progress'])

const tableContainer = ref(null)
const isLoading = ref(true)
const error = ref(null)

// 数据状态
let XLSX = null
let workbookData = null
const sheetNames = ref([])
const activeSheet = ref('')

// 简化表格数据
const simpleData = ref([])
const simpleHeaders = ref([])
const currentPage = ref(1)
const pageSize = 50

// 计算属性
const totalPagesCount = computed(() => Math.ceil(simpleData.value.length / pageSize))

const displayData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  const end = start + pageSize
  return simpleData.value.slice(start, end)
})

const errorMessage = computed(() => {
  if (!error.value) return ''
  return typeof error.value === 'string' ? error.value : error.value.message || '表格解析失败'
})

// 切换工作表
const onSheetChange = (event) => {
  const newSheet = event.target.value
  console.log('[ExcelViewer] Sheet changed:', activeSheet.value, '->', newSheet)
  activeSheet.value = newSheet
  renderCurrentSheet()
}

// 渲染当前工作表
const renderCurrentSheet = () => {
  if (!workbookData || !XLSX || !activeSheet.value) return

  try {
    const ws = workbookData.Sheets[activeSheet.value]
    if (!ws) {
      throw new Error(`工作表 "${activeSheet.value}" 不存在`)
    }

    const jsonData = XLSX.utils.sheet_to_json(ws, { header: 1 })

    if (jsonData.length > 0) {
      simpleHeaders.value = (jsonData[0] || []).map(h => String(h ?? ''))
      simpleData.value = jsonData.slice(1).map(row =>
        (row || []).map(cell => formatCellValue(cell))
      )
    } else {
      simpleHeaders.value = []
      simpleData.value = []
    }

    currentPage.value = 1
    console.log('[ExcelViewer] Rendered sheet:', activeSheet.value, '- rows:', simpleData.value.length)

  } catch (err) {
    console.error('[ExcelViewer] Sheet render error:', err)
    error.value = err
  }
}

// 格式化单元格值
const formatCellValue = (value) => {
  if (value === null || value === undefined) return ''

  // 处理日期（Excel 序列号）
  if (typeof value === 'number' && Number.isInteger(value) && value > 25000 && value < 50000) {
    try {
      const date = new Date((value - 25569) * 86400 * 1000)
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString('zh-CN')
      }
    } catch (e) {}
  }

  // 处理数字
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return value.toString()
    // 最多保留4位小数
    return parseFloat(value.toFixed(4)).toString()
  }

  return String(value)
}

// 解析 Excel 文件
const parseExcelFile = async () => {
  try {
    isLoading.value = true
    error.value = null
    simpleData.value = []
    simpleHeaders.value = []

    emit('progress', 10)

    // 1. 加载库
    if (!XLSX) {
      const mod = await import('xlsx')
      XLSX = mod.default || mod
    }
    emit('progress', 20)

    // 2. 下载文件（添加缓存破坏参数防止偶发性下载）
    const url = props.url + (props.url.includes('?') ? '&' : '?') + '_t=' + Date.now()
    console.log('[ExcelViewer] Fetching:', url)

    const response = await fetch(url, {
      headers: { 'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,*/*' }
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const contentType = response.headers.get('content-type') || ''
    console.log('[ExcelViewer] Response content-type:', contentType)

    const arrayBuffer = await response.arrayBuffer()
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      throw new Error('文件内容为空')
    }
    console.log('[ExcelViewer] File size:', arrayBuffer.byteLength, 'bytes')

    emit('progress', 60)

    // 3. 解析工作簿
    workbookData = XLSX.read(arrayBuffer, { type: 'array' })
    sheetNames.value = workbookData.SheetNames
    activeSheet.value = workbookData.SheetNames[0]

    emit('progress', 80)

    // 4. 渲染第一个工作表
    renderCurrentSheet()

    emit('progress', 100)
    emit('loaded')
    isLoading.value = false

  } catch (err) {
    console.error('[ExcelViewer] Parse error:', err)
    error.value = err
    emit('error', err)
    isLoading.value = false
  }
}

// 分页控制
const prevPage = () => {
  if (currentPage.value > 1) currentPage.value--
}

const nextPage = () => {
  if (currentPage.value < totalPagesCount.value) currentPage.value++
}

// 取消加载
const cancelLoad = () => {
  isLoading.value = false
}

// 重新加载
const reload = () => {
  parseExcelFile()
}

onMounted(() => {
  parseExcelFile()
})
</script>

<style scoped>
.excel-viewer {
  min-height: 400px;
}
</style>
