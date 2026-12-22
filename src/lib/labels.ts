import type { Locale } from '@/domain/types';
const labels: Record<string, string> = {
  low: 'rendah',
  medium: 'sederhana',
  pending: 'menunggu semakan',
  verified: 'disahkan',
  rejected: 'ditolak',
  proposed: 'dicadangkan',
  approved: 'diluluskan',
  ongoing: 'berjalan',
  completed: 'selesai',
  observed: 'diperhatikan',
  reported: 'dilaporkan',
  estimated: 'dianggarkan',
  unavailable: 'tidak tersedia',
  'Solar PV': 'PV Suria',
  'Solar-battery mini-grid': 'Grid mini suria-bateri',
  'Micro-hydro': 'Mikro hidro',
  'Hybrid solar + hydro': 'Hibrid suria + hidro',
  'Measured demand': 'Permintaan diukur',
  'Site resource survey': 'Tinjauan sumber tapak',
  'Engineering and environmental review': 'Semakan kejuruteraan dan alam sekitar',
  'Measured solar irradiance': 'Sinaran suria diukur',
  'Hourly load profile': 'Profil beban setiap jam',
  'Battery autonomy design': 'Reka bentuk autonomi bateri',
  'Measured hydro resource': 'Sumber hidro diukur',
  'Dry-season river flow': 'Aliran sungai musim kering',
  'Solar irradiation and shading were not measured in the imported layer.': 'Sinaran suria dan teduhan tidak diukur dalam lapisan yang diimport.',
  'Battery storage is a design option, not a separate RE2 source classification.': 'Penyimpanan bateri ialah pilihan reka bentuk, bukan pengelasan sumber RE2 yang berasingan.',
  'A preliminary hydro category does not establish dry-season flow or environmental feasibility.': 'Kategori hidro awal tidak membuktikan aliran musim kering atau kebolehlaksanaan alam sekitar.',
  'Hybrid design requires evidence for both solar and hydro resources.': 'Reka bentuk hibrid memerlukan bukti bagi sumber suria dan hidro.',
  'No published system category is linked to this record.': 'Tiada kategori sistem diterbitkan dipautkan kepada rekod ini.',
  'Measured solar resource': 'Sumber suria diukur',
  'Daily demand survey': 'Tinjauan permintaan harian',
  'Maintenance plan': 'Pelan penyelenggaraan',
  'Site and shading survey': 'Tinjauan tapak dan teduhan',
  'Year-round water availability': 'Ketersediaan air sepanjang tahun',
  'Measured head': 'Turus diukur',
  'Dry-season flow': 'Aliran musim kering',
  'Modular generation; battery design requires a load profile.':
    'Penjanaan modular; reka bentuk bateri memerlukan profil beban.',
  'Solar resource has not been measured.': 'Sumber suria belum diukur.',
  'Maintenance capacity reported.': 'Keupayaan penyelenggaraan dilaporkan.',
  'Maintenance capacity needs confirmation.': 'Keupayaan penyelenggaraan memerlukan pengesahan.',
  'No perennial water resource reported.': 'Tiada sumber air sepanjang tahun dilaporkan.',
  'Requires perennial water, environmental review and water rights.':
    'Memerlukan air sepanjang tahun, semakan alam sekitar dan hak penggunaan air.',
  'Power estimate uses ρgQH × 60% efficiency; seasonal measurements are essential.':
    'Anggaran kuasa menggunakan ρgQH × kecekapan 60%; ukuran bermusim penting.',
  'Diversifies generation only where both resources are evidenced.':
    'Mempelbagaikan penjanaan hanya apabila kedua-dua sumber mempunyai bukti.',
  'Higher control and maintenance complexity.': 'Kawalan dan penyelenggaraan lebih kompleks.',
  'Budget adequacy requires an installed-cost quotation.':
    'Kecukupan bajet memerlukan sebut harga kos pemasangan.',
};
export function localizeLabel(text: string, locale: Locale) {
  if (locale === 'en') return text;
  if (text.startsWith('Sabah RE2 preliminary system category (2022):'))
    return text.replace('Sabah RE2 preliminary system category (2022):', 'Kategori sistem awal Sabah RE2 (2022):');
  if (text.startsWith('Solar input:'))
    return text
      .replace('Solar input:', 'Input suria:')
      .replace('peak sun hours/day', 'jam matahari puncak/hari')
      .replace('synthetic', 'sintetik')
      .replace('site input', 'input tapak');
  return labels[text] ?? text;
}
