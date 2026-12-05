/**
 * Konstanta pengaturan gelap-terang (kedalaman 3D) untuk seluruh lapisan scene malam.
 * Urutan dari lapisan paling DEKAT ke paling JAUH:
 *   1. footerFlora      -> Rumput & bunga di paling bawah (paling dekat kamera)
 *   2. foregroundTrees  -> Pohon kiri & ranting gantung kanan
 *   3. horizon          -> Padang rumput berperspektif, bunga liar, pohon horizon, dan kaki bukit jauh
 *
 * Tips penyesuaian cepat:
 * - Semakin besar nilai alpha (0..1), semakin terang/kontras elemennya.
 * - `content*` dipakai saat teks halaman sedang tampil; `night*` dipakai saat mode tanpa konten
 *   (intro awal halaman Home & Night Garden mode di bagian bawah).
 */
export const SCENE_BRIGHTNESS = {
  // 1. Lapisan terdekat: rumput & bunga di footer
  footerFlora: {
    contentMinAlpha: 0.22, // Alpha minimal saat membaca konten
    contentMaxAlpha: 0.8, // Alpha maksimal saat membaca konten
    nightMinAlpha: 0.36, // Alpha minimal saat mode tanpa konten (lebih terang)
    nightMaxAlpha: 1.0, // Alpha maksimal saat mode tanpa konten
    contentColor: [228, 228, 231] as const, // Warna RGB saat membaca konten
    nightColor: [248, 248, 253] as const, // Warna RGB saat mode tanpa konten
  },

  // 2. Lapisan depan: pohon kiri & ranting bunga kanan
  foregroundTrees: {
    nightOpacity: 1.0, // Opacity target saat mode tanpa konten (konten mengikuti prop `opacity`)
    contentMinAlpha: 0.18, // Alpha minimal sel pohon saat membaca konten
    contentMaxAlpha: 0.84, // Alpha maksimal sel pohon saat membaca konten
    nightMinAlpha: 0.26, // Alpha minimal sel pohon saat mode tanpa konten
    nightMaxAlpha: 0.96, // Alpha maksimal sel pohon saat mode tanpa konten
    contentColor: [228, 228, 231] as const, // Warna RGB saat membaca konten
    nightColor: [246, 246, 252] as const, // Warna RGB saat mode tanpa konten
  },

  // 3. Lapisan tengah-ke-jauh: lanskap horizon & padang rumput
  horizon: {
    globalMultiplier: 1.0, // Pengali kecerahan global untuk seluruh layer horizon (mis. 0.7 lebih gelap, 1.3 lebih terang)
    paletteMinAlpha: 0.05, // Alpha dasar terendah pada palet ASCII horizon
    paletteMaxAlpha: 0.56, // Alpha dasar tertinggi pada palet ASCII horizon

    // Pendar cahaya bulan di garis cakrawala
    horizonGlowCenterAlpha: 0.065,
    horizonGlowMidAlpha: 0.025,

    // Hamparan padang rumput berperspektif (cakrawala jauh -> depan)
    meadowFarBrightness: 0.24, // Faktor terang padang di bagian jauh
    meadowNearBrightness: 1.0, // Faktor terang padang di bagian depan
    meadowMistMaxAlpha: 0.34, // Batas atas alpha kabut di dekat cakrawala
    meadowFieldMaxAlpha: 0.82, // Batas atas alpha gelombang padang bagian tengah-depan

    // Rumpun rumput dengan tinggi bervariasi
    grassFarBrightness: 0.18, // Faktor terang rumpun rumput jauh
    grassNearBrightness: 1.0, // Faktor terang rumpun rumput depan
    grassMaxAlpha: 0.96, // Batas atas alpha sebelum dikalikan palet

    // Bunga liar di padang rumput
    flowerStemFarAlpha: 0.08, // Alpha tangkai bunga di jauh
    flowerStemNearAlpha: 0.66, // Alpha tangkai bunga di depan
    flowerBloomFarAlpha: 0.18, // Alpha kelopak bunga di jauh
    flowerBloomNearAlpha: 0.68, // Alpha kelopak bunga di depan
    flowerGlowFarAlpha: 0.05, // Alpha pendar bunga di jauh
    flowerGlowNearAlpha: 0.15, // Alpha pendar bunga di depan

    // Pepohonan di garis horizon
    treesMidBaseAlpha: 0.28, // Kecerahan dasar pohon horizon barisan depan ('mid')
    treesMidMaxAlpha: 0.48, // Batas atas alpha pohon 'mid'
    treesFarBaseAlpha: 0.16, // Kecerahan dasar pohon horizon barisan jauh ('far')
    treesFarMaxAlpha: 0.28, // Batas atas alpha pohon 'far'
    treesMoonRimBoost: 0.1, // Tambahan cahaya di sisi pohon yang menghadap bulan

    // Kaki bukit sangat jauh di belakang pohon horizon
    foothillsMaxAlpha: 0.12,
  },
} as const;
