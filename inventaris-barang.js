(function () {
  var API_BARANG = "api/barang.php";
  var API_SNAP = "api/snapshots.php";
  var data = [],
    snaps = {},
    editId = null,
    hapusId = null;

  var $ = function (id) {
    return document.getElementById(id);
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  var BLN = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  function namaBulan(k) {
    var p = k.split("-");
    return BLN[Number(p[1]) - 1] + " " + p[0];
  }

  async function requestJson(url, options) {
    var res = await fetch(
      url,
      Object.assign(
        {
          headers: { "Content-Type": "application/json" },
        },
        options || {},
      ),
    );
    var body = await res.json().catch(function () {
      return {};
    });
    if (!res.ok) {
      throw new Error(body.error || "Permintaan ke server gagal.");
    }
    return body;
  }

  async function muat() {
    try {
      data = await requestJson(API_BARANG);
      render();
    } catch (e) {
      toast(e.message || "Gagal memuat data dari server.");
    }
  }

  async function muatSnap() {
    try {
      snaps = await requestJson(API_SNAP);
    } catch (e) {
      snaps = {};
      toast(e.message || "Gagal memuat data laporan.");
    }
  }

  function lapRender() {
    var k = $("lapBulan").value,
      s = snaps[k];
    if (!s) {
      $("lapIsi").innerHTML =
        '<p class="empty">Belum ada data untuk bulan ini.</p>';
      return;
    }
    var items = s.items.slice().sort(function (a, b) {
      return (a.kat + a.nama).localeCompare(b.kat + b.nama);
    });
    var total = 0;
    items.forEach(function (b) {
      total += b.stok;
    });
    var waktu = new Date(s.waktu).toLocaleString("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
    });
    var rows = items
      .map(function (b, i) {
        return (
          "<tr><td>" +
          (i + 1) +
          "</td><td>" +
          esc(b.kode) +
          "</td><td>" +
          esc(b.nama) +
          "</td><td>" +
          esc(b.kat) +
          "</td><td>" +
          esc(b.lok || "-") +
          '</td><td class="num">' +
          b.stok +
          "</td></tr>"
        );
      })
      .join("");
    $("lapIsi").innerHTML =
      "<h2>Laporan Inventaris Barang</h2>" +
      '<p class="meta">Periode: <b>' +
      namaBulan(k) +
      "</b><br>Kondisi inventaris per " +
      esc(waktu) +
      "</p>" +
      '<table><thead><tr><th>No</th><th>Kode</th><th>Nama barang</th><th>Kategori</th><th>Lokasi</th><th class="num">Stok</th></tr></thead><tbody>' +
      (rows ||
        '<tr><td colspan="6" class="empty">Tidak ada barang tercatat.</td></tr>') +
      "</tbody></table>" +
      '<p class="ringkas">Total jenis barang: ' +
      items.length +
      " &nbsp;|&nbsp; Total unit: " +
      total.toLocaleString("id-ID") +
      "</p>" +
      '<div class="ttd"><div>Dibuat oleh<i></i></div><div>Mengetahui<i></i></div></div>';
  }

  function toast(t) {
    var el = $("toast");
    el.textContent = t;
    el.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(function () {
      el.classList.remove("show");
    }, 2200);
  }

  function kategori() {
    var ks = [];
    data.forEach(function (b) {
      if (ks.indexOf(b.kat) < 0) ks.push(b.kat);
    });
    ks.sort();
    var cur = $("fKategori").value;
    $("fKategori").innerHTML =
      '<option value="">Semua kategori</option>' +
      ks
        .map(function (k) {
          return "<option>" + esc(k) + "</option>";
        })
        .join("");
    $("fKategori").value = ks.indexOf(cur) >= 0 ? cur : "";
    $("dlKat").innerHTML = ks
      .map(function (k) {
        return '<option value="' + esc(k) + '">';
      })
      .join("");
  }

  function render() {
    kategori();
    var q = $("cari").value.trim().toLowerCase(),
      k = $("fKategori").value;
    var list = data.filter(function (b) {
      return (
        (!q ||
          b.nama.toLowerCase().indexOf(q) >= 0 ||
          b.kode.toLowerCase().indexOf(q) >= 0) &&
        (!k || b.kat === k)
      );
    });
    $("isi").innerHTML = list
      .map(function (b) {
        return (
          "<tr><td><strong>" +
          esc(b.nama) +
          '</strong><div class="kode">' +
          esc(b.kode) +
          "</div></td>" +
          "<td>" +
          esc(b.kat) +
          "</td><td>" +
          esc(b.lok || "-") +
          "</td>" +
          '<td class="num"><span class="stok"><button class="btn sm" data-a="min" data-id="' +
          esc(b.id) +
          '" aria-label="Kurangi stok ' +
          esc(b.nama) +
          '">−</button><b>' +
          b.stok +
          '</b><button class="btn sm" data-a="plus" data-id="' +
          esc(b.id) +
          '" aria-label="Tambah stok ' +
          esc(b.nama) +
          '">+</button></span></td>' +
          '<td><div class="acts"><button class="btn sm" data-a="edit" data-id="' +
          esc(b.id) +
          '">Ubah</button><button class="btn sm del" data-a="del" data-id="' +
          esc(b.id) +
          '">Hapus</button></div></td></tr>'
        );
      })
      .join("");
    $("kosong").hidden = list.length > 0;
    var total = 0;
    data.forEach(function (b) {
      total += b.stok;
    });
    $("sJenis").textContent = data.length;
    $("sTotal").textContent = total.toLocaleString("id-ID");
  }

  function buka(b) {
    editId = b ? b.id : null;
    $("dlgJudul").textContent = b ? "Ubah barang" : "Tambah barang";
    $("fNama").value = b ? b.nama : "";
    $("fKode").value = b ? b.kode : "";
    $("fKat").value = b ? b.kat : "";
    $("fStok").value = b ? b.stok : 0;
    $("fLok").value = b ? b.lok : "";
    $("dlg").showModal();
    $("fNama").focus();
  }

  $("btnTambah").onclick = function () {
    buka(null);
  };
  $("btnBatal").onclick = function () {
    $("dlg").close();
  };
  ["cari", "fKategori"].forEach(function (i) {
    $(i).addEventListener("input", render);
  });

  $("frm").addEventListener("submit", async function (e) {
    e.preventDefault();
    var obj = {
      kode: $("fKode").value.trim(),
      nama: $("fNama").value.trim(),
      kat: $("fKat").value.trim(),
      stok: parseInt($("fStok").value, 10) || 0,
      lok: $("fLok").value.trim(),
    };

    try {
      if (editId) {
        var updated = await requestJson(API_BARANG, {
          method: "PUT",
          body: JSON.stringify(Object.assign({ id: editId }, obj)),
        });
        data = data.map(function (b) {
          return b.id === editId ? updated : b;
        });
        toast("Barang diperbarui");
      } else {
        var created = await requestJson(API_BARANG, {
          method: "POST",
          body: JSON.stringify(obj),
        });
        data.push(created);
        toast("Barang ditambahkan");
      }
      render();
      $("dlg").close();
    } catch (err) {
      toast(err.message);
    }
  });

  $("isi").addEventListener("click", async function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    var id = t.dataset.id,
      b = data.filter(function (x) {
        return x.id === id;
      })[0];
    if (!b) return;
    var a = t.dataset.a;

    if (a === "plus" || a === "min") {
      if (a === "min" && b.stok <= 0) return;
      try {
        var updated = await requestJson(API_BARANG, {
          method: "PATCH",
          body: JSON.stringify({ id: id, delta: a === "plus" ? 1 : -1 }),
        });
        data = data.map(function (x) {
          return x.id === id ? updated : x;
        });
        render();
      } catch (err) {
        toast(err.message);
      }
    } else if (a === "edit") {
      buka(b);
    } else if (a === "del") {
      hapusId = id;
      $("hapusNama").textContent = b.nama;
      $("dlgHapus").showModal();
    }
  });

  $("btnLaporan").onclick = async function () {
    await muatSnap();
    var ks = Object.keys(snaps).sort().reverse();
    $("lapBulan").innerHTML = ks
      .map(function (k) {
        return '<option value="' + k + '">' + namaBulan(k) + "</option>";
      })
      .join("");
    lapRender();
    $("dlgLap").showModal();
  };
  $("lapBulan").onchange = lapRender;
  $("btnTutupLap").onclick = function () {
    $("dlgLap").close();
  };

  var adaDl = false;
  try {
    if (window.claude && window.claude.use) {
      window.claude
        .use("downloads")
        .then(function (d) {
          adaDl = !!d;
        })
        .catch(function () {});
    }
  } catch (e) {}
  $("btnCetak").onclick = function () {
    pesanLap("");
    try {
      window.print();
    } catch (e) {}
    if (adaDl)
      pesanLap(
        "Jika jendela cetak tidak muncul, tekan Ctrl+P (atau menu Cetak di browser), atau simpan sebagai PDF lalu cetak dari file PDF-nya.",
      );
  };

  $("hapusBatal").onclick = function () {
    $("dlgHapus").close();
  };
  $("hapusYa").onclick = async function () {
    if (!hapusId) return;
    try {
      await requestJson(API_BARANG + "?id=" + encodeURIComponent(hapusId), {
        method: "DELETE",
      });
      data = data.filter(function (x) {
        return x.id !== hapusId;
      });
      render();
      $("dlgHapus").close();
      hapusId = null;
      toast("Barang dihapus");
    } catch (err) {
      toast(err.message);
    }
  };

  function pesanLap(t) {
    $("lapMsg").textContent = t;
  }
  async function buatPdf() {
    var k = $("lapBulan").value,
      s = snaps[k];
    if (!s) {
      return;
    }
    var J = window.jspdf;
    if (!J || !J.jsPDF) {
      pesanLap(
        "Pustaka PDF belum termuat. Coba lagi sebentar atau gunakan tombol Cetak.",
      );
      return;
    }
    var dl = null;
    try {
      dl =
        window.claude && window.claude.use
          ? await window.claude.use("downloads")
          : null;
    } catch (e) {}
    var items = s.items.slice().sort(function (a, b) {
      return (a.kat + a.nama).localeCompare(b.kat + b.nama);
    });
    var total = 0;
    items.forEach(function (b) {
      total += b.stok;
    });
    var waktu = new Date(s.waktu).toLocaleString("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
    });
    var doc = new J.jsPDF({ unit: "mm", format: "a4" });
    var W = doc.internal.pageSize.getWidth();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Laporan Inventaris Barang", W / 2, 18, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Periode: " + namaBulan(k), W / 2, 25, { align: "center" });
    doc.text("Kondisi inventaris per " + waktu, W / 2, 30, { align: "center" });
    doc.autoTable({
      startY: 36,
      head: [["No", "Kode", "Nama barang", "Kategori", "Lokasi", "Stok"]],
      body: items.map(function (b, i) {
        return [i + 1, b.kode, b.nama, b.kat, b.lok || "-", b.stok];
      }),
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [15, 118, 110], textColor: 255 },
      columnStyles: {
        0: { cellWidth: 10 },
        5: { cellWidth: 16, halign: "right" },
      },
      didParseCell: function (h) {
        if (h.section === "head" && h.column.index === 5)
          h.cell.styles.halign = "right";
      },
    });
    var y = doc.lastAutoTable.finalY + 8;
    if (y > 235) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(
      "Total jenis barang: " +
        items.length +
        "   |   Total unit: " +
        total.toLocaleString("id-ID"),
      14,
      y,
    );
    y += 14;
    if (y > 240) {
      doc.addPage();
      y = 25;
    }
    doc.setFont("helvetica", "normal");
    doc.text("Dibuat oleh", W * 0.27, y, { align: "center" });
    doc.text("Mengetahui", W * 0.73, y, { align: "center" });
    doc.line(W * 0.27 - 25, y + 24, W * 0.27 + 25, y + 24);
    doc.line(W * 0.73 - 25, y + 24, W * 0.73 + 25, y + 24);
    var fn = "laporan-inventaris-" + k + ".pdf";
    if (!dl) {
      try {
        doc.save(fn);
        pesanLap(
          "PDF laporan " +
            namaBulan(k) +
            " diunduh ke perangkat kamu. Jika ada kesalahan, klik lagi untuk membuat ulang.",
        );
      } catch (e) {
        pesanLap("PDF gagal diunduh. Coba lagi atau gunakan tombol Cetak.");
      }
      return;
    }
    try {
      await dl.save({ filename: fn, data: doc.output("blob") });
      pesanLap(
        "PDF laporan " +
          namaBulan(k) +
          " berhasil disimpan. Jika ada kesalahan, klik lagi untuk membuat ulang.",
      );
    } catch (e) {
      if (e && e.code === "declined") {
        pesanLap(
          "Penyimpanan dibatalkan. Klik Simpan sebagai PDF lagi jika ingin mengulang.",
        );
      } else if (e && e.code === "rate_limited") {
        pesanLap(
          "Terlalu cepat. Tunggu sebentar lalu klik Simpan sebagai PDF lagi.",
        );
      } else {
        pesanLap("PDF gagal disimpan. Silakan klik Simpan sebagai PDF lagi.");
      }
    }
  }
  var sibuk = false;
  $("btnPdf").onclick = async function () {
    if (sibuk) return;
    var btn = this;
    sibuk = true;
    btn.disabled = true;
    pesanLap("Membuat PDF...");
    try {
      await buatPdf();
    } catch (e) {
      pesanLap("Terjadi kesalahan. Silakan klik Simpan sebagai PDF lagi.");
    }
    sibuk = false;
    btn.disabled = false;
  };

  muat();
  muatSnap();
})();
