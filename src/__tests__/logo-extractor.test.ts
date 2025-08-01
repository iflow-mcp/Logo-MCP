import { LogoExtractor } from '../logo-extractor.js';

describe('LogoExtractor', () => {
  let extractor: LogoExtractor;

  beforeEach(() => {
    extractor = new LogoExtractor();
  });

  describe('analyzeLogo', () => {
    it('应该能够分析知名网站的Logo', async () => {
      const result = await extractor.analyzeLogo('https://www.google.com');
      
      expect(result).toBeDefined();
      expect(result.url).toBe('https://www.google.com');
      expect(result.candidates).toBeInstanceOf(Array);
      expect(result.extractionTime).toBeGreaterThan(0);
    }, 15000); // 15秒超时

    it('应该处理无效URL', async () => {
      const result = await extractor.analyzeLogo('invalid-url');
      
      expect(result.status).toBe('failed');
      expect(result.candidates).toHaveLength(0);
    });
  });

  describe('extractLogo', () => {
    it('应该能够提取Logo图像', async () => {
      const logoBuffer = await extractor.extractLogo('https://www.github.com');
      
      // GitHub应该有Logo
      expect(logoBuffer).toBeTruthy();
      if (logoBuffer) {
        expect(logoBuffer).toBeInstanceOf(Buffer);
        expect(logoBuffer.length).toBeGreaterThan(0);
      }
    }, 15000);

    it('应该处理不存在Logo的情况', async () => {
      const logoBuffer = await extractor.extractLogo('https://httpbin.org/html');
      
      // httpbin的HTML页面通常没有Logo
      expect(logoBuffer).toBeNull();
    });
  });
});