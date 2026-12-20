// ===== BLOK: SCRIPT_CORE =====
const KATEGORI = {
  'A. Kekerasan Fisik': ['Dipukul, ditendang, ditampar, atau dicubit','Didorong atau diserang secara fisik','Dijegal atau sengaja dibuat terjatuh','Barang pribadi dirusak atau dirampas dengan paksaan','Diancam atau diintimidasi secara fisik','Tindakan fisik lain yang membuat siswa merasa tidak aman'],
  'B. Kekerasan Verbal dan Psikologis': ['Mengejek atau menghina teman','Memanggil dengan julukan merendahkan','Mengancam atau menakut-nakuti','Mempermalukan siswa','Mengintimidasi atau membuat siswa tertekan','Mengucapkan kata-kata kasar secara berulang','Memaksa siswa melakukan sesuatu yang tidak diinginkan'],
  'C. Perundungan Sosial dan Diskriminasi': ['Mengucilkan atau mengasingkan teman','Mengajak teman lain menjauhi seseorang','Sengaja tidak mengikutsertakan siswa untuk menyakiti','Diskriminasi karena kondisi fisik, ekonomi, agama, suku, atau latar belakang','Menghina kondisi fisik atau keterbatasan seseorang','Menghalangi siswa mengikuti kegiatan sekolah tanpa alasan adil'],
  'D. Perundungan dan Kekerasan Digital': ['Mengirim pesan berisi hinaan atau ancaman','Menyebarkan berita bohong','Mengunggah foto/video untuk mempermalukan','Menghina melalui WhatsApp atau media sosial','Menyebarkan informasi pribadi tanpa izin','Membuat akun atau konten untuk mengejek','Mengirim konten yang mengganggu atau melecehkan'],
  'E. Pelecehan dan Perilaku Tidak Pantas': ['Ucapan atau komentar bernuansa seksual yang tidak pantas','Sentuhan fisik yang tidak diinginkan','Perilaku yang mengganggu privasi atau kenyamanan tubuh','Memaksa siswa melanggar batas pribadi','Tindakan lain yang mengarah pada pelecehan atau kekerasan seksual'],
  'F. Intimidasi, Pemaksaan, dan Ancaman': ['Memaksa memberikan uang atau barang','Mengancam apabila tidak menuruti perintah','Memaksa mengerjakan tugas orang lain','Mengambil barang tanpa izin atau dengan paksaan','Menekan siswa agar tidak melapor','Menggunakan kekuasaan untuk menakut-nakuti'],
  'G. Gangguan Keamanan dan Kenyamanan Lainnya': ['Merasa tidak aman di lingkungan sekolah','Mengalami gangguan pembelajaran','Perlakuan tidak menyenangkan dari warga sekolah','Tidak mendapat kesempatan setara untuk berpendapat','Gangguan atau diskriminasi terkait ibadah dan agama','Gangguan keamanan di sekitar sekolah yang berkaitan dengan siswa'],
  'H. Konsultasi dan Permintaan Pendampingan': ['Ingin berkonsultasi dengan guru','Membutuhkan pendampingan karena takut atau tidak nyaman','Ingin melaporkan permasalahan teman','Membutuhkan bantuan menyelesaikan konflik','Kekhawatiran terkait kondisi psikologis anak','Meminta bantuan agar anak merasa aman kembali di sekolah']
};
const KELAS = ['I','II','III','IV','V','VI'];
const STATUS = ['Diterima','Verifikasi','Dalam Penanganan','Validasi BK','Penanganan BK','Selesai','Dirujuk'];
const STATUS_GURU = ['Diterima','Verifikasi','Dalam Penanganan'];
const KLASIFIKASI = ['Belum Ditentukan','Pelanggaran Tata Tertib/Kode Etik','Dugaan Pelanggaran Peraturan Perundang-undangan'];
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const KELAS_STATUS = {'Diterima':'st-diterima','Verifikasi':'st-verifikasi','Dalam Penanganan':'st-penanganan','Validasi BK':'st-validasi','Penanganan BK':'st-bk','Selesai':'st-selesai','Dirujuk':'st-dirujuk'};
const MENU = {
  Admin: [['dashboard','Dashboard','rumah'],['laporan','Pengaduan','berkas'],['grafik','Grafik Kasus','grafik'],['cetak','Laporan Cetak','berkas'],['guru','Data Guru','orang'],['sekolah','Pengaturan Sekolah','atur'],['akun','Akun Admin','kunci']],
  Guru: [['dashboard','Dashboard','rumah'],['laporan','Laporan Kelas','berkas'],['akun','Akun Saya','kunci']]
};
const KUNCI_TOKEN = 'ras_token';
const $ = id => document.getElementById(id);
const teks = v => String(v === null || v === undefined ? '' : v).toLowerCase();
const esc = v => String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Mode pratinjau aktif bila GAS_URL (js/config.js) masih kosong.
const PRATINJAU = !GAS_URL;
let token = '', pengguna = null, sekolah = null, hariIni = '', ringkasan = null, notifikasi = [];
let kepsek = { nama: '', nip: '' }, cetak = null, lapCetak = null, urutanCetak = 0;
let modeLaporan = 'laporan', menuAktif = 'dashboard';
let laporan = [], guru = [], grafik = {}, jenisLogin = 'Guru', logoBaru = '', detail = null, jedaCari, jedaToast;
const sudahDimuat = { laporan: false, guru: false };

// Semua pemanggilan server lewat satu pintu: POST JSON ke Google Apps Script.
// Content-Type wajib text/plain agar browser tidak mengirim preflight CORS yang ditolak Apps Script.
async function kirimKeServer(nama, args) {
  const batas = new AbortController();
  const waktu = setTimeout(() => batas.abort(), 60000);
  try {
    const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: nama, args: args }), signal: batas.signal });
    return await r.json();
  } finally { clearTimeout(waktu); }
}
function panggil(nama, ...args) {
  return new Promise((resolve, reject) => {
    const sukses = res => {
      if (res && res.ok) return resolve(res.data);
      if (res && res.sesiHabis) keluarKeLogin(res.pesan);
      else tampilkanToast((res && res.pesan) || 'Terjadi kesalahan.', 'error');
      reject(new Error(res && res.pesan));
    };
    if (PRATINJAU) return setTimeout(() => sukses(serverPratinjau(nama, args)), 150);
    kirimKeServer(nama, args).then(sukses).catch(err => {
      const pesan = err && err.name === 'AbortError' ? 'Server terlalu lama merespons. Coba lagi.' : 'Gagal menghubungi server. Periksa koneksi internet dan pengaturan GAS_URL.';
      tampilkanToast(pesan, 'error'); reject(err);
    });
  });
}
async function denganLoading(btn, teksProses, kerja) {
  const asli = btn.textContent;
  btn.disabled = true;
  btn.textContent = teksProses;
  try { return await kerja(); } catch (e) { return null; }
  finally { btn.disabled = false; btn.textContent = asli; }
}
function togglePassword(idInput, btn) {
  const inp = $(idInput);
  if (!inp) return;
  const isPass = inp.type === 'password';
  inp.type = isPass ? 'text' : 'password';
  btn.querySelector('use').setAttribute('href', isPass ? '#icon-eye-off' : '#icon-eye');
}
function tampilkanToast(pesan, jenis) {
  const t = $('toast');
  t.textContent = pesan;
  t.className = jenis || '';
  clearTimeout(jedaToast);
  jedaToast = setTimeout(() => t.classList.add('disembunyikan'), 5000);
}
function opsi(daftar, terpilih, kosong) {
  return (kosong === undefined ? '' : '<option value="">' + esc(kosong) + '</option>') + daftar.map(d => {
    const v = Array.isArray(d) ? d[0] : d, l = Array.isArray(d) ? d[1] : d;
    return '<option value="' + esc(v) + '"' + (String(v) === String(terpilih) ? ' selected' : '') + '>' + esc(l) + '</option>';
  }).join('');
}
const badge = s => '<span class="badge ' + (KELAS_STATUS[s] || '') + '">' + esc(s) + '</span>';
const kosong = (n, pesan) => '<tr><td class="tabel-kosong" colspan="' + n + '">' + esc(pesan) + '</td></tr>';
const sel = (label, isi) => '<td data-label="' + label + '">' + isi + '</td>';
function bukaModal(judul, html, lebar) {
  $('modal-judul').textContent = judul;
  $('modal-isi').innerHTML = html;
  $('modal').classList.toggle('modal-lebar', !!lebar);
  $('latar-modal').classList.remove('disembunyikan');
  $('modal-isi').scrollTop = 0;
}
function tutupModal() {
  $('area-cetak').innerHTML = '';
  $('latar-modal').classList.add('disembunyikan');
  $('modal-isi').innerHTML = '';
  detail = null;
}
function konfirmasi(judul, pesan, labelYa, kerja) {
  bukaModal(judul, '<p>' + esc(pesan) + '</p><div class="modal-aksi"><button type="button" class="tombol" onclick="tutupModal()">Batal</button><button type="button" class="tombol tombol-utama" id="btn-ya">' + esc(labelYa) + '</button></div>');
  $('btn-ya').onclick = e => denganLoading(e.target, 'Memproses...', kerja);
}
const inputPassword = (id, label) => '<div><label for="' + id + '">' + label + '</label><div class="wadah-input-password"><input type="password" id="' + id + '" class="input-teks" maxlength="100" autocomplete="new-password"><button type="button" class="btn-intip-password" onclick="togglePassword(\'' + id + '\', this)" aria-label="Lihat password"><svg class="ikon"><use href="#icon-eye"></use></svg></button></div></div>';
const petunjukPw = '<p class="redup">Minimal 8 karakter, memuat huruf dan angka.</p>';

// ===== BLOK: IDENTITAS_NAVIGASI =====
const LOGO_BAWAAN = 'img/logo-sekolah.png';
function terapkanSekolah(s) {
  sekolah = s;
  document.querySelectorAll('[data-sekolah]').forEach(el => { el.textContent = s.nama; });
  document.querySelectorAll('[data-alamat]').forEach(el => { el.textContent = s.alamat; });
  const aman = /^data:image\/(png|jpeg|webp);base64,/.test(s.logo);
  document.querySelectorAll('[data-logo]').forEach(el => {
    // Bila admin belum mengunggah logo, pakai logo bawaan sekolah (img/logo-sekolah.png).
    el.innerHTML = '<img alt="Logo sekolah" src="' + (aman ? esc(s.logo) : LOGO_BAWAAN) + '">';
  });
}
function keHalaman(nama) {
  document.querySelectorAll('.pub').forEach(el => el.classList.toggle('disembunyikan', el.id !== 'pub-' + nama));
  window.scrollTo(0, 0);
}
function bukaLogin(jenis) {
  jenisLogin = jenis;
  $('judul-login').textContent = jenis === 'Admin' ? 'Masuk Admin Sekolah' : 'Masuk Guru';
  $('input-username').value = '';
  $('input-password').value = '';
  keHalaman('login');
}

// ===== BLOK: FORM_PUBLIK =====
function siapkanForm() {
  $('f-jenis').innerHTML = opsi(['Siswa','Orang Tua atau Wali Murid'], '', 'Pilih');
  $('f-hubungan').innerHTML = opsi(['Diri Sendiri','Anak','Siswa Lain'], '', 'Pilih');
  $('f-kelas').innerHTML = opsi(KELAS.map(k => [k, 'Kelas ' + k]), '', 'Pilih kelas');
  $('f-kategori').innerHTML = opsi(Object.keys(KATEGORI), '', 'Pilih jenis pengaduan');
  $('f-lokasi').innerHTML = opsi(['Di Sekolah','Di Luar Sekolah','Online'], '', 'Pilih');
  $('f-tempat').innerHTML = opsi(['Ruang Kelas','Halaman','Toilet','Kantin','Rumah','Lainnya'], '', 'Pilih');
  $('f-modePihak').innerHTML = opsi([['Tidak Tahu','Tidak Tahu'],['Belum Bersedia Menyebutkan','Belum Bersedia Menyebutkan'],['Sebutkan','Saya ingin menyebutkan']], 'Tidak Tahu');
  document.querySelectorAll('[data-radio]').forEach(el => {
    el.innerHTML = el.dataset.isi.split('|').map(s => {
      const [v, l] = s.split(':');
      return '<label><input type="radio" required name="' + el.dataset.radio + '" value="' + v + '">' + (l || v) + '</label>';
    }).join('');
  });
  isiBentuk();
}
function isiBentuk() {
  const k = $('f-kategori').value;
  $('f-bentuk').innerHTML = opsi(KATEGORI[k] || [], '', k ? 'Pilih bentuk kejadian' : 'Pilih jenis pengaduan dulu');
}
function aturPihak() { $('wadah-pihak').classList.toggle('disembunyikan', $('f-modePihak').value !== 'Sebutkan'); }
function bukaForm(kategori) {
  if (kategori) { $('f-kategori').value = kategori; isiBentuk(); }
  keHalaman('form');
}
function bacaBerkas(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Berkas tidak dapat dibaca.'));
    r.readAsDataURL(file);
  });
}
function kirimPengaduan(e) {
  e.preventDefault();
  const f = $('form-pengaduan');
  const data = Object.fromEntries(new FormData(f));
  data.setuju = $('f-setuju').checked;
  data.kepsek = $('f-kepsek').checked;
  const file = $('f-bukti').files[0];
  if (file && file.size > 3 * 1024 * 1024) return tampilkanToast('Ukuran bukti maksimal 3 MB.', 'error');
  denganLoading($('btn-kirim'), 'Mengirim...', async () => {
    if (file) data.bukti = { tipe: file.type, data: (await bacaBerkas(file)).split(',')[1] };
    const r = await panggil('publikKirimPengaduan', data);
    f.reset(); isiBentuk(); aturPihak();
    $('f-tanggal').value = hariIni;
    $('hasil-tiket').textContent = r.tiket;
    $('hasil-segera').classList.toggle('disembunyikan', !r.segera);
    keHalaman('sukses');
  });
}
function salinTiket() {
  const t = $('hasil-tiket').textContent;
  const gagal = () => tampilkanToast('Tidak bisa menyalin otomatis. Catat nomor tiketnya.', 'error');
  if (!navigator.clipboard) return gagal();
  navigator.clipboard.writeText(t).then(() => tampilkanToast('Nomor tiket disalin.'), gagal);
}
function cekTiketBaru() {
  $('input-tiket').value = $('hasil-tiket').textContent;
  $('hasil-status').innerHTML = '';
  keHalaman('cek');
}
function cariStatus(e) {
  e.preventDefault();
  $('hasil-status').innerHTML = '<div class="kartu">Memuat...</div>';
  denganLoading($('btn-cari'), 'Mencari...', async () => {
    try {
      const r = await panggil('publikCekStatus', $('input-tiket').value);
      $('hasil-status').innerHTML = '<div class="kartu"><h2>' + esc(r.tiket) + '</h2><p>' + badge(r.status) + '</p>'
        + '<dl class="info"><dt>Tanggal diterima</dt><dd>' + esc(r.tanggal) + '</dd><dt>Kategori</dt><dd>' + esc(r.kategori) + '</dd></dl>'
        + (r.dirujuk ? '<div class="peringatan">Laporan ini diteruskan (dirujuk) kepada Pokja atau pihak berwenang sesuai ketentuan.</div>' : '')
        + '<h3>Perkembangan</h3><ul class="linimasa">' + r.perkembangan.map(p => '<li><b>' + esc(p.status) + '</b> <span class="redup">' + esc(p.tanggal) + '</span><br>' + esc(p.catatan) + '</li>').join('') + '</ul></div>';
    } catch (err) {
      $('hasil-status').innerHTML = '<div class="kartu">' + esc(err.message) + '</div>';
    }
  });
}

// ===== BLOK: AUTH_UI =====
function masuk(e) {
  e.preventDefault();
  denganLoading($('btn-login'), 'Memeriksa...', async () => {
    const r = await panggil('login', $('input-username').value, $('input-password').value, jenisLogin);
    token = r.token;
    try { sessionStorage.setItem(KUNCI_TOKEN, token); } catch (err) { /* abaikan */ }
    $('input-password').value = '';
    await mulaiSesi();
  });
}
async function mulaiSesi() {
  $('halaman-publik').classList.add('disembunyikan');
  $('halaman-utama').classList.remove('disembunyikan');
  $('kartu-angka').innerHTML = '<p>Memuat...</p>';
  menuAktif = 'dashboard';
  bukaMenuTampil('dashboard');
  await segarkanAwal();
  bukaMenu('dashboard');
}
async function segarkanAwal() {
  const d = await panggil('muatAwal', token);
  pengguna = d.user; ringkasan = d.ringkasan; hariIni = d.hariIni;
  guru = d.guru || []; notifikasi = d.notifikasi || [];
  kepsek = d.kepsek || { nama: '', nip: '' };
  sudahDimuat.guru = !!d.guru;
  terapkanSekolah(d.pengaturan);
  document.querySelectorAll('[data-pengguna]').forEach(el => { el.textContent = pengguna.nama + (pengguna.kelas ? ' · Kelas ' + pengguna.kelas : ''); });
  buatNavigasi();
  tandaiMenu();
  tampilDashboard();
}
function keluarAkun() {
  if (token) panggil('keluar', token).catch(() => {});
  keluarKeLogin('');
}
function keluarKeLogin(pesan) {
  token = '';
  try { sessionStorage.removeItem(KUNCI_TOKEN); } catch (e) { /* abaikan */ }
  const role = pengguna ? pengguna.role : jenisLogin;
  kepsek = { nama: '', nip: '' }; cetak = null; lapCetak = null; urutanCetak++;
  $('l-bulan').innerHTML = ''; $('l-tahun').innerHTML = '';
  $('btn-cetak-bulanan').disabled = true; $('btn-cetak-selesai').disabled = true;
  pengguna = null; ringkasan = null; detail = null; logoBaru = ''; sandiTampil = {};
  laporan = []; guru = []; notifikasi = [];
  Object.keys(grafik).forEach(k => { grafik[k].destroy(); });
  grafik = {};
  sudahDimuat.laporan = false; sudahDimuat.guru = false;
  document.querySelectorAll('#halaman-utama tbody, [data-kosongkan]').forEach(el => { el.innerHTML = ''; });
  document.querySelectorAll('#halaman-utama input:not([type=checkbox]):not([type=radio]), #halaman-utama textarea').forEach(el => { el.value = ''; });
  document.querySelectorAll('#halaman-utama select').forEach(el => { el.selectedIndex = 0; });
  $('form-akun').innerHTML = '';
  tutupModal();
  $('halaman-utama').classList.add('disembunyikan');
  $('halaman-publik').classList.remove('disembunyikan');
  bukaLogin(role);
  if (pesan) tampilkanToast(pesan, 'error');
}
function menuSaya() {
  const menu = MENU[pengguna.role].slice();
  if (pengguna.bk) menu.splice(2, 0, ['bk','Bimbingan Konseling','hati']);
  return menu;
}
function tandaiMenu() { document.querySelectorAll('[data-menu]').forEach(el => el.classList.toggle('aktif', el.dataset.menu === menuAktif)); }
function buatNavigasi() {
  const menu = menuSaya();
  const tombol = m => '<button type="button" class="nav" id="nav-' + m[0] + '" data-menu="' + m[0] + '" onclick="bukaMenu(\'' + m[0] + '\')"><svg class="ikon"><use href="#icon-' + m[2] + '"></use></svg><span>' + m[1] + '</span></button>';
  const hp = m => tombol(m).replace(' id="nav-' + m[0] + '"', '');
  $('menu-samping').innerHTML = menu.map(tombol).join('');
  const lebih = menu.length > 5;
  $('tab-bar').innerHTML = menu.slice(0, lebih ? 4 : 5).map(hp).join('') + (lebih ? '<button type="button" class="nav" onclick="$(\'lembar-menu\').classList.toggle(\'terbuka\')"><svg class="ikon"><use href="#icon-lain"></use></svg><span>Lainnya</span></button>' : '');
  $('lembar-menu').innerHTML = lebih ? menu.slice(4).map(hp).join('') : '';
}
function bukaMenuTampil(nama) {
  document.querySelectorAll('.menu').forEach(el => el.classList.toggle('disembunyikan', el.id !== 'menu-' + nama));
  $('lembar-menu').classList.remove('terbuka');
  window.scrollTo(0, 0);
}
function bukaMenu(nama) {
  if (!pengguna || !menuSaya().some(m => m[0] === nama)) return;
  menuAktif = nama;
  if (nama === 'laporan' || nama === 'bk') modeLaporan = nama;
  bukaMenuTampil(nama === 'bk' ? 'laporan' : nama);
  tandaiMenu();
  if (nama === 'dashboard') tampilDashboard();
  if (nama === 'laporan' || nama === 'bk') bukaLaporan();
  if (nama === 'grafik') muatGrafik();
  if (nama === 'cetak') muatCetak();
  if (nama === 'guru') bukaGuru();
  if (nama === 'sekolah') isiFormSekolah();
  if (nama === 'akun') isiAkun();
}

// ===== BLOK: M1_DASHBOARD =====
function tampilDashboard() {
  if (!ringkasan) return;
  const admin = pengguna.role === 'Admin';
  const r = ringkasan;
  const kartu = [[admin ? 'Total Laporan' : 'Laporan di Kelas Saya', r.total], ['Laporan Baru', r.baru], ['Dalam Verifikasi', r.verifikasi], ['Dalam Penanganan', r.penanganan], ['Validasi BK', r.validasi], ['Penanganan BK', r.penangananBk], ['Selesai', r.selesai], ['Dirujuk', r.dirujuk]];
  if (admin) kartu.push(['Guru Terdaftar', r.guru]);
  if (pengguna.bk) kartu.push(['BK: Menunggu Validasi', r.bkValidasi], ['BK: Proses Lanjutan', r.bkLanjut]);
  $('kartu-angka').innerHTML = kartu.map(k => '<div class="angka"><b>' + Number(k[1]) + '</b>' + k[0] + '</div>').join('');
  $('peringatan-segera').innerHTML = r.segera ? '<div class="peringatan peringatan-merah"><b>' + Number(r.segera) + ' laporan membutuhkan bantuan segera.</b> Buka menu laporan dan tangani lebih dulu.</div>' : '';
  if (pengguna.bk && r.bkValidasi) $('peringatan-segera').innerHTML += '<div class="peringatan"><b>' + Number(r.bkValidasi) + ' laporan menunggu validasi Anda.</b> Buka menu Bimbingan Konseling.</div>';
  $('kartu-notifikasi').classList.toggle('disembunyikan', !admin);
  $('tabel-notifikasi').innerHTML = !admin ? '' : (notifikasi.length ? notifikasi.map(n => '<tr>' + sel('Tiket', esc(n.tiket)) + sel('Waktu', esc(n.waktu)) + sel('Guru', esc(n.guru || '-'))
    + sel('Status', '<span class="badge ' + (n.status === 'Berhasil' ? 'st-selesai' : 'st-bahaya') + '">' + esc(n.status) + '</span>') + sel('Keterangan', esc(n.ket)) + '</tr>').join('') : kosong(5, 'Belum ada notifikasi.'));
}
function muatUlang(btn) {
  denganLoading(btn, 'Memuat...', async () => {
    sudahDimuat.laporan = false;
    await segarkanAwal();
    if (!$('menu-laporan').classList.contains('disembunyikan')) await bukaLaporan();
  });
}

// ===== BLOK: M2_GRAFIK =====
function muatChartJs() {
  if (window.Chart) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
    s.onload = resolve;
    s.onerror = () => { s.remove(); reject(new Error('gagal')); };
    document.head.appendChild(s);
  });
}
async function muatGrafik() {
  if (!$('g-bulan').options.length) $('g-bulan').innerHTML = opsi(BULAN.map((b, i) => [i + 1, b]), '', 'Semua bulan');
  $('rekap-grafik').textContent = 'Memuat...';
  try {
    const d = await panggil('rekapGrafik', token, $('g-tahun').value, $('g-bulan').value);
    $('g-tahun').innerHTML = opsi(d.daftarTahun, d.tahun);
    $('rekap-grafik').innerHTML = 'Jumlah kasus ' + (d.bulan ? BULAN[d.bulan - 1] + ' ' : 'tahun ') + esc(d.tahun) + ': <b>' + Number(d.total) + '</b>. Grafik per bulan menampilkan satu tahun penuh.';
    const baris = BULAN.map((b, i) => ['Bulan', b, d.perBulan[i]]).filter((x, i) => !d.bulan || i === d.bulan - 1)
      .concat(d.perKategori.map(k => ['Kategori', k.label, k.jumlah]), d.perStatus.map(k => ['Status', k.label, k.jumlah]));
    $('tabel-rekap').innerHTML = baris.map(b => '<tr>' + sel('Kelompok', b[0]) + sel('Nama', esc(b[1])) + sel('Jumlah', Number(b[2])) + '</tr>').join('');
    try { await muatChartJs(); } catch (e) { return tampilkanToast('Grafik tidak dapat dimuat. Rekap angka tetap tersedia.', 'error'); }
    if (!pengguna) return;
    gambar('c-bulan', 'bar', BULAN.map(b => b.slice(0, 3)), d.perBulan, '#0f766e');
    gambar('c-status', 'doughnut', d.perStatus.map(x => x.label), d.perStatus.map(x => x.jumlah), ['#3b82f6','#eab308','#f97316','#06b6d4','#db2777','#22c55e','#a855f7']);
    gambar('c-kategori', 'bar', d.perKategori.map(x => x.label.slice(0, 2)), d.perKategori.map(x => x.jumlah), '#d99a1b', d.perKategori.map(x => x.label));
  } catch (e) { $('rekap-grafik').textContent = 'Data grafik gagal dimuat.'; }
}
function gambar(id, tipe, label, nilai, warna, judul) {
  if (grafik[id]) grafik[id].destroy();
  const bulat = tipe === 'doughnut';
  grafik[id] = new Chart($(id), {
    type: tipe, data: { labels: label, datasets: [{ label: 'Jumlah laporan', data: nilai, backgroundColor: warna }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: bulat, position: 'bottom' }, tooltip: { callbacks: judul ? { title: i => judul[i[0].dataIndex] } : {} } },
      scales: bulat ? {} : { y: { beginAtZero: true, ticks: { precision: 0 } } } }
  });
}

// ===== BLOK: M3_PENGADUAN =====
async function bukaLaporan() {
  const admin = pengguna.role === 'Admin', bk = modeLaporan === 'bk';
  $('judul-laporan').textContent = admin ? 'Manajemen Pengaduan' : bk ? 'Bimbingan Konseling' : 'Laporan Kelas ' + pengguna.kelas;
  $('wadah-s-kelas').classList.toggle('disembunyikan', !admin && !bk);
  if (!admin && !bk) $('s-kelas').value = '';
  [['s-kelas', KELAS, 'Semua kelas'], ['s-kategori', Object.keys(KATEGORI), 'Semua kategori'], ['s-status', STATUS, 'Semua status']].forEach(x => {
    if (!$(x[0]).options.length) $(x[0]).innerHTML = opsi(x[1], '', x[2]);
  });
  if (!sudahDimuat.laporan) {
    $('tabel-laporan').innerHTML = kosong(7, 'Memuat...');
    try { laporan = await panggil('daftarPengaduan', token); sudahDimuat.laporan = true; }
    catch (e) { $('tabel-laporan').innerHTML = kosong(7, 'Gagal memuat data. Tekan Muat Ulang.'); return; }
  }
  tampilLaporan();
}
function saringTunda() { clearTimeout(jedaCari); jedaCari = setTimeout(tampilLaporan, 250); }
function tampilLaporan() {
  if (!pengguna) return;
  const q = teks($('s-cari').value), dari = $('s-dari').value, sampai = $('s-sampai').value;
  const dasar = pengguna.role === 'Admin' ? laporan : laporan.filter(p => modeLaporan === 'bk' ? p.Antrean_BK : p.Kelas_Saya);
  const hasil = dasar.filter(p => {
    const t = String(p.Tanggal_Laporan).slice(0, 10);
    return (!q || teks(p.Nomor_Tiket).includes(q) || teks(p.Nama_Siswa).includes(q)) && (!dari || t >= dari) && (!sampai || t <= sampai)
      && ['kelas:Kelas', 'kategori:Kategori', 'status:Status'].every(s => { const [a, b] = s.split(':'); const v = $('s-' + a).value; return !v || p[b] === v; });
  });
  $('tabel-laporan').innerHTML = hasil.length ? hasil.map(p => '<tr class="' + (p.Butuh_Bantuan_Segera === 'Ya' && p.Status !== 'Selesai' ? 'baris-segera' : '') + '">'
    + sel('Tiket', '<span><b>' + esc(p.Nomor_Tiket) + '</b>' + (p.Butuh_Bantuan_Segera === 'Ya' ? '<br><span class="badge st-bahaya">Butuh bantuan segera</span>' : '') + (p.Terlapor_Kepsek === 'Ya' ? '<br><span class="badge st-dirujuk">Terlapor Kepala Sekolah: Pokja BSAN</span>' : '') + '</span>')
    + sel('Masuk', esc(String(p.Tanggal_Laporan).slice(0, 16))) + sel('Siswa', esc(p.Nama_Siswa) + ' (' + esc(p.Kelas) + ')') + sel('Kategori', esc(p.Kategori)) + sel('Status', badge(p.Status))
    + sel('Penanggung Jawab', esc(p.Penanggung || 'Belum ditentukan')) + '<td><div class="baris-tombol"><button type="button" class="tombol tombol-kecil" data-id="' + esc(p.Pengaduan_ID) + '" onclick="bukaDetail(this.dataset.id)">Detail</button>'
    + (p.Bisa_Cetak ? '<button type="button" class="tombol tombol-kecil tombol-utama" data-id="' + esc(p.Pengaduan_ID) + '" onclick="bukaCetak(this.dataset.id)">Cetak</button>' : '')
    + (pengguna.role === 'Admin' && p.Terlapor_Kepsek !== 'Ya' ? '<button type="button" class="tombol tombol-kecil tombol-bahaya" data-id="' + esc(p.Pengaduan_ID) + '" onclick="hapusLaporan(this.dataset.id)">Hapus</button>' : '') + '</div></td></tr>').join('')
    : kosong(7, dasar.length ? 'Tidak ada laporan yang cocok.' : modeLaporan === 'bk' ? 'Belum ada hasil penanganan yang dikirim guru kelas.' : 'Belum ada laporan.');
}
function hapusLaporan(id) {
  const p = laporan.find(x => x.Pengaduan_ID === id);
  konfirmasi('Hapus Laporan', 'Hapus laporan ' + p.Nomor_Tiket + ' atas nama ' + p.Nama_Siswa + '? Riwayat, notifikasi, dan bukti ikut dihapus. Nomor tiket tidak bisa dicek lagi.', 'Ya, Hapus', async () => {
    await panggil('hapusPengaduan', token, id);
    tutupModal(); tampilkanToast('Laporan dihapus.');
    sudahDimuat.laporan = false;
    await segarkanAwal();
    await bukaLaporan();
  });
}
async function bukaDetail(id) {
  bukaModal('Detail Laporan', '<p>Memuat...</p>', true);
  try { tampilDetail(await panggil('detailPengaduan', token, id)); }
  catch (e) { if (pengguna) $('modal-isi').innerHTML = '<p>' + esc(e.message) + '</p>'; }
}
function tampilDetail(d) {
  const admin = d.mode === 'admin';
  const info = daftar => '<dl class="info">' + daftar.map(x => '<dt>' + x[0] + '</dt><dd>' + esc(x[1] || '-') + '</dd>').join('') + '</dl>';
  const area = (id, label, v, maks) => '<div class="lebar-penuh"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" class="input-teks" maxlength="' + (maks || 2000) + '">' + esc(v) + '</textarea></div>';
  const pilih = (id, label, daftar, v) => '<div><label for="' + id + '">' + label + '</label><select id="' + id + '" class="input-teks">' + opsi(daftar, v) + '</select></div>';
  const tombol = (aksi, label, kelas) => '<button type="submit" class="tombol ' + (kelas || '') + '" data-aksi="' + aksi + '">' + label + '</button>';
  const guruAktif = [['', 'Belum ditentukan']].concat(guru.filter(g => g.Status === 'Aktif').map(g => [g.Guru_ID, g.Nama_Guru + ' (Kelas ' + g.Kelas + ')']));
  const publik = area('d-publik', 'Perkembangan yang boleh dibaca pelapor (jangan tulis nama siapa pun)', '', 500);
  const hasilGuru = '<h3>Hasil Penanganan Guru Kelas</h3>' + info([['Catatan identifikasi', d.Catatan_Identifikasi], ['Tindak lanjut', d.Tindak_Lanjut]]);
  const hasilBk = d.Tgl_Kirim_BK ? '<h3>Bimbingan Konseling</h3>' + info([['Dikirim ke BK', d.Tgl_Kirim_BK], ['Hasil validasi', d.Validasi_BK], ['Guru BK', d.GuruBK], ['Catatan Guru BK', d.Catatan_BK], ['Tindak lanjut Guru BK', d.Tindak_Lanjut_BK]]) : '';
  const ringkas = info([['Klasifikasi', d.Klasifikasi], ['Jenis penanganan', d.Jenis_Penanganan], ['Kesimpulan', d.Kesimpulan], ['Rekomendasi', d.Rekomendasi]]);
  const formulir = (isi, aksi) => '<form onsubmit="simpanDetail(event)"><div class="grid-form">' + isi + publik + '</div><div class="modal-aksi baris-tombol"><button type="button" class="tombol" onclick="tutupModal()">Batal</button>' + aksi + '</div></form>';
  let penanganan;
  if (admin) {
    penanganan = hasilBk + '<h3>Penanganan</h3>' + formulir(pilih('d-status', 'Status', STATUS, d.Status)
      + pilih('d-guru', 'Guru Penanggung Jawab', guruAktif, d.Guru_ID)
      + pilih('d-klasifikasi', 'Klasifikasi', KLASIFIKASI, d.Klasifikasi || KLASIFIKASI[0])
      + pilih('d-jenis', 'Jenis Penanganan', [['', 'Belum ditentukan'], ['Internal', 'Internal (Penanganan Kolaboratif)'], ['Rujukan', 'Rujukan Pokja/pihak berwenang']], d.Jenis_Penanganan)
      + '<label class="centang lebar-penuh"><input type="checkbox" id="d-kepsek"' + (d.Terlapor_Kepsek === 'Ya' ? ' checked disabled' : '') + '><span>Pihak terlapor adalah Kepala Sekolah</span></label>'
      + area('d-identifikasi', 'Catatan Identifikasi (internal)', d.Catatan_Identifikasi)
      + area('d-tindak', 'Tindak Lanjut Guru Kelas (internal)', d.Tindak_Lanjut)
      + area('d-kesimpulan', 'Kesimpulan', d.Kesimpulan) + area('d-rekomendasi', 'Rekomendasi', d.Rekomendasi),
      tombol('simpan', 'Simpan', 'tombol-utama'));
  } else if (d.mode === 'guru') {
    penanganan = ringkas + hasilBk + '<h3>Penanganan Guru Kelas</h3><p class="redup">Setelah penanganan dilakukan, tekan Kirim ke Guru BK. Sesudah dikirim, hasil tidak bisa diubah lagi.</p>'
      + formulir(pilih('d-status', 'Status', STATUS_GURU, d.Status)
      + area('d-identifikasi', 'Catatan Identifikasi (internal)', d.Catatan_Identifikasi)
      + area('d-tindak', 'Hasil Tindak Lanjut (wajib sebelum dikirim ke BK)', d.Tindak_Lanjut),
      tombol('simpan', 'Simpan') + (d.Terlapor_Kepsek === 'Ya' ? '' : tombol('kirimBK', 'Kirim ke Guru BK', 'tombol-utama')));
  } else if (d.mode === 'bk') {
    const menunggu = d.Status === 'Validasi BK';
    penanganan = ringkas + hasilGuru + (menunggu ? '' : info([['Hasil validasi', d.Validasi_BK]]))
      + '<h3>' + (menunggu ? 'Validasi Guru BK' : 'Proses Lanjutan Guru BK') + '</h3>'
      + (menunggu ? '<p class="redup">Jika penanganan sudah menyelesaikan masalah, tekan Validasi Selesai. Jika belum, tulis alasannya lalu tekan Proses Lanjutan.</p>' : '')
      + formulir(area('d-catatanbk', 'Catatan Guru BK (internal)', d.Catatan_BK) + area('d-tindakbk', 'Tindak Lanjut Guru BK (internal)', d.Tindak_Lanjut_BK),
        tombol('simpan', 'Simpan') + (menunggu ? tombol('lanjut', 'Proses Lanjutan') + tombol('validasi', 'Validasi Selesai', 'tombol-utama') : tombol('selesai', 'Selesai', 'tombol-utama')));
  } else {
    penanganan = ringkas + hasilGuru + hasilBk + '<div class="peringatan">Laporan ini hanya bisa dibaca pada tahap sekarang.</div>';
  }
  const tombolCetak = d.bisaCetak ? '<p><button type="button" class="tombol tombol-utama" data-id="' + esc(d.Pengaduan_ID) + '" onclick="bukaCetak(this.dataset.id)">Cetak Hasil (PDF)</button></p>' : '';
  const html = tombolCetak + (d.Butuh_Bantuan_Segera === 'Ya' ? '<div class="peringatan peringatan-merah"><b>Membutuhkan bantuan segera.</b></div>' : '')
    + (d.Terlapor_Kepsek === 'Ya' ? '<div class="peringatan"><b>Pihak terlapor adalah Kepala Sekolah.</b> Wajib diarahkan kepada Pokja BSAN, bukan hanya ditangani internal.</div>' : '')
    + '<p class="redup">Laporan bukan bukti bahwa seseorang bersalah. Periksa secara objektif dan utamakan keselamatan siswa.</p>'
    + '<h3>Pelapor dan Siswa</h3>' + info([['Status', d.Status], ['Tanggal masuk', d.Tanggal_Laporan], ['Pelapor', d.Nama_Pelapor + ' (' + d.Jenis_Pelapor + ')'], ['Hubungan', d.Hubungan_Siswa], ['Nama siswa', d.Nama_Siswa], ['Kelas', d.Kelas], ['Nomor HP', d.No_HP_Pelapor], ['Kerahasiaan', d.Kerahasiaan]])
    + '<h3>Kejadian</h3>' + info([['Kategori', d.Kategori], ['Bentuk', d.Bentuk_Kejadian], ['Waktu', d.Tanggal_Kejadian + ' ' + d.Waktu_Kejadian], ['Lokasi', d.Lokasi + ' · ' + d.Tempat], ['Pihak diduga terlibat', d.Pihak_Terlibat], ['Berulang', d.Kejadian_Berulang], ['Cerita', d.Cerita_Kejadian]])
    + (d.adaBukti ? '<p><button type="button" class="tombol tombol-kecil" onclick="unduhBukti(this)">Unduh Bukti Pendukung</button></p>' : '<p class="redup">Tidak ada bukti pendukung.</p>')
    + '<h3>Kondisi dan Kebutuhan</h3>' + info([['Siswa merasa aman', d.Siswa_Merasa_Aman], ['Butuh pendampingan', d.Butuh_Pendampingan], ['Butuh bantuan segera', d.Butuh_Bantuan_Segera], ['Orang tua mengetahui', d.Orang_Tua_Mengetahui]])
    + penanganan
    + (admin ? '<h3>Notifikasi WhatsApp</h3>' + (d.notifikasi.length ? d.notifikasi.map(n => '<p class="redup">' + esc(n.waktu) + ' · ' + esc(n.status) + ' · ' + esc(n.tujuan) + '<br>' + esc(n.ket) + '</p>').join('') : '<p class="redup">Belum ada catatan.</p>') : '')
    + '<h3>Riwayat Penanganan</h3><ul class="linimasa">' + d.riwayat.map(r => '<li><b>' + esc(r.Status_Sebelumnya ? r.Status_Sebelumnya + ' → ' : '') + esc(r.Status_Baru) + '</b> <span class="redup">' + esc(r.Tanggal_Update) + ' · ' + esc(r.Nama_Petugas) + '</span><br>' + esc(r.Catatan) + (r.Catatan_Publik ? '<br><span class="redup">Untuk pelapor: ' + esc(r.Catatan_Publik) + '</span>' : '') + '</li>').join('') + '</ul>';
  bukaModal(d.Nomor_Tiket, html, true);
  detail = d;
}
function simpanDetail(e) {
  e.preventDefault();
  const btn = e.submitter || e.target.querySelector('[data-aksi]');
  const aksi = btn.dataset.aksi;
  const v = id => $(id) ? $(id).value : '';
  const f = { aksi: aksi, versi: detail.Updated_At, status: v('d-status'), identifikasi: v('d-identifikasi'), tindakLanjut: v('d-tindak'), catatanPublik: v('d-publik'),
    guruId: v('d-guru'), klasifikasi: v('d-klasifikasi'), jenis: v('d-jenis'), kesimpulan: v('d-kesimpulan'), rekomendasi: v('d-rekomendasi'), kepsek: !!($('d-kepsek') && $('d-kepsek').checked),
    catatanBk: v('d-catatanbk'), tindakBk: v('d-tindakbk') };
  const id = detail.Pengaduan_ID;
  const kirim = () => denganLoading(btn, 'Menyimpan...', async () => {
    const d = await panggil('simpanPenanganan', token, id, f);
    tampilDetail(d);
    tampilkanToast(d.notifBk === 'Gagal' ? 'Terkirim ke Guru BK, tetapi WhatsApp gagal. Hubungi Guru BK atau Admin.' : d.notifBk ? 'Terkirim ke Guru BK dan WhatsApp berhasil.' : 'Penanganan disimpan.');
    sudahDimuat.laporan = false;
    await segarkanAwal();
    await bukaLaporan();
  });
  kirim();
}
function unduhBukti(btn) {
  denganLoading(btn, 'Menyiapkan...', async () => {
    const b = await panggil('ambilBukti', token, detail.Pengaduan_ID);
    const biner = atob(b.data);
    const url = URL.createObjectURL(new Blob([Uint8Array.from(biner, c => c.charCodeAt(0))], { type: b.tipe }));
    const a = document.createElement('a');
    a.href = url; a.download = b.nama;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
}

// ===== BLOK: CETAK_HASIL =====
// Kop surat resmi sekolah, ukuran dan posisinya mengikuti file Word dari sekolah.
const KOP_SURAT = '<div class="kop"><img alt="Logo Kabupaten Tuban" src="data:image/jpeg;base64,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">'
  + '<div class="k12">PEMERINTAH KABUPATEN TUBAN</div><div class="k12">DINAS PENDIDIKAN</div><div class="k16">UPT SD NEGERI SIDOREJO 1</div><div class="k12">KECAMATAN TUBAN</div>'
  + '<div class="k10">Jalan Majapahit Gg. II Nomor 568, Kecamatan Tuban, Kabupaten Tuban Jawa Timur </div>'
  + '<div class="k10">Telepon (0356) 8833413, Website: <span>https://sdnsidorejo1tuban.sch.id/</span> Kode Pos 62315</div><hr></div>';
const tglIndo = v => {
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? Number(m[3]) + ' ' + BULAN[m[2] - 1] + ' ' + m[1] : '-';
};
async function bukaCetak(id) {
  bukaModal('Cetak Hasil Pengaduan', '<p>Memuat...</p>');
  try { cetak = await panggil('dataCetak', token, id); }
  catch (e) { if (pengguna) $('modal-isi').innerHTML = '<p>' + esc(e.message) + '</p>'; return; }
  $('modal-isi').innerHTML = '<form onsubmit="cetakHasil(event)"><p class="redup">Nomor tiket ' + esc(cetak.laporan.Nomor_Tiket) + '. Pada jendela cetak, pilih tujuan <b>Simpan sebagai PDF</b> dan ukuran kertas A4.</p>'
    + '<div class="grid-form"><div><label for="c-tempat">Tempat</label><input id="c-tempat" class="input-teks" maxlength="50" value="Tuban" required></div>'
    + '<div><label for="c-tanggal">Tanggal Surat</label><input id="c-tanggal" type="date" class="input-teks" value="' + esc(cetak.hariIni) + '" required></div></div>'
    + '<div class="modal-aksi"><button type="button" class="tombol" onclick="tutupModal()">Batal</button><button type="submit" class="tombol tombol-utama" id="btn-cetak">Cetak / Simpan PDF</button></div></form>';
}
function susunCetak(c, tempat, tanggal) {
  const p = c.laporan;
  const bagian = (judul, baris) => '<table class="tabel-cetak"><colgroup><col><col></colgroup><thead><tr><th colspan="2">' + judul + '</th></tr></thead><tbody>'
    + baris.map(b => '<tr><th>' + b[0] + '</th><td>' + esc(b[1] || '-') + '</td></tr>').join('') + '</tbody></table>';
  const ttd = (atas, jabatan, o) => '<div>' + atas + '<br>' + jabatan + '<div class="ruang-ttd"></div><u>' + esc(o.nama || '........................................') + '</u><br>NIP. ' + esc(o.nip || '-') + '</div>';
  const akhir = bagian('E. Hasil Akhir', [['Status', p.Status], ['Tanggal dinyatakan selesai', tglIndo(c.tanggalSelesai)], ['Klasifikasi', p.Klasifikasi], ['Kesimpulan', p.Kesimpulan], ['Rekomendasi', p.Rekomendasi]]);
  const tandaTangan = '<div class="blok-ttd"><div class="tanda-tangan">' + ttd('Mengetahui,', 'Kepala Sekolah', c.kepsek) + ttd(esc(tempat) + ', ' + tglIndo(tanggal), 'Guru Bimbingan Konseling', c.guruBk) + '</div>'
    + '<p class="catatan-cetak">Dokumen RAHASIA. Hanya untuk keperluan penanganan oleh pihak berwenang. Status selesai tidak berarti pemantauan kondisi siswa dihentikan.</p></div>';
  // Bagian akhir yang pendek disatukan dengan tanda tangan supaya tanda tangan tidak sendirian.
  const pendek = String(p.Kesimpulan || '').length + String(p.Rekomendasi || '').length < 700;
  return KOP_SURAT
    + '<div class="judul-cetak"><b>LAPORAN HASIL PENANGANAN PENGADUAN</b>Ruang Aman Siswa · Nomor Tiket: ' + esc(p.Nomor_Tiket) + '</div>'
    + bagian('A. Data Laporan', [['Tanggal laporan', tglIndo(p.Tanggal_Laporan)], ['Nama siswa', p.Nama_Siswa], ['Kelas', p.Kelas], ['Pelapor', p.Nama_Pelapor + ' (' + p.Jenis_Pelapor + ')']])
    + bagian('B. Uraian Kejadian', [['Jenis pengaduan', p.Kategori], ['Bentuk kejadian', p.Bentuk_Kejadian], ['Waktu kejadian', tglIndo(p.Tanggal_Kejadian) + (p.Waktu_Kejadian ? ', pukul ' + p.Waktu_Kejadian : '')], ['Lokasi', p.Lokasi + ' (' + p.Tempat + ')'], ['Pihak yang diduga terlibat', p.Pihak_Terlibat], ['Kejadian berulang', p.Kejadian_Berulang], ['Cerita kejadian', p.Cerita_Kejadian]])
    + bagian('C. Penanganan Guru Kelas', [['Guru penanggung jawab', c.guruKelas], ['Catatan identifikasi', p.Catatan_Identifikasi], ['Tindak lanjut', p.Tindak_Lanjut]])
    + bagian('D. Validasi dan Tindak Lanjut Guru BK', [['Hasil validasi', p.Validasi_BK], ['Catatan Guru BK', p.Catatan_BK], ['Tindak lanjut Guru BK', p.Tindak_Lanjut_BK]])
    + (pendek ? '<div class="penutup-cetak">' + akhir + tandaTangan + '</div>' : akhir + tandaTangan);
}
async function cetakHasil(e) {
  e.preventDefault();
  await jalankanCetak(susunCetak(cetak, $('c-tempat').value.trim(), $('c-tanggal').value));
}
async function jalankanCetak(html) {
  $('area-cetak').innerHTML = html;
  // Tajuk halaman buatan sendiri: waktu cetak di pojok kiri, nama aplikasi di pojok kanan.
  const gaya = document.createElement('style');
  const waktu = new Date().toLocaleString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  gaya.textContent = '@page{@top-left{content:"' + waktu.replace(/["\\\n]/g, '') + '";font:8.5pt Arial,Arimo,sans-serif;text-align:left}}';
  $('area-cetak').prepend(gaya);
  const gambarLogo = $('area-cetak').querySelector('img');
  if (gambarLogo && gambarLogo.decode) await gambarLogo.decode().catch(() => {});
  window.print();
}
const barisTtd = (c, tempat, tanggal) => {
  const ttd = (atas, jabatan, o) => '<div>' + atas + '<br>' + jabatan + '<div class="ruang-ttd"></div><u>' + esc(o.nama || '........................................') + '</u><br>NIP. ' + esc(o.nip || '-') + '</div>';
  return '<div class="tanda-tangan">' + ttd('Mengetahui,', 'Kepala Sekolah', c.kepsek) + ttd(esc(tempat) + ', ' + tglIndo(tanggal), 'Guru Bimbingan Konseling', c.guruBk) + '</div>';
};

// ===== BLOK: M6_LAPORAN_CETAK =====
async function muatCetak() {
  if (!$('l-bulan').options.length) {
    const kini = hariIni.split('-');
    $('l-bulan').innerHTML = opsi([[0, 'Semua bulan']].concat(BULAN.map((b, i) => [i + 1, b])), Number(kini[1]));
    $('l-tahun').innerHTML = opsi([kini[0]], kini[0]);
  }
  if (!$('l-tempat').value) $('l-tempat').value = 'Tuban';
  if (!$('l-tanggal').value) $('l-tanggal').value = hariIni;
  const urutan = ++urutanCetak;
  lapCetak = null;
  $('btn-cetak-bulanan').disabled = true; $('btn-cetak-selesai').disabled = true;
  $('l-ringkas').textContent = 'Memuat...';
  $('tabel-selesai').innerHTML = kosong(6, 'Memuat...');
  try {
    const d = await panggil('dataLaporan', token, $('l-tahun').value, $('l-bulan').value);
    if (urutan !== urutanCetak) return;
    lapCetak = d;
    $('l-tahun').innerHTML = opsi(d.daftarTahun, d.tahun);
    $('btn-cetak-bulanan').disabled = !d.bulan; $('btn-cetak-selesai').disabled = false;
    $('l-ringkas').innerHTML = '<b>' + esc(namaPeriode(d)) + ':</b> ' + (d.total ? Number(d.total) + ' aduan masuk' : 'aduan masuk NIHIL') + ', ' + (d.selesai.length ? d.selesai.length + ' diselesaikan' : 'penyelesaian NIHIL') + '.';
    $('tabel-selesai').innerHTML = d.selesai.length ? d.selesai.map(k => '<tr>' + sel('Tiket', esc(k.tiket)) + sel('Selesai', esc(tglIndo(k.selesai))) + sel('Kelas', esc(k.kelas)) + sel('Kategori', esc(k.kategori)) + sel('Diselesaikan Oleh', esc(k.oleh))
      + '<td>' + (k.bisaCetak ? '<button type="button" class="tombol tombol-kecil tombol-utama" data-id="' + esc(k.id) + '" onclick="bukaCetak(this.dataset.id)">Cetak Hasil</button>' : '<span class="redup">Tanpa validasi BK</span>') + '</td></tr>').join('')
      : kosong(6, 'Nihil. Belum ada aduan yang diselesaikan pada periode ini.');
  } catch (e) {
    if (urutan !== urutanCetak || !pengguna) return;
    $('l-ringkas').textContent = e.message;
    $('tabel-selesai').innerHTML = kosong(6, 'Data tidak dapat ditampilkan.');
  }
}
const namaPeriode = d => (d.bulan ? BULAN[d.bulan - 1] + ' ' : 'Tahun ') + d.tahun;
function tabelCetak(judul, kolom, baris, pesanNihil) {
  return '<table class="tabel-cetak daftar-cetak"><colgroup>' + kolom.map(k => '<col style="width:' + k[1] + '%">').join('') + '</colgroup><thead><tr><th colspan="' + kolom.length + '">' + judul + '</th></tr><tr>'
    + kolom.map(k => '<th>' + k[0] + '</th>').join('') + '</tr></thead><tbody>'
    + (baris.length ? baris.map(r => '<tr>' + r.map((v, i) => '<td' + (kolom[i][2] ? ' class="tengah"' : '') + '>' + esc(v) + '</td>').join('') + '</tr>').join('')
      : '<tr><td class="nihil" colspan="' + kolom.length + '">' + pesanNihil + '</td></tr>') + '</tbody></table>';
}
// Kalimat keterangan disusun dari angka yang ada, tanpa isian manual.
function keteranganBulanan(d) {
  const n = s => d.perStatus.find(x => x.label === s).jumlah;
  const periode = 'bulan ' + namaPeriode(d);
  const kalimat = [];
  if (!d.total) kalimat.push('NIHIL. Pada ' + periode + ' tidak ada pengaduan atau kasus baru yang masuk melalui Ruang Aman Siswa.');
  else {
    kalimat.push('Pada ' + periode + ' terdapat ' + d.total + ' pengaduan masuk. Rincian status: ' + d.perStatus.filter(s => s.jumlah).map(s => s.label + ' ' + s.jumlah).join(', ') + '.');
    const proses = d.total - n('Selesai') - n('Dirujuk');
    if (n('Selesai') === d.total) kalimat.push('Seluruh pengaduan bulan ini telah dinyatakan selesai.');
    if (proses) kalimat.push(proses + ' pengaduan masih dalam proses dan perlu terus dipantau.');
    if (n('Dirujuk')) kalimat.push(n('Dirujuk') + ' pengaduan dirujuk kepada Pokja atau pihak berwenang.');
    kalimat.push(d.segera ? d.segera + ' pengaduan ditandai membutuhkan bantuan segera.' : 'Tidak ada pengaduan yang ditandai membutuhkan bantuan segera.');
    const puncak = Math.max.apply(null, d.perKategori.map(k => k.jumlah));
    kalimat.push('Jenis pengaduan terbanyak: ' + d.perKategori.filter(k => k.jumlah === puncak).map(k => k.label.slice(3)).join('; ') + ' (' + puncak + ').');
  }
  const berjalan = d.kasusLama.filter(k => k.status !== 'Selesai').length, tuntas = d.kasusLama.length - berjalan;
  if (berjalan) kalimat.push(berjalan + ' kasus dari bulan sebelumnya masih dalam proses.');
  if (tuntas) kalimat.push(tuntas + ' kasus dari bulan sebelumnya diselesaikan pada bulan ini.');
  if (!d.kasusLama.length) kalimat.push('Tidak ada kasus dari bulan sebelumnya yang perlu dilaporkan.');
  if (d.berjalan) kalimat.push('Bulan ini masih berjalan, sehingga data hanya sampai tanggal ' + tglIndo(d.hariIni) + '.');
  return kalimat.join(' ');
}
function susunLaporan(d, jenis, tempat, tanggal) {
  const judul = jenis === 'bulanan' ? 'LAPORAN BULANAN PEMANTAUAN KASUS' : 'REKAPITULASI PENGADUAN YANG TELAH DISELESAIKAN';
  let isi;
  if (jenis === 'bulanan') {
    const rekap = (nama, daftar, awalan) => tabelCetak(nama, [['Uraian', 78], ['Jumlah', 22, true]], daftar.map(x => [(awalan || '') + x.label, x.jumlah || 'Nihil']), 'NIHIL');
    const kolom = [['No', 6, true], ['Nomor Tiket', 25], ['Tanggal Masuk', 17], ['Kelas', 8, true], ['Jenis Pengaduan', 28], ['Status', 16]];
    const baris = daftar => daftar.map((k, i) => [i + 1, k.tiket, tglIndo(k.masuk), k.kelas, k.kategori, k.status]);
    isi = tabelCetak('A. Ringkasan', [['Uraian', 78], ['Jumlah', 22, true]], [['Pengaduan masuk bulan ini', d.total || 'Nihil'], ['Membutuhkan bantuan segera', d.segera || 'Nihil'], ['Diselesaikan pada bulan ini', d.selesai.length || 'Nihil'], ['Kasus bulan sebelumnya yang dipantau', d.kasusLama.length || 'Nihil']], 'NIHIL')
      + rekap('B. Rekap per Jenis Pengaduan', d.perKategori)
      + '<div class="dua-kolom">' + rekap('C. Rekap per Status', d.perStatus) + rekap('D. Rekap per Kelas', d.perKelas, 'Kelas ') + '</div>'
      + tabelCetak('E. Daftar Kasus Masuk Bulan Ini', kolom, baris(d.kasus), 'NIHIL')
      + tabelCetak('F. Pemantauan Kasus Bulan Sebelumnya', kolom, baris(d.kasusLama), 'NIHIL')
      + '<div class="penutup-cetak"><div class="bagian-cetak"><b>G. Keterangan</b></div><p class="keterangan-cetak">' + esc(keteranganBulanan(d)) + '</p>';
  } else {
    isi = tabelCetak('Daftar Pengaduan Selesai', [['No', 5, true], ['Nomor Tiket', 19], ['Tanggal Selesai', 13], ['Kelas', 7, true], ['Jenis Pengaduan', 18], ['Tindak Lanjut dan Kesimpulan', 23], ['Diselesaikan Oleh', 15]],
      d.selesai.map((k, i) => [i + 1, k.tiket, tglIndo(k.selesai), k.kelas, k.kategori, [k.tindakLanjut, k.kesimpulan].filter(Boolean).join('\n') || '-', k.oleh]), 'NIHIL')
      + '<div class="penutup-cetak"><div class="bagian-cetak"><b>Keterangan</b></div><p class="keterangan-cetak">'
      + esc(d.selesai.length ? 'Pada periode ' + namaPeriode(d) + ' terdapat ' + d.selesai.length + ' pengaduan yang dinyatakan selesai.' : 'NIHIL. Pada periode ' + namaPeriode(d) + ' tidak ada pengaduan yang dinyatakan selesai.') + '</p>';
  }
  return KOP_SURAT + '<div class="judul-cetak"><b>' + judul + '</b>Ruang Aman Siswa · Periode: ' + esc(namaPeriode(d)) + '</div>' + (jenis === 'bulanan' ? '<div class="padat">' : '<div>') + isi
    + barisTtd(d, tempat, tanggal) + '<p class="catatan-cetak">Dokumen RAHASIA. Nama siswa dan pelapor tidak dicantumkan. Status kasus sesuai keadaan data pada ' + tglIndo(d.hariIni) + '.</p></div></div>';
}
function cetakLaporan(jenis) {
  const tempat = $('l-tempat').value.trim(), tanggal = $('l-tanggal').value;
  if (!lapCetak) return;
  if (!tempat || !tanggal) return tampilkanToast('Isi tempat dan tanggal surat.', 'error');
  if (!lapCetak.kepsek.nama) return tampilkanToast('Isi data Kepala Sekolah di menu Pengaturan Sekolah.', 'error');
  if (!lapCetak.guruBk.nama) return tampilkanToast('Tunjuk Guru BK di menu Data Guru.', 'error');
  jalankanCetak(susunLaporan(lapCetak, jenis, tempat, tanggal));
}

// ===== BLOK: M4_GURU =====
async function bukaGuru() {
  if (!sudahDimuat.guru) {
    $('tabel-guru').innerHTML = kosong(8, 'Memuat...');
    try { guru = await panggil('daftarGuru', token); sudahDimuat.guru = true; }
    catch (e) { $('tabel-guru').innerHTML = kosong(8, 'Gagal memuat data.'); return; }
  }
  tampilGuru();
}
function tampilGuru() {
  const q = teks($('cari-guru').value).replace(/^kelas\s+/, '');
  const hasil = guru.filter(g => !q || teks(g.Nama_Guru).includes(q) || teks(g.Kelas) === q);
  const t = (id, aksi, label, kelas) => '<button type="button" class="tombol tombol-kecil ' + (kelas || '') + '" data-id="' + esc(id) + '" onclick="' + aksi + '(this.dataset.id)">' + label + '</button>';
  const tombolBk = g => g.Status !== 'Aktif' ? '' : t(g.Guru_ID, 'aturBk', g.Guru_BK === 'Ya' ? 'Cabut BK' : 'Jadikan Guru BK');
  $('tabel-guru').innerHTML = hasil.length ? hasil.map(g => '<tr>' + sel('Nama', esc(g.Nama_Guru)) + sel('NIP', esc(g.NIP || '-')) + sel('Kelas', esc(g.Kelas) + (g.Guru_BK === 'Ya' ? ' <span class="badge st-bk">Guru BK</span>' : '')) + sel('Username', esc(g.Username)) + sel('Password', selSandi(g)) + sel('Nomor HP', esc(g.No_HP))
    + sel('Status', '<span class="badge ' + (g.Status === 'Aktif' ? 'st-selesai' : 'st-bahaya') + '">' + esc(g.Status) + '</span>')
    + '<td><div class="baris-tombol">' + t(g.Guru_ID, 'formGuru', 'Edit') + tombolBk(g) + t(g.Guru_ID, 'formReset', 'Reset Password') + t(g.Guru_ID, 'gantiStatus', g.Status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + t(g.Guru_ID, 'hapus', 'Hapus', 'tombol-bahaya') + '</div></td></tr>').join('')
    : kosong(8, guru.length ? 'Tidak ada guru yang cocok.' : 'Belum ada data guru.');
}
const cariGuru = id => guru.find(g => g.Guru_ID === id);
// Password hanya diminta dari server saat Admin menekan Lihat, dan hilang dari layar saat data dimuat ulang.
let sandiTampil = {};
function selSandi(g) {
  const d = sandiTampil[g.Guru_ID];
  const tombol = (aksi, label) => ' <button type="button" class="tombol tombol-kecil" data-id="' + esc(g.Guru_ID) + '" onclick="' + aksi + '(this.dataset.id)">' + label + '</button>';
  if (!d) return '<span class="sandi">••••••••</span>' + tombol('lihatSandi', 'Lihat');
  return (d.Password ? '<code class="sandi">' + esc(d.Password) + '</code>' : '<span class="redup">' + esc(d.Ket) + '</span>') + tombol('sembunyiSandi', 'Sembunyikan');
}
async function lihatSandi(id) {
  try { sandiTampil[id] = await panggil('sandiGuru', token, id); tampilGuru(); } catch (e) { /* pesan sudah tampil */ }
}
function sembunyiSandi(id) { delete sandiTampil[id]; tampilGuru(); }
function muatSheetJs() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = resolve;
    s.onerror = () => { s.remove(); reject(new Error('gagal')); };
    document.head.appendChild(s);
  });
}
function eksporGuruExcel() {
  konfirmasi('Download Data Guru', 'File Excel ini memuat username dan password guru. Simpan di tempat aman dan jangan dibagikan ke pihak lain.', 'Ya, Download', async () => {
    try {
      const [data] = await Promise.all([panggil('eksporGuru', token), muatSheetJs()]);
      const baris = [['No', 'Nama Guru', 'NIP', 'Kelas', 'Guru BK', 'Username', 'Password', 'Nomor HP', 'Status']]
        .concat(data.map((g, i) => [String(i + 1), g.Nama_Guru, String(g.NIP || ''), g.Kelas, g.Guru_BK === 'Ya' ? 'Ya' : '', g.Username, g.Password || '(' + g.Ket + ')', String(g.No_HP || ''), g.Status].map(String)));
      const ws = XLSX.utils.aoa_to_sheet(baris);
      ws['!cols'] = [6, 30, 22, 8, 9, 20, 24, 16, 10].map(w => ({ wch: w }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Data Guru');
      XLSX.writeFile(wb, 'Data_Guru_Ruang_Aman_Siswa_' + hariIni + '.xlsx');
      tutupModal(); tampilkanToast('File Excel diunduh.');
    } catch (e) { tutupModal(); tampilkanToast('Gagal membuat file Excel. Periksa koneksi internet.', 'error'); }
  });
}
async function guruBerubah() {
  sandiTampil = {};
  guru = await panggil('daftarGuru', token);
  tampilGuru();
  sudahDimuat.laporan = false;
  await segarkanAwal();
}
function formGuru(id) {
  const g = cariGuru(id) || {};
  const isian = (i, label, v, maks, wajib) => '<div><label for="' + i + '">' + label + '</label><input id="' + i + '" class="input-teks" maxlength="' + maks + '" value="' + esc(v) + '"' + (wajib ? ' required' : '') + ' autocomplete="off"></div>';
  bukaModal(id ? 'Edit Guru' : 'Tambah Guru', '<form id="form-guru"><div class="grid-form">' + isian('g-nama', 'Nama Guru', g.Nama_Guru, 80, true) + isian('g-nip', 'NIP', g.NIP, 25)
    + '<div><label for="g-kelas">Guru Kelas</label><select id="g-kelas" class="input-teks" required>' + opsi(KELAS, g.Kelas, 'Pilih kelas') + '</select></div>'
    + isian('g-hp', 'Nomor HP/WhatsApp', g.No_HP, 18, true) + isian('g-user', 'Username', g.Username, 30, true)
    + (id ? '' : inputPassword('g-pw', 'Password') + inputPassword('g-pw2', 'Ulangi Password'))
    + '</div>' + (id ? '' : petunjukPw) + '<div class="modal-aksi"><button type="button" class="tombol" onclick="tutupModal()">Batal</button><button type="submit" class="tombol tombol-utama" id="btn-simpan-guru">Simpan</button></div></form>');
  $('form-guru').onsubmit = e => {
    e.preventDefault();
    if (!id && $('g-pw').value !== $('g-pw2').value) return tampilkanToast('Ulangi password tidak sama.', 'error');
    const f = { id: id, nama: $('g-nama').value, nip: $('g-nip').value, kelas: $('g-kelas').value, noHp: $('g-hp').value, username: $('g-user').value, password: id ? '' : $('g-pw').value };
    denganLoading($('btn-simpan-guru'), 'Menyimpan...', async () => {
      await panggil('simpanGuru', token, f);
      tutupModal(); tampilkanToast('Data guru disimpan.');
      await guruBerubah();
    });
  };
}
function formReset(id) {
  const g = cariGuru(id);
  bukaModal('Reset Password: ' + g.Nama_Guru, '<form id="form-reset"><div class="grid-form">' + inputPassword('r-pw', 'Password Baru') + inputPassword('r-pw2', 'Ulangi Password') + '</div>' + petunjukPw + '<div class="modal-aksi"><button type="button" class="tombol" onclick="tutupModal()">Batal</button><button type="submit" class="tombol tombol-utama" id="btn-reset">Simpan</button></div></form>');
  $('form-reset').onsubmit = e => {
    e.preventDefault();
    if ($('r-pw').value !== $('r-pw2').value) return tampilkanToast('Ulangi password tidak sama.', 'error');
    denganLoading($('btn-reset'), 'Menyimpan...', async () => {
      await panggil('resetPasswordPengguna', token, id, $('r-pw').value);
      tutupModal(); tampilkanToast('Password guru diganti.');
    });
  };
}
function gantiStatus(id) {
  const g = cariGuru(id), s = g.Status === 'Aktif' ? 'Nonaktif' : 'Aktif';
  konfirmasi('Ubah Status Akun', 'Ubah akun ' + g.Nama_Guru + ' menjadi ' + s + '?', 'Ya, Ubah', async () => {
    await panggil('ubahStatusPengguna', token, id, s);
    tutupModal(); await guruBerubah();
  });
}
function aturBk(id) {
  const g = cariGuru(id), jadi = g.Guru_BK !== 'Ya';
  const lama = guru.find(x => x.Guru_BK === 'Ya' && x.Guru_ID !== id);
  konfirmasi('Guru BK', jadi ? 'Jadikan ' + g.Nama_Guru + ' sebagai Guru BK?' + (lama ? ' ' + lama.Nama_Guru + ' tidak lagi menjadi Guru BK.' : '') : 'Cabut tugas Guru BK dari ' + g.Nama_Guru + '?', 'Ya', async () => {
    await panggil('aturGuruBK', token, id, jadi);
    tutupModal(); tampilkanToast('Guru BK diperbarui.');
    await guruBerubah();
  });
}
function hapus(id) {
  konfirmasi('Hapus Guru', 'Hapus akun ' + cariGuru(id).Nama_Guru + '? Tindakan ini tidak bisa dibatalkan.', 'Ya, Hapus', async () => {
    await panggil('hapusGuru', token, id);
    tutupModal(); tampilkanToast('Akun guru dihapus.');
    await guruBerubah();
  });
}

// ===== BLOK: M5_PENGATURAN =====
function isiFormSekolah() {
  logoBaru = '';
  $('p-logo').value = '';
  $('p-nama').value = sekolah.nama;
  $('p-alamat').value = sekolah.alamat;
  $('p-kepsek').value = kepsek.nama;
  $('p-nipkepsek').value = kepsek.nip;
  terapkanSekolah(sekolah);
}
function pilihLogo(input) {
  const file = input.files[0];
  if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) { input.value = ''; return tampilkanToast('Pilih gambar PNG, JPG, atau WEBP maksimal 5 MB.', 'error'); }
  bacaBerkas(file).then(url => {
    const img = new Image();
    img.onload = () => {
      let sisi = 256, hasil = '';
      do {
        const skala = Math.min(1, sisi / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * skala));
        c.height = Math.max(1, Math.round(img.height * skala));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        hasil = c.toDataURL('image/png');
        sisi = Math.floor(sisi * 0.8);
      } while (hasil.length > 45000 && sisi > 40);
      logoBaru = hasil;
      $('preview-logo').innerHTML = '<img alt="Pratinjau logo" src="' + esc(hasil) + '">';
    };
    img.onerror = () => tampilkanToast('Gambar tidak dapat dibaca.', 'error');
    img.src = url;
  });
}
function simpanSekolah(e) {
  e.preventDefault();
  denganLoading($('btn-simpan-sekolah'), 'Menyimpan...', async () => {
    const r = await panggil('simpanPengaturan', token, { nama: $('p-nama').value, alamat: $('p-alamat').value, logo: logoBaru, namaKepsek: $('p-kepsek').value, nipKepsek: $('p-nipkepsek').value });
    kepsek = r.kepsek;
    terapkanSekolah(r.pengaturan);
    isiFormSekolah();
    tampilkanToast('Identitas sekolah diperbarui.');
  });
}
function isiAkun() {
  const admin = pengguna.role === 'Admin';
  const g = admin ? [['Username', pengguna.username], ['Peran', 'Admin Sekolah']] : [['Nama', pengguna.nama], ['Username', pengguna.username], ['Guru Kelas', pengguna.kelas], ['Tugas tambahan', pengguna.bk ? 'Guru Bimbingan Konseling' : '-']];
  $('info-akun').innerHTML = g.map(x => '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>').join('');
  $('form-akun').innerHTML = '<h2>' + (admin ? 'Ubah Username dan Password' : 'Ubah Password') + '</h2><div class="grid-form">'
    + (admin ? '<div><label for="a-user">Username</label><input id="a-user" class="input-teks" maxlength="30" required value="' + esc(pengguna.username) + '"></div>' : '')
    + inputPassword('a-lama', 'Password Saat Ini') + inputPassword('a-baru', admin ? 'Password Baru (boleh kosong)' : 'Password Baru') + inputPassword('a-ulang', 'Ulangi Password Baru')
    + '</div>' + petunjukPw + '<button type="submit" class="tombol tombol-utama" id="btn-simpan-akun">Simpan</button>';
}
function simpanAkun(e) {
  e.preventDefault();
  const lama = $('a-lama').value, baru = $('a-baru').value;
  if (baru !== $('a-ulang').value) return tampilkanToast('Ulangi password tidak sama.', 'error');
  denganLoading($('btn-simpan-akun'), 'Menyimpan...', async () => {
    if (pengguna.role === 'Admin') pengguna.username = (await panggil('ubahAkunAdmin', token, $('a-user').value, lama, baru)).username;
    else await panggil('gantiPasswordSaya', token, lama, baru);
    isiAkun();
    tampilkanToast('Akun diperbarui.');
  });
}
function modalPassword() {
  bukaModal('Ganti Password', '<form id="form-pw"><div class="grid-form">' + inputPassword('w-lama', 'Password Lama') + inputPassword('w-baru', 'Password Baru') + inputPassword('w-ulang', 'Ulangi Password Baru') + '</div>' + petunjukPw + '<div class="modal-aksi"><button type="button" class="tombol" onclick="tutupModal()">Batal</button><button type="submit" class="tombol tombol-utama" id="btn-pw">Simpan</button></div></form>');
  $('form-pw').onsubmit = e => {
    e.preventDefault();
    if ($('w-baru').value !== $('w-ulang').value) return tampilkanToast('Ulangi password tidak sama.', 'error');
    denganLoading($('btn-pw'), 'Menyimpan...', async () => {
      await panggil('gantiPasswordSaya', token, $('w-lama').value, $('w-baru').value);
      tutupModal(); tampilkanToast('Password diganti.');
    });
  };
}

