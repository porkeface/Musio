<template>
    <div class="music-admin-container">
        <h2>🎵 批量音乐拖拽上传</h2>

        <button
            type="button"
            class="drop-zone-btn"
            @click="triggerFileInput"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
        >
            <div
                class="drop-zone"
                :class="{ 'is-dragover': isDragging }"
            >
                <div class="drop-content">
                    <span class="icon">📁</span>
                    <p>点击选择音乐文件，或将文件拖拽到此处</p>
                    <p class="sub-text">支持多选，自动识别歌名和歌手</p>
                    <p class="file-info">单个文件最大 100MB</p>
                </div>
            </div>
        </button>
        <input
            type="file"
            id="file-input"
            multiple
            ref="fileInputRef"
            style="display: none"
        />

        <div v-if="uploadQueue.length > 0" class="queue-list">
            <h3>待上传列表 ({{ uploadQueue.length }})</h3>
            <ul>
                <li
                    v-for="(item, index) in uploadQueue"
                    :key="index"
                    class="queue-item"
                >
                    <div class="info">
                        <span class="filename">{{ item.file.name }}</span>
                        <span class="filesize">{{
                            formatFileSize(item.file.size)
                        }}</span>
                        <div class="actions">
                            <span :class="['status', item.status]">{{
                                getStatusText(item.status)
                            }}</span>
                            <span
                                v-if="item.status === 'uploading'"
                                class="progress-percent"
                                >{{ item.progress }}%</span
                            >
                            <button
                                @click="removeFile(index)"
                                :disabled="isUploading"
                                class="remove-btn"
                            >
                                移除
                            </button>
                        </div>
                    </div>
                    <div
                        v-if="item.status === 'uploading'"
                        class="progress-bar-container"
                    >
                        <div
                            class="progress-bar"
                            :style="{ width: item.progress + '%' }"
                        ></div>
                    </div>
                </li>
            </ul>

            <button
                @click="uploadAll"
                :disabled="isUploading || uploadQueue.length === 0"
                class="upload-btn"
            >
                {{
                    isUploading
                        ? `正在上传 (${uploadingCount}/${uploadQueue.length})...`
                        : "确认全部上传"
                }}
            </button>
        </div>
    </div>
</template>

<script setup lang="ts" name="Admin">
import { ref, computed, onMounted, nextTick } from "vue";
import { parseBlob } from "music-metadata";
import type { AdminFileItem, UploadStatus } from "@/types/song";

// 错误信息接口
interface ErrorInfo {
    title: string;
    message: string;
}

interface MusicMetadata {
    title: string;
    artist: string;
    album: string;
}

interface UploadedMusic {
    id: number | bigint;
    title: string;
    artist: string;
    album: string;
    url: string;
    filename: string;
    size: number;
}

// 响应式变量
const fileInputRef = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);
const isUploading = ref(false);
const uploadQueue = ref<AdminFileItem[]>([]);

// 使用原生事件监听器，确保在移动端触发
onMounted(() => {
    nextTick(() => {
        if (fileInputRef.value) {
            fileInputRef.value.addEventListener("change", handleFileSelect);
            console.log("[Admin] 原生 change 事件监听器已绑定");
        }
    });
});

// 计算正在上传的文件数
const uploadingCount = computed(() => {
    return uploadQueue.value.filter((item) => item.status === "uploading")
        .length;
});

/**
 * 格式化文件大小
 */
const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
};

/**
 * 解析音频文件的元数据标签
 */
const parseAudioTags = async (file: File): Promise<MusicMetadata> => {
    const fallbackMeta = {
        title: file.name.replace(/\.[^/.]+$/, ""),
        artist: "未知歌手",
        album: "未知专辑",
    };

    try {
        const metadata = await parseBlob(file);
        const { common } = metadata;

        return {
            title: common.title || fallbackMeta.title,
            artist: common.artist || fallbackMeta.artist,
            album: common.album || fallbackMeta.album,
        };
    } catch (error) {
        console.warn(`解析 ${file.name} 的标签失败，将使用默认信息:`, error);
        return fallbackMeta;
    }
};

/**
 * 验证文件
 */
const validateFile = (file: File): { valid: boolean; error?: string } => {
    // 基于扩展名验证（更可靠）
    const allowedExtensions = [".mp3", ".mp4", ".wav", ".ogg", ".flac", ".aac", ".webm", ".m4a", ".wma", ".aiff"];
    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
    
    // 允许的 MIME 类型（作为备用）
    const allowedMimes = [
        "audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg",
        "audio/flac", "audio/aac", "audio/webm", "audio/m4a",
        "audio/x-wav", "audio/x-flac", "audio/wma", "audio/x-aiff",
        "application/octet-stream",
    ];

    // 主要基于扩展名验证
    if (allowedExtensions.includes(ext)) {
        // 检查文件大小 (100MB)
        const maxSize = 100 * 1024 * 1024;
        if (file.size > maxSize) {
            return {
                valid: false,
                error: `文件 "${file.name}" 大小 ${formatFileSize(file.size)} 超过 100MB 限制。`,
            };
        }
        return { valid: true };
    }

    // 如果扩展名不在列表中，检查 MIME 类型
    if (file.type && allowedMimes.includes(file.type)) {
        // 检查文件大小 (100MB)
        const maxSize = 100 * 1024 * 1024;
        if (file.size > maxSize) {
            return {
                valid: false,
                error: `文件 "${file.name}" 大小 ${formatFileSize(file.size)} 超过 100MB 限制。`,
            };
        }
        return { valid: true };
    }

    return {
        valid: false,
        error: `文件 "${file.name}" 不是支持的音频文件，已跳过。`,
    };
};

/**
 * 处理文件列表
 */
const processFiles = async (files: FileList | File[]) => {
    console.log('[Admin] processFiles 被调用，文件数:', files.length);
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        console.log('[Admin] 处理文件:', file.name, file.type, file.size);

        // 验证文件
        const validation = validateFile(file);
        console.log('[Admin] 验证结果:', validation);
        if (!validation.valid) {
            continue;
        }

        // 解析元数据
        console.log('[Admin] 开始解析元数据...');
        const metadata = await parseAudioTags(file);
        console.log('[Admin] 元数据解析完成:', metadata);
        
        uploadQueue.value.push({
            file,
            metadata,
            status: "pending",
            progress: 0,
        });
        console.log('[Admin] 文件已添加到队列，当前队列长度:', uploadQueue.value.length);
    }
};

/**
 * 触发文件选择
 */
const triggerFileInput = () => fileInputRef.value?.click();

/**
 * 处理文件选择事件
 */
const handleFileSelect = (event: Event) => {
    console.log('[Admin] 文件选择事件触发', event);
    const target = event.target as HTMLInputElement;
    console.log('[Admin] 选择文件数量:', target.files?.length);
    if (target.files && target.files.length > 0) {
        console.log('[Admin] 文件列表:', target.files);
        processFiles(target.files);
    }
    // 延迟清空 input value，避免连续选择同一文件时 change 事件不触发
    setTimeout(() => {
        if (fileInputRef.value) fileInputRef.value.value = "";
    }, 100);
};

/**
 * 处理拖拽事件
 */
const handleDrop = (event: DragEvent) => {
    isDragging.value = false;
    if (event.dataTransfer?.files) processFiles(event.dataTransfer.files);
};

/**
 * 移除文件
 */
const removeFile = (index: number) => uploadQueue.value.splice(index, 1);

/**
 * 上传所有文件
 */
const uploadAll = async () => {
    isUploading.value = true;

    const pendingItems = uploadQueue.value.filter(
        (item) => item.status !== "success",
    );

    for (const item of pendingItems) {
        item.status = "uploading";
        item.progress = 0;

        const formData = new FormData();
        formData.append("title", item.metadata.title);
        formData.append("artist", item.metadata.artist);
        formData.append("album", item.metadata.album);
        formData.append("musicFile", item.file);

        try {
            // 创建 XMLHttpRequest 以支持进度追踪
            const response = await new Promise<Response>((resolve, reject) => {
                const xhr = new XMLHttpRequest();

                // 监听上传进度
                xhr.upload.addEventListener("progress", (e) => {
                    if (e.lengthComputable) {
                        item.progress = Math.round((e.loaded / e.total) * 100);
                    }
                });

                // 处理响应
                xhr.addEventListener("load", () => {
                    if (xhr.status >= 200 && xhr.status < 300) {
                        resolve(
                            new Response(xhr.responseText, {
                                status: xhr.status,
                            }),
                        );
                    } else {
                        reject(
                            new Error(`HTTP ${xhr.status}: ${xhr.statusText}`),
                        );
                    }
                });

                xhr.addEventListener("error", () => {
                    reject(new Error("网络连接失败，请检查您的网络"));
                });

                xhr.addEventListener("abort", () => {
                    reject(new Error("上传被中断"));
                });

                // 设置超时 (30秒)
                xhr.timeout = 30000;
                xhr.addEventListener("timeout", () => {
                    reject(new Error("上传超时，请尝试更小的文件或检查网络"));
                });

                xhr.open("POST", "/upload");
                xhr.send(formData);
            });

            // 处理响应
            if (response.status === 409) {
                item.status = "conflict";
                continue;
            }

            if (!response.ok) {
                throw new Error(`上传失败: HTTP ${response.status}`);
            }

            const data = await response.json();
            item.status = "success";
            item.progress = 100;
        } catch (error) {
            console.error(`文件 ${item.file.name} 上传失败:`, error);
            item.status = "error";
            item.progress = 0;
        }
    }

    isUploading.value = false;
};

/**
 * 获取状态文字
 */
const getStatusText = (status: UploadStatus) => {
    const texts = {
        pending: "等待上传",
        uploading: "正在上传...",
        success: "✅ 成功",
        error: "❌ 失败",
        conflict: "⚠️ 已存在",
    };
    return texts[status];
};
</script>

<style scoped>
.music-admin-container {
    max-width: 600px;
    margin: 0 auto;
    font-family: sans-serif;
    padding: 20px;
}

h2 {
    text-align: center;
    color: #333;
    margin-bottom: 20px;
}

/* 拖拽区域按钮 */
.drop-zone-btn {
    background: none;
    border: none;
    padding: 0;
    width: 100%;
    cursor: pointer;
    margin-bottom: 20px;
}

/* 拖拽区域 */
.drop-zone {
    border: 2px dashed #ccc;
    border-radius: 10px;
    padding: 40px 20px;
    text-align: center;
    background-color: #fafafa;
    cursor: pointer;
    transition: all 0.3s ease;
}

.drop-zone:hover,
.drop-zone.is-dragover {
    border-color: #4caf50;
    background-color: #f0fdf4;
}

.drop-content .icon {
    font-size: 48px;
    display: block;
    margin-bottom: 10px;
}

.drop-content p {
    margin: 8px 0;
    color: #333;
}

.drop-content .sub-text {
    font-size: 13px;
    color: #888;
}

.drop-content .file-info {
    font-size: 12px;
    color: #aaa;
    margin-top: 12px;
}

/* 队列列表 */
.queue-list h3 {
    margin: 20px 0 10px 0;
    color: #333;
}

ul {
    list-style: none;
    padding: 0;
    margin: 0 0 20px 0;
}

.queue-item {
    padding: 12px;
    border: 1px solid #eee;
    border-radius: 6px;
    margin-bottom: 10px;
    background-color: #fff;
}

.info {
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 8px;
}

.info .filename {
    color: #aaa;
    font-size: 12px;
}

.info .filesize {
    color: #999;
    font-size: 12px;
    margin-left: auto;
}

.actions {
    display: flex;
    align-items: center;
    gap: 12px;
}

.status {
    font-size: 13px;
    font-weight: 500;
}

.status.pending {
    color: #888;
}

.status.uploading {
    color: #e6a23c;
}

.status.success {
    color: #67c23a;
}

.status.error {
    color: #f56c6c;
}

.status.conflict {
    color: #e6a23c;
}

.progress-percent {
    font-size: 12px;
    color: #888;
    min-width: 35px;
    text-align: right;
}

.remove-btn {
    background: none;
    border: none;
    color: #f56c6c;
    cursor: pointer;
    font-size: 14px;
    padding: 4px 8px;
}

.remove-btn:disabled {
    color: #ccc;
    cursor: not-allowed;
}

.progress-bar-container {
    width: 100%;
    height: 4px;
    background-color: #e0e0e0;
    border-radius: 2px;
    margin-top: 8px;
    overflow: hidden;
}

.progress-bar {
    height: 100%;
    background-color: #4caf50;
    transition: width 0.3s ease;
}

/* 上传按钮 */
.upload-btn {
    width: 100%;
    padding: 12px;
    background-color: #4caf50;
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 16px;
    cursor: pointer;
    font-weight: 600;
    transition: background-color 0.3s ease;
}

.upload-btn:hover:not(:disabled) {
    background-color: #45a049;
}

.upload-btn:disabled {
    background-color: #a5d6a7;
    cursor: not-allowed;
}

/* 移动端适配 */
@media (max-width: 480px) {
    .music-admin-container {
        padding: 12px;
    }

    h2 {
        font-size: 18px;
        margin-bottom: 16px;
    }

    .drop-zone {
        padding: 30px 12px;
    }

    .drop-content .icon {
        font-size: 36px;
    }

    .drop-content p {
        font-size: 14px;
    }

    .queue-item {
        padding: 10px;
        margin-bottom: 8px;
    }

    .info {
        flex-direction: column;
        gap: 4px;
    }

    .info .filesize {
        margin-left: 0;
    }

    .actions {
        width: 100%;
        justify-content: space-between;
        gap: 8px;
    }

    .progress-percent {
        min-width: auto;
    }

    .remove-btn {
        padding: 4px 6px;
        font-size: 12px;
    }

    .upload-btn {
        padding: 10px;
        font-size: 14px;
    }

    .error-banner {
        padding: 10px 12px;
        gap: 8px;
    }

    .error-icon {
        font-size: 18px;
    }

    .error-title {
        font-size: 13px;
    }

    .error-message {
        font-size: 12px;
    }
}
</style>
