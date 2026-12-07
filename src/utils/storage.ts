const format_decimal_unit = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
const format_binary_unit = ['Bytes', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB']

export function formatBytes(bytes: number, k: 1000 | 1024 = 1000, decimals: number = 4) {
    if (!+bytes) return '0 Bytes'

    const i = Math.floor(Math.log(bytes) / Math.log(k))
    let unit;
    switch (k) {
        case 1000:
            unit = format_decimal_unit[i];
            break;
        case 1024:
            unit = format_binary_unit[i];
    }

    const dm = decimals < 0 ? 0 : decimals
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${unit}`
}
