// Data tiruan untuk mode pratinjau. Hanya dipakai bila GAS_URL di config.js kosong.
// ===== BLOK: PRATINJAU =====
// Hanya aktif bila file dibuka di luar Apps Script. Di web app asli blok ini tidak pernah dipanggil.
let DB = null;
function serverPratinjau(nama, a) {
  const kini = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', ' '); };
  const tiketBaru = () => 'RAS-' + kini().slice(2, 10).replace(/-/g, '') + '-' + Math.floor(Math.random() * 4294967295).toString(16).toUpperCase().padStart(8, '0');
  const tambah = d => {
    const id = 'PGD-' + (++DB.urut);
    const p = Object.assign({ Pengaduan_ID: id, Nomor_Tiket: tiketBaru(), Tanggal_Laporan: kini(), Status: 'Diterima', Klasifikasi: KLASIFIKASI[0], Updated_At: kini(), Waktu_Kejadian: '',
      Catatan_Identifikasi: '', Tindak_Lanjut: '', Kesimpulan: '', Rekomendasi: '', Jenis_Penanganan: '' }, d);
    const g = DB.g.find(x => x.Kelas === p.Kelas && x.Status === 'Aktif');
    p.Guru_ID = g ? g.Guru_ID : '';
    DB.p.push(p);
    DB.r.push({ Pengaduan_ID: id, Status_Baru: p.Status, Catatan: 'Laporan masuk.', Catatan_Publik: 'Laporan telah diterima oleh sistem.', Nama_Petugas: 'Sistem', Tanggal_Update: kini() });
    DB.n.unshift({ tiket: p.Nomor_Tiket, waktu: kini(), guru: g ? g.Nama_Guru : '', status: 'Gagal', ket: 'Mode pratinjau: pesan tidak dikirim.', id: id });
    return p;
  };
  if (!DB) {
    DB = { s: { nama: 'UPT SD NEGERI SIDOREJO 1 TUBAN', logo: '', alamat: 'Tuban, Jawa Timur' }, admin: 'admin', kepsek: { nama: '', nip: '' }, sesi: null, urut: 0, p: [], r: [], n: [],
      g: [{ Guru_ID: 'GR-1', Nama_Guru: '[CONTOH] Guru Kelas I', NIP: '', Kelas: 'I', Username: 'gurusatu', No_HP: '081200000000', Status: 'Aktif' }] };
    tambah({ Jenis_Pelapor: 'Siswa', Nama_Pelapor: '[CONTOH] Siswa', Nama_Siswa: '[CONTOH] Siswa', Hubungan_Siswa: 'Diri Sendiri', Kelas: 'I', No_HP_Pelapor: '081200000000', Kerahasiaan: 'Dirahasiakan',
      Kategori: Object.keys(KATEGORI)[1], Bentuk_Kejadian: KATEGORI[Object.keys(KATEGORI)[1]][0], Tanggal_Kejadian: kini().slice(0, 10), Lokasi: 'Di Sekolah', Tempat: 'Halaman', Pihak_Terlibat: 'Tidak Tahu',
      Kejadian_Berulang: 'Tidak', Cerita_Kejadian: '[CONTOH] Uraian kejadian.', Siswa_Merasa_Aman: 'Tidak Tahu', Butuh_Pendampingan: 'Ya', Butuh_Bantuan_Segera: 'Tidak', Orang_Tua_Mengetahui: 'Tidak', Terlapor_Kepsek: 'Tidak' });
  }
  const ok = data => ({ ok: true, data: JSON.parse(JSON.stringify(data)) });
  const gagal = pesan => ({ ok: false, pesan: pesan });
  const u = DB.sesi;
  const nmGuru = id => (DB.g.find(g => g.Guru_ID === id) || {}).Nama_Guru || '';
  if (u && u.role === 'Guru') u.bk = (DB.g.find(g => g.Guru_ID === u.id) || {}).Guru_BK === 'Ya';
  const kelasku = p => p.Guru_ID ? p.Guru_ID === u.id : p.Kelas === u.kelas;
  const milik = () => u.role === 'Admin' ? DB.p : DB.p.filter(p => kelasku(p) || (u.bk && p.Tgl_Kirim_BK));
  const mode = p => u.role === 'Admin' ? 'admin' : u.bk && ['Validasi BK', 'Penanganan BK'].includes(p.Status) ? 'bk' : kelasku(p) && STATUS_GURU.includes(p.Status) ? 'guru' : 'baca';
  const bisaCetak = p => p.Status === 'Selesai' && !!p.Guru_BK_ID;
  const rinci = p => {
    const d = Object.assign({}, p, { bisaCetak: bisaCetak(p), mode: mode(p), GuruBK: nmGuru(p.Guru_BK_ID), adaBukti: !!p.bukti, riwayat: DB.r.filter(r => r.Pengaduan_ID === p.Pengaduan_ID).reverse(), notifikasi: DB.n.filter(n => n.id === p.Pengaduan_ID).map(n => ({ waktu: n.waktu, tujuan: '', status: n.status, ket: n.ket })) });
    delete d.bukti;
    if (u.role !== 'Admin' && d.Kerahasiaan === 'Dirahasiakan') { d.Nama_Pelapor = 'Dirahasiakan'; d.No_HP_Pelapor = 'Dirahasiakan'; }
    return d;
  };
  const lemah = p => String(p).length < 8 || !/[A-Za-z]/.test(p) || !/\d/.test(p);
  switch (nama) {
    case 'publikInfo': return ok({ pengaturan: DB.s, hariIni: kini().slice(0, 10) });
    case 'publikKirimPengaduan': {
      const f = a[0];
      if (!/^(\+?62|0)8\d{7,12}$/.test(f.noHp.replace(/[\s\-().]/g, ''))) return gagal('Nomor HP/WhatsApp tidak valid. Contoh format: 08xxxxxxxxxx.');
      const pihak = f.modePihak === 'Sebutkan' ? f.pihak : f.modePihak;
      const kepsek = f.kepsek || /kepala\s*sekolah|kepsek/i.test(pihak);
      const p = tambah({ Jenis_Pelapor: f.jenisPelapor, Nama_Pelapor: f.namaPelapor, Hubungan_Siswa: f.hubungan, Nama_Siswa: f.namaSiswa, Kelas: f.kelas, No_HP_Pelapor: f.noHp, Kerahasiaan: f.kerahasiaan,
        Kategori: f.kategori, Bentuk_Kejadian: f.bentuk, Tanggal_Kejadian: f.tanggal, Waktu_Kejadian: f.waktu, Lokasi: f.lokasi, Tempat: f.tempat, Pihak_Terlibat: pihak, Kejadian_Berulang: f.berulang, Cerita_Kejadian: f.cerita,
        Siswa_Merasa_Aman: f.aman, Butuh_Pendampingan: f.pendampingan, Butuh_Bantuan_Segera: f.segera, Orang_Tua_Mengetahui: f.ortu, Terlapor_Kepsek: kepsek ? 'Ya' : 'Tidak', Jenis_Penanganan: kepsek ? 'Rujukan' : '', bukti: f.bukti });
      return ok({ tiket: p.Nomor_Tiket, segera: f.segera === 'Ya' });
    }
    case 'publikCekStatus': {
      const p = DB.p.find(x => x.Nomor_Tiket === String(a[0]).trim().toUpperCase());
      return p ? ok({ tiket: p.Nomor_Tiket, status: p.Status, tanggal: p.Tanggal_Laporan, kategori: p.Kategori, dirujuk: p.Status === 'Dirujuk' || p.Jenis_Penanganan === 'Rujukan',
        perkembangan: DB.r.filter(r => r.Pengaduan_ID === p.Pengaduan_ID).map(r => ({ tanggal: r.Tanggal_Update, status: r.Status_Baru, catatan: r.Catatan_Publik })) }) : gagal('Nomor tiket tidak ditemukan.');
    }
    case 'login': {
      if (a[2] === 'Admin') DB.sesi = { id: 'ADM-1', nama: 'Admin Sekolah', role: 'Admin', kelas: '', username: DB.admin };
      else {
        const g = DB.g.find(x => x.Username === a[0] && x.Status === 'Aktif') || DB.g.find(x => x.Status === 'Aktif');
        if (!g) return gagal('Belum ada akun guru aktif.');
        DB.sesi = { id: g.Guru_ID, nama: g.Nama_Guru, role: 'Guru', kelas: g.Kelas, username: g.Username };
      }
      return ok({ token: 'pratinjau' });
    }
    case 'keluar': DB.sesi = null; return ok(true);
  }
  if (!u) return { ok: false, pesan: 'Sesi berakhir. Silakan masuk kembali.', sesiHabis: true };
  switch (nama) {
    case 'muatAwal': {
      const semua = milik(), d = u.role === 'Admin' ? semua : semua.filter(kelasku), n = s => d.filter(p => p.Status === s).length;
      return ok({ user: u, pengaturan: DB.s, hariIni: kini().slice(0, 10), guru: u.role === 'Admin' ? DB.g : undefined, kepsek: u.role === 'Admin' ? DB.kepsek : undefined, notifikasi: u.role === 'Admin' ? DB.n.slice(0, 10) : undefined,
        ringkasan: { validasi: n('Validasi BK'), penangananBk: n('Penanganan BK'), bkValidasi: semua.filter(p => p.Status === 'Validasi BK').length, bkLanjut: semua.filter(p => p.Status === 'Penanganan BK').length, total: d.length, baru: n('Diterima'), verifikasi: n('Verifikasi'), penanganan: n('Dalam Penanganan'), selesai: n('Selesai'), dirujuk: n('Dirujuk'), guru: DB.g.length, segera: d.filter(p => p.Butuh_Bantuan_Segera === 'Ya' && p.Status !== 'Selesai').length } });
    }
    case 'rekapGrafik': {
      const th = a[1] || kini().slice(0, 4), bl = Number(a[2]) || 0;
      const t = DB.p.filter(p => p.Tanggal_Laporan.slice(0, 4) === th);
      const s = bl ? t.filter(p => Number(p.Tanggal_Laporan.slice(5, 7)) === bl) : t;
      return ok({ tahun: th, daftarTahun: [kini().slice(0, 4)], bulan: bl, total: s.length, perBulan: BULAN.map((b, i) => t.filter(p => Number(p.Tanggal_Laporan.slice(5, 7)) === i + 1).length),
        perKategori: Object.keys(KATEGORI).map(k => ({ label: k, jumlah: s.filter(p => p.Kategori === k).length })), perStatus: STATUS.map(k => ({ label: k, jumlah: s.filter(p => p.Status === k).length })) });
    }
    case 'daftarPengaduan': return ok(milik().slice().reverse().map(p => Object.assign({}, p, { bukti: undefined, Bisa_Cetak: bisaCetak(p), Penanggung: nmGuru(p.Guru_ID), Kelas_Saya: u.role !== 'Admin' && kelasku(p), Antrean_BK: !!(u.bk && p.Tgl_Kirim_BK) })));
    case 'detailPengaduan': { const p = milik().find(x => x.Pengaduan_ID === a[1]); return p ? ok(rinci(p)) : gagal('Laporan tidak ditemukan.'); }
    case 'simpanPenanganan': {
      const p = milik().find(x => x.Pengaduan_ID === a[1]), f = a[2];
      if (!p) return gagal('Laporan tidak ditemukan.');
      const m = mode(p), admin = m === 'admin', kepsek = p.Terlapor_Kepsek === 'Ya' || f.kepsek;
      if (m === 'baca') return gagal('Laporan ini hanya bisa dibaca pada tahap sekarang.');
      if (admin && (kepsek || f.klasifikasi === KLASIFIKASI[2] || f.status === 'Dirujuk')) {
        if (f.status === 'Dirujuk' && !f.jenis) f.jenis = 'Rujukan';
        if (f.jenis !== 'Rujukan') return gagal('Laporan ini wajib dirujuk kepada Pokja. Pilih Jenis Penanganan: Rujukan.');
      }
      if (admin && kepsek && (['Dalam Penanganan', 'Validasi BK', 'Penanganan BK'].includes(f.status) || (f.status === 'Selesai' && p.Status !== 'Dirujuk' && p.Status !== 'Selesai'))) return gagal('Laporan yang melibatkan Kepala Sekolah harus diarahkan kepada Pokja BSAN (status Dirujuk).');
      if (m === 'guru' && kepsek && (f.status === 'Dalam Penanganan' || f.aksi === 'kirimBK')) return gagal('Laporan yang melibatkan Kepala Sekolah harus diarahkan kepada Pokja BSAN oleh Admin.');
      let status = m === 'bk' ? p.Status : f.status;
      if (m === 'guru' && f.aksi === 'kirimBK') {
        if (!f.tindakLanjut.trim()) return gagal('Isi hasil tindak lanjut sebelum mengirim ke Guru BK.');
        status = 'Validasi BK';
      }
      const ubah = {};
      if (m === 'bk') {
        if (f.aksi === 'lanjut' && !f.catatanBk.trim()) return gagal('Tulis alasan perlunya proses lanjutan pada Catatan Guru BK.');
        if (f.aksi === 'selesai' && !f.tindakBk.trim()) return gagal('Isi tindak lanjut Guru BK sebelum menyelesaikan.');
        Object.assign(ubah, { Catatan_BK: f.catatanBk, Tindak_Lanjut_BK: f.tindakBk, Guru_BK_ID: u.id });
        if (f.aksi === 'validasi') { status = 'Selesai'; ubah.Validasi_BK = 'Memadai'; }
        if (f.aksi === 'lanjut') { status = 'Penanganan BK'; ubah.Validasi_BK = 'Perlu Proses Lanjutan'; }
        if (f.aksi === 'selesai') status = 'Selesai';
      } else Object.assign(ubah, { Catatan_Identifikasi: f.identifikasi, Tindak_Lanjut: f.tindakLanjut });
      let notifBk = '';
      if (status === 'Validasi BK' && p.Status !== status) {
        const bk = DB.g.find(g => g.Guru_BK === 'Ya' && g.Status === 'Aktif');
        if (!bk) return gagal('Belum ada Guru BK aktif. Minta Admin menunjuk Guru BK di menu Data Guru.');
        Object.assign(ubah, { Tgl_Kirim_BK: kini(), Validasi_BK: 'Menunggu' });
        DB.n.unshift({ tiket: p.Nomor_Tiket, waktu: kini(), guru: bk.Nama_Guru, status: 'Gagal', ket: 'Mode pratinjau: pesan tidak dikirim.', id: p.Pengaduan_ID });
        notifBk = 'Gagal';
      }
      DB.r.push({ Pengaduan_ID: p.Pengaduan_ID, Status_Sebelumnya: p.Status, Status_Baru: status, Catatan: 'Pembaruan penanganan', Catatan_Publik: f.catatanPublik, Nama_Petugas: u.nama, Tanggal_Update: kini() });
      Object.assign(p, ubah, { Status: status, Updated_At: kini() });
      if (admin) Object.assign(p, { Guru_ID: f.guruId, Klasifikasi: f.klasifikasi, Jenis_Penanganan: f.jenis, Kesimpulan: f.kesimpulan, Rekomendasi: f.rekomendasi, Terlapor_Kepsek: kepsek ? 'Ya' : 'Tidak' });
      return ok(Object.assign(rinci(p), { notifBk: notifBk }));
    }
    case 'dataCetak': {
      const p = milik().find(x => x.Pengaduan_ID === a[1]);
      if (!p || !bisaCetak(p)) return gagal('Hasil baru bisa dicetak setelah dinyatakan selesai oleh Guru BK.');
      if (!DB.kepsek.nama) return gagal('Data Kepala Sekolah belum diisi. Admin dapat mengisinya di menu Pengaturan Sekolah.');
      const bk = DB.g.find(g => g.Guru_ID === p.Guru_BK_ID) || {};
      return ok({ sekolah: DB.s, kepsek: DB.kepsek, hariIni: kini().slice(0, 10), guruBk: { nama: bk.Nama_Guru, nip: bk.NIP }, guruKelas: nmGuru(p.Guru_ID), tanggalSelesai: p.Updated_At,
        laporan: Object.assign({}, p, { bukti: undefined }, p.Kerahasiaan === 'Dirahasiakan' ? { Nama_Pelapor: 'Dirahasiakan' } : {}) });
    }
    case 'ambilBukti': { const p = milik().find(x => x.Pengaduan_ID === a[1]); return ok({ nama: 'bukti', tipe: p.bukti.tipe, data: p.bukti.data }); }
    case 'gantiPasswordSaya': return lemah(a[2]) ? gagal('Password minimal 8 karakter, memuat huruf dan angka.') : ok(true);
  }
  if (u.role !== 'Admin') return gagal('Anda tidak memiliki akses ke fitur ini.');
  switch (nama) {
    case 'hapusPengaduan': {
      const p = DB.p.find(x => x.Pengaduan_ID === a[1]);
      if (!p || p.Terlapor_Kepsek === 'Ya') return gagal('Laporan ini tidak dapat dihapus.');
      DB.p = DB.p.filter(x => x !== p);
      DB.r = DB.r.filter(x => x.Pengaduan_ID !== a[1]);
      DB.n = DB.n.filter(x => x.id !== a[1]);
      return ok(true);
    }
    case 'dataLaporan': {
      const hari = kini().slice(0, 10), th = Number(a[1]) || Number(hari.slice(0, 4)), bl = Number(a[2]) || 0;
      const per = th + (bl ? '-' + String(bl).padStart(2, '0') : '');
      if (per > hari.slice(0, per.length)) return gagal('Periode yang dipilih belum berjalan.');
      const selesaiPada = p => p.Status === 'Selesai' ? p.Updated_At : '';
      const ringkas = p => ({ id: p.Pengaduan_ID, tiket: p.Nomor_Tiket, masuk: p.Tanggal_Laporan, kelas: p.Kelas, kategori: p.Kategori, status: p.Status, segera: p.Butuh_Bantuan_Segera, selesai: selesaiPada(p), bisaCetak: bisaCetak(p),
        oleh: p.Guru_BK_ID ? 'Guru BK: ' + nmGuru(p.Guru_BK_ID) : 'Admin Sekolah', tindakLanjut: p.Tindak_Lanjut_BK || p.Tindak_Lanjut, kesimpulan: p.Kesimpulan });
      const masuk = DB.p.filter(p => p.Tanggal_Laporan.startsWith(per));
      const hit = (k, v) => masuk.filter(p => p[k] === v).length;
      const bk = DB.g.find(g => g.Guru_BK === 'Ya' && g.Status === 'Aktif') || {};
      return ok({ tahun: th, bulan: bl, daftarTahun: [hari.slice(0, 4)], hariIni: hari, berjalan: hari.startsWith(per), sekolah: DB.s, kepsek: DB.kepsek, guruBk: { nama: bk.Nama_Guru || '', nip: bk.NIP || '' }, total: masuk.length, segera: hit('Butuh_Bantuan_Segera', 'Ya'),
        perStatus: STATUS.map(v => ({ label: v, jumlah: hit('Status', v) })), perKategori: Object.keys(KATEGORI).map(v => ({ label: v, jumlah: hit('Kategori', v) })), perKelas: KELAS.map(v => ({ label: v, jumlah: hit('Kelas', v) })),
        kasus: masuk.map(ringkas), kasusLama: DB.p.filter(p => p.Tanggal_Laporan.slice(0, per.length) < per && (!['Selesai', 'Dirujuk'].includes(p.Status) || selesaiPada(p).startsWith(per))).map(ringkas),
        selesai: DB.p.filter(p => selesaiPada(p) && selesaiPada(p).startsWith(per)).map(ringkas) });
    }
    case 'sandiGuru': { const g = DB.g.find(x => x.Guru_ID === a[1]); return ok(Object.assign({}, g, { Password: (DB.sandi || {})[g.Guru_ID] || '', Ket: 'Belum tersedia. Reset password untuk menampilkan.' })); }
    case 'eksporGuru': return ok(DB.g.map(g => Object.assign({}, g, { Password: (DB.sandi || {})[g.Guru_ID] || '', Ket: 'Belum tersedia. Reset password untuk menampilkan.' })));
    case 'daftarGuru': return ok(DB.g);
    case 'simpanGuru': {
      const f = a[1], lama = DB.g.find(g => g.Guru_ID === f.id);
      if (DB.g.some(g => g.Guru_ID !== f.id && g.Username.toLowerCase() === f.username.toLowerCase())) return gagal('Username sudah dipakai.');
      if ((!lama || lama.Status === 'Aktif') && DB.g.some(g => g.Guru_ID !== f.id && g.Kelas === f.kelas && g.Status === 'Aktif')) return gagal('Kelas ' + f.kelas + ' sudah memiliki guru aktif.');
      if (!lama && lemah(f.password)) return gagal('Password minimal 8 karakter, memuat huruf dan angka.');
      const g = lama || { Guru_ID: 'GR-' + Date.now(), Status: 'Aktif' };
      Object.assign(g, { Nama_Guru: f.nama, NIP: f.nip, Kelas: f.kelas, Username: f.username, No_HP: f.noHp });
      if (!lama) DB.g.push(g);
      return ok(g);
    }
    case 'resetPasswordPengguna': if (lemah(a[2])) return gagal('Password minimal 8 karakter, memuat huruf dan angka.'); (DB.sandi = DB.sandi || {})[a[1]] = a[2]; return ok(true);
    case 'ubahStatusPengguna': {
      const g = DB.g.find(x => x.Guru_ID === a[1]);
      if (a[2] === 'Aktif' && DB.g.some(x => x !== g && x.Kelas === g.Kelas && x.Status === 'Aktif')) return gagal('Kelas ini sudah memiliki guru aktif lain.');
      g.Status = a[2]; if (a[2] === 'Nonaktif') g.Guru_BK = ''; return ok(g);
    }
    case 'aturGuruBK':
      DB.g.forEach(g => { if (a[2]) g.Guru_BK = ''; if (g.Guru_ID === a[1]) g.Guru_BK = a[2] ? 'Ya' : ''; });
      return ok(true);
    case 'hapusGuru':
      if (DB.p.some(p => p.Guru_ID === a[1])) return gagal('Guru ini masih tercatat pada data laporan. Nonaktifkan akun ini saja.');
      DB.g = DB.g.filter(g => g.Guru_ID !== a[1]); return ok(true);
    case 'simpanPengaturan':
      Object.assign(DB.s, { nama: a[1].nama, alamat: a[1].alamat }, a[1].logo ? { logo: a[1].logo } : {});
      DB.kepsek = { nama: a[1].namaKepsek, nip: a[1].nipKepsek };
      return ok({ pengaturan: DB.s, kepsek: DB.kepsek });
    case 'ubahAkunAdmin':
      if (a[3] && lemah(a[3])) return gagal('Password minimal 8 karakter, memuat huruf dan angka.');
      DB.admin = a[1]; u.username = a[1]; return ok({ username: a[1] });
  }
  return gagal('Fungsi tidak dikenal.');
}

