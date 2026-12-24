type Detection = [row: number, column: number, size: number, score: number];
type Classifier = (row: number, column: number, size: number, pixels: Uint8Array, stride: number) => number;

declare const pico: {
  unpack_cascade(bytes: Int8Array): Classifier;
  run_cascade(
    image: { pixels: Uint8Array; nrows: number; ncols: number; ldim: number },
    classifier: Classifier,
    parameters: { shiftfactor: number; minsize: number; maxsize: number; scalefactor: number }
  ): Detection[];
  cluster_detections(detections: Detection[], threshold: number): Detection[];
};

export default pico;
