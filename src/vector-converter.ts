import potrace from 'potrace';
import sharp from 'sharp';
import axios from 'axios';

export interface VectorOptions {
  threshold: number;
  optimize: boolean;
  color?: string;
  background?: string;
}

export interface SVGResult {
  svg: string;
  width: number;
  height: number;
  originalFormat: string;
}

/**
 * 矢量转换器
 * 负责将位图Logo转换为SVG矢量格式
 */
export class VectorConverter {

  /**
   * 将图像转换为SVG格式
   */
  async convertToSVG(imageInput: string, options: VectorOptions): Promise<string> {
    try {
      // 获取图像数据
      const imageBuffer = await this.getImageBuffer(imageInput);
      
      // 预处理图像
      const processedBuffer = await this.preprocessImage(imageBuffer, options);
      
      // 执行矢量化
      const svgString = await this.performVectorization(processedBuffer, options);
      
      // 优化SVG
      if (options.optimize) {
        return this.optimizeSVG(svgString);
      }
      
      return svgString;
    } catch (error) {
      throw new Error(`矢量转换失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 获取图像缓冲区
   */
  private async getImageBuffer(imageInput: string): Promise<Buffer> {
    if (imageInput.startsWith('data:')) {
      // Base64数据
      const base64Data = imageInput.split(',')[1];
      return Buffer.from(base64Data, 'base64');
    } else if (imageInput.startsWith('http://') || imageInput.startsWith('https://')) {
      // URL
      const response = await axios.get(imageInput, {
        responseType: 'arraybuffer',
        timeout: 10000,
      });
      return Buffer.from(response.data);
    } else {
      throw new Error('不支持的图像输入格式');
    }
  }

  /**
   * 预处理图像以优化矢量化效果
   */
  private async preprocessImage(imageBuffer: Buffer, options: VectorOptions): Promise<Buffer> {
    let sharpInstance = sharp(imageBuffer);
    
    // 转换为灰度图像以简化矢量化
    sharpInstance = sharpInstance.greyscale();
    
    // 应用阈值处理
    sharpInstance = sharpInstance.threshold(options.threshold);
    
    // 调整尺寸以优化处理速度（如果图像太大）
    const metadata = await sharp(imageBuffer).metadata();
    if (metadata.width && metadata.height) {
      const maxDimension = Math.max(metadata.width, metadata.height);
      if (maxDimension > 512) {
        const scale = 512 / maxDimension;
        sharpInstance = sharpInstance.resize(
          Math.round(metadata.width * scale),
          Math.round(metadata.height * scale),
          { kernel: sharp.kernel.lanczos3 }
        );
      }
    }
    
    return await sharpInstance.png().toBuffer();
  }

  /**
   * 执行矢量化处理
   */
  private async performVectorization(imageBuffer: Buffer, options: VectorOptions): Promise<string> {
    return new Promise((resolve, reject) => {
      const traceOptions = {
        threshold: options.threshold,
        optTolerance: 0.4,
        turdSize: 100,
        turnPolicy: 'black' as const,
        alphaMax: 1.0,
        optCurve: true,
        color: options.color || '#000000',
        background: options.background || 'transparent',
      };

      potrace.trace(imageBuffer, traceOptions, (err: Error | null, svg: string) => {
        if (err) {
          reject(new Error(`Potrace矢量化失败: ${err.message}`));
        } else {
          resolve(svg);
        }
      });
    });
  }

  /**
   * 优化SVG输出
   */
  private optimizeSVG(svgString: string): string {
    try {
      // 基本的SVG优化
      let optimized = svgString;
      
      // 移除不必要的空白
      optimized = optimized.replace(/\s+/g, ' ').trim();
      
      // 优化路径数据
      optimized = this.optimizePaths(optimized);
      
      // 添加viewBox以确保可缩放性
      optimized = this.ensureViewBox(optimized);
      
      // 清理属性
      optimized = this.cleanupAttributes(optimized);
      
      return optimized;
    } catch (error) {
      console.warn('SVG优化失败，返回原始SVG:', error);
      return svgString;
    }
  }

  /**
   * 优化SVG路径
   */
  private optimizePaths(svgString: string): string {
    // 简化路径数据中的数字精度
    return svgString.replace(/(\d+\.\d{3,})/g, (match) => {
      return parseFloat(match).toFixed(2);
    });
  }

  /**
   * 确保SVG有viewBox属性
   */
  private ensureViewBox(svgString: string): string {
    if (svgString.includes('viewBox')) {
      return svgString;
    }
    
    // 尝试从width和height提取viewBox
    const widthMatch = svgString.match(/width="(\d+)"/);
    const heightMatch = svgString.match(/height="(\d+)"/);
    
    if (widthMatch && heightMatch) {
      const width = widthMatch[1];
      const height = heightMatch[1];
      const viewBox = `viewBox="0 0 ${width} ${height}"`;
      
      return svgString.replace('<svg', `<svg ${viewBox}`);
    }
    
    return svgString;
  }

  /**
   * 清理SVG属性
   */
  private cleanupAttributes(svgString: string): string {
    // 移除不必要的属性
    let cleaned = svgString;
    
    // 移除空的属性
    cleaned = cleaned.replace(/\s+\w+=""\s*/g, ' ');
    
    // 标准化引号
    cleaned = cleaned.replace(/'/g, '"');
    
    return cleaned;
  }

  /**
   * 创建多色SVG（适用于复杂Logo）
   */
  async convertToMultiColorSVG(imageInput: string, colors: string[] = ['#000000']): Promise<string> {
    try {
      const imageBuffer = await this.getImageBuffer(imageInput);
      const svgParts: string[] = [];
      
      // 为每种颜色创建单独的路径
      for (let i = 0; i < colors.length; i++) {
        const threshold = 50 + (i * 50); // 不同的阈值
        const options: VectorOptions = {
          threshold,
          optimize: false,
          color: colors[i],
        };
        
        const processedBuffer = await this.preprocessImage(imageBuffer, options);
        const svg = await this.performVectorization(processedBuffer, options);
        
        // 提取路径部分
        const pathMatch = svg.match(/<path[^>]*d="([^"]*)"[^>]*>/);
        if (pathMatch) {
          svgParts.push(`<path d="${pathMatch[1]}" fill="${colors[i]}"/>`);
        }
      }
      
      // 组合所有路径
      const metadata = await sharp(imageBuffer).metadata();
      const width = metadata.width || 256;
      const height = metadata.height || 256;
      
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
        ${svgParts.join('\n  ')}
      </svg>`;
      
    } catch (error) {
      throw new Error(`多色SVG转换失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 创建简化的图标风格SVG
   */
  async convertToIconSVG(imageInput: string, options: VectorOptions): Promise<string> {
    try {
      const imageBuffer = await this.getImageBuffer(imageInput);
      
      // 更激进的预处理以创建简化图标
      let sharpInstance = sharp(imageBuffer)
        .greyscale()
        .threshold(options.threshold)
        .blur(1) // 轻微模糊以简化细节
        .threshold(128); // 再次阈值化
      
      const processedBuffer = await sharpInstance.png().toBuffer();
      
      // 使用更简化的矢量化选项
      const iconOptions = {
        ...options,
        optTolerance: 1.0, // 更高的容忍度以简化路径
        turdSize: 200, // 移除更多小的噪点
      };
      
      const svg = await this.performVectorization(processedBuffer, iconOptions);
      
      return options.optimize ? this.optimizeSVG(svg) : svg;
    } catch (error) {
      throw new Error(`图标SVG转换失败: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * 验证SVG输出
   */
  validateSVG(svgString: string): boolean {
    try {
      // 基本的SVG格式验证
      const hasOpenTag = svgString.includes('<svg');
      const hasCloseTag = svgString.includes('</svg>');
      const hasPath = svgString.includes('<path') || svgString.includes('<circle') || svgString.includes('<rect');
      
      return hasOpenTag && hasCloseTag && hasPath;
    } catch {
      return false;
    }
  }

  /**
   * 获取SVG信息
   */
  getSVGInfo(svgString: string): { width?: number; height?: number; viewBox?: string } {
    const info: { width?: number; height?: number; viewBox?: string } = {};
    
    const widthMatch = svgString.match(/width="(\d+)"/);
    const heightMatch = svgString.match(/height="(\d+)"/);
    const viewBoxMatch = svgString.match(/viewBox="([^"]*)"/);
    
    if (widthMatch) info.width = parseInt(widthMatch[1]);
    if (heightMatch) info.height = parseInt(heightMatch[1]);
    if (viewBoxMatch) info.viewBox = viewBoxMatch[1];
    
    return info;
  }
}