export interface ForageItem {
  name: string;
  description: string;
  url: string;
}

/**
 * Daftar website menarik untuk halaman /forage.
 * Tambahkan item baru ke array di bawah dengan format:
 *   { name: 'Nama Website', description: 'Deskripsi singkat', url: 'https://contoh.com' }
 */
export const forageItems: ForageItem[] = [];
