<template>
    <div class="music-admin-container">
        <h2>🎵 批量音乐拖拽上传</h2>

        <div
            class="drop-zone"
            :class="{ 'is-dragover': isDragging }"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
            @click="triggerFileInput"
        >
            <div class="drop-content">
                <span class="icon">📁</span>
                <p>点击选择音乐文件，或将文件拖拽到此处</p>
                <p class="sub-text">支持多选，自动识别歌名和歌手</p>
            </div>
            <input
                type="file"
                multiple
                accept="audio/*"
                ref="fileInputRef"
                style="display: none"
                @change="handleFileSelect"
            />
        </div>

        <div v-if="uploadQueue.length > 0" class="queue-list">
            <h3>待上传列表 ({{ uploadQueue.length }})</h3>
            <ul>
                <li
                    v-for="(item, index) in uploadQueue"
                    :key="index"
                    class="queue-item"
                >
                    <div class="info">
                        <strong>{{ item.metadata.title }}</strong>
                        <span class="artist">- {{ item.metadata.artist }}</span>
                        <span class="filename">({{ item.file.name }})</span>
                    </div>
                    <div class="actions">
                        <span :class="['status', item.status]">{{
                            getStatusText(item.status)
                        }}</span>
                        <button
                            @click="removeFile(index)"
                            :disabled="isUploading"
                            class="remove-btn"
                        >
                            移除
                        </button>
                    </div>
                </li>
            </ul>

            <button
                @click="uploadAll"
                :disabled="isUploading"
                class="upload-btn"
            >
                {{ isUploading ? "正在批量上传..." : "确认全部上传" }}
            </button>
        </div>
    </div>
</template>

<script setup lang="ts" name="Admin">
// 引入 Vue 3 的核心功能 ref，用于创建响应式变量
import { ref } from "vue";
import { parseBlob } from "music-metadata";
import type { AdminFileItem, UploadStatus } from "@/types/song";

// 定义音乐元数据的 TypeScript 接口，规范数据结构
interface MusicMetadata {
    title: string; // 歌曲标题
    artist: string; // 歌手
    album: string; // 专辑
}

// 创建一个 ref 来引用模板中的文件输入框元素
const fileInputRef = ref<HTMLInputElement | null>(null);
// 创建一个响应式变量，用于判断当前是否有文件正在拖拽到区域上
const isDragging = ref(false);
// 创建一个响应式变量，用于判断当前是否正在执行上传操作
const isUploading = ref(false);
// 创建一个响应式数组，作为待上传文件的队列
const uploadQueue = ref<AdminFileItem[]>([]);

/**
 * 核心功能：解析音频文件的元数据标签
 * @param file - 要解析的 File 对象
 * @returns 返回一个包含 title, artist, album 的 Promise
 */
const parseAudioTags = async (file: File): Promise<MusicMetadata> => {
    // 定义一个备用元数据，当解析失败时使用
    const fallbackMeta = {
        title: file.name.replace(/\.[^/.]+$/, ""), // 默认使用文件名（去掉后缀）作为歌名
        artist: "未知歌手",
        album: "未知专辑",
    };

    try {
        // File 对象本质上是 Blob 的一种，可以直接传递给 parseBlob
        const metadata = await parseBlob(file);
        const { common } = metadata; // common 对象包含了最常用的通用信息

        // 返回解析出的信息，如果某个字段为空，则使用备用信息
        return {
            title: common.title || fallbackMeta.title,
            artist: common.artist || fallbackMeta.artist,
            album: common.album || fallbackMeta.album,
        };
    } catch (error) {
        // 如果解析过程中发生错误，在控制台打印警告，并返回备用信息
        console.warn(`解析 ${file.name} 的标签失败，将使用默认信息:`, error);
        return fallbackMeta;
    }
};

/**
 * 处理文件列表（无论是通过点击选择还是拖拽）
 * @param files - 一个 FileList 或 File 数组
 */
const processFiles = async (files: FileList | File[]) => {
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // 检查文件类型，如果不是音频文件，则弹窗提示并跳过
        if (!file.type.startsWith("audio/")) {
            alert(`文件 ${file.name} 不是音频文件，已跳过。`);
            continue;
        }

        // 异步解析文件的元数据
        const metadata = await parseAudioTags(file);
        // 将文件、元数据和初始状态 'pending' 一起推入上传队列
        uploadQueue.value.push({
            file,
            metadata,
            status: "pending",
            progress: 0,
        });
    }
};

// 触发隐藏的文件输入框的点击事件
const triggerFileInput = () => fileInputRef.value?.click();

// 处理用户通过文件选择框选择了文件后的事件
const handleFileSelect = (event: Event) => {
    const target = event.target as HTMLInputElement;
    if (target.files) processFiles(target.files);
    // 清空输入框的值，确保下次选择相同文件时也能触发 change 事件
    if (fileInputRef.value) fileInputRef.value.value = "";
};

// 处理用户将文件拖拽到指定区域并释放鼠标的事件
const handleDrop = (event: DragEvent) => {
    isDragging.value = false; // 取消拖拽状态的样式
    if (event.dataTransfer?.files) processFiles(event.dataTransfer.files);
};

// 从上传队列中移除一个文件
const removeFile = (index: number) => uploadQueue.value.splice(index, 1);

// 上传队列中的所有文件
const uploadAll = async () => {
    isUploading.value = true; // 开始上传，禁用上传按钮
    // 筛选出所有未上传成功的文件
    const pendingItems = uploadQueue.value.filter(
        (item) => item.status !== "success",
    );

    // 遍历待上传列表
    for (const item of pendingItems) {
        item.status = "uploading"; // 将当前项的状态设为“上传中”

        // 创建一个 FormData 对象，用于构建发送到后端的数据
        const formData = new FormData();
        formData.append("title", item.metadata.title);
        formData.append("artist", item.metadata.artist);
        formData.append("album", item.metadata.album);
        formData.append("musicFile", item.file); // 将文件本身附加进去

        try {
            // 使用 fetch API 发送 POST 请求到后端上传接口
            const response = await fetch(
                "http://localhost:3000/api/music/upload",
                {
                    method: "POST",
                    body: formData, // FormData 会被自动设置为 multipart/form-data 类型
                },
            );

            if (response.status === 409) {
                item.status = "conflict"; // 文件已存在
                continue;
            }

            if (!response.ok) throw new Error("上传失败"); // 如果服务器返回非 2xx 状态码，则抛出错误
            item.status = "success"; // 上传成功，更新状态
        } catch (error) {
            console.error(`文件 ${item.file.name} 上传失败:`, error);
            item.status = "error"; // 上传失败，更新状态
        }
    }
    isUploading.value = false; // 所有文件处理完毕，恢复上传按钮
};

/**
 * 辅助功能：根据状态码返回显示的文字
 * @param status - 上传状态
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
}

/* 拖拽区域样式 */
.drop-zone {
    border: 2px dashed #ccc;
    border-radius: 10px;
    padding: 40px 20px;
    text-align: center;
    background-color: #fafafa;
    cursor: pointer;
    transition: all 0.3s ease;
    margin-bottom: 20px;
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

.drop-content .sub-text {
    font-size: 13px;
    color: #888;
}

/* 列表样式 */
.queue-list h3 {
    margin-bottom: 10px;
}

ul {
    list-style: none;
    padding: 0;
    margin: 0 0 20px 0;
}

.queue-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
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
    flex: 1;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.info .artist {
    color: #666;
    font-size: 14px;
}
.info .filename {
    color: #aaa;
    font-size: 12px;
}

.actions {
    display: flex;
    align-items: center;
    gap: 15px;
}

.status {
    font-size: 13px;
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

.remove-btn {
    background: none;
    border: none;
    color: #f56c6c;
    cursor: pointer;
}

.remove-btn:disabled {
    color: #ccc;
    cursor: not-allowed;
}

.upload-btn {
    width: 100%;
    padding: 12px;
    background-color: #4caf50;
    color: white;
    border: none;
    border-radius: 6px;
    font-size: 16px;
    cursor: pointer;
}

.upload-btn:disabled {
    background-color: #a5d6a7;
    cursor: not-allowed;
}
</style>
