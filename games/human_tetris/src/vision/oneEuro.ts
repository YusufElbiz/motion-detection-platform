// 1€ filtresi (Casiez, Roussel, Vogel; CHI 2012). Zaman milisaniye cinsindendir.
// Kare hızından bağımsızdır: yavaş cihazda sabit katsayılı ortalama gibi geride kalmaz.
export class OneEuro {
  private time = NaN;
  private raw = 0;
  private value = 0;
  private derivative = 0;
  private minCutoff: number;
  private beta: number;
  constructor(minCutoff = 1.2, beta = 8) { this.minCutoff = minCutoff; this.beta = beta; }
  reset() { this.time = NaN; }
  update(value: number, time: number): number {
    if (!(time > this.time)) { this.time = time; this.raw = this.value = value; this.derivative = 0; return value; }
    const dt = (time - this.time) / 1000;
    const alpha = (cutoff: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
    this.derivative += alpha(1) * ((value - this.raw) / dt - this.derivative);
    this.value += alpha(this.minCutoff + this.beta * Math.abs(this.derivative)) * (value - this.value);
    this.raw = value; this.time = time;
    return this.value;
  }
}
// Bir kişinin bütün eklemlerini süzer. Kişi kaybolursa ya da uzun ara olursa baştan başlar,
// böylece eski konum yeni konuma karışmaz.
export class PoseFilter {
  private axes: OneEuro[][] = [];
  private last = -Infinity;
  private gapMs: number;
  constructor(gapMs = 400) { this.gapMs = gapMs; }
  reset() { this.axes = []; this.last = -Infinity; }
  update<T extends {x: number; y: number; z?: number}>(pose: T[] | null, time: number): T[] | null {
    if (!pose) { this.reset(); return null; }
    if (this.axes.length !== pose.length || time <= this.last || time - this.last > this.gapMs)
      this.axes = pose.map(() => [new OneEuro(), new OneEuro(), new OneEuro()]);
    this.last = time;
    return pose.map((p, i) => {
      const [x, y, z] = this.axes[i];
      return {...p, x: x.update(p.x, time), y: y.update(p.y, time), ...(p.z === undefined ? {} : {z: z.update(p.z, time)})};
    });
  }
}
