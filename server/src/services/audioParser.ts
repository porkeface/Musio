/**
 * 纯 Node.js 音频文件头解析（无外部依赖）
 * 支持 MP3 (ID3/MPEG)、WAV、FLAC 基础元数据提取
 */
import fs from 'fs';

export interface ParsedAudioInfo {
  duration: number;   // 秒
  bitrate?: number;   // kbps
  sampleRate?: number;
  channels?: number;
}

/** 读取文件头部 buffer（最多读取 128KB，足够解析 header） */
async function readHeader(filePath: string, bytes = 131072): Promise<Buffer> {
  const fd = await fs.promises.open(filePath, 'r');
  try {
    const buf = Buffer.alloc(bytes);
    const { bytesRead } = await fd.read(buf, 0, bytes, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fd.close();
  }
}

/** 解析 WAV 文件头 */
function parseWavHeader(buf: Buffer): ParsedAudioInfo | null {
  if (buf.length < 44) return null;
  if (buf.toString('ascii', 0, 4) !== 'RIFF') return null;
  if (buf.toString('ascii', 8, 12) !== 'WAVE') return null;

  const channels = buf.readUInt16LE(22);
  const sampleRate = buf.readUInt32LE(24);
  const byteRate = buf.readUInt32LE(28);
  const fileSize = buf.length;

  // 从文件系统获取实际大小用于计算时长
  const dataSize = buf.readUInt32LE(40);
  const duration = byteRate > 0 ? dataSize / byteRate : 0;

  return { duration, sampleRate, channels, bitrate: Math.round((byteRate * 8) / 1000) };
}

/** 解析 FLAC 文件头（STREAMINFO 元数据块） */
function parseFlacHeader(buf: Buffer): ParsedAudioInfo | null {
  if (buf.length < 4) return null;
  if (buf.toString('ascii', 0, 4) !== 'fLaC') return null;

  // STREAMINFO 是第一个 metadata block
  // 字节 4: block type (0x00 = STREAMINFO) + last-block flag
  // 字节 5-7: block length (24-bit)
  if (buf.length < 38) return { duration: 0 };

  const header = buf.subarray(8, 38); // STREAMINFO 固定 34 字节但前 4 字节是 block header
  // min/max block size (bytes 0-3), min/max frame size (bytes 4-10)
  // 采样率: bits 80-99 (20 bits), 从 byte 10 开始
  const sampleRateRaw = (header[10] << 12) | (header[11] << 4) | ((header[12] >> 4) & 0x0f);
  const channels = ((header[12] >> 1) & 0x07) + 1;
  const bitsPerSample = ((header[12] & 0x01) << 4 | ((header[13] >> 4) & 0x0f)) + 1;

  // 总采样数: 36 bits starting at bit 108 (byte 13 bit 4)
  const totalSamplesHigh = (header[13] & 0x0f);
  const totalSamplesLow = (header[14] << 24) | (header[15] << 16) | (header[16] << 8) | header[17];
  const totalSamples = totalSamplesHigh * 0x100000000 + totalSamplesLow;

  const duration = sampleRateRaw > 0 ? totalSamples / sampleRateRaw : 0;

  return { duration, sampleRate: sampleRateRaw, channels };
}

/** 解析 MP3 帧头，估算时长 */
function parseMp3Duration(buf: Buffer, fileSize: number): ParsedAudioInfo | null {
  // 跳过 ID3v2 tag
  let offset = 0;
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    // ID3v2 header: size is at bytes 6-9 (syncsafe integer)
    if (buf.length >= 10) {
      const size =
        ((buf[6] & 0x7f) << 21) |
        ((buf[7] & 0x7f) << 14) |
        ((buf[8] & 0x7f) << 7) |
        (buf[9] & 0x7f);
      offset = 10 + size;
    }
  }

  // 寻找第一个有效的 MPEG sync frame
  while (offset < buf.length - 4) {
    if (buf[offset] === 0xff && (buf[offset + 1] & 0xe0) === 0xe0) {
      const version = (buf[offset + 1] >> 3) & 0x03;
      const layer = (buf[offset + 1] >> 1) & 0x03;
      const bitrateIndex = (buf[offset + 2] >> 4) & 0x0f;

      // MPEG1 Layer III bitrate table (简化版)
      const bitrateTable: Record<number, number> = {
        0: 0, 1: 32, 2: 40, 3: 48, 4: 56, 5: 64, 6: 80, 7: 96,
        8: 112, 9: 128, 10: 160, 11: 192, 12: 224, 13: 256, 14: 320, 15: 0,
      };

      const bitrate = bitrateTable[bitrateIndex] ?? 128;
      const duration = bitrate > 0 ? (fileSize * 8) / (bitrate * 1000) : 0;

      const sampleRateIndex = (buf[offset + 2] >> 2) & 0x03;
      const sampleRateTable = [44100, 48000, 32000];
      const sampleRate = sampleRateTable[sampleRateIndex] ?? 44100;

      return { duration, bitrate, sampleRate, channels: 2 };
    }
    offset++;
  }

  return null;
}

/**
 * 解析音频文件获取基础信息
 * 使用文件头读取，不读取整个文件
 */
export async function parseAudioFile(filePath: string): Promise<ParsedAudioInfo> {
  const stat = await fs.promises.stat(filePath);
  const fileSize = stat.size;
  const buf = await readHeader(filePath);

  const ext = filePath.toLowerCase().split('.').pop() ?? '';

  // WAV
  if (ext === 'wav') {
    const wav = parseWavHeader(buf);
    if (wav) return wav;
  }

  // FLAC
  if (ext === 'flac') {
    const flac = parseFlacHeader(buf);
    if (flac) return flac;
  }

  // MP3 / M4A / 其他
  if (ext === 'mp3') {
    const mp3 = parseMp3Duration(buf, fileSize);
    if (mp3) return mp3;
  }

  // 通用估算：假设 128kbps MP3 平均码率
  const estimatedDuration = fileSize > 0 ? (fileSize * 8) / (128 * 1000) : 0;
  return { duration: estimatedDuration, bitrate: 128, sampleRate: 44100, channels: 2 };
}

/**
 * 计算文件的简单 RMS 能量估算值（0-1）
 * 通过读取文件中部的一小段 PCM 数据来估算
 * 对于非 PCM 格式，返回基于文件大小的启发式值
 */
export async function estimateEnergy(filePath: string): Promise<number> {
  const ext = filePath.toLowerCase().split('.').pop() ?? '';

  try {
    const buf = await readHeader(filePath, 65536);

    // WAV: 尝试从数据段读取 PCM
    if (ext === 'wav' && buf.length > 44) {
      const dataStart = 44;
      const samples: number[] = [];
      for (let i = dataStart; i < Math.min(buf.length - 1, dataStart + 4096); i += 2) {
        const sample = buf.readInt16LE(i) / 32768;
        samples.push(sample);
      }
      if (samples.length > 0) {
        const rms = Math.sqrt(samples.reduce((s, v) => s + v * v, 0) / samples.length);
        return Math.min(1, rms * 3); // 放大以适应 0-1 范围
      }
    }

    // 其他格式：基于文件大小和格式的启发式估算
    const stat = await fs.promises.stat(filePath);
    // 小文件通常音量较低，大文件可能是高码率（能量较高）
    // 这是一个粗略的启发式方法
    const sizeKb = stat.size / 1024;
    if (sizeKb < 1000) return 0.3;
    if (sizeKb < 5000) return 0.5;
    return 0.7;
  } catch {
    return 0.5;
  }
}
