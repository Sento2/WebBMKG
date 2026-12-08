export const PUBLICATION_CATEGORIES = [
    { value: 'berita', label: 'Berita' },
    { value: 'kegiatan', label: 'Kegiatan' },
    { value: 'edukasi', label: 'Edukasi' },
    { value: 'peraturan', label: 'Peraturan' },
];

export const PERATURAN_SUB_CATEGORIES = [
    { value: 'penerbangan', label: 'Penerbangan' },
    { value: 'maritim', label: 'Maritim' },
    { value: 'publik', label: 'Publik' },
    { value: 'pks', label: 'PKS' },
];

export const PERATURAN_SUB_CATEGORY_LABELS = Object.fromEntries(
    PERATURAN_SUB_CATEGORIES.map((item) => [item.value, item.label]),
);

export function getPeraturanSubCategoryLabel(item) {
    if (!item || item.kategori !== 'peraturan') {
        return '';
    }

    return item.sub_kategori_label || PERATURAN_SUB_CATEGORY_LABELS[item.sub_kategori] || '';
}
