const defaultApiUrl = 'http://localhost:3000/api';
const apiUrlInput = document.querySelector('#api-url');
const notice = document.querySelector('#notice');
const rentalsBody = document.querySelector('#rentals-body');
const shipsBody = document.querySelector('#ships-body');

let apiBaseUrl = localStorage.getItem('sailora-api-url') || defaultApiUrl;
let ships = [];

apiUrlInput.value = apiBaseUrl;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function showNotice(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle('error', isError);
  notice.hidden = !message;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return escapeHtml(value);
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error(`Tidak dapat menghubungi ${apiBaseUrl}. Periksa alamat API dan pastikan server berjalan.`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Server mengirim respons yang tidak valid (HTTP ${response.status}).`);
  }

  if (!response.ok || payload.success === false) {
    throw new Error(payload.error || payload.message || `Permintaan gagal (HTTP ${response.status}).`);
  }
  return payload.data;
}

function statusClass(status) {
  if (status === 'Perbaikan') return 'maintenance';
  if (status === 'Tidak Tersedia') return 'unavailable';
  if (status === 'Sedang Disewa') return 'rented';
  if (status === 'Selesai') return 'complete';
  if (status === 'Batal') return 'cancelled';
  return 'waiting';
}

function renderRentals(rentals) {
  const activeRentals = rentals.filter((rental) => rental.status_pesanan === 'Sedang Disewa');
  document.querySelector('#active-rentals').textContent = activeRentals.length;
  document.querySelector('#rental-count').textContent = `${activeRentals.length} transaksi`;

  if (activeRentals.length === 0) {
    rentalsBody.innerHTML = '<tr><td class="empty" colspan="5">Belum ada penyewaan yang sedang berlangsung.</td></tr>';
    return;
  }

  rentalsBody.innerHTML = activeRentals.map((rental) => `
    <tr>
      <td><strong>${escapeHtml(rental.nama_kapal || `Kapal #${rental.id_kapal}`)}</strong><small>ID sewa #${escapeHtml(rental.id_sewa)}</small></td>
      <td><strong>${escapeHtml(rental.nama_pelanggan || 'Pelanggan')}</strong><small>${escapeHtml(rental.no_hp || 'Nomor HP tidak tersedia')}</small></td>
      <td>${formatDate(rental.tanggal_sewa)}</td>
      <td>${formatDate(rental.tanggal_pengembalian)}</td>
      <td><span class="badge ${statusClass(rental.status_pesanan)}">${escapeHtml(rental.status_pesanan)}</span></td>
    </tr>
  `).join('');
}

function renderShips() {
  document.querySelector('#total-ships').textContent = ships.length;
  document.querySelector('#unavailable-ships').textContent =
    ships.filter((ship) => ship.status_kapal === 'Tidak Tersedia').length;
  document.querySelector('#maintenance-ships').textContent =
    ships.filter((ship) => ship.status_kapal === 'Perbaikan').length;

  if (ships.length === 0) {
    shipsBody.innerHTML = '<tr><td class="empty" colspan="5">Belum ada data kapal.</td></tr>';
    return;
  }

  shipsBody.innerHTML = ships.map((ship) => `
    <tr data-ship-row="${escapeHtml(ship.id_kapal)}">
      <td><strong>${escapeHtml(ship.nama_kapal)}</strong><small>${escapeHtml(ship.jenis || ship.merek || 'Armada kapal')}</small></td>
      <td><span class="badge ${statusClass(ship.status_kapal)}">${escapeHtml(ship.status_kapal || 'Tersedia')}</span></td>
      <td>
        <select class="status-select" aria-label="Status operasional ${escapeHtml(ship.nama_kapal)}" data-status>
          <option value="">Tidak mengubah status</option>
          <option value="Tidak Tersedia">Tidak Tersedia</option>
          <option value="Perbaikan">Perbaikan</option>
        </select>
      </td>
      <td><input class="note-input" data-note aria-label="Catatan ${escapeHtml(ship.nama_kapal)}" value="${escapeHtml(ship.catatan || '')}" placeholder="Catatan kerusakan / maintenance"></td>
      <td><button class="button button-save" type="button" data-save="${escapeHtml(ship.id_kapal)}">Simpan</button></td>
    </tr>
  `).join('');
}

async function loadData() {
  showNotice('');
  rentalsBody.innerHTML = '<tr><td class="empty" colspan="5">Memuat data...</td></tr>';
  shipsBody.innerHTML = '<tr><td class="empty" colspan="5">Memuat data...</td></tr>';

  try {
    const [shipData, rentalData] = await Promise.all([
      request('/kapal'),
      request('/penyewaan'),
    ]);
    ships = Array.isArray(shipData) ? shipData : [];
    renderShips();
    renderRentals(Array.isArray(rentalData) ? rentalData : []);
  } catch (error) {
    ships = [];
    renderShips();
    rentalsBody.innerHTML = '<tr><td class="empty" colspan="5">Data penyewaan tidak dapat dimuat.</td></tr>';
    showNotice(error.message, true);
  }
}

document.querySelector('#refresh-button').addEventListener('click', () => void loadData());

document.querySelector('#connection-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const value = apiUrlInput.value.trim().replace(/\/+$/, '');
  if (!value) {
    showNotice('Alamat API wajib diisi.', true);
    return;
  }
  apiBaseUrl = value;
  apiUrlInput.value = value;
  localStorage.setItem('sailora-api-url', value);
  void loadData();
});

shipsBody.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-save]');
  if (!button) return;

  const row = button.closest('[data-ship-row]');
  const shipId = Number(button.dataset.save);
  const status = row.querySelector('[data-status]').value;
  const catatan = row.querySelector('[data-note]').value.trim();
  const body = { catatan };
  if (status) body.status_kapal = status;

  button.disabled = true;
  button.textContent = 'Menyimpan...';
  try {
    const updatedShip = await request(`/kapal/${shipId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    ships = ships.map((item) => item.id_kapal === shipId ? updatedShip : item);
    renderShips();
    showNotice(`Data kapal "${updatedShip.nama_kapal}" berhasil diperbarui.`);
  } catch (error) {
    button.disabled = false;
    button.textContent = 'Simpan';
    showNotice(error.message, true);
  }
});

void loadData();
