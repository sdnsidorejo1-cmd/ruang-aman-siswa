// ===== BLOK: MULAI =====
siapkanForm();
$('bar-pratinjau').classList.toggle('disembunyikan', !PRATINJAU);
terapkanSekolah({ nama: 'UPT SD NEGERI SIDOREJO 1 TUBAN', logo: '', alamat: '' });
panggil('publikInfo').then(d => {
  terapkanSekolah(d.pengaturan);
  hariIni = d.hariIni;
  $('f-tanggal').max = hariIni;
  $('f-tanggal').value = hariIni;
}).catch(() => {});
try { token = sessionStorage.getItem(KUNCI_TOKEN) || ''; } catch (e) { token = ''; }
if (token) mulaiSesi().catch(() => {});
// Mendaftarkan service worker agar web bisa dipasang sebagai aplikasi di layar utama.
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
