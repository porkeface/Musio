<template>
  <div class="nfc-writer">
    <div class="share-url">
      <div class="url-display">
        <i class="fa-solid fa-link"></i>
        <span class="url-text">{{ shareUrl }}</span>
      </div>
      <button class="copy-btn" @click="copyUrl" :title="copied ? '已复制' : '复制链接'">
        <i :class="copied ? 'fa-solid fa-check' : 'fa-solid fa-copy'"></i>
      </button>
    </div>

    <div class="qr-section">
      <img v-if="!qrError" :src="qrUrl" :alt="`QR code for ${song.title}`" class="qr-image" @error="qrError = true" />
      <div v-else class="qr-fallback">
        <i class="fa-solid fa-qrcode"></i>
        <span>二维码加载失败</span>
      </div>
      <span class="qr-hint">扫码播放「{{ song.title }}」</span>
    </div>

    <button
      v-if="nfcSupported"
      class="nfc-write-btn"
      :class="{ writing: isWriting, success: writeSuccess }"
      :disabled="isWriting"
      @click="writeToNfc"
    >
      <i v-if="isWriting" class="fa-solid fa-spinner fa-spin"></i>
      <i v-else-if="writeSuccess" class="fa-solid fa-check"></i>
      <i v-else class="fa-solid fa-nfc-symbol"></i>
      <span>{{ isWriting ? '请靠近 NFC 卡片...' : writeSuccess ? '写入成功！' : '写入 NFC 卡片' }}</span>
    </button>

    <div v-if="nfcError" class="nfc-error">
      <i class="fa-solid fa-triangle-exclamation"></i>
      <span>{{ nfcError }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Song } from '@/types/song';

interface NDEFReader {
  write: (message: { records: Array<{ recordType: string; data: string }> }) => Promise<void>;
}

const props = defineProps<{
  song: Song;
}>();

const shareUrl = computed(() => `${window.location.origin}/play?song=${encodeURIComponent(props.song.fingerprint)}`);
const qrUrl = computed(() => `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareUrl.value)}`);

const copied = ref(false);
const isWriting = ref(false);
const writeSuccess = ref(false);
const nfcError = ref('');
const qrError = ref(false);

const nfcSupported = computed(() => typeof window !== 'undefined' && 'NDEFReader' in window);

const copyUrl = async () => {
  try {
    await navigator.clipboard.writeText(shareUrl.value);
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 2000);
  } catch {
    // Fallback for older browsers
    const input = document.createElement('input');
    input.value = shareUrl.value;
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(input);
    if (ok) {
      copied.value = true;
      setTimeout(() => { copied.value = false; }, 2000);
    }
  }
};

const writeToNfc = async () => {
  if (!nfcSupported.value) return;

  nfcError.value = '';
  isWriting.value = true;
  writeSuccess.value = false;

  try {
    const ndef = new (window as unknown as { NDEFReader: new () => NDEFReader }).NDEFReader();
    await ndef.write({
      records: [{
        recordType: 'url',
        data: shareUrl.value
      }]
    });
    writeSuccess.value = true;
    setTimeout(() => { writeSuccess.value = false; }, 3000);
  } catch (error: unknown) {
    const errName = error instanceof DOMException ? error.name : '';
    if (errName === 'NotAllowedError') {
      nfcError.value = '请将手机靠近 NFC 卡片';
    } else if (errName === 'NotSupportedError') {
      nfcError.value = '此设备不支持 NFC 写入';
    } else {
      nfcError.value = '写入失败，请重试';
    }
    setTimeout(() => { nfcError.value = ''; }, 5000);
  } finally {
    isWriting.value = false;
  }
};
</script>

<style scoped>
.nfc-writer {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.share-url {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.url-display {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.url-display i {
  color: rgba(255, 255, 255, 0.3);
  flex-shrink: 0;
}

.url-text {
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: monospace;
}

.copy-btn {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  padding: 6px;
  border-radius: 6px;
  transition: all 0.2s;
  flex-shrink: 0;
}

.copy-btn:hover {
  color: white;
  background: rgba(255, 255, 255, 0.1);
}

.copy-btn .fa-check {
  color: #51cf66;
}

.qr-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 20px;
  background: white;
  border-radius: 12px;
}

.qr-image {
  width: 180px;
  height: 180px;
  border-radius: 4px;
}

.qr-hint {
  color: #333;
  font-size: 13px;
  font-weight: 500;
}

.qr-fallback {
  width: 180px;
  height: 180px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #999;
  background: #f5f5f5;
  border-radius: 4px;
}

.qr-fallback i {
  font-size: 48px;
}

.nfc-write-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 14px 20px;
  border-radius: 12px;
  border: 1px solid rgba(165, 216, 255, 0.3);
  background: rgba(165, 216, 255, 0.1);
  color: #a5d8ff;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.nfc-write-btn:hover:not(:disabled) {
  background: rgba(165, 216, 255, 0.2);
  transform: translateY(-1px);
}

.nfc-write-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.nfc-write-btn.success {
  border-color: rgba(81, 207, 102, 0.3);
  background: rgba(81, 207, 102, 0.1);
  color: #51cf66;
}

.nfc-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: rgba(255, 107, 107, 0.1);
  border-radius: 8px;
  color: #ff6b6b;
  font-size: 13px;
}

.nfc-error i {
  flex-shrink: 0;
}
</style>
