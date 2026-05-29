<template>
  <div class="admin-settings">
    <div class="settings-header">
      <h2 class="settings-title">系统设置</h2>
      <p class="settings-desc">管理 LLM 服务和后台认证配置，修改后即时生效无需重启</p>
    </div>

    <!-- LLM 配置 -->
    <section class="settings-section">
      <h3 class="section-title">
        <i class="fa-solid fa-robot"></i>
        LLM 服务配置
      </h3>

      <div class="form-group">
        <label class="form-label">LLM Provider</label>
        <select v-model="form.LLM_PROVIDER" class="form-select">
          <option value="gemini">Google Gemini</option>
          <option value="openai">OpenAI</option>
          <option value="deepseek">DeepSeek</option>
          <option value="ollama">Ollama (本地)</option>
        </select>
        <span class="form-hint">选择 AI 服务提供商</span>
      </div>

      <div class="form-group" :class="{ active: form.LLM_PROVIDER === 'gemini' }">
        <label class="form-label">
          <span class="provider-badge gemini">Gemini</span>
          GEMINI_API_KEY
        </label>
        <div class="input-with-toggle">
          <input
            :type="showKeys.GEMINI_API_KEY ? 'text' : 'password'"
            v-model="form.GEMINI_API_KEY"
            class="form-input"
            :placeholder="status.GEMINI_API_KEY?.configured ? '已配置（留空保持不变）' : '输入 API Key'"
          />
          <button
            class="toggle-vis-btn"
            type="button"
            @click="showKeys.GEMINI_API_KEY = !showKeys.GEMINI_API_KEY"
            :title="showKeys.GEMINI_API_KEY ? '隐藏' : '显示'"
          >
            <i :class="showKeys.GEMINI_API_KEY ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'"></i>
          </button>
        </div>
        <span v-if="status.GEMINI_API_KEY?.masked" class="form-hint">
          当前值: {{ status.GEMINI_API_KEY.masked }}
        </span>
      </div>

      <div class="form-group" :class="{ active: form.LLM_PROVIDER === 'openai' }">
        <label class="form-label">
          <span class="provider-badge openai">OpenAI</span>
          OPENAI_API_KEY
        </label>
        <div class="input-with-toggle">
          <input
            :type="showKeys.OPENAI_API_KEY ? 'text' : 'password'"
            v-model="form.OPENAI_API_KEY"
            class="form-input"
            :placeholder="status.OPENAI_API_KEY?.configured ? '已配置（留空保持不变）' : '输入 API Key'"
          />
          <button
            class="toggle-vis-btn"
            type="button"
            @click="showKeys.OPENAI_API_KEY = !showKeys.OPENAI_API_KEY"
            :title="showKeys.OPENAI_API_KEY ? '隐藏' : '显示'"
          >
            <i :class="showKeys.OPENAI_API_KEY ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'"></i>
          </button>
        </div>
        <span v-if="status.OPENAI_API_KEY?.masked" class="form-hint">
          当前值: {{ status.OPENAI_API_KEY.masked }}
        </span>
      </div>

      <div class="form-group" :class="{ active: form.LLM_PROVIDER === 'deepseek' }">
        <label class="form-label">
          <span class="provider-badge deepseek">DeepSeek</span>
          DEEPSEEK_API_KEY
        </label>
        <div class="input-with-toggle">
          <input
            :type="showKeys.DEEPSEEK_API_KEY ? 'text' : 'password'"
            v-model="form.DEEPSEEK_API_KEY"
            class="form-input"
            :placeholder="status.DEEPSEEK_API_KEY?.configured ? '已配置（留空保持不变）' : '输入 API Key'"
          />
          <button
            class="toggle-vis-btn"
            type="button"
            @click="showKeys.DEEPSEEK_API_KEY = !showKeys.DEEPSEEK_API_KEY"
            :title="showKeys.DEEPSEEK_API_KEY ? '隐藏' : '显示'"
          >
            <i :class="showKeys.DEEPSEEK_API_KEY ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'"></i>
          </button>
        </div>
        <span v-if="status.DEEPSEEK_API_KEY?.masked" class="form-hint">
          当前值: {{ status.DEEPSEEK_API_KEY.masked }}
        </span>
      </div>

      <div class="form-group" :class="{ active: form.LLM_PROVIDER === 'ollama' }">
        <label class="form-label">
          <span class="provider-badge ollama">Ollama</span>
          OLLAMA_BASE_URL
        </label>
        <input
          type="text"
          v-model="form.OLLAMA_BASE_URL"
          class="form-input"
          placeholder="http://localhost:11434"
        />
        <span class="form-hint">Ollama 服务地址，仅本地部署时使用</span>
      </div>
    </section>

    <!-- 管理配置 -->
    <section class="settings-section">
      <h3 class="section-title">
        <i class="fa-solid fa-shield-halved"></i>
        管理后台配置
      </h3>

      <div class="form-group">
        <label class="form-label">ADMIN_API_KEY</label>
        <div class="input-with-toggle">
          <input
            :type="showKeys.ADMIN_API_KEY ? 'text' : 'password'"
            v-model="form.ADMIN_API_KEY"
            class="form-input"
            :placeholder="status.ADMIN_API_KEY?.configured ? '已配置（留空保持不变）' : '设置管理密钥'"
          />
          <button
            class="toggle-vis-btn"
            type="button"
            @click="showKeys.ADMIN_API_KEY = !showKeys.ADMIN_API_KEY"
            :title="showKeys.ADMIN_API_KEY ? '隐藏' : '显示'"
          >
            <i :class="showKeys.ADMIN_API_KEY ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'"></i>
          </button>
        </div>
        <span v-if="status.ADMIN_API_KEY?.masked" class="form-hint">
          当前值: {{ status.ADMIN_API_KEY.masked }}
        </span>
        <span class="form-hint">留空表示无认证保护（本地开发模式）</span>
      </div>
    </section>

    <!-- 操作栏 -->
    <div class="settings-actions">
      <button class="btn-save" @click="handleSave" :disabled="saving">
        <i :class="saving ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-check'"></i>
        {{ saving ? '保存中...' : '保存配置' }}
      </button>
      <button class="btn-reset" @click="loadSettings" :disabled="saving">
        <i class="fa-solid fa-rotate-left"></i>
        重置
      </button>
    </div>

    <!-- Toast -->
    <Transition name="toast">
      <div v-if="toast.show" :class="['toast', toast.type]">
        <i :class="toast.type === 'success' ? 'fa-solid fa-check-circle' : 'fa-solid fa-circle-exclamation'"></i>
        {{ toast.message }}
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';

interface SettingStatus {
  value: string;
  masked: string;
  configured: boolean;
}

type SettingsResponse = Record<string, SettingStatus>;

const status = ref<SettingsResponse>({});

const form = reactive({
  LLM_PROVIDER: 'gemini',
  GEMINI_API_KEY: '',
  OPENAI_API_KEY: '',
  DEEPSEEK_API_KEY: '',
  OLLAMA_BASE_URL: '',
  ADMIN_API_KEY: '',
});

const showKeys = reactive<Record<string, boolean>>({
  GEMINI_API_KEY: false,
  OPENAI_API_KEY: false,
  DEEPSEEK_API_KEY: false,
  ADMIN_API_KEY: false,
});

const saving = ref(false);
const toast = reactive({ show: false, message: '', type: 'success' as 'success' | 'error' });

function showToast(message: string, type: 'success' | 'error' = 'success') {
  toast.show = true;
  toast.message = message;
  toast.type = type;
  setTimeout(() => {
    toast.show = false;
  }, 3000);
}

async function loadSettings() {
  try {
    const res = await fetch('/api/admin/settings');
    if (!res.ok) throw new Error('加载失败');
    const data: SettingsResponse = await res.json();
    status.value = data;

    // 从已配置的状态恢复 provider 选择
    if (data.LLM_PROVIDER?.configured) {
      // LLM_PROVIDER 的 masked 值就是完整值（不做脱敏）
      form.LLM_PROVIDER = data.LLM_PROVIDER.masked || 'gemini';
    }
  } catch (e) {
    showToast('加载配置失败', 'error');
  }
}

async function handleSave() {
  saving.value = true;
  try {
    const settings: Record<string, string> = {};

    // 只发送有变更的字段
    if (form.LLM_PROVIDER) settings.LLM_PROVIDER = form.LLM_PROVIDER;
    if (form.GEMINI_API_KEY) settings.GEMINI_API_KEY = form.GEMINI_API_KEY;
    if (form.OPENAI_API_KEY) settings.OPENAI_API_KEY = form.OPENAI_API_KEY;
    if (form.DEEPSEEK_API_KEY) settings.DEEPSEEK_API_KEY = form.DEEPSEEK_API_KEY;
    if (form.OLLAMA_BASE_URL) settings.OLLAMA_BASE_URL = form.OLLAMA_BASE_URL;
    if (form.ADMIN_API_KEY) settings.ADMIN_API_KEY = form.ADMIN_API_KEY;

    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings }),
    });

    if (!res.ok) throw new Error('保存失败');
    const result = await res.json();

    showToast(result.message || '配置已保存');

    // 清空输入框，重新加载脱敏状态
    form.GEMINI_API_KEY = '';
    form.OPENAI_API_KEY = '';
    form.DEEPSEEK_API_KEY = '';
    form.OLLAMA_BASE_URL = '';
    form.ADMIN_API_KEY = '';
    await loadSettings();
  } catch (e) {
    showToast('保存配置失败', 'error');
  } finally {
    saving.value = false;
  }
}

onMounted(loadSettings);
</script>

<style scoped>
.admin-settings {
  display: flex;
  flex-direction: column;
  gap: 28px;
  max-width: 640px;
  position: relative;
}

.settings-header {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.settings-title {
  font-size: 22px;
  font-weight: 700;
  color: white;
  margin: 0;
}

.settings-desc {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.4);
  margin: 0;
}

.settings-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 24px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.85);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}

.section-title i {
  color: #a0c4ff;
  font-size: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  transition: all 0.3s;
}

.form-group.active {
  background: rgba(160, 196, 255, 0.04);
  margin: -8px;
  padding: 8px;
  border-radius: 10px;
}

.form-label {
  font-size: 13px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.6);
  display: flex;
  align-items: center;
  gap: 8px;
}

.provider-badge {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 4px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.provider-badge.gemini {
  background: rgba(66, 133, 244, 0.15);
  color: #8ab4f8;
}

.provider-badge.openai {
  background: rgba(16, 163, 127, 0.15);
  color: #5bb98c;
}

.provider-badge.deepseek {
  background: rgba(59, 130, 246, 0.15);
  color: #60a5fa;
}

.provider-badge.ollama {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.6);
}

.form-input,
.form-select {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 14px;
  color: white;
  font-family: 'SF Mono', 'Fira Code', monospace;
  transition: all 0.2s;
  outline: none;
}

.form-input:focus,
.form-select:focus {
  border-color: rgba(160, 196, 255, 0.4);
  background: rgba(255, 255, 255, 0.08);
}

.form-input::placeholder {
  color: rgba(255, 255, 255, 0.2);
}

.form-select {
  cursor: pointer;
}

.form-select option {
  background: #1a1a2e;
  color: white;
}

.input-with-toggle {
  position: relative;
  display: flex;
}

.input-with-toggle .form-input {
  flex: 1;
  padding-right: 42px;
}

.toggle-vis-btn {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.3);
  cursor: pointer;
  padding: 8px 10px;
  border-radius: 8px;
  transition: all 0.2s;
}

.toggle-vis-btn:hover {
  color: rgba(255, 255, 255, 0.6);
  background: rgba(255, 255, 255, 0.06);
}

.form-hint {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.3);
}

.settings-actions {
  display: flex;
  gap: 12px;
}

.btn-save {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 24px;
  background: linear-gradient(135deg, #a0c4ff 0%, #7bafff 100%);
  border: none;
  border-radius: 10px;
  color: #0d0d14;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-save:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(160, 196, 255, 0.3);
}

.btn-save:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-reset {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-reset:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

.btn-reset:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* Toast */
.toast {
  position: fixed;
  bottom: 32px;
  right: 32px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 20px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 500;
  z-index: 10000;
}

.toast.success {
  background: rgba(34, 197, 94, 0.15);
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: #4ade80;
}

.toast.error {
  background: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #f87171;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateY(12px);
}

.toast-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
