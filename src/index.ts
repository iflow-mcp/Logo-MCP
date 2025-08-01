#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { LogoExtractor } from './logo-extractor.js';
import { ImageProcessor } from './image-processor.js';
import { VectorConverter } from './vector-converter.js';

/**
 * Logo MCP 服务器
 * 提供智能Logo提取和处理功能
 */
class LogoMCPServer {
  private server: Server;
  private logoExtractor: LogoExtractor;
  private imageProcessor: ImageProcessor;
  private vectorConverter: VectorConverter;

  constructor() {
    this.server = new Server(
      {
        name: 'logo-mcp',
        version: '1.0.0',
      }
    );

    this.logoExtractor = new LogoExtractor();
    this.imageProcessor = new ImageProcessor();
    this.vectorConverter = new VectorConverter();

    this.setupToolHandlers();
  }

  private setupToolHandlers() {
    // 列出可用工具
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'extract_logo',
            description: '从指定网站URL提取Logo图标',
            inputSchema: {
              type: 'object',
              properties: {
                url: {
                  type: 'string',
                  description: '要提取Logo的网站URL',
                },
                format: {
                  type: 'string',
                  enum: ['png', 'jpg', 'svg'],
                  description: '输出格式，默认为png',
                  default: 'png',
                },
                size: {
                  type: 'number',
                  description: '输出尺寸（像素），默认为256',
                  default: 256,
                },
                enhance: {
                  type: 'boolean',
                  description: '是否启用图像增强（适用于小尺寸图像）',
                  default: true,
                },
              },
              required: ['url'],
            },
          },
          {
            name: 'convert_to_vector',
            description: '将Logo图像转换为矢量图（SVG格式）',
            inputSchema: {
              type: 'object',
              properties: {
                imageUrl: {
                  type: 'string',
                  description: '图像URL或base64数据',
                },
                threshold: {
                  type: 'number',
                  description: '矢量化阈值（0-255），默认为128',
                  default: 128,
                },
                optimize: {
                  type: 'boolean',
                  description: '是否优化SVG输出',
                  default: true,
                },
              },
              required: ['imageUrl'],
            },
          },
          {
            name: 'analyze_logo',
            description: '分析Logo的基本信息（尺寸、格式、质量等）',
            inputSchema: {
              type: 'object',
              properties: {
                url: {
                  type: 'string',
                  description: '要分析的网站URL',
                },
              },
              required: ['url'],
            },
          },
        ],
      };
    });

    // 处理工具调用
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'extract_logo':
            return await this.handleExtractLogo(args);
          case 'convert_to_vector':
            return await this.handleConvertToVector(args);
          case 'analyze_logo':
            return await this.handleAnalyzeLogo(args);
          default:
            throw new McpError(
              ErrorCode.MethodNotFound,
              `未知工具: ${name}`
            );
        }
      } catch (error) {
        throw new McpError(
          ErrorCode.InternalError,
          `工具执行失败: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    });
  }

  private async handleExtractLogo(args: any) {
    const { url, format = 'png', size = 256, enhance = true } = args;
    
    // 提取Logo
    const logoData = await this.logoExtractor.extractLogo(url);
    
    if (!logoData) {
      return {
        content: [
          {
            type: 'text',
            text: `无法从 ${url} 提取到Logo。请检查网站是否存在Logo或网络连接是否正常。`,
          },
        ],
      };
    }

    // 处理图像
    const processedImage = await this.imageProcessor.processImage(
      logoData,
      { format, size, enhance }
    );

    return {
      content: [
        {
          type: 'text',
          text: `成功从 ${url} 提取Logo`,
        },
        {
          type: 'image',
          data: processedImage.data,
          mimeType: processedImage.mimeType,
        },
      ],
    };
  }

  private async handleConvertToVector(args: any) {
    const { imageUrl, threshold = 128, optimize = true } = args;
    
    const svgData = await this.vectorConverter.convertToSVG(imageUrl, {
      threshold,
      optimize,
    });

    return {
      content: [
        {
          type: 'text',
          text: '图像已成功转换为矢量格式',
        },
        {
          type: 'text',
          text: svgData,
        },
      ],
    };
  }

  private async handleAnalyzeLogo(args: any) {
    const { url } = args;
    
    const analysis = await this.logoExtractor.analyzeLogo(url);
    
    return {
      content: [
        {
          type: 'text',
          text: `Logo分析结果:\n${JSON.stringify(analysis, null, 2)}`,
        },
      ],
    };
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Logo MCP 服务器已启动');
  }
}

// 启动服务器
const server = new LogoMCPServer();
server.run().catch(console.error);