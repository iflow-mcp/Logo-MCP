declare module 'potrace' {
  interface TraceOptions {
    threshold?: number;
    optTolerance?: number;
    turdSize?: number;
    turnPolicy?: 'black' | 'white' | 'left' | 'right' | 'minority' | 'majority';
    alphaMax?: number;
    optCurve?: boolean;
    color?: string;
    background?: string;
  }

  interface Potrace {
    trace(
      imageBuffer: Buffer,
      options: TraceOptions,
      callback: (err: Error | null, svg: string) => void
    ): void;
  }

  const potrace: Potrace;
  export default potrace;
}