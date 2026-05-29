/**
 * LLM 服务层
 * 使用 Vercel AI SDK 实现通用 LLM 调用，支持多种 provider
 */
import { generateText, streamText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';

/** 聊天消息类型 */
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** 支持的 LLM Provider 类型 */
type ProviderType = 'gemini' | 'openai' | 'deepseek' | 'ollama' | 'mimo';

/**
 * 根据环境变量获取 LLM 模型实例
 * 支持: gemini (默认), openai, deepseek, ollama
 */
function getModel() {
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase() as ProviderType;

  switch (provider) {
    case 'gemini': {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY 未配置，请在 .env 文件中设置');
      }
      const google = createGoogleGenerativeAI({ apiKey });
      return google('gemini-2.0-flash');
    }

    case 'openai': {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error('OPENAI_API_KEY 未配置，请在 .env 文件中设置');
      }
      const openai = createOpenAI({ apiKey });
      return openai.chat('gpt-4o-mini');
    }

    case 'deepseek': {
      const apiKey = process.env.DEEPSEEK_API_KEY;
      if (!apiKey) {
        throw new Error('DEEPSEEK_API_KEY 未配置，请在 .env 文件中设置');
      }
      const deepseek = createOpenAI({
        apiKey,
        baseURL: 'https://api.deepseek.com',
      });
      return deepseek.chat('deepseek-chat');
    }

    case 'ollama': {
      const baseURL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1';
      const ollama = createOpenAI({
        apiKey: 'ollama',
        baseURL,
      });
      return ollama.chat('llama3.1');
    }

    case 'mimo': {
      const apiKey = process.env.MIMO_API_KEY;
      if (!apiKey) {
        throw new Error('MIMO_API_KEY 未配置，请在系统设置中填写');
      }
      const mimoBaseURL = process.env.MIMO_BASE_URL || 'https://api.siliconflow.cn/v1';
      const mimo = createOpenAI({
        apiKey,
        baseURL: mimoBaseURL,
      });
      return mimo.chat('mimo-v2.5');
    }

    default:
      throw new Error(`不支持的 LLM_PROVIDER: ${provider}，支持: gemini, openai, deepseek, ollama`);
  }
}

/**
 * 流式聊天 - 返回流式结果，用于 SSE
 * @param messages 聊天消息数组
 * @param systemPrompt 系统提示词
 * @returns StreamTextResult，可调用 pipeTextStreamToResponse 等方法
 */
export async function streamChat(messages: ChatMessage[], systemPrompt: string) {
  const model = getModel();

  return streamText({
    model,
    system: systemPrompt,
    messages: messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
    maxTokens: 1200,
    temperature: 0.8,
  });
}

/**
 * 非流式聊天 - 返回完整文本，用于 DJ 解说等场景
 * @param messages 聊天消息数组
 * @param systemPrompt 系统提示词
 * @returns 完整的生成文本
 */
export async function chat(messages: ChatMessage[], systemPrompt: string): Promise<string> {
  const model = getModel();

  const result = await generateText({
    model,
    system: systemPrompt,
    messages: messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  });

  return result.text;
}
