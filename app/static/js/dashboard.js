// Fungsi untuk memunculkan atau menyembunyikan modal input
function toggleSeedModal(show) {
    const modal = document.getElementById('modal-container');
    if (show) {
        modal.classList.remove('hidden');
    } else {
        modal.classList.add('hidden');
    }
}

// Pasang event listener ke tombol-tombol setelah halaman selesai dimuat
document.addEventListener('DOMContentLoaded', () => {
    // Cari tombol "+ New Seed" di sidebar
    const newSeedBtn = document.querySelector('button:contains("+ New Seed")') || document.querySelector('[data-icon="add"]')?.parentElement;
    if (newSeedBtn) {
        newSeedBtn.addEventListener('click', () => toggleSeedModal(true));
    }
    
    // Alur penutupan form modal saat menekan tombol cancel atau silang
    // Pastikan kamu menambahkan id="btn-cancel" atau id="btn-close" pada elemen HTML modal terkait
});