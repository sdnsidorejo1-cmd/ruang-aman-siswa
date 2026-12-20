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
