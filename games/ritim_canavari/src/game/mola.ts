// Mola uyarısı ve oturum süresi. Üç oyunda da aynı dosya kullanılır.
export type BreakKind = 'mola' | 'sinir';
export class PlayTimer {
  breakMinutes = 5;
  limitMinutes = 12;
  played = 0;
  sinceBreak = 0;
  add(seconds: number) {
    // Sekme uykudan dönünce gelen büyük sıçramalar oyun süresi sayılmaz.
    const s = Math.max(0, Math.min(seconds, 1));
    this.played += s; this.sinceBreak += s;
  }
  get due(): BreakKind | null {
    if (this.limitMinutes > 0 && this.played >= this.limitMinutes * 60) return 'sinir';
    if (this.breakMinutes > 0 && this.sinceBreak >= this.breakMinutes * 60) return 'mola';
    return null;
  }
  rested(kind: BreakKind) { this.sinceBreak = 0; if (kind === 'sinir') this.played = 0; }
  reset() { this.played = this.sinceBreak = 0; }
}
const texts = {
  mola: {icon: '🌿', title: 'Mola zamanı!', text: 'Kollarını salla, biraz su iç, derin bir nefes al.', next: 'Devam Et ▶', menu: 'Ana Menü'},
  sinir: {icon: '🌟', title: 'Bugünlük bu kadar!', text: 'Harika oynadın! Şimdi dinlenme zamanı.', next: 'Yetişkin: biraz daha oyna', menu: 'Oyunu Bitir'},
};
const css = `.mola{position:absolute;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:rgba(20,30,45,.62)}.mola[hidden]{display:none}
.mola-card{max-width:440px;padding:28px 32px;border-radius:26px;background:#fffdf4;color:#26443a;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.3);font-family:system-ui,sans-serif}
.mola-card b{display:block;font-size:54px;line-height:1.2}.mola-card h2{margin:6px 0;font-size:30px;color:#26443a}.mola-card p{margin:0 0 18px;font-size:18px;line-height:1.45;color:#3f5a50}
.mola-card button{margin:5px;padding:12px 20px;border:0;border-radius:15px;font:700 16px system-ui,sans-serif;cursor:pointer;background:#e6eee2;color:#26443a}.mola-card button.ana{background:#eca843;color:#2f2a17}
.mola-ayar{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:10px 0;font-size:13px}.mola-ayar select{margin-left:6px;padding:5px 8px;border-radius:8px;border:1px solid #9aa;background:#fff;color:#222;font:inherit}`;
export class BreakScreen {
  readonly timer = new PlayTimer();
  open: BreakKind | null = null;
  private root: HTMLElement;
  private actions: {onContinue(): void; onMenu(): void};
  constructor(host: HTMLElement, settingsHost: HTMLElement, actions: {onContinue(): void; onMenu(): void}) {
    this.actions = actions;
    const style = document.createElement('style'); style.textContent = css; document.head.append(style);
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    this.root = document.createElement('div');
    this.root.id = 'mola'; this.root.className = 'mola'; this.root.hidden = true;
    this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-modal', 'true'); this.root.setAttribute('aria-labelledby', 'mola-baslik');
    this.root.innerHTML = '<div class="mola-card"><b aria-hidden="true"></b><h2 id="mola-baslik"></h2><p></p><button id="mola-devam" type="button"></button><button id="mola-menu" type="button"></button></div>';
    host.append(this.root);
    this.button('devam').onclick = () => this.resume();
    this.button('menu').onclick = () => { this.close(); this.timer.reset(); this.actions.onMenu(); };
    const row = document.createElement('div'); row.className = 'mola-ayar';
    row.innerHTML = `<label>Mola aralığı<select id="mola-aralik"><option value="1">1 dakika (deneme)</option><option value="3">3 dakika</option><option value="5">5 dakika</option><option value="10">10 dakika</option><option value="0">Kapalı</option></select></label><label>Oturum sınırı<select id="mola-sinir"><option value="8">8 dakika</option><option value="12">12 dakika</option><option value="20">20 dakika</option><option value="0">Kapalı</option></select></label>`;
    settingsHost.append(row);
    this.bind(row, 'mola-aralik', 'breakMinutes'); this.bind(row, 'mola-sinir', 'limitMinutes');
  }
  private button(name: string) { return this.root.querySelector<HTMLButtonElement>(`#mola-${name}`)!; }
  private bind(row: HTMLElement, id: string, key: 'breakMinutes' | 'limitMinutes') {
    const select = row.querySelector<HTMLSelectElement>(`#${id}`)!;
    let saved: string | null = null;
    try { saved = localStorage.getItem(id); } catch { /* kayıt yoksa varsayılan kullanılır */ }
    select.value = Array.from(select.options).some(o => o.value === saved) ? saved! : String(this.timer[key]);
    this.timer[key] = Number(select.value);
    select.onchange = () => { this.timer[key] = Number(select.value); try { localStorage.setItem(id, select.value); } catch { /* isteğe bağlı */ } };
  }
  // Oyun sürerken her karede çağrılır. canStop: çocuğun hareketini yarıda kesmeyecek an.
  // Ekranı yeni açtıysa true döner; oyun o anda durdurulmalıdır.
  tick(seconds: number, canStop: boolean): boolean {
    if (this.open) return false;
    this.timer.add(seconds);
    const kind = this.timer.due;
    if (!kind || !canStop) return false;
    this.open = kind;
    const t = texts[kind];
    this.root.querySelector('b')!.textContent = t.icon;
    this.root.querySelector('h2')!.textContent = t.title;
    this.root.querySelector('p')!.textContent = t.text;
    const next = this.button('devam'), menu = this.button('menu');
    next.textContent = t.next; menu.textContent = t.menu;
    next.classList.toggle('ana', kind === 'mola'); menu.classList.toggle('ana', kind === 'sinir');
    this.root.hidden = false;
    (kind === 'mola' ? next : menu).focus();
    return true;
  }
  close() { if (this.open) this.timer.rested(this.open); this.open = null; this.root.hidden = true; }
  private resume() { this.close(); this.actions.onContinue(); }
}
